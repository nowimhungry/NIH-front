import { useState } from 'react';
import TopBar from '../components/TopBar';
import Field from '../components/Field';
import './WriteScreen.css';

function WriteScreen({
  submitPost,
  loading,
  moderationLoading,
  go,
  t,
  communityAuthorId,
  registerCommunityUser,
  findCommunityUserByInstagram,
  saveMatchId,
}) {
  const [post, setPost] = useState({ category: '게시판', body: '' });
  const [matchIdInput, setMatchIdInput] = useState('');
  const [instagram, setInstagram] = useState('');
  const [openChatUrl, setOpenChatUrl] = useState('');
  const [inputError, setInputError] = useState('');
  const [inputNotice, setInputNotice] = useState('');
  const [instagramApproved, setInstagramApproved] = useState(false);
  const [checkingInstagram, setCheckingInstagram] = useState(false);
  const hasAuthorId = communityAuthorId !== 'ANON';

  const useMatchId = () => {
    const trimmed = matchIdInput.trim().toUpperCase();
    if (!trimmed) {
      setInputError(t('idRequired'));
      return;
    }
    if (!/^WF-\d{6}$/.test(trimmed)) {
      setInputError(t('idInvalid'));
      return;
    }
    saveMatchId(trimmed);
    setMatchIdInput('');
    setInputError('');
  };

  const createCommunityId = async () => {
    const value = instagram.trim().replace(/^@+/, '').toLowerCase();
    const chatUrl = openChatUrl.trim();
    const instagramValid = /^[a-z0-9._]{1,30}$/i.test(value) && !value.startsWith('.') && !value.endsWith('.') && !value.includes('..');
    if (!value) {
      setInputError(t('instagramIdRequired'));
      return;
    }
    if (!instagramValid) {
      setInputError('영문, 숫자, 밑줄(_), 점(.)만 입력할 수 있습니다.');
      return;
    }
    if (!chatUrl && !instagramApproved) {
      setInputError('오픈채팅 링크를 입력해주세요.');
      return;
    }
    const user = await registerCommunityUser({ contactType: 'instagram', instagram: value, openChatUrl: chatUrl });
    if (user?.usable === false || user?.pendingApproval) {
      setInputError(user.message || '아직 인증이 완료되지 않은 아이디입니다.\n오픈채팅방 링크를 입력해주세요.');
      setInputNotice('');
      return;
    }
    if (user) {
      setInstagram('');
      setOpenChatUrl('');
      setInputError('');
      setInputNotice('');
      setInstagramApproved(false);
    }
  };
  const checkInstagramApproval = async () => {
    const value = normalizedInstagram;
    if (!value) {
      setInputError(t('instagramIdRequired'));
      setInputNotice('');
      return;
    }
    if (!isInstagramValid) {
      setInputError('영문, 숫자, 밑줄(_), 점(.)만 입력할 수 있습니다.');
      setInputNotice('');
      return;
    }
    setCheckingInstagram(true);
    try {
      const user = await findCommunityUserByInstagram(value);
      if (user?.isInstagramVerified && !user?.isSuspended) {
        setInputError('');
        setInstagramApproved(true);
        setInputNotice('승인된 인스타그램 ID입니다. 확인 및 발급을 눌러 유저번호를 불러오세요.');
        return;
      }
      setInputNotice('');
      setInstagramApproved(false);
      setInputError('아직 인증이 완료되지 않은 아이디입니다.\n오픈채팅방 링크를 입력해주세요.');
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
  const canCreateCommunityId = Boolean(normalizedInstagram && isInstagramValid && (instagramApproved || isOpenChatFormatValid));
  const isInstagramAuthError = inputError.includes('인증이 완료되지 않은 아이디') || inputError.includes('승인 거부');

  return (
    <>
      <TopBar title={t('writeTitle')} onBack={() => go('community')} />
      <div className="wf-scroll form">
        {hasAuthorId && <div className="write-author-badge">{t('writingAs')} <b>{communityAuthorId}</b></div>}
        {moderationLoading && <div className="moderation-banner">{t('llmModerating')}</div>}
        <Field label={t('body')}>
          <textarea className="wf-input" maxLength={30} value={post.body} onChange={(e) => setPost((prev) => ({ ...prev, body: e.target.value }))} placeholder={t('bodyPlaceholder')} rows={5} disabled={!hasAuthorId} />
          <p className="write-count">{post.body.length}/30</p>
        </Field>
      </div>
      <div className="wf-cta"><button className="wf-btn" disabled={!hasAuthorId || !post.body.trim() || loading} onClick={() => submitPost(post)}>{moderationLoading ? t('llmModerating') : loading ? t('posting') : t('postSubmit')}</button></div>
      {!hasAuthorId && (
        <div className="write-gate-overlay">
          <div className="write-gate">
            <button className="write-gate-close" type="button" aria-label="닫기" onClick={() => go('community')}>×</button>
            <h2 className="write-gate-title">{t('writeAuthTitle')}</h2>
            <p className="write-gate-desc">{t('writeAuthDesc')}</p>
            <label className="community-join-field">
              <span>{t('matchId')}</span>
              <input
                value={matchIdInput}
                onChange={(e) => { setMatchIdInput(e.target.value); setInputError(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') useMatchId(); }}
                placeholder={t('matchIdPlaceholder')}
              />
            </label>
            <button className="wf-btn wf-btn--ghost write-gate-match-btn" type="button" disabled={!matchIdInput.trim() || loading} onClick={useMatchId}>
              {t('useMatchId')}
            </button>
            <div className="write-auth-divider"><span>{t('or')}</span></div>
            <label className="community-join-field">
              <span>{t('instagramId')}</span>
              <div className="input-with-action">
                <input
                  value={instagram}
                  onChange={(e) => { setInstagram(e.target.value); setInputError(''); setInputNotice(''); setInstagramApproved(false); }}
                  placeholder={t('instagramPlaceholder')}
                />
                <button type="button" disabled={!normalizedInstagram || loading || checkingInstagram} onClick={checkInstagramApproval}>{checkingInstagram ? '확인 중' : '확인'}</button>
              </div>
            </label>
            {normalizedInstagram && !isInstagramValid && <p className="write-gate-error">영문, 숫자, 밑줄(_), 점(.)만 입력할 수 있습니다.</p>}
            {isInstagramAuthError && <p className="write-gate-error">{inputError}</p>}
            <label className="community-join-field">
              <span>오픈채팅방 링크</span>
              <input
                value={openChatUrl}
                onChange={(e) => { setOpenChatUrl(e.target.value); setInputError(''); setInputNotice(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter' && canCreateCommunityId) createCommunityId(); }}
                placeholder="https://open.kakao.com/o/..."
              />
            </label>
            <p className="write-gate-note">보조연락처인 오픈채팅 링크를 꼭 넣어주세요.</p>
            {openChatUrl.trim() && !isOpenChatFormatValid && !instagramApproved && <p className="write-gate-error">올바른 오픈채팅 링크를 입력해주세요.</p>}
            {inputNotice && <p className="write-gate-success">{inputNotice}</p>}
            {inputError && !isInstagramAuthError && <p className="write-gate-error">{inputError}</p>}
            <div className="write-gate-btns">
              <button className="wf-btn" type="button" disabled={loading || !canCreateCommunityId} onClick={createCommunityId}>
                {loading ? '확인 및 발급 중...' : t('communityJoin')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default WriteScreen;
