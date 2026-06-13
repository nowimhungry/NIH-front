import { useEffect, useRef, useState } from 'react';
import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import './CommunityScreen.css';

function CommunityScreen({
  posts,
  go,
  communityAuthorId,
  registerCommunityUser,
  findCommunityUserByInstagram,
  groupMessages,
  loadGroupMessages,
  sendGroupMessage,
  loading,
  moderationLoading,
  matchingClosed,
  showMatchingClosedModal,
  t,
}) {
  const [activeView, setActiveView] = useState('board');
  const [draft, setDraft] = useState('');
  const [instagram, setInstagram] = useState('');
  const [openChatUrl, setOpenChatUrl] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joinNotice, setJoinNotice] = useState('');
  const [instagramApproved, setInstagramApproved] = useState(false);
  const [checkingInstagram, setCheckingInstagram] = useState(false);
  const [chatAuthOpen, setChatAuthOpen] = useState(false);
  const [authTarget, setAuthTarget] = useState('chat');
  const chatListRef = useRef(null);
  const hasChatAuth = communityAuthorId !== 'ANON';

  const sortedPosts = [...posts]
    .sort((a, b) => {
      if (a.category === '공지' && b.category !== '공지') return -1;
      if (a.category !== '공지' && b.category === '공지') return 1;
      return 0;
    })
    .filter((post) => {
      if (activeTab === '전체') return true;
      return post.category === activeTab;
    });

  const handleWrite = () => {
    if (!hasChatAuth) {
      setAuthTarget('write');
      setChatAuthOpen(true);
      return;
    }
    go('write');
  };

  const sendChat = async () => {
    const body = draft.trim();
    if (!body || !hasChatAuth) return;
    await sendGroupMessage(body);
    setDraft('');
  };

  const joinChat = async () => {
    const value = instagram.trim().replace(/^@+/, '').toLowerCase();
    const chatUrl = openChatUrl.trim();
    if (!canJoinChat) return;
    const user = await registerCommunityUser({ contactType: 'instagram', instagram: value, openChatUrl: chatUrl });
    if (user?.usable === false || user?.pendingApproval) {
      setJoinError(user.message || '아직 인증이 완료되지 않은 아이디입니다.\n오픈채팅방 링크를 입력해주세요.');
      setJoinNotice('');
      return;
    }
    if (user) {
      setInstagram('');
      setOpenChatUrl('');
      setJoinError('');
      setJoinNotice('');
      setInstagramApproved(false);
      setChatAuthOpen(false);
      if (authTarget === 'write') go('write');
    }
  };
  const checkInstagramApproval = async () => {
    if (!normalizedInstagram) {
      setJoinError(t('instagramIdRequired'));
      setJoinNotice('');
      return;
    }
    if (!isInstagramValid) {
      setJoinError('영문, 숫자, 밑줄(_), 점(.)만 입력할 수 있습니다.');
      setJoinNotice('');
      return;
    }
    setCheckingInstagram(true);
    try {
      const user = await findCommunityUserByInstagram(normalizedInstagram);
      if (user?.isInstagramVerified && !user?.isSuspended) {
        setJoinError('');
        setInstagramApproved(true);
        setJoinNotice('승인된 인스타그램 ID입니다. 확인 및 발급을 눌러 유저번호를 불러오세요.');
        return;
      }
      setJoinNotice('');
      setInstagramApproved(false);
      setJoinError('아직 인증이 완료되지 않은 아이디입니다.\n오픈채팅방 링크를 입력해주세요.');
    } finally {
      setCheckingInstagram(false);
    }
  };
  const normalizedInstagram = instagram.trim().replace(/^@+/, '').toLowerCase();
  const isInstagramValid = /^[a-z0-9._]{1,30}$/i.test(normalizedInstagram)
    && !normalizedInstagram.startsWith('.')
    && !normalizedInstagram.endsWith('.')
    && !normalizedInstagram.includes('..');
  const isOpenChatFormatValid = (() => {
    try {
      const url = new URL(openChatUrl.trim());
      return url.protocol === 'https:' && url.hostname === 'open.kakao.com' && url.pathname.startsWith('/o/');
    } catch {
      return false;
    }
  })();
  const canJoinChat = Boolean(normalizedInstagram && isInstagramValid && (instagramApproved || isOpenChatFormatValid));
  const isInstagramAuthError = joinError.includes('인증이 완료되지 않은 아이디') || joinError.includes('승인 거부');

  useEffect(() => {
    loadGroupMessages();
  }, []);

  useEffect(() => {
    if (activeView === 'live' && !hasChatAuth) {
      setAuthTarget('chat');
      setChatAuthOpen(true);
    }
  }, [activeView, hasChatAuth]);

  useEffect(() => {
    if (activeView !== 'live' || !chatListRef.current) return;
    chatListRef.current.scrollTop = chatListRef.current.scrollHeight;
  }, [activeView, groupMessages.length, moderationLoading]);

  return (
    <>
      <TopBar
        title={t('communityTitle')}
        right={(
          <div className="community-header-actions">
            <button className="icon-only" type="button" onClick={handleWrite} aria-label={t('write')}>＋</button>
          </div>
        )}
      />
      <div className={`wf-scroll community${activeView === 'live' ? ' community--live' : ''}`}>
        <div className="tabs community-mode-tabs">
          {[
            ['board', t('board')],
            ['live', t('liveChat')],
          ].map(([id, label]) => (
            <button key={id} data-on={activeView === id || undefined} onClick={() => setActiveView(id)}>
              {id === 'live' && <em>chat</em>}
              {label}
            </button>
          ))}
        </div>
        {activeView === 'board' ? (
          <>
            <section className="community-hero community-hero--compact">
              <h1>{t('communityHero')}</h1>
              <button onClick={handleWrite}>{t('write')}</button>
            </section>
            {sortedPosts.map((post) => (
              <article className="post" key={post.id}>
                <p>{post.body}</p>
                <small>{post.authorId} · {post.createdAt}</small>
              </article>
            ))}
          </>
        ) : (
          <section className="live-chat-panel">
            <h1>{t('groupChatTitle')}</h1>
            <div className="live-chat-list" ref={chatListRef}>
              {groupMessages.length ? groupMessages.map((message) => (
                <article className="live-chat-bubble" key={message.id} data-mine={message.authorId !== 'ANON' && message.authorId === communityAuthorId || undefined}>
                  <p>{message.body}</p>
                  <small>{message.authorId} · {message.createdAt}</small>
                </article>
              )) : <p className="live-chat-empty">{t('groupChatEmpty')}</p>}
            </div>
            {hasChatAuth ? (
              <div className="live-chat-form">
                <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t('chatPlaceholder')} onKeyDown={(e) => { if (e.key === 'Enter') sendChat(); }} />
                <button disabled={!draft.trim() || loading} onClick={sendChat}>{t('send')}</button>
              </div>
            ) : (
              <div className="live-chat-auth">
                <p>{t('chatLoginRequired')}</p>
                <button type="button" onClick={() => { setAuthTarget('chat'); setChatAuthOpen(true); }}>{t('communityJoin')}</button>
              </div>
            )}
          </section>
        )}
      </div>
      <BottomNav active="community" go={go} matchingClosed={matchingClosed} showMatchingClosedModal={showMatchingClosedModal} t={t} />
      {chatAuthOpen && !hasChatAuth && (
        <div className="write-gate-overlay">
          <div className="write-gate">
            <button className="write-gate-close" type="button" aria-label="닫기" onClick={() => setChatAuthOpen(false)}>×</button>
            <h2 className="write-gate-title">{authTarget === 'write' ? t('writeAuthTitle') : t('chatAuthTitle')}</h2>
            <p className="write-gate-desc">{authTarget === 'write' ? t('writeAuthDesc') : t('chatAuthDesc')}</p>
            <label className="community-join-field">
              <span>{t('instagramId')}</span>
              <div className="input-with-action">
                <input value={instagram} onChange={(e) => { setInstagram(e.target.value); setJoinError(''); setJoinNotice(''); setInstagramApproved(false); }} placeholder={t('instagramPlaceholder')} autoFocus />
                <button type="button" disabled={!normalizedInstagram || loading || checkingInstagram} onClick={checkInstagramApproval}>{checkingInstagram ? '확인 중' : '확인'}</button>
              </div>
            </label>
            {normalizedInstagram && !isInstagramValid && <p className="write-gate-error">영문, 숫자, 밑줄(_), 점(.)만 입력할 수 있습니다.</p>}
            {isInstagramAuthError && <p className="write-gate-error">{joinError}</p>}
            <label className="community-join-field">
              <span>오픈채팅방 링크</span>
              <input value={openChatUrl} onChange={(e) => { setOpenChatUrl(e.target.value); setJoinError(''); setJoinNotice(''); }} placeholder="https://open.kakao.com/o/..." onKeyDown={(e) => { if (e.key === 'Enter' && canJoinChat) joinChat(); }} />
            </label>
            <p className="write-gate-note">보조연락처인 오픈채팅 링크를 꼭 넣어주세요.</p>
            {openChatUrl.trim() && !isOpenChatFormatValid && !instagramApproved && <p className="write-gate-error">올바른 오픈채팅 링크를 입력해주세요.</p>}
            {joinNotice && <p className="write-gate-success">{joinNotice}</p>}
            {joinError && !isInstagramAuthError && <p className="write-gate-error">{joinError}</p>}
            <div className="write-gate-btns">
              <button
                className="wf-btn"
                type="button"
                data-verified={canJoinChat || undefined}
                disabled={loading || !canJoinChat}
                onClick={joinChat}
              >
                {loading ? '확인 및 발급 중...' : t('communityJoin')}
              </button>
            </div>
          </div>
        </div>
      )}
      {moderationLoading && (
        <div className="llm-check-modal">
          <div>
            <span />
            <p>{t('llmCheckingChat')}</p>
          </div>
        </div>
      )}
    </>
  );
}

export default CommunityScreen;
