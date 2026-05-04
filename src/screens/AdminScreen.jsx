import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import './AdminScreen.css';

const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || 'IMH4885';

const STATUS_OPTIONS = [
  { value: 'pending', label: '매칭전' },
  { value: 'matching', label: '매칭중' },
  { value: 'completed', label: '매칭완료' },
];

const VIEW_OPTIONS = [
  { value: 'requests', label: '신청 목록' },
  { value: 'results', label: '추천 결과' },
  { value: 'community', label: '커뮤니티' },
];

const statusLabel = (status) =>
  STATUS_OPTIONS.find((option) => option.value === status)?.label || '매칭전';

const overlapScore = (left = [], right = []) =>
  left.filter((item) => right.includes(item)).length;

const buildSuggestedGroups = (matches) =>
  matches.map((match) => {
    const requestedSize = Number.parseInt(match.groupSize, 10);
    const candidates = matches
      .filter((candidate) => candidate.id !== match.id)
      .map((candidate) => {
        let score = 0;
        if (candidate.language === match.language) score += 3;
        if (candidate.preference === match.preference) score += 2;
        if (candidate.college === match.college) score += 2;
        if (candidate.gender === match.gender) score += 1;
        score += overlapScore(candidate.timeSlots, match.timeSlots) * 2;
        return { ...candidate, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.max(1, Number.isNaN(requestedSize) ? 2 : requestedSize - 1));

    return {
      id: match.id,
      owner: match,
      candidates,
    };
  });

const toContactLabel = (match) =>
  match.contactType === 'kakao' ? '카카오 오픈채팅' : '인스타그램';

const buildPendingMessage = (match) =>
  [
    `안녕하세요 ${match.id}님!`,
    '입력해주신 정보에 따라 매칭이 진행될 예정입니다.',
    `커뮤니티를 이용하고 현재 매칭현황을 확인할 수 있는 매칭 코드는 ${match.id}와 같습니다!`,
    '감사합니다.',
  ].join(' ');

const buildCompletedMessage = (match, candidates) => {
  const contactSummary =
    candidates.length > 0
      ? candidates.map((candidate) => `${toContactLabel(candidate)} ${candidate.contact}`).join(' / ')
      : '아직 연결 가능한 상대 그룹이 확정되지 않았습니다.';

  return [
    `안녕하세요 ${match.id}님!`,
    '입력해주신 정보에 따라 매칭이 진행되었습니다!',
    `상대 그룹의 연락처는 다음과 같습니다. ${contactSummary}`,
    '좋은 인연이 될 수 있도록 응원합니다!',
  ].join(' ');
};

function AdminScreen() {
  const [password, setPassword] = useState('');
  const [authorized, setAuthorized] = useState(() => sessionStorage.getItem('wf_admin_auth') === 'granted');
  const [view, setView] = useState('requests');
  const [openRequestIds, setOpenRequestIds] = useState([]);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState([]);
  const [posts, setPosts] = useState([]);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');

  const suggestedGroups = useMemo(() => buildSuggestedGroups(matches), [matches]);
  const completedCount = matches.filter((match) => match.status === 'completed').length;

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [nextMatches, nextPosts] = await Promise.all([api.getAdminMatches(), api.getPosts()]);
      setMatches(nextMatches);
      setPosts(nextPosts);
      setError('');
    } catch (err) {
      setError(err.message || '관리자 데이터를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authorized) return;
    loadAdminData();
  }, [authorized]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 1800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleLogin = (event) => {
    event.preventDefault();
    if (password !== ADMIN_PASSWORD) {
      setError('비밀번호가 일치하지 않습니다.');
      return;
    }

    sessionStorage.setItem('wf_admin_auth', 'granted');
    setAuthorized(true);
    setError('');
    setPassword('');
  };

  const updateMatchStatus = async (matchId, status) => {
    await api.updateAdminMatch(matchId, { status });
    setMatches((prev) => prev.map((item) => (item.id === matchId ? { ...item, status } : item)));
    setToast('매칭 상태를 변경했습니다.');
  };

  const toggleRequestCard = (matchId) => {
    setOpenRequestIds((prev) =>
      prev.includes(matchId) ? prev.filter((id) => id !== matchId) : [...prev, matchId],
    );
  };

  const copyText = async (text, successMessage) => {
    await navigator.clipboard.writeText(text);
    setToast(successMessage);
  };

  const handleDeletePost = async (postId) => {
    await api.deletePost(postId);
    setPosts((prev) => prev.filter((post) => post.id !== postId));
    setToast('게시글을 삭제했습니다.');
  };

  const handleCreateNotice = async (event) => {
    event.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim()) {
      setError('공지 제목과 내용을 모두 입력해주세요.');
      return;
    }

    const created = await api.createPost({
      category: '공지',
      title: noticeTitle.trim(),
      body: noticeBody.trim(),
      authorId: 'ADMIN',
    });
    setPosts((prev) => [created, ...prev]);
    setNoticeTitle('');
    setNoticeBody('');
    setError('');
    setToast('공지를 등록했습니다.');
  };

  if (!authorized) {
    return (
      <div className="admin-shell">
        <div className="admin-phone admin-phone--login">
          <div className="admin-screen">
            <div className="admin-login-wrap">
              <div className="admin-login-badge">with Festival Admin</div>
              <h1>관리자 페이지</h1>
              <p className="admin-login-copy">
                모바일 운영 화면에 들어가려면
                <br />
                관리자 비밀번호를 입력해주세요.
              </p>
              <form className="admin-login-form" onSubmit={handleLogin}>
                <input
                  className="admin-input"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="비밀번호 입력"
                />
                <button className="admin-primary-btn" type="submit">
                  입장하기
                </button>
              </form>
              {error && <p className="admin-inline-error">{error}</p>}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <div className="admin-phone">
        <div className="admin-screen">
          <header className="admin-topbar">
            <div className="admin-brand-mark">w</div>
            <div className="admin-topbar-copy">
              <p>with Festival</p>
              <strong>운영자 모드</strong>
            </div>
            <button
              className="admin-icon-btn"
              onClick={() => {
                sessionStorage.removeItem('wf_admin_auth');
                setAuthorized(false);
              }}
            >
              나가기
            </button>
          </header>

          <div className="admin-scroll">
            <section className="admin-hero-card">
              <div className="admin-hero-badge">LIVE OPERATION</div>
              <h1> 운영 대시보드</h1>
              <p>신청 접수, 추천 결과, 커뮤니티 관리용</p>
              <div className="admin-stat-row">
                <div className="admin-stat-card">
                  <b>{matches.length}</b>
                  <span>전체 신청</span>
                </div>
                <div className="admin-stat-card">
                  <b>{completedCount}</b>
                  <span>매칭 완료</span>
                </div>
                <div className="admin-stat-card">
                  <b>{posts.length}</b>
                  <span>게시글</span>
                </div>
              </div>
            </section>

            <div className="admin-tabbar">
              {VIEW_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  className="admin-tab"
                  data-on={view === option.value}
                  onClick={() => setView(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {error && <div className="admin-alert">{error}</div>}
            {toast && <div className="admin-toast">{toast}</div>}

            {view === 'requests' && (
              <section className="admin-section">
                <div className="admin-section-head">
                  <div>
                    <p className="admin-kicker">1. 신청 원본</p>
                    <h2>사용자 매칭 입력 정보</h2>
                  </div>
                  <span>{matches.length}건</span>
                </div>

                <div className="admin-list">
                  {matches.map((match) => {
                    const isOpen = openRequestIds.includes(match.id);

                    return (
                      <article className="admin-card" key={match.id}>
                        <div className="admin-card-head">
                          <div>
                            <h3>{match.id}</h3>
                            <p>{match.createdAt || '방금 등록'}</p>
                          </div>
                          <select
                            className="admin-select"
                            value={match.status || 'pending'}
                            onChange={(event) => updateMatchStatus(match.id, event.target.value)}
                          >
                            {STATUS_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="admin-request-summary">
                          <div>
                            <strong>{match.college}</strong>
                            <p>{(match.timeSlots || []).join(', ') || '-'}</p>
                          </div>
                          <button
                            className="admin-secondary-btn admin-toggle-btn"
                            onClick={() => toggleRequestCard(match.id)}
                          >
                            {isOpen ? '접기' : '정보 보기'}
                          </button>
                        </div>

                        {isOpen && (
                          <>
                            <div className="admin-info-grid">
                              <p>출생연도: {match.birthYear}</p>
                              <p>성별: {match.gender}</p>
                              <p>학번: {match.studentNo}</p>
                              <p>단과대: {match.college}</p>
                              <p>MBTI: {match.mbti || '-'}</p>
                              <p>시간대: {(match.timeSlots || []).join(', ') || '-'}</p>
                              <p>희망 인원: {match.groupSize}</p>
                              <p>언어: {match.language}</p>
                              <p>국적: {match.nationality}</p>
                              <p>선호: {match.preference}</p>
                            </div>

                            <div className="admin-contact-box">
                              <div>
                                <strong>{toContactLabel(match)}</strong>
                                <p>{match.contact}</p>
                              </div>
                              <button
                                className="admin-secondary-btn"
                                onClick={() => copyText(match.contact, '연락처를 복사했습니다.')}
                              >
                                복사
                              </button>
                            </div>

                            <div className="admin-message-box">
                              <p>안내 메시지 예시</p>
                              <textarea readOnly value={buildPendingMessage(match)} />
                              <button
                                className="admin-secondary-btn"
                                onClick={() => copyText(buildPendingMessage(match), '안내 메시지를 복사했습니다.')}
                              >
                                메시지 복사
                              </button>
                            </div>
                          </>
                        )}
                      </article>
                    );
                  })}

                  {!loading && matches.length === 0 && (
                    <div className="admin-empty">등록된 매칭 정보가 없습니다.</div>
                  )}
                </div>
              </section>
            )}

            {view === 'results' && (
              <section className="admin-section">
                <div className="admin-section-head">
                  <div>
                    <p className="admin-kicker">2. 추천 결과</p>
                    <h2>LLM 매칭 결과 보기</h2>
                  </div>
                  <span>{suggestedGroups.length}건</span>
                </div>

                <div className="admin-list">
                  {suggestedGroups.map(({ id, owner, candidates }) => (
                    <article className="admin-card" key={id}>
                      <div className="admin-card-head">
                        <div>
                          <h3>{owner.id}</h3>
                          <p>{statusLabel(owner.status)} 상태</p>
                        </div>
                        <select
                          className="admin-select"
                          value={owner.status || 'pending'}
                          onChange={(event) => updateMatchStatus(owner.id, event.target.value)}
                        >
                          {STATUS_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="admin-result-list">
                        {candidates.length > 0 ? (
                          candidates.map((candidate) => (
                            <div className="admin-result-item" key={candidate.id}>
                              <strong>{candidate.id}</strong>
                              <p>{candidate.college}</p>
                              <p>{(candidate.timeSlots || []).join(', ') || '-'}</p>
                              <p>
                                {toContactLabel(candidate)}: {candidate.contact}
                              </p>
                            </div>
                          ))
                        ) : (
                          <div className="admin-empty compact">추천 가능한 상대가 아직 부족합니다.</div>
                        )}
                      </div>

                      <div className="admin-message-box">
                        <p>매칭 완료 메시지 예시</p>
                        <textarea readOnly value={buildCompletedMessage(owner, candidates)} />
                        <div className="admin-action-row">
                          <button
                            className="admin-secondary-btn"
                            onClick={() =>
                              copyText(
                                candidates.map((candidate) => `${candidate.id} / ${candidate.contact}`).join('\n') || '추천 상대 없음',
                                '추천 연락처를 복사했습니다.',
                              )
                            }
                          >
                            연락처 복사
                          </button>
                          <button
                            className="admin-secondary-btn"
                            onClick={() =>
                              copyText(buildCompletedMessage(owner, candidates), '매칭 완료 메시지를 복사했습니다.')
                            }
                          >
                            메시지 복사
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {view === 'community' && (
              <section className="admin-section">
                <div className="admin-section-head">
                  <div>
                    <p className="admin-kicker">3. 커뮤니티 관리</p>
                    <h2>공지 등록과 게시글 삭제</h2>
                  </div>
                  <span>{posts.length}개</span>
                </div>

                <form className="admin-notice-form" onSubmit={handleCreateNotice}>
                  <h3>공지 등록</h3>
                  <input
                    className="admin-input"
                    value={noticeTitle}
                    onChange={(event) => setNoticeTitle(event.target.value)}
                    placeholder="공지 제목"
                  />
                  <textarea
                    className="admin-textarea"
                    value={noticeBody}
                    onChange={(event) => setNoticeBody(event.target.value)}
                    placeholder="공지 내용을 입력해주세요."
                  />
                  <button className="admin-primary-btn" type="submit">
                    공지 등록
                  </button>
                </form>

                <div className="admin-post-list">
                  {posts.map((post) => (
                    <article className="admin-post-card" key={post.id}>
                      <div className="admin-post-head">
                        <div>
                          <span>{post.category}</span>
                          <h3>{post.title}</h3>
                        </div>
                        <button className="admin-danger-btn" onClick={() => handleDeletePost(post.id)}>
                          삭제
                        </button>
                      </div>
                      <p>{post.body}</p>
                      <small>{post.createdAt}</small>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="admin-bottom-bar">
            <button className="admin-secondary-btn" onClick={() => loadAdminData()}>
              새로고침
            </button>
            <button className="admin-primary-btn" onClick={() => copyText(window.location.href, '관리자 주소를 복사했습니다.')}>
              주소 복사
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminScreen;
