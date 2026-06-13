import { useMemo, useState } from 'react';
import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import './MyScreen.css';

const statusLabel = {
  pending: '대기',
  excluded: '제외',
  matching: 'AI',
  completed: '매칭완료',
};

function MyScreen({
  myMatchId,
  communityUserId,
  saveMatchId,
  saveCommunityUserId,
  match,
  matchHistory,
  posts,
  chatThreads,
  groupMessages,
  loading,
  loadChatThreads,
  loadGroupMessages,
  openMatchDetail,
  findMatchesByInstagram,
  findCommunityUserByInstagram,
  go,
  startNewMatch,
  matchingClosed,
  showMatchingClosedModal,
  t,
}) {
  const [lookupInstagram, setLookupInstagram] = useState('');
  const [lookupOpenChatUrl, setLookupOpenChatUrl] = useState('');
  const [inputError, setInputError] = useState('');
  const [inputNotice, setInputNotice] = useState('');
  const [instagramApproved, setInstagramApproved] = useState(false);
  const [checkingInstagram, setCheckingInstagram] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [lookupMatches, setLookupMatches] = useState([]);
  const [lookupCommunity, setLookupCommunity] = useState(null);
  const [matchHistoryOpen, setMatchHistoryOpen] = useState(false);
  const [communityHistoryOpen, setCommunityHistoryOpen] = useState(false);

  const normalizeInstagram = (value) => value.trim().replace(/^@+/, '').toLowerCase();
  const displayMatch = match?.id === myMatchId ? match : null;
  const communityAuthorIds = useMemo(() => [myMatchId, communityUserId].filter(Boolean), [myMatchId, communityUserId]);
  const matchHistoryItems = useMemo(() => {
    const items = lookupMatches.length
      ? lookupMatches
      : [
        ...(matchHistory || []),
        displayMatch || (myMatchId ? { id: myMatchId, status: match?.status } : null),
      ];
    const unique = new Map();
    items.filter(Boolean).forEach((item) => unique.set(item.id, item));
    return [...unique.values()];
  }, [displayMatch, lookupMatches, match?.status, matchHistory, myMatchId]);
  const myPosts = useMemo(
    () => (posts || []).filter((post) => communityAuthorIds.includes(post.authorId)),
    [communityAuthorIds, posts],
  );
  const myGroupMessages = useMemo(
    () => (groupMessages || []).filter((message) => communityAuthorIds.includes(message.authorId)),
    [communityAuthorIds, groupMessages],
  );
  const communityHistoryCount = myPosts.length + (chatThreads || []).length + myGroupMessages.length;
  const isValidInstagramId = (value) =>
    /^[a-z0-9._]{1,30}$/i.test(value) && !value.startsWith('.') && !value.endsWith('.') && !value.includes('..');
  const isValidOpenChatUrl = (value) => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && url.hostname === 'open.kakao.com' && url.pathname.startsWith('/o/');
    } catch {
      return false;
    }
  };

  const lookupByInstagram = async () => {
    const instagram = normalizeInstagram(lookupInstagram);
    const openChatUrl = lookupOpenChatUrl.trim();
    if (!instagram) {
      setInputError('인스타그램 ID를 입력해주세요.');
      return;
    }
    if (!isValidInstagramId(instagram)) {
      setInputError('영문, 숫자, 밑줄(_), 점(.)만 입력할 수 있습니다.');
      return;
    }
    if (!openChatUrl && !instagramApproved) {
      setInputError('오픈채팅 링크를 입력해주세요.');
      return;
    }
    if (openChatUrl && !isValidOpenChatUrl(openChatUrl)) {
      setInputError('올바른 오픈채팅 링크를 입력해주세요.');
      return;
    }
    setInputError('');
    setInputNotice('');
    const [matches, community] = await Promise.all([
      findMatchesByInstagram(instagram, openChatUrl),
      findCommunityUserByInstagram(instagram, openChatUrl),
    ]);
    setLookupMatches(matches);
    setLookupCommunity(community);
    setLookupOpen(true);
  };

  const checkInstagramApproval = async () => {
    const instagram = normalizeInstagram(lookupInstagram);
    if (!instagram) {
      setInputError('인스타그램 ID를 입력해주세요.');
      setInputNotice('');
      return;
    }
    if (!isValidInstagramId(instagram)) {
      setInputError('영문, 숫자, 밑줄(_), 점(.)만 입력할 수 있습니다.');
      setInputNotice('');
      return;
    }
    setCheckingInstagram(true);
    try {
      const community = await findCommunityUserByInstagram(instagram);
      if (community?.isInstagramVerified && !community?.isSuspended) {
        setInstagramApproved(true);
        setInputError('');
        setInputNotice('승인된 인스타그램 ID입니다. 번호 확인을 눌러 내역을 불러오세요.');
        return;
      }
      setInstagramApproved(false);
      setInputNotice('');
      setInputError('아직 인증이 완료되지 않은 아이디입니다.\n오픈채팅방 링크를 입력해주세요.');
    } finally {
      setCheckingInstagram(false);
    }
  };

  const chooseMatch = (matchId) => {
    saveMatchId(matchId);
    setLookupOpen(false);
  };

  const chooseCommunity = () => {
    if (!lookupCommunity?.id) return;
    saveCommunityUserId(lookupCommunity.id);
    setLookupOpen(false);
  };

  const toggleMatchHistory = () => {
    setMatchHistoryOpen((current) => !current);
  };

  const toggleCommunityHistory = () => {
    setCommunityHistoryOpen((current) => {
      const next = !current;
      if (next) {
        loadChatThreads?.();
        loadGroupMessages?.();
      }
      return next;
    });
  };
  const normalizedLookupInstagram = normalizeInstagram(lookupInstagram);
  const lookupInstagramValid = !normalizedLookupInstagram || isValidInstagramId(normalizedLookupInstagram);
  const lookupOpenChatValid = lookupOpenChatUrl.trim() && isValidOpenChatUrl(lookupOpenChatUrl.trim());
  const canLookupByInstagram = Boolean(normalizedLookupInstagram && lookupInstagramValid && (instagramApproved || lookupOpenChatValid));
  const isInstagramAuthError = inputError.includes('인증이 완료되지 않은 아이디') || inputError.includes('승인 거부');

  return (
    <>
      <TopBar title={t('myTitle')} />
      <div className="wf-scroll my">
        <section className="my-gate">
          <div className="my-gate-icon">ID</div>
          <h2>인스타그램 ID로 인증하기</h2>
          <p>
            매칭 신청이나 커뮤니티 번호 발급에 사용한 인스타그램 ID로<br />
            나의 매칭내역과 게시글/채팅을 확인할 수 있어요.
          </p>
        </section>

        <section className="my-id-form my-lookup">
          <h2>인스타그램 ID로 번호 찾기</h2>
          <label>
            <span>인스타그램 ID</span>
            <div className="my-input-with-action">
              <input
                className="wf-input"
                value={lookupInstagram}
                onChange={(e) => { setLookupInstagram(e.target.value); setInputError(''); setInputNotice(''); setInstagramApproved(false); }}
                onKeyDown={(e) => e.key === 'Enter' && checkInstagramApproval()}
                placeholder="@ 없이 입력"
              />
              <button type="button" disabled={!normalizedLookupInstagram || checkingInstagram || loading} onClick={checkInstagramApproval}>
                {checkingInstagram ? '확인 중' : '확인'}
              </button>
            </div>
          </label>
          {!lookupInstagramValid && <p className="my-gate-error">영문, 숫자, 밑줄(_), 점(.)만 입력할 수 있습니다.</p>}
          {isInstagramAuthError && <p className="my-gate-error">{inputError}</p>}
          {inputNotice && <p className="my-gate-success">{inputNotice}</p>}
          <label>
            <span>오픈채팅 링크</span>
            <input
              className="wf-input"
              value={lookupOpenChatUrl}
              onChange={(e) => { setLookupOpenChatUrl(e.target.value); setInputError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && lookupByInstagram()}
              placeholder="https://open.kakao.com/o/..."
            />
          </label>
          {lookupOpenChatUrl.trim() && !lookupOpenChatValid && !instagramApproved && <p className="my-gate-error">올바른 오픈채팅 링크를 입력해주세요.</p>}
          <button className="wf-btn" disabled={!canLookupByInstagram || loading} onClick={lookupByInstagram}>
            {loading ? '확인 중...' : '번호 확인'}
          </button>
          {inputError && !isInstagramAuthError && <p className="my-gate-error">{inputError}</p>}
        </section>

        {(myMatchId || communityUserId) && (
          <div className="my-id-grid">
            {myMatchId && (
              <div className="my-id-card">
                <span className="my-id-label">저장된 매칭번호</span>
                <strong className="my-id-value">{myMatchId}</strong>
                {displayMatch && <div className="my-id-status">상태: <b>{statusLabel[displayMatch.status] || displayMatch.status}</b></div>}
                <button type="button" onClick={() => saveMatchId('')}>초기화</button>
              </div>
            )}
            {communityUserId && (
              <div className="my-id-card my-id-card--community">
                <span className="my-id-label">저장된 커뮤니티번호</span>
                <strong className="my-id-value">{communityUserId}</strong>
                <button type="button" onClick={() => saveCommunityUserId('')}>초기화</button>
              </div>
            )}
          </div>
        )}

        <button className="menu-row" data-open={matchHistoryOpen || undefined} onClick={toggleMatchHistory}>
          {t('matchHistory')}<span>{matchHistoryOpen ? '⌃' : '⌄'}</span>
        </button>
        {matchHistoryOpen && (
          <section className="my-record-panel">
            {matchHistoryItems.length ? (
              <div className="my-history-list">
                {matchHistoryItems.map((item) => (
                  <button
                    className="my-history-row my-history-row--button"
                    key={item.id}
                    type="button"
                    onClick={() => openMatchDetail?.(item.id)}
                  >
                    <b>{item.id}</b>
                    <span>{statusLabel[item.status] || item.status || '확인 중'}</span>
                    <small>
                      {item.eventDate || item.summary?.eventDate || '-'} · {(item.summary?.timeSlots || item.timeSlots || []).join(', ') || '-'}
                    </small>
                  </button>
                ))}
              </div>
            ) : (
              <div className="my-empty-result">저장된 매칭내역이 없습니다.</div>
            )}
            <button className={`wf-btn my-new-match-btn${matchingClosed ? ' wf-btn--closed' : ''}`} type="button" onClick={matchingClosed ? showMatchingClosedModal : (startNewMatch || (() => go('intro')))}>
              {matchingClosed ? t('matchingClosedButton') : '새 매칭 신청하기'}
            </button>
          </section>
        )}

        <button className="menu-row" data-open={communityHistoryOpen || undefined} onClick={toggleCommunityHistory}>
          커뮤니티 기록<span>{communityHistoryOpen ? '⌃' : '⌄'}</span>
        </button>
        {communityHistoryOpen && (
          <section className="my-record-panel">
            {communityAuthorIds.length ? (
              <>
                <div className="my-history-summary">
                  <b>{communityHistoryCount}</b>
                  <span>내 커뮤니티 기록</span>
                </div>
                <div className="my-history-list">
                  {myPosts.map((post) => (
                    <article className="my-history-row" key={`post-${post.id}`}>
                      <b>게시글</b>
                      <span>{post.body || post.title}</span>
                      <small>{post.createdAt || ''}</small>
                    </article>
                  ))}
                  {(chatThreads || []).map((thread) => (
                    <article className="my-history-row" key={`thread-${thread.id}`}>
                      <b>댓글방</b>
                      <span>{thread.postTitle || thread.postBody || `게시글 #${thread.postId || thread.id}`}</span>
                      <small>{thread.messageCount ? `${thread.messageCount}개 메시지` : '메시지 기록'}</small>
                    </article>
                  ))}
                  {myGroupMessages.map((message) => (
                    <article className="my-history-row" key={`group-${message.id}`}>
                      <b>단체채팅</b>
                      <span>{message.body}</span>
                      <small>{message.createdAt || ''}</small>
                    </article>
                  ))}
                </div>
                {!communityHistoryCount && <div className="my-empty-result">아직 커뮤니티 기록이 없습니다.</div>}
              </>
            ) : (
              <div className="my-empty-result">커뮤니티 기록을 보려면 먼저 번호를 인증해주세요.</div>
            )}
          </section>
        )}
      </div>
      <BottomNav active="my" go={go} matchingClosed={matchingClosed} showMatchingClosedModal={showMatchingClosedModal} t={t} />

      {lookupOpen && (
        <div className="my-modal">
          <div className="my-modal__panel">
            <h2>확인할 번호 선택</h2>
            <p>@{normalizeInstagram(lookupInstagram)}로 찾은 번호입니다. 사용할 번호를 선택하면 마이페이지에 저장됩니다.</p>
            <div className="my-modal__section">
              <h3>매칭번호</h3>
              {lookupMatches.length ? lookupMatches.map((item) => (
                <button key={item.id} type="button" className="my-select-row" onClick={() => chooseMatch(item.id)}>
                  <b>{item.id}</b>
                  <span>{item.eventDate || item.summary?.eventDate || '-'} · {(item.summary?.timeSlots || item.timeSlots || []).join(', ') || '-'} · {statusLabel[item.status] || item.status}</span>
                </button>
              )) : <div className="my-empty-result">매칭번호가 없습니다.</div>}
            </div>
            <div className="my-modal__section">
              <h3>커뮤니티번호</h3>
              {lookupCommunity?.id ? (
                <button type="button" className="my-select-row my-select-row--community" onClick={chooseCommunity}>
                  <b>{lookupCommunity.id}</b>
                  <span>{lookupCommunity.existing ? '기존 번호' : '새로 발급된 번호'}</span>
                </button>
              ) : <div className="my-empty-result">커뮤니티번호가 없습니다.</div>}
            </div>
            <button type="button" className="wf-btn wf-btn--ghost" onClick={() => setLookupOpen(false)}>닫기</button>
          </div>
        </div>
      )}
    </>
  );
}

export default MyScreen;
