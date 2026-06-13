import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { festivalDates, timeSlots } from '../constants/matching';
import './AdminScreen.css';

const splitStatValues = (value) => String(value || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

const incrementCount = (map, key) => {
  if (!key) return;
  map.set(key, (map.get(key) || 0) + 1);
};

const adminStatusLabels = {
  pending: '대기',
  excluded: '제외',
  matching: 'AI',
  completed: '매칭완료',
};

const parseBirthYear = (value, currentYear) => {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return null;

  if (digits.length >= 4) {
    const year = Number(digits.slice(0, 4));
    return year > 1900 && year <= currentYear ? year : null;
  }

  const shortYear = Number(digits.padStart(2, '0'));
  if (!Number.isFinite(shortYear)) return null;
  const currentShortYear = currentYear % 100;
  const year = shortYear <= currentShortYear ? 2000 + shortYear : 1900 + shortYear;
  return year > 1900 && year <= currentYear ? year : null;
};

const toDistribution = (map, sort = 'count') => {
  const rows = [...map.entries()].map(([label, count]) => ({ label, count }));
  return rows.sort((a, b) => {
    if (sort === 'number') return Number(a.label) - Number(b.label);
    return b.count - a.count || String(a.label).localeCompare(String(b.label), 'ko');
  });
};

const buildAdminStats = (matches) => {
  const statMatches = matches.filter((match) => !match.isMockData && match.status !== 'excluded');
  const currentYear = new Date().getFullYear();
  const genderMap = new Map();
  const ageMap = new Map();
  const studentNoMap = new Map();
  const mbtiMap = new Map();
  const statusMap = new Map();
  let participantCount = 0;
  let ageTotal = 0;
  let ageKnownCount = 0;

  statMatches.forEach((match) => {
    incrementCount(statusMap, adminStatusLabels[match.status] || match.status || '대기');

    const birthYears = splitStatValues(match.birthYear);
    const genders = splitStatValues(match.gender);
    const studentNos = splitStatValues(match.studentNo);
    const mbtis = splitStatValues(match.mbti);
    const inferredSize = Math.max(
      birthYears.length,
      genders.length,
      studentNos.length,
      mbtis.length,
      Number(match.groupSizeMin) || 0,
      1,
    );

    participantCount += inferredSize;
    genders.forEach((gender) => incrementCount(genderMap, gender));
    studentNos.forEach((studentNo) => incrementCount(studentNoMap, studentNo));
    mbtis.forEach((mbti) => incrementCount(mbtiMap, mbti.toUpperCase()));
    birthYears.forEach((birthYear) => {
      const parsedYear = parseBirthYear(birthYear, currentYear);
      if (!parsedYear) return;
      const koreanAge = currentYear - parsedYear + 1;
      incrementCount(ageMap, String(koreanAge));
      ageTotal += koreanAge;
      ageKnownCount += 1;
    });
  });

  return {
    applicationCount: statMatches.length,
    participantCount,
    averageAge: ageKnownCount ? (ageTotal / ageKnownCount).toFixed(1) : '-',
    gender: toDistribution(genderMap),
    age: toDistribution(ageMap, 'number'),
    studentNo: toDistribution(studentNoMap, 'number'),
    mbti: toDistribution(mbtiMap),
    status: toDistribution(statusMap),
  };
};

const buildMatchedTeams = (matches) => {
  const activeMatches = matches.filter((match) => match.status !== 'completed' && !match.isMockData);
  const byId = new Map(activeMatches.map((match) => [match.id, match]));
  const teams = [];
  const seen = new Set();

  activeMatches.forEach((match) => {
    if (match.llm?.status !== 'completed') return;
    const recommendedMembers = (match.llm?.recommendedIds || []).map((id) => byId.get(id)).filter(Boolean);
    if (!recommendedMembers.length) return;
    const team = [match, ...recommendedMembers];
    const key = team.map((member) => member.id).sort().join('|');
    if (seen.has(key)) return;
    seen.add(key);
    teams.push(team);
  });

  return teams;
};

const buildCompletedTeams = (matches) => {
  const grouped = new Map();
  matches
    .filter((match) => match.status === 'completed' && match.matchedTeamId)
    .forEach((match) => {
      if (!grouped.has(match.matchedTeamId)) grouped.set(match.matchedTeamId, []);
      grouped.get(match.matchedTeamId).push(match);
    });
  return [...grouped.entries()].map(([id, members]) => ({ id, members }));
};

const instagramHandle = (match) => {
  if (match.contactType !== 'instagram' || !match.contact) return '';
  return match.contact.startsWith('@') ? match.contact : `@${match.contact}`;
};
const numberedLines = (items) => items
  .map((item, index) => `${index + 1}: ${item}`)
  .join('\n');
const numberedTeamLines = (members, getValue) => numberedLines(members.map((member) => getValue(member) || '(없음)'));
const hasAnyOpenChat = (members) => members.some((member) => member.openChatUrl);
const authorContactText = (author) => {
  if (!author?.contact) return '';
  return author.contactType === 'instagram' && !author.contact.startsWith('@') ? `@${author.contact}` : author.contact;
};
const communityUserApprovalStatus = (user) => {
  if (!user) return '';
  return user.instagramVerificationStatus || (user.isInstagramVerified ? 'approved' : 'pending');
};

const normalizeContactKey = (value) => String(value || '').trim().replace(/^@+/, '').toLowerCase();

const buildAdminUserRows = (matches, communityUsers) => {
  const rows = new Map();
  const ensureRow = ({ instagram = '', openChatUrl = '' }) => {
    const normalizedInstagram = normalizeContactKey(instagram);
    const normalizedOpenChat = String(openChatUrl || '').trim();
    const key = normalizedInstagram ? `ig:${normalizedInstagram}` : `openchat:${normalizedOpenChat}`;
    if (!rows.has(key)) {
      rows.set(key, {
        key,
        instagram: normalizedInstagram,
        openChatUrl: normalizedOpenChat,
        matchIds: [],
        communityUser: null,
        statuses: new Set(),
        latestCreatedAt: '',
      });
    }
    const row = rows.get(key);
    if (!row.instagram && normalizedInstagram) row.instagram = normalizedInstagram;
    if (!row.openChatUrl && normalizedOpenChat) row.openChatUrl = normalizedOpenChat;
    return row;
  };

  matches.forEach((match) => {
    const instagram = match.contactType === 'instagram' ? match.contact : '';
    const row = ensureRow({ instagram, openChatUrl: match.openChatUrl });
    row.matchIds.push(match.id);
    row.statuses.add(adminStatusLabels[match.status] || match.status || '대기');
    row.latestCreatedAt = row.latestCreatedAt || match.createdAt;
  });

  communityUsers.forEach((user) => {
    const row = ensureRow({ instagram: user.instagram, openChatUrl: user.openChatUrl });
    if (!row.communityUser) row.communityUser = user;
    row.latestCreatedAt = row.latestCreatedAt || user.createdAt;
  });

  return [...rows.values()].sort((a, b) => String(b.latestCreatedAt).localeCompare(String(a.latestCreatedAt)));
};

function AdminAuthorCell({ authorId, author }) {
  const contact = authorContactText(author);
  return (
    <div className="admin-author-cell">
      <b>{authorId}</b>
      {contact && <span>{contact}</span>}
    </div>
  );
}

const buildGuideMessage = (team, target) => {
  const handles = team.map(instagramHandle).filter(Boolean).join(', ');
  const names = team.map((member) => member.id).join(', ');
  const date = target.eventDate || team.find((member) => member.eventDate)?.eventDate || '축제 당일';
  const slots = target.timeSlots?.length ? target.timeSlots.join(', ') : '선택한 시간대';

  return `[with Festi 매칭 안내]
${target.id}님, 축제 동행 매칭이 완료되었습니다.

매칭 팀: ${names}
인스타그램: ${handles || '관리자 확인 필요'}
일정: ${date} / ${slots}

서로 DM으로 간단히 인사한 뒤 만날 장소와 시간을 확정해주세요.
개인정보와 연락처는 매칭 안내 목적으로만 사용됩니다.`;
};

const compact = (value) => value || '-';
const AdminDetails = ({ title, rows }) => (
  <div className="admin-detail-list">
    {title && <strong className="admin-detail-list__title">{title}</strong>}
    {rows.map(([label, value]) => (
      <p key={label}><b>{label}</b><span>{compact(value)}</span></p>
    ))}
  </div>
);

const StatSummaryCard = ({ label, value, hint }) => (
  <article className="admin-stat-card">
    <span>{label}</span>
    <strong>{value}</strong>
    {hint && <em>{hint}</em>}
  </article>
);

const StatDistribution = ({ title, rows, total }) => {
  const maxCount = Math.max(...rows.map((row) => row.count), 1);

  return (
    <section className="admin-stat-panel">
      <div className="admin-section-title">
        <h2>{title}</h2>
        <span>{rows.reduce((sum, row) => sum + row.count, 0)}명</span>
      </div>
      {rows.length ? (
        <div className="admin-stat-list">
          {rows.map((row) => {
            const percent = total ? Math.round((row.count / total) * 100) : 0;
            return (
              <div className="admin-stat-row" key={row.label}>
                <b>{row.label}</b>
                <div className="admin-stat-row__bar" aria-hidden="true">
                  <span style={{ width: `${Math.max((row.count / maxCount) * 100, 4)}%` }} />
                </div>
                <strong>{row.count}명</strong>
                <em>{percent}%</em>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="admin-empty">통계로 집계할 값이 없습니다.</div>
      )}
    </section>
  );
};

function AdminScreen({ setToast, t, toggleLocale }) {
  const [token, setToken] = useState(() => api.getAdminToken());
  const [login, setLogin] = useState({ username: 'admin', password: '' });
  const [activeTab, setActiveTab] = useState('matches');
  const [matchFilter, setMatchFilter] = useState('pending');
  const [matchDetailFilters, setMatchDetailFilters] = useState({
    eventDate: '',
    timeSlots: [],
    gender: [],
    minAge: '',
    maxAge: '',
  });
  const [statsFilter, setStatsFilter] = useState('all');
  const [communityUserFilter, setCommunityUserFilter] = useState('pending');
  const [adminUserFilter, setAdminUserFilter] = useState('active');
  const [postFilter, setPostFilter] = useState('active');
  const [chatFilter, setChatFilter] = useState('active');
  const [matches, setMatches] = useState([]);
  const [posts, setPosts] = useState([]);
  const [chats, setChats] = useState({ groupMessages: [], postMessages: [] });
  const [communityUsers, setCommunityUsers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedTeamKeys, setSelectedTeamKeys] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const statusLabels = adminStatusLabels;

  const handleAdminError = (err, fallbackMessage) => {
    const message = err?.message || fallbackMessage;
    if (message.includes('admin authentication required')) {
      api.clearAdminToken();
      setToken('');
      setMatches([]);
      setPosts([]);
      setChats({ groupMessages: [], postMessages: [] });
      setCommunityUsers([]);
      setSelectedIds([]);
      setSelectedTeamKeys([]);
      setError('관리자 세션이 만료되었습니다. 다시 로그인해주세요.');
      return;
    }
    setError(message);
  };

  const loadMatches = async () => {
    if (!api.getAdminToken()) return;
    setLoading(true);
    setError('');
    try {
      setMatches(await api.getAdminMatches());
    } catch (err) {
      handleAdminError(err, '관리자 데이터를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const loadPosts = async () => {
    try {
      setPosts(api.getAdminToken() ? await api.getAdminPosts() : await api.getPosts());
    } catch (err) {
      if (api.getAdminToken()) handleAdminError(err, '커뮤니티 글을 불러오지 못했습니다.');
      setPosts([]);
    }
  };

  const loadChats = async () => {
    if (!api.getAdminToken()) return;
    try {
      setChats(await api.getAdminChats());
    } catch (err) {
      handleAdminError(err, '채팅 데이터를 불러오지 못했습니다.');
      setChats({ groupMessages: [], postMessages: [] });
    }
  };

  const loadCommunityUsers = async () => {
    if (!api.getAdminToken()) return;
    try {
      setCommunityUsers(await api.getAdminCommunityUsers());
    } catch (err) {
      handleAdminError(err, '커뮤니티 유저 데이터를 불러오지 못했습니다.');
      setCommunityUsers([]);
    }
  };

  useEffect(() => {
    loadMatches();
    loadPosts();
    loadChats();
    loadCommunityUsers();
  }, [token]);

  const submitLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.adminLogin(login);
      setToken(api.getAdminToken());
      setError('');
      setToast('관리자 로그인 완료');
    } catch (err) {
      setError(err.message || '로그인 실패');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    api.clearAdminToken();
    setToken('');
    setMatches([]);
    setPosts([]);
    setChats({ groupMessages: [], postMessages: [] });
    setCommunityUsers([]);
    setSelectedIds([]);
    setSelectedTeamKeys([]);
  };

  const deleteAdminPost = async (postId) => {
    setLoading(true);
    setError('');
    try {
      await api.deleteAdminPost(postId);
      setPosts((prev) => prev.map((post) => (post.id === postId ? { ...post, isDeleted: true, deletedAt: '방금 전' } : post)));
      setToast('커뮤니티 글을 삭제했습니다.');
    } catch (err) {
      setError(err.message || '커뮤니티 글 삭제 실패');
    } finally {
      setLoading(false);
    }
  };

  const restoreAdminPost = async (postId) => {
    setLoading(true);
    setError('');
    try {
      await api.restoreAdminPost(postId);
      setPosts((prev) => prev.map((post) => (post.id === postId ? { ...post, isDeleted: false, deletedAt: '' } : post)));
      setToast('커뮤니티 글을 복구했습니다.');
    } catch (err) {
      setError(err.message || '커뮤니티 글 복구 실패');
    } finally {
      setLoading(false);
    }
  };

  const deleteAdminChatMessage = async (type, messageId) => {
    setLoading(true);
    setError('');
    try {
      if (type === 'group') {
        await api.deleteAdminGroupChatMessage(messageId);
        setChats((prev) => ({
          ...prev,
          groupMessages: prev.groupMessages.map((message) => (message.id === messageId ? { ...message, isDeleted: true, deletedAt: '방금 전' } : message)),
        }));
      } else {
        await api.deleteAdminPostChatMessage(messageId);
        setChats((prev) => ({
          ...prev,
          postMessages: prev.postMessages.map((message) => (message.id === messageId ? { ...message, isDeleted: true, deletedAt: '방금 전' } : message)),
        }));
      }
      setToast('채팅 메시지를 삭제했습니다.');
    } catch (err) {
      setError(err.message || '채팅 메시지 삭제 실패');
    } finally {
      setLoading(false);
    }
  };

  const restoreAdminChatMessage = async (type, messageId) => {
    setLoading(true);
    setError('');
    try {
      if (type === 'group') {
        await api.restoreAdminGroupChatMessage(messageId);
        setChats((prev) => ({
          ...prev,
          groupMessages: prev.groupMessages.map((message) => (message.id === messageId ? { ...message, isDeleted: false, deletedAt: '' } : message)),
        }));
      } else {
        await api.restoreAdminPostChatMessage(messageId);
        setChats((prev) => ({
          ...prev,
          postMessages: prev.postMessages.map((message) => (message.id === messageId ? { ...message, isDeleted: false, deletedAt: '' } : message)),
        }));
      }
      setToast('채팅 메시지를 복구했습니다.');
    } catch (err) {
      setError(err.message || '채팅 메시지 복구 실패');
    } finally {
      setLoading(false);
    }
  };

  const updateCommunityUser = async (userId, payload) => {
    setLoading(true);
    setError('');
    try {
      const updated = await api.updateAdminCommunityUser(userId, payload);
      setCommunityUsers((prev) => prev.map((user) => (user.id === userId ? updated : user)));
      const nextStatus = payload.instagramVerificationStatus;
      setToast(nextStatus === 'rejected' ? '인스타그램 ID 승인을 거부하고 활동을 숨겼습니다.' : nextStatus === 'approved' ? '인스타그램 ID를 승인했습니다.' : '인스타그램 ID를 승인 대기로 변경했습니다.');
    } catch (err) {
      setError(err.message || '커뮤니티 유저 상태 변경 실패');
    } finally {
      setLoading(false);
    }
  };

  const matchFilters = [
    ['pending', '대기'],
    ['excluded', '제외'],
    ['matching', 'AI'],
    ['completed', '매칭완료'],
  ];
  const matchHasSelectedTime = (match) => (
    !matchDetailFilters.timeSlots.length
      || (
        match.timeSlots?.length
        && match.timeSlots.every((slot) => matchDetailFilters.timeSlots.includes(slot))
      )
  );
  const matchHasSelectedGender = (match) => {
    if (!matchDetailFilters.gender.length) return true;
    const genders = splitStatValues(match.gender);
    return matchDetailFilters.gender.some((gender) => {
      if (gender === '혼성') return genders.includes('혼성') || (genders.includes('여성') && genders.includes('남성'));
      return genders.includes(gender);
    });
  };
  const matchHasSelectedAge = (match) => {
    const minAge = Number(matchDetailFilters.minAge);
    const maxAge = Number(matchDetailFilters.maxAge);
    if (!minAge && !maxAge) return true;
    const currentYear = new Date().getFullYear();
    const ages = splitStatValues(match.birthYear)
      .map((birthYear) => parseBirthYear(birthYear, currentYear))
      .filter(Boolean)
      .map((year) => currentYear - year + 1);
    if (!ages.length) return false;
    return ages.some((age) => (!minAge || age >= minAge) && (!maxAge || age <= maxAge));
  };
  const visibleMatches = matches.filter((match) => (
    match.status === matchFilter
      && (!matchDetailFilters.eventDate || match.eventDate === matchDetailFilters.eventDate)
      && matchHasSelectedTime(match)
      && matchHasSelectedGender(match)
      && matchHasSelectedAge(match)
  ));
  const postFilters = [['active', '활성'], ['deleted', '삭제']];
  const chatFilters = [['active', '활성'], ['deleted', '삭제']];
  const visiblePosts = posts.filter((post) => postFilter === 'deleted' ? post.isDeleted : !post.isDeleted);
  const visibleGroupMessages = chats.groupMessages.filter((message) => chatFilter === 'deleted' ? message.isDeleted : !message.isDeleted);
  const pendingCommunityUsers = communityUsers.filter((user) => communityUserApprovalStatus(user) === 'pending').length;
  const verifiedCommunityUsers = communityUsers.filter((user) => communityUserApprovalStatus(user) === 'approved').length;
  const rejectedCommunityUsers = communityUsers.filter((user) => communityUserApprovalStatus(user) === 'rejected').length;
  const visibleCommunityUsers = communityUsers.filter((user) => (
    communityUserApprovalStatus(user) === communityUserFilter
  ));
  const adminUserRows = useMemo(() => buildAdminUserRows(matches, communityUsers), [matches, communityUsers]);
  const visibleAdminUserRows = adminUserRows.filter((row) => (
    adminUserFilter === 'suspended'
      ? communityUserApprovalStatus(row.communityUser) === 'rejected'
      : communityUserApprovalStatus(row.communityUser) !== 'rejected'
  ));
  const adminUserFilterCounts = {
    active: adminUserRows.filter((row) => communityUserApprovalStatus(row.communityUser) !== 'rejected').length,
    suspended: adminUserRows.filter((row) => communityUserApprovalStatus(row.communityUser) === 'rejected').length,
  };
  const postFilterCounts = {
    active: posts.filter((post) => !post.isDeleted).length,
    deleted: posts.filter((post) => post.isDeleted).length,
  };
  const chatFilterCounts = {
    active: chats.groupMessages.filter((message) => !message.isDeleted).length,
    deleted: chats.groupMessages.filter((message) => message.isDeleted).length,
  };
  const matchFilterCounts = matchFilters.reduce((acc, [status]) => {
    acc[status] = matches.filter((match) => match.status === status).length;
    return acc;
  }, {});
  const matchedTeams = buildMatchedTeams(visibleMatches);
  const completedTeams = buildCompletedTeams(visibleMatches);
  const allStats = useMemo(() => buildAdminStats(matches), [matches]);
  const pendingStats = useMemo(() => buildAdminStats(matches.filter((match) => match.status === 'pending')), [matches]);
  const stats = statsFilter === 'pending' ? pendingStats : allStats;
  const canSelectForLlm = (match) => ['pending', 'matching'].includes(match.status) && !match.isMockData;
  const selectableMatches = visibleMatches.filter(canSelectForLlm);
  const allPendingMatches = matches.filter((match) => match.status === 'pending' && !match.isMockData);
  const selectableIds = selectableMatches.map((match) => match.id);
  const allPendingIds = allPendingMatches.map((match) => match.id);
  const allFilteredSelected = selectableMatches.length > 0
    && selectableMatches.every((match) => selectedIds.includes(match.id));
  const allPendingSelected = allPendingMatches.length > 0
    && allPendingMatches.every((match) => selectedIds.includes(match.id));

  const toggleSelected = (matchId) => {
    setSelectedIds((prev) => (
      prev.includes(matchId) ? prev.filter((id) => id !== matchId) : [...prev, matchId]
    ));
  };

  const toggleAllSelected = () => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !selectableIds.includes(id)));
      return;
    }
    setSelectedIds((prev) => [...new Set([...prev, ...selectableIds])]);
  };

  const toggleAllPendingSelected = () => {
    if (allPendingSelected) {
      setSelectedIds((prev) => prev.filter((id) => !allPendingIds.includes(id)));
      return;
    }
    setSelectedIds((prev) => [...new Set([...prev, ...allPendingIds])]);
  };

  const changeMatchFilter = (filter) => {
    setMatchFilter(filter);
    setSelectedIds([]);
    setSelectedTeamKeys([]);
  };

  const toggleMatchDetailArrayFilter = (key, value) => {
    setMatchDetailFilters((prev) => {
      const selected = prev[key];
      return {
        ...prev,
        [key]: selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value],
      };
    });
    setSelectedIds([]);
    setSelectedTeamKeys([]);
  };

  const updateMatchDetailFilter = (key, value) => {
    setMatchDetailFilters((prev) => ({ ...prev, [key]: value }));
    setSelectedIds([]);
    setSelectedTeamKeys([]);
  };

  const resetMatchDetailFilters = () => {
    setMatchDetailFilters({ eventDate: '', timeSlots: [], gender: [], minAge: '', maxAge: '' });
    setSelectedIds([]);
    setSelectedTeamKeys([]);
  };

  const teamKey = (team) => team.map((member) => member.id).sort().join('|');

  const selectedTeamMemberIds = () => {
    const ids = selectedTeamKeys.flatMap((key) => key.split('|'));
    return [...new Set(ids)];
  };

  const toggleTeam = (team) => {
    const key = teamKey(team);
    setSelectedTeamKeys((prev) => (
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    ));
  };

  const updateStatus = async (matchId, status) => {
    setLoading(true);
    try {
      const updated = await api.updateAdminMatch(matchId, { status });
      setMatches((prev) => prev.map((item) => (item.id === matchId ? updated : item)));
      setToast('상태를 변경했습니다.');
    } catch (err) {
      setError(err.message || '상태 변경 실패');
    } finally {
      setLoading(false);
    }
  };

  const runSelectedLlm = async () => {
    if (!selectedIds.length) {
      setError('매칭할 신청자를 먼저 체크해주세요.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await api.runLlmRecommendations(selectedIds);
      setMatches(result.matches);
      setSelectedIds([]);
      setToast(`${result.processed}건 LLM 매칭을 실행했습니다.`);
    } catch (err) {
      setError(err.message || 'LLM 추천 실패');
    } finally {
      setLoading(false);
    }
  };

  const completeSelectedMatches = async () => {
    const ids = selectedIds.filter((id) => {
      const match = matches.find((item) => item.id === id);
      return match && canSelectForLlm(match);
    });
    if (!ids.length) {
      setError('매칭완료로 변경할 신청자를 먼저 체크해주세요.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await api.completeManualTeam(ids);
      setMatches(result.matches);
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
      setSelectedTeamKeys([]);
      setToast(`${ids.length}건을 한 팀으로 묶고 매칭완료로 변경했습니다.`);
    } catch (err) {
      setError(err.message || '팀 매칭완료 처리 실패');
    } finally {
      setLoading(false);
    }
  };

  const completeSelectedTeams = async () => {
    const ids = selectedTeamMemberIds();
    if (!ids.length) return;

    setLoading(true);
    setError('');
    try {
      const result = await api.completeManualTeam(ids);
      setMatches(result.matches);
      setSelectedTeamKeys([]);
      setToast(`${ids.length}명을 한 팀으로 묶고 매칭완료로 변경했습니다.`);
    } catch (err) {
      setError(err.message || '팀 상태 변경 실패');
    } finally {
      setLoading(false);
    }
  };

  const clearSelectedTeams = async () => {
    const ids = selectedTeamMemberIds();
    if (!ids.length) return;

    setLoading(true);
    setError('');
    try {
      const result = await api.clearLlmRecommendations(ids);
      setMatches(result.matches);
      setSelectedTeamKeys([]);
      setToast(`${result.cleared}명의 추천 묶음을 해제했습니다.`);
    } catch (err) {
      setError(err.message || '추천 묶음 해제 실패');
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setToast(`${label} 복사 완료`);
    } catch {
      setError('복사에 실패했습니다. 브라우저 권한을 확인해주세요.');
    }
  };

  if (!token) {
    return (
      <div className="admin-page">
        <button className="wf-lang-toggle admin-lang-toggle" type="button" onClick={toggleLocale}>{t('langLabel')}</button>
        <form className="admin-login" onSubmit={submitLogin}>
          <h1>{t('admin')}</h1>
          <label>
            ID
            <input value={login.username} onChange={(e) => setLogin((prev) => ({ ...prev, username: e.target.value }))} />
          </label>
          <label>
            Password
            <input type="password" value={login.password} onChange={(e) => setLogin((prev) => ({ ...prev, password: e.target.value }))} />
          </label>
          {error && <p className="admin-error">{error}</p>}
          <button disabled={loading}>{loading ? t('checking') : t('login')}</button>
        </form>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <button className="wf-lang-toggle admin-lang-toggle" type="button" onClick={toggleLocale}>{t('langLabel')}</button>
      <header className="admin-header">
        <div>
          <h1>{t('adminTitle')}</h1>
          <p>{t('adminDesc')}</p>
        </div>
        <div className="admin-actions">
          <button onClick={runSelectedLlm} disabled={loading || selectedIds.length === 0}>
            {loading ? t('submitting') : `${t('runSelectedLlm')} (${selectedIds.length})`}
          </button>
          <button onClick={logout}>{t('logout')}</button>
        </div>
      </header>

      {error && <div className="admin-error">{error}</div>}

      <nav className="admin-tabs" aria-label="관리자 탭">
        {[
          ['matches', '매칭 관리', matches.length],
          ['userList', '유저 목록', adminUserRows.length],
          ['stats', '통계', stats.participantCount],
          ['users', '인스타 승인', pendingCommunityUsers],
          ['posts', '커뮤니티 글', posts.filter((post) => !post.isDeleted).length],
          ['chats', '채팅 관리', chats.groupMessages.filter((message) => !message.isDeleted).length],
        ].map(([id, label, count]) => (
          <button key={id} type="button" data-on={activeTab === id || undefined} onClick={() => setActiveTab(id)}>
            {label}<span>{count}</span>
          </button>
        ))}
      </nav>

      {activeTab === 'matches' && (
      <>
      <div className="admin-subtabs" aria-label="매칭 관리 필터">
        {matchFilters.map(([status, label]) => (
          <button key={status} type="button" data-on={matchFilter === status || undefined} onClick={() => changeMatchFilter(status)}>
            {label}<span>{matchFilterCounts[status] || 0}</span>
          </button>
        ))}
      </div>
      <section className="admin-match-filters" aria-label="매칭 상세 필터">
        <label>
          <span>참여날짜</span>
          <select value={matchDetailFilters.eventDate} onChange={(e) => updateMatchDetailFilter('eventDate', e.target.value)}>
            <option value="">전체</option>
            {festivalDates.map((date) => <option key={date} value={date}>{date}</option>)}
          </select>
        </label>
        <div className="admin-filter-group">
          <span>참여 가능 시간대</span>
          <div>
            {timeSlots.map(([slot]) => (
              <button key={slot} type="button" data-on={matchDetailFilters.timeSlots.includes(slot) || undefined} onClick={() => toggleMatchDetailArrayFilter('timeSlots', slot)}>
                {slot}
              </button>
            ))}
          </div>
        </div>
        <div className="admin-filter-group">
          <span>성별</span>
          <div>
            {['여성', '남성', '혼성'].map((gender) => (
              <button key={gender} type="button" data-on={matchDetailFilters.gender.includes(gender) || undefined} onClick={() => toggleMatchDetailArrayFilter('gender', gender)}>
                {gender}
              </button>
            ))}
          </div>
        </div>
        <div className="admin-age-filter">
          <span>연령</span>
          <input value={matchDetailFilters.minAge} inputMode="numeric" placeholder="최소" onChange={(e) => updateMatchDetailFilter('minAge', e.target.value.replace(/\D/g, '').slice(0, 2))} />
          <em>-</em>
          <input value={matchDetailFilters.maxAge} inputMode="numeric" placeholder="최대" onChange={(e) => updateMatchDetailFilter('maxAge', e.target.value.replace(/\D/g, '').slice(0, 2))} />
        </div>
        <button className="admin-filter-reset" type="button" onClick={resetMatchDetailFilters}>필터 초기화</button>
      </section>
      {matchFilter === 'matching' && (
      <section className="admin-teams">
        <div className="admin-section-title">
          <h2>LLM Matching Teams</h2>
          <span>{matchedTeams.length}팀</span>
        </div>
        {selectedTeamKeys.length > 0 && (
          <div className="admin-team-actions">
            <button onClick={completeSelectedTeams} disabled={loading}>선택 팀 매칭완료</button>
            <button onClick={clearSelectedTeams} disabled={loading}>선택 팀 해제</button>
          </div>
        )}
        {matchedTeams.length ? (
          <div className="admin-team-grid">
            {matchedTeams.map((team) => (
              <article className="admin-team" key={team.map((member) => member.id).sort().join('-')}>
                <label className="admin-team__check">
                  <input type="checkbox" checked={selectedTeamKeys.includes(teamKey(team))} onChange={() => toggleTeam(team)} />
                  <span>팀 선택</span>
                </label>
                <div className="admin-team__ids">
                  {team.map((member) => <b key={member.id}>{member.id}</b>)}
                </div>
                <div className="admin-team__members">
                  {team.map((member) => (
                    <div key={member.id}>
                      <strong>{member.college} · {member.gender}</strong>
                      <span>{member.eventDate || '-'} · {member.timeSlots?.join(', ') || '-'} · 팀원 {member.groupSize} / 선호 {member.targetGroupSize || '-'} / 선호 성별 {member.desiredGender || '-'}</span>
                      <em>{member.teamIntro || member.targetMessage || '소개/메시지 없음'}</em>
                      <div className="admin-copy-row">
                        <button onClick={() => copyText(instagramHandle(member), '인스타그램 ID')} disabled={!instagramHandle(member)}>인스타 복사</button>
                        <button onClick={() => copyText(member.openChatUrl, '오픈채팅 링크')} disabled={!member.openChatUrl}>오픈채팅 복사</button>
                        <button onClick={() => copyText(buildGuideMessage(team, member), '안내 메시지')}>메시지 복사</button>
                      </div>
                    </div>
                  ))}
                </div>
                <button className="admin-team-copy" onClick={() => copyText(numberedTeamLines(team, instagramHandle), '팀 인스타그램 목록')}>
                  팀 인스타 전체 복사
                </button>
                <button className="admin-team-copy" disabled={!hasAnyOpenChat(team)} onClick={() => copyText(numberedTeamLines(team, (member) => member.openChatUrl), '팀 오픈채팅 링크 목록')}>
                  팀 오픈채팅 전체 복사
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="admin-team-empty">신청자를 체크한 뒤 LLM 매칭을 실행하면 추천 팀이 여기에 표시됩니다.</div>
        )}
      </section>
      )}

      {matchFilter === 'completed' && completedTeams.length > 0 && (
      <section className="admin-teams">
        <div className="admin-section-title">
          <h2>팀 매칭 완료</h2>
          <span>{completedTeams.length}팀</span>
        </div>
        <div className="admin-team-grid">
          {completedTeams.map((team) => (
            <article className="admin-team" key={team.id}>
              <div className="admin-team__ids">
                <b>{team.id}</b>
                {team.members.map((member) => <b key={member.id}>{member.id}</b>)}
              </div>
              <div className="admin-team__members">
                {team.members.map((member) => (
                  <div key={member.id}>
                    <strong>{member.college} · {member.gender}</strong>
                    <span>{member.eventDate || '-'} · {member.timeSlots?.join(', ') || '-'} · 팀원 {member.groupSize} / 선호 {member.targetGroupSize || '-'} / 선호 성별 {member.desiredGender || '-'}</span>
                    <em>{member.teamIntro || member.targetMessage || '소개/메시지 없음'}</em>
                    <div className="admin-copy-row">
                      <button onClick={() => copyText(instagramHandle(member), '인스타그램 ID')} disabled={!instagramHandle(member)}>인스타 복사</button>
                      <button onClick={() => copyText(member.openChatUrl, '오픈채팅 링크')} disabled={!member.openChatUrl}>오픈채팅 복사</button>
                    </div>
                  </div>
                ))}
              </div>
              <button className="admin-team-copy" onClick={() => copyText(numberedTeamLines(team.members, instagramHandle), '팀 인스타그램 목록')}>
                팀 인스타 전체 복사
              </button>
              <button className="admin-team-copy" disabled={!hasAnyOpenChat(team.members)} onClick={() => copyText(numberedTeamLines(team.members, (member) => member.openChatUrl), '팀 오픈채팅 링크 목록')}>
                팀 오픈채팅 전체 복사
              </button>
            </article>
          ))}
        </div>
      </section>
      )}

      <main className="admin-table-wrap">
        <div className="admin-select-row">
          <label>
            <input
              type="checkbox"
              checked={allFilteredSelected}
              disabled={!selectableMatches.length}
              onChange={toggleAllSelected}
            />
            <span>필터 결과 전체 선택 ({selectableMatches.length})</span>
          </label>
          <button className="admin-select-row__complete" type="button" disabled={loading || !selectedIds.length} onClick={completeSelectedMatches}>
            팀 매칭완료 ({selectedIds.length})
          </button>
          <label>
            <input
              type="checkbox"
              checked={allPendingSelected}
              disabled={!allPendingMatches.length}
              onChange={toggleAllPendingSelected}
            />
            <span>대기 전체 선택 ({allPendingMatches.length})</span>
          </label>
          <button type="button" disabled={!selectedIds.length} onClick={() => setSelectedIds([])}>선택 해제</button>
        </div>
        <table className="admin-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  disabled={!selectableMatches.length}
                  onChange={toggleAllSelected}
                  aria-label="필터 결과 전체 선택"
                />
              </th>
              <th>{t('matchId')}</th>
              <th>{t('matchStatus')}</th>
              <th>{t('userInfoSection')}</th>
              <th>{t('groupInfoSection')}</th>
              <th>{t('targetInfoSection')}</th>
              <th>{t('contact')}</th>
              <th>LLM 결과</th>
            </tr>
          </thead>
          <tbody>
            {visibleMatches.map((match) => (
              <tr key={match.id} data-status={match.status} data-excluded={match.status === 'excluded' || undefined} data-mock={match.isMockData || undefined}>
                <td>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(match.id)}
                    disabled={!canSelectForLlm(match)}
                    onChange={() => toggleSelected(match.id)}
                    aria-label={`${match.id} 선택`}
                  />
                </td>
                <td>
                  <b>{match.id}</b>
                  {match.isMockData && <em className="admin-mock-badge">목업</em>}
                  <span>{match.createdAt}</span>
                </td>
                <td>
                  <select value={match.status} onChange={(e) => updateStatus(match.id, e.target.value)}>
                    {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </td>
                <td>
                  <AdminDetails title="사용자 정보" rows={[
                    [t('ownGroupSize'), match.groupSize],
                    [t('birthYear'), match.birthYear],
                    [t('ownNationality'), match.ownNationality],
                    [t('gender'), match.gender],
                    [t('studentNo'), match.studentNo],
                    [t('college'), match.college],
                    [t('mbti'), match.mbti],
                    [Number(match.groupSizeMin) === 1 ? t('selfIntroLabel') : t('teamIntroLabel'), match.teamIntro],
                  ]} />
                </td>
                <td>
                  <AdminDetails title="성향과 시간" rows={[
                    [t('eventDate'), match.eventDate],
                    [t('timeSlots'), match.timeSlots?.join(', ')],
                    [t('language'), match.language],
                  ]} />
                </td>
                <td>
                  <AdminDetails title="상대팀" rows={[
                    [t('desiredGender'), match.desiredGender],
                    [t('targetGroupSizeRange'), match.targetGroupSize],
                    [t('targetNationality'), match.nationality],
                    [t('targetMessageLabel'), match.targetMessage],
                  ]} />
                </td>
                <td>
                  <b>{match.contactType}</b>
                  <span>{match.contact}</span>
                  <span>오픈채팅: {match.openChatUrl || '-'}</span>
                  {match.contactType === 'instagram' && (
                    <button className="admin-inline-btn" onClick={() => copyText(instagramHandle(match), '인스타그램 ID')}>
                      인스타 복사
                    </button>
                  )}
                  <button className="admin-inline-btn" onClick={() => copyText(match.openChatUrl, '오픈채팅 링크')} disabled={!match.openChatUrl}>
                    오픈채팅 복사
                  </button>
                </td>
                <td>
                  <strong data-llm={match.llm?.status || 'pending'}>{match.llm?.status || 'pending'}</strong>
                  <span>{match.isMockData ? '목업 데이터라 LLM 추천에서 제외됩니다.' : match.llm?.notice || '아직 실행 전'}</span>
                  {match.llm?.recommendation && <details><summary>상세</summary><pre>{match.llm.recommendation}</pre></details>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visibleMatches.length && !loading && <div className="admin-empty">신청 내역이 없습니다.</div>}
      </main>
      </>
      )}

      {activeTab === 'stats' && (
        <main className="admin-stats">
          <div className="admin-section-title">
            <h2>신청 통계</h2>
            <span>{statsFilter === 'pending' ? '대기중' : '전체'} · 한국나이 기준</span>
          </div>
          <div className="admin-subtabs" aria-label="통계 범위">
            {[
              ['all', '전체', allStats.applicationCount],
              ['pending', '대기중', pendingStats.applicationCount],
            ].map(([id, label, count]) => (
              <button key={id} type="button" data-on={statsFilter === id || undefined} onClick={() => setStatsFilter(id)}>
                {label}<span>{count}</span>
              </button>
            ))}
          </div>
          <div className="admin-stat-summary">
            <StatSummaryCard label="활성 신청" value={`${stats.applicationCount}건`} />
            <StatSummaryCard label="참가 인원" value={`${stats.participantCount}명`} hint="쉼표로 입력된 인원 기준" />
            <StatSummaryCard label="평균 나이" value={stats.averageAge === '-' ? '-' : `${stats.averageAge}세`} hint="한국나이" />
            <StatSummaryCard label="AI 검토" value={`${stats.status.find((row) => row.label === 'AI')?.count || 0}건`} />
          </div>
          <div className="admin-stat-grid">
            <StatDistribution title="성별 분포" rows={stats.gender} total={stats.participantCount} />
            <StatDistribution title="나이 분포" rows={stats.age} total={stats.participantCount} />
            <StatDistribution title="학번 분포" rows={stats.studentNo} total={stats.participantCount} />
            <StatDistribution title="MBTI 분포" rows={stats.mbti} total={stats.participantCount} />
            <StatDistribution title="상태 분포" rows={stats.status} total={stats.applicationCount} />
          </div>
        </main>
      )}

      {activeTab === 'userList' && (
        <section className="admin-posts">
          <div className="admin-section-title">
            <h2>유저 목록</h2>
            <span>{visibleAdminUserRows.length}명</span>
          </div>
          <div className="admin-subtabs" aria-label="유저 목록 필터">
            {[
              ['active', '활성', adminUserFilterCounts.active],
              ['suspended', '정지', adminUserFilterCounts.suspended],
            ].map(([id, label, count]) => (
              <button key={id} type="button" data-on={adminUserFilter === id || undefined} onClick={() => setAdminUserFilter(id)}>
                {label}<span>{count}</span>
              </button>
            ))}
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table admin-user-list-table">
              <thead>
                <tr>
                  <th>커뮤니티번호</th>
                  <th>연락처</th>
                  <th>매칭번호</th>
                  <th>활동</th>
                  <th>관리</th>
                </tr>
              </thead>
              <tbody>
                {visibleAdminUserRows.map((row) => {
                  const user = row.communityUser;
                  return (
                    <tr key={row.key} data-excluded={communityUserApprovalStatus(user) === 'rejected' || undefined}>
                      <td>
                        {user?.id ? (
                          <div className="admin-id-chip-list admin-id-chip-list--community"><span>{user.id}</span></div>
                        ) : <span>-</span>}
                      </td>
                      <td>
                        <div className="admin-contact-stack">
                          <b>{row.instagram ? `@${row.instagram}` : '-'}</b>
                          <span>{row.openChatUrl || '-'}</span>
                        </div>
                      </td>
                      <td>
                        <div className="admin-id-chip-list">
                          {row.matchIds.length ? row.matchIds.map((id) => <span key={id}>{id}</span>) : <em>없음</em>}
                        </div>
                      </td>
                      <td>{user ? `${user.postCount}글 / ${user.chatCount}채팅` : '-'}</td>
                      <td>
                        <div className="admin-user-actions">
                          {user ? (
                            <button className="admin-inline-btn" type="button" onClick={() => { setCommunityUserFilter(communityUserApprovalStatus(user) || 'pending'); setActiveTab('users'); }}>
                              인스타 승인 탭
                            </button>
                          ) : <span>-</span>}
                          {row.instagram && <button className="admin-inline-btn" type="button" onClick={() => copyText(`@${row.instagram}`, '인스타그램 ID')}>인스타 복사</button>}
                          {row.openChatUrl && <button className="admin-inline-btn" type="button" onClick={() => copyText(row.openChatUrl, '오픈채팅 링크')}>오픈채팅 복사</button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!visibleAdminUserRows.length && <div className="admin-empty">유저가 없습니다.</div>}
          </div>
        </section>
      )}

      {activeTab === 'users' && (
        <section className="admin-posts">
          <div className="admin-section-title">
            <h2>인스타그램 ID 승인</h2>
            <span>{communityUserFilter === 'pending' ? pendingCommunityUsers : verifiedCommunityUsers}건</span>
          </div>
          <div className="admin-subtabs" aria-label="인스타그램 승인 필터">
            {[
              ['pending', '승인 대기', pendingCommunityUsers],
              ['approved', '승인', verifiedCommunityUsers],
              ['rejected', '승인 거부', rejectedCommunityUsers],
            ].map(([id, label, count]) => (
              <button key={id} type="button" data-on={communityUserFilter === id || undefined} onClick={() => setCommunityUserFilter(id)}>
                {label}<span>{count}</span>
              </button>
            ))}
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table admin-user-table">
              <thead>
                <tr>
                  <th>유저번호</th>
                  <th>상태</th>
                  <th>인스타그램 ID</th>
                  <th>오픈채팅 링크</th>
                  <th>활동</th>
                  <th>등록</th>
                  <th>관리</th>
                </tr>
              </thead>
              <tbody>
                {visibleCommunityUsers.map((user) => (
                  <tr key={user.id} data-excluded={user.isSuspended || undefined}>
                    <td><b>{user.id}</b></td>
                    <td>
                      {communityUserApprovalStatus(user) === 'rejected' ? '승인 거부' : communityUserApprovalStatus(user) === 'approved' ? '승인' : '승인 대기'}
                    </td>
                    <td>
                      <span>{user.instagram ? `@${user.instagram}` : '-'}</span>
                      {user.instagram && <button className="admin-inline-btn" type="button" onClick={() => copyText(`@${user.instagram}`, '인스타그램 ID')}>복사</button>}
                    </td>
                    <td>
                      <span>{user.openChatUrl || '-'}</span>
                      {user.openChatUrl && <button className="admin-inline-btn" type="button" onClick={() => copyText(user.openChatUrl, '오픈채팅 링크')}>복사</button>}
                    </td>
                    <td>{user.postCount}글 / {user.chatCount}채팅 / {user.matchCount}매칭</td>
                    <td>{user.createdAt}</td>
                    <td>
                      <div className="admin-user-actions">
                        {communityUserApprovalStatus(user) !== 'approved' && (
                          <button className="admin-inline-btn" type="button" disabled={loading} onClick={() => updateCommunityUser(user.id, { instagramVerificationStatus: 'approved' })}>승인</button>
                        )}
                        {communityUserApprovalStatus(user) !== 'pending' && (
                          <button className="admin-inline-btn" type="button" disabled={loading} onClick={() => updateCommunityUser(user.id, { instagramVerificationStatus: 'pending' })}>대기</button>
                        )}
                        {communityUserApprovalStatus(user) !== 'rejected' && (
                          <button className="admin-danger-btn" type="button" disabled={loading} onClick={() => updateCommunityUser(user.id, { instagramVerificationStatus: 'rejected' })}>승인 거부</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!visibleCommunityUsers.length && <div className="admin-empty">해당 상태의 커뮤니티 유저가 없습니다.</div>}
          </div>
        </section>
      )}

      {activeTab === 'posts' && (
      <section className="admin-posts">
        <div className="admin-section-title">
          <h2>커뮤니티 글</h2>
          <span>{visiblePosts.length}건</span>
        </div>
        <div className="admin-subtabs" aria-label="커뮤니티 글 필터">
          {postFilters.map(([id, label]) => (
            <button key={id} type="button" data-on={postFilter === id || undefined} onClick={() => setPostFilter(id)}>
              {label}<span>{postFilterCounts[id] || 0}</span>
            </button>
          ))}
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table admin-post-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>작성자</th>
                <th>제목</th>
                <th>내용</th>
                <th>작성</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {visiblePosts.map((post) => (
                <tr key={post.id}>
                  <td><b>{post.id}</b></td>
                  <td><AdminAuthorCell authorId={post.authorId} author={post.author} /></td>
                  <td>{post.title}</td>
                  <td><span>{post.body}</span></td>
                  <td>{post.createdAt}</td>
                  <td>
                    {post.isDeleted
                      ? <button className="admin-inline-btn" disabled={loading} onClick={() => restoreAdminPost(post.id)}>복구</button>
                      : <button className="admin-danger-btn" disabled={loading} onClick={() => deleteAdminPost(post.id)}>삭제</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!visiblePosts.length && <div className="admin-empty">커뮤니티 글이 없습니다.</div>}
        </div>
      </section>
      )}

      {activeTab === 'chats' && (
        <section className="admin-posts">
          <div className="admin-section-title">
            <h2>채팅 관리</h2>
            <span>{visibleGroupMessages.length}건</span>
          </div>
          <div className="admin-subtabs" aria-label="채팅 메시지 필터">
            {chatFilters.map(([id, label]) => (
              <button key={id} type="button" data-on={chatFilter === id || undefined} onClick={() => setChatFilter(id)}>
                {label}<span>{chatFilterCounts[id] || 0}</span>
              </button>
            ))}
          </div>
          <div className="admin-chat-grid">
            <div className="admin-table-wrap">
              <table className="admin-table admin-chat-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>작성자</th>
                    <th>내용</th>
                    <th>작성</th>
                    <th>관리</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleGroupMessages.map((message) => (
                    <tr key={message.id}>
                      <td><b>{message.id}</b><span>실시간</span></td>
                      <td><AdminAuthorCell authorId={message.authorId} author={message.author} /></td>
                      <td><span>{message.body}</span></td>
                      <td>{message.createdAt}</td>
                      <td>
                        {message.isDeleted
                          ? <button className="admin-inline-btn" disabled={loading} onClick={() => restoreAdminChatMessage('group', message.id)}>복구</button>
                          : <button className="admin-danger-btn" disabled={loading} onClick={() => deleteAdminChatMessage('group', message.id)}>삭제</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!visibleGroupMessages.length && <div className="admin-empty">실시간 채팅 메시지가 없습니다.</div>}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default AdminScreen;
