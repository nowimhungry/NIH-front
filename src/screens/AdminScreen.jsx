import { useEffect, useState } from 'react';
import { api } from '../services/api';
import './AdminScreen.css';

const buildMatchedTeams = (matches) => {
  const activeMatches = matches.filter((match) => match.status !== 'completed');
  const byId = new Map(activeMatches.map((match) => [match.id, match]));
  const graph = new Map(activeMatches.map((match) => [match.id, new Set()]));

  activeMatches.forEach((match) => {
    if (match.llm?.status !== 'completed') return;

    (match.llm?.recommendedIds || []).forEach((id) => {
      if (!byId.has(id)) return;
      graph.get(match.id).add(id);
      graph.get(id).add(match.id);
    });
  });

  const visited = new Set();
  const teams = [];

  activeMatches.forEach((match) => {
    if (visited.has(match.id)) return;

    const stack = [match.id];
    const memberIds = [];
    visited.add(match.id);

    while (stack.length) {
      const id = stack.pop();
      memberIds.push(id);
      graph.get(id).forEach((nextId) => {
        if (visited.has(nextId)) return;
        visited.add(nextId);
        stack.push(nextId);
      });
    }

    if (memberIds.length > 1) teams.push(memberIds.map((id) => byId.get(id)));
  });

  return teams;
};

const instagramHandle = (match) => {
  if (match.contactType !== 'instagram' || !match.contact) return '';
  return match.contact.startsWith('@') ? match.contact : `@${match.contact}`;
};

const buildGuideMessage = (team, target) => {
  const handles = team.map(instagramHandle).filter(Boolean).join(', ');
  const names = team.map((member) => member.id).join(', ');
  const date = target.eventDate || team.find((member) => member.eventDate)?.eventDate || '축제 당일';
  const slots = target.timeSlots?.length ? target.timeSlots.join(', ') : '선택한 시간대';

  return `[with Festival 매칭 안내]
${target.id}님, 축제 동행 매칭이 완료되었습니다.

매칭 팀: ${names}
인스타그램: ${handles || '관리자 확인 필요'}
일정: ${date} / ${slots}

서로 DM으로 간단히 인사한 뒤 만날 장소와 시간을 확정해주세요.
개인정보와 연락처는 매칭 안내 목적으로만 사용됩니다.`;
};

const compact = (value) => value || '-';
const AdminDetails = ({ rows }) => (
  <div className="admin-detail-list">
    {rows.map(([label, value]) => (
      <p key={label}><b>{label}</b><span>{compact(value)}</span></p>
    ))}
  </div>
);

function AdminScreen({ setToast, t, toggleLocale }) {
  const [token, setToken] = useState(() => api.getAdminToken());
  const [login, setLogin] = useState({ username: 'admin', password: '' });
  const [matches, setMatches] = useState([]);
  const [posts, setPosts] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedTeamKeys, setSelectedTeamKeys] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const statusLabels = {
    pending: t('submittedStatus'),
    matching: t('matchingNow'),
    completed: t('completedStatus'),
  };

  const loadMatches = async () => {
    if (!api.getAdminToken()) return;
    setLoading(true);
    setError('');
    try {
      setMatches(await api.getAdminMatches());
    } catch (err) {
      setError(err.message || '관리자 데이터를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const loadPosts = async () => {
    try {
      setPosts(await api.getPosts());
    } catch {
      setPosts([]);
    }
  };

  useEffect(() => {
    loadMatches();
    loadPosts();
  }, [token]);

  const submitLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.adminLogin(login);
      setToken(api.getAdminToken());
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
    setSelectedIds([]);
    setSelectedTeamKeys([]);
  };

  const deleteAdminPost = async (postId) => {
    setLoading(true);
    setError('');
    try {
      await api.deleteAdminPost(postId);
      setPosts((prev) => prev.filter((post) => post.id !== postId));
      setToast('커뮤니티 글을 삭제했습니다.');
    } catch (err) {
      setError(err.message || '커뮤니티 글 삭제 실패');
    } finally {
      setLoading(false);
    }
  };

  const matchedTeams = buildMatchedTeams(matches);
  const selectableMatches = matches.filter((match) => match.status !== 'completed');
  const allSelectableSelected = selectableMatches.length > 0
    && selectableMatches.every((match) => selectedIds.includes(match.id));

  const toggleSelected = (matchId) => {
    setSelectedIds((prev) => (
      prev.includes(matchId) ? prev.filter((id) => id !== matchId) : [...prev, matchId]
    ));
  };

  const toggleAllSelected = () => {
    if (allSelectableSelected) {
      setSelectedIds([]);
      return;
    }
    setSelectedIds(selectableMatches.map((match) => match.id));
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

  const completeSelectedTeams = async () => {
    const ids = selectedTeamMemberIds();
    if (!ids.length) return;

    setLoading(true);
    setError('');
    try {
      const updatedMatches = await Promise.all(ids.map((id) => api.updateAdminMatch(id, { status: 'completed' })));
      setMatches((prev) => prev.map((match) => updatedMatches.find((updated) => updated.id === match.id) || match));
      setSelectedTeamKeys([]);
      setToast(`${ids.length}명을 매칭 완료로 변경했습니다.`);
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
          <button onClick={loadMatches} disabled={loading}>{t('refresh')}</button>
          <button onClick={logout}>{t('logout')}</button>
        </div>
      </header>

      {error && <div className="admin-error">{error}</div>}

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
                      <span>{member.eventDate || '-'} · {member.timeSlots?.join(', ') || '-'} · 우리 {member.groupSize} / 선호 {member.targetGroupSize || '-'}</span>
                      <em>{member.teamIntro || member.targetMessage || '소개/메시지 없음'}</em>
                      <div className="admin-copy-row">
                        <button onClick={() => copyText(instagramHandle(member), '인스타그램 ID')} disabled={!instagramHandle(member)}>인스타 복사</button>
                        <button onClick={() => copyText(buildGuideMessage(team, member), '안내 메시지')}>메시지 복사</button>
                      </div>
                    </div>
                  ))}
                </div>
                <button className="admin-team-copy" onClick={() => copyText(team.map(instagramHandle).filter(Boolean).join('\n'), '팀 인스타그램 목록')}>
                  팀 인스타 전체 복사
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="admin-team-empty">신청자를 체크한 뒤 LLM 매칭을 실행하면 추천 팀이 여기에 표시됩니다.</div>
        )}
      </section>

      <main className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  checked={allSelectableSelected}
                  onChange={toggleAllSelected}
                  aria-label="전체 선택"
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
            {matches.map((match) => (
              <tr key={match.id} data-status={match.status}>
                <td>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(match.id)}
                    disabled={match.status === 'completed'}
                    onChange={() => toggleSelected(match.id)}
                    aria-label={`${match.id} 선택`}
                  />
                </td>
                <td><b>{match.id}</b><span>{match.createdAt}</span></td>
                <td>
                  <select value={match.status} onChange={(e) => updateStatus(match.id, e.target.value)}>
                    {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </td>
                <td>
                  <AdminDetails rows={[
                    [t('ownGroupSize'), match.groupSize],
                    [t('birthYear'), match.birthYear],
                    [t('gender'), match.gender],
                    [t('studentNo'), match.studentNo],
                    [t('college'), match.college],
                    [t('mbti'), match.mbti],
                    [Number(match.groupSizeMin) === 1 ? t('selfIntroLabel') : t('teamIntroLabel'), match.teamIntro],
                  ]} />
                </td>
                <td>
                  <AdminDetails rows={[
                    [t('eventDate'), match.eventDate],
                    [t('timeSlots'), match.timeSlots?.join(', ')],
                  ]} />
                </td>
                <td>
                  <AdminDetails rows={[
                    [t('desiredGender'), match.desiredGender],
                    [t('targetGroupSizeRange'), match.targetGroupSize],
                    [t('language'), match.language],
                    [t('targetNationality'), match.nationality],
                    [t('targetMessageLabel'), match.targetMessage],
                  ]} />
                </td>
                <td>
                  {match.contactType}
                  <span>{match.contact}</span>
                  {match.contactType === 'instagram' && (
                    <button className="admin-inline-btn" onClick={() => copyText(instagramHandle(match), '인스타그램 ID')}>
                      복사
                    </button>
                  )}
                </td>
                <td>
                  <strong data-llm={match.llm?.status || 'pending'}>{match.llm?.status || 'pending'}</strong>
                  <span>{match.llm?.notice || '아직 실행 전'}</span>
                  {match.llm?.recommendation && <details><summary>상세</summary><pre>{match.llm.recommendation}</pre></details>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!matches.length && !loading && <div className="admin-empty">신청 내역이 없습니다.</div>}
      </main>

      <section className="admin-posts">
        <div className="admin-section-title">
          <h2>커뮤니티 글</h2>
          <span>{posts.length}건</span>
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
              {posts.map((post) => (
                <tr key={post.id}>
                  <td><b>{post.id}</b></td>
                  <td>{post.authorId}</td>
                  <td>{post.title}</td>
                  <td><span>{post.body}</span></td>
                  <td>{post.createdAt}</td>
                  <td><button className="admin-danger-btn" disabled={loading} onClick={() => deleteAdminPost(post.id)}>삭제</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!posts.length && <div className="admin-empty">커뮤니티 글이 없습니다.</div>}
        </div>
      </section>
    </div>
  );
}

export default AdminScreen;
