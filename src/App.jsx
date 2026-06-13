import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from './services/api';
import { emptyForm } from './constants/matching';
import { createT, getLocale, setLocaleStorage } from './i18n';
import HomeScreen from './screens/HomeScreen';
import IntroScreen from './screens/IntroScreen';
import FormScreen from './screens/FormScreen';
import CompleteScreen from './screens/CompleteScreen';
import StatusScreen from './screens/StatusScreen';
import CommunityScreen from './screens/CommunityScreen';
import PostDetailScreen from './screens/PostDetailScreen';
import WriteScreen from './screens/WriteScreen';
import MyScreen from './screens/MyScreen';
import MatchDetailScreen from './screens/MatchDetailScreen';
import AdminScreen from './screens/AdminScreen';

const isAdminLocation = () =>
  window.location.pathname.replace(/\/$/, '').endsWith('/admin') || window.location.hash === '#admin';

const COMMUNITY_USER_KEY = 'wf_community_user_id';
const MATCH_ID_KEY = 'wf_match_id';
const MATCH_IDS_KEY = 'wf_match_ids';
const MATCHING_APPLICATION_CLOSED = true;

const isMatchingApplicationClosed = () => MATCHING_APPLICATION_CLOSED;

const readStoredMatchIds = () => {
  const legacyId = localStorage.getItem(MATCH_ID_KEY) || '';
  try {
    const stored = JSON.parse(localStorage.getItem(MATCH_IDS_KEY) || '[]');
    const ids = Array.isArray(stored) ? stored.filter((id) => typeof id === 'string' && id.trim()) : [];
    return [...new Set([...ids, legacyId].filter(Boolean))];
  } catch {
    return legacyId ? [legacyId] : [];
  }
};

const persistMatchIds = (ids) => {
  const uniqueIds = [...new Set(ids.filter(Boolean))];
  localStorage.setItem(MATCH_IDS_KEY, JSON.stringify(uniqueIds));
  if (uniqueIds[0]) localStorage.setItem(MATCH_ID_KEY, uniqueIds[0]);
  else localStorage.removeItem(MATCH_ID_KEY);
};

function App() {
  const [adminRoute, setAdminRoute] = useState(() => isAdminLocation());
  const [route, setRoute] = useState('home');
  const [event, setEvent] = useState(null);
  const [posts, setPosts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [match, setMatch] = useState(null);
  const [matchHistoryIds, setMatchHistoryIds] = useState(() => readStoredMatchIds());
  const [matchHistory, setMatchHistory] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [selectedPost, setSelectedPost] = useState(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [matchingClosedModalOpen, setMatchingClosedModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [moderationLoading, setModerationLoading] = useState(false);
  const [myMatchId, setMyMatchId] = useState(() => readStoredMatchIds()[0] || '');
  const [communityUserId, setCommunityUserId] = useState(() => localStorage.getItem(COMMUNITY_USER_KEY) || '');
  const [postMessages, setPostMessages] = useState([]);
  const [chatThreads, setChatThreads] = useState([]);
  const [groupMessages, setGroupMessages] = useState([]);
  const [locale, setLocale] = useState(() => getLocale());
  const errorTouchStartX = useRef(null);
  const t = useMemo(() => createT(locale), [locale]);

  const toggleLocale = () => {
    setLocale((prev) => {
      const next = prev === 'ko' ? 'en' : 'ko';
      setLocaleStorage(next);
      return next;
    });
  };

  const saveMatchId = (id) => {
    if (!id) {
      persistMatchIds([]);
      setMatchHistoryIds([]);
      setMatchHistory([]);
      setMyMatchId('');
      setMatch(null);
      return;
    }
    setMatchHistoryIds((prev) => {
      const next = [id, ...prev.filter((item) => item !== id)];
      persistMatchIds(next);
      return next;
    });
    setMyMatchId(id);
  };

  const saveMatchIds = (ids, primaryId = '') => {
    const next = [...new Set([primaryId, ...ids].filter(Boolean))];
    persistMatchIds(next);
    setMatchHistoryIds(next);
    if (primaryId) setMyMatchId(primaryId);
  };

  const saveCommunityUserId = (id) => {
    if (id) localStorage.setItem(COMMUNITY_USER_KEY, id);
    else localStorage.removeItem(COMMUNITY_USER_KEY);
    setCommunityUserId(id);
  };

  useEffect(() => {
    const syncAdminRoute = () => setAdminRoute(isAdminLocation());
    window.addEventListener('hashchange', syncAdminRoute);
    window.addEventListener('popstate', syncAdminRoute);
    return () => {
      window.removeEventListener('hashchange', syncAdminRoute);
      window.removeEventListener('popstate', syncAdminRoute);
    };
  }, []);

  useEffect(() => {
    api.getEvent().then(setEvent).catch(() => setError(t('eventLoadFailed')));
    api.getPosts().then(setPosts).catch(() => {});
  }, [t]);

  useEffect(() => {
    if (!myMatchId) {
      setMatch(null);
      return;
    }

    api.getMatch(myMatchId)
      .then(setMatch)
      .catch(() => setError(t('matchLoadFailed')));
  }, [myMatchId, t]);

  useEffect(() => {
    if (!matchHistoryIds.length) {
      setMatchHistory([]);
      return;
    }

    let cancelled = false;
    Promise.all(matchHistoryIds.map((id) => api.getMatch(id).catch(() => null)))
      .then((items) => {
        if (cancelled) return;
        const byId = new Map();
        items.filter(Boolean).forEach((item) => byId.set(item.id, item));
        setMatchHistory(matchHistoryIds.map((id) => byId.get(id) || { id }).filter(Boolean));
      });
    return () => { cancelled = true; };
  }, [matchHistoryIds]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 1800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!error) return undefined;
    const timer = window.setTimeout(() => setError(''), 5000);
    return () => window.clearTimeout(timer);
  }, [error]);

  const dismissError = () => setError('');

  const showMatchingClosedModal = () => {
    setError('');
    setMatchingClosedModalOpen(true);
  };

  const startErrorSwipe = (event) => {
    errorTouchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const endErrorSwipe = (event) => {
    if (errorTouchStartX.current === null) return;
    const endX = event.changedTouches[0]?.clientX ?? errorTouchStartX.current;
    if (Math.abs(endX - errorTouchStartX.current) > 48) dismissError();
    errorTouchStartX.current = null;
  };

  const go = (next) => {
    setError('');
    if (next === 'intro' && isMatchingApplicationClosed(event)) {
      showMatchingClosedModal();
      return;
    }
    setRoute(next);
  };

  const startNewMatch = () => {
    if (isMatchingApplicationClosed(event)) {
      showMatchingClosedModal();
      return;
    }
    setForm(emptyForm);
    setMatch(null);
    setSelectedMatch(null);
    go('intro');
  };

  const startMatchForm = () => {
    if (isMatchingApplicationClosed(event)) {
      showMatchingClosedModal();
      return;
    }
    setForm(emptyForm);
    setMatch(null);
    setSelectedMatch(null);
    go('form');
  };

  const openPost = (post) => {
    setSelectedPost(post);
    setPostMessages([]);
    go('postDetail');
  };

  const communityAuthorId = myMatchId || communityUserId || 'ANON';

  const registerCommunityUser = async (contact) => {
    setLoading(true);
    setError('');
    try {
      const payload = typeof contact === 'string' ? { instagram: contact } : contact;
      const user = await api.createCommunityUser(payload);
      if (user?.usable === false || user?.pendingApproval || !user?.isInstagramVerified) {
        setError(user?.message || '아직 인증이 완료되지 않은 아이디입니다.\n오픈채팅방 링크를 입력해주세요.');
        return user;
      }
      saveCommunityUserId(user.id);
      setToast(t(user.existing ? 'communityUserExistingToast' : 'communityUserCreatedToast').replace('{id}', user.id));
      return user;
    } catch (err) {
      setError(err.message || t('communityUserCreateFailed'));
      return null;
    } finally {
      setLoading(false);
    }
  };

  const findCommunityUserByInstagram = async (instagram, openChatUrl = '') => {
    try {
      return await api.findCommunityUserByInstagram(instagram, openChatUrl);
    } catch {
      return null;
    }
  };

  const verifyInstagram = async (instagram) => {
    setLoading(true);
    setError('');
    try {
      const result = await api.verifyInstagram(instagram);
      setToast('아이디 확인 완료');
      return result;
    } catch (err) {
      setError(err.message || '존재하는 인스타그램 ID를 입력해주세요.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const verifyOpenChat = async (openChatUrl) => {
    setLoading(true);
    setError('');
    try {
      const result = await api.verifyOpenChat(openChatUrl);
      setToast('아이디 확인 완료');
      return result;
    } catch (err) {
      setError(err.message || '올바른 오픈채팅 링크를 입력해주세요.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const submitMatch = async () => {
    if (isMatchingApplicationClosed(event)) {
      showMatchingClosedModal();
      return;
    }

    const countOrderedValues = (value) => (value ? value.split(', ').filter(Boolean).length : 0);
    const ownGroupCount = Number(form.groupSizeMin) || 0;
    const requiredFields = [
      ['contact', t('instagramId')],
      ['openChatUrl', '오픈채팅 링크'],
      ['groupSize', t('ownGroupSize')],
      ['birthYear', t('birthYear')],
      ['ownNationality', t('ownNationality')],
      ['gender', t('gender')],
      ['studentNo', t('studentNo')],
      ['college', t('college')],
      ['eventDate', t('eventDate')],
      ['timeSlots', t('timeSlots')],
      ['mbti', t('mbti')],
      ['desiredGender', t('desiredGender')],
    ];
    const missingFields = requiredFields
      .filter(([key]) => Array.isArray(form[key]) ? form[key].length === 0 : !form[key])
      .map(([, label]) => label);
    const countCheckedFields = [
      ['birthYear', t('birthYear')],
      ['ownNationality', t('ownNationality')],
      ['gender', t('gender')],
      ['studentNo', t('studentNo')],
      ['college', t('college')],
      ['mbti', t('mbti')],
    ];
    const countMismatchFields = ownGroupCount
      ? countCheckedFields
        .filter(([key]) => countOrderedValues(form[key]) !== ownGroupCount)
        .map(([, label]) => label)
      : [];

    if (missingFields.length || !form.agree || !form.instagramShareAgree) {
      const missingText = missingFields.length ? missingFields.join(', ') : '';
      const agreeText = !form.agree ? t('privacyAgreeShort') : '';
      const instagramShareText = !form.instagramShareAgree ? t('instagramShareAgreeShort') : '';
      setError(t('missingRequiredFields').replace('{fields}', [missingText, agreeText, instagramShareText].filter(Boolean).join(', ')));
      return;
    }
    if (countMismatchFields.length) {
      setError(t('memberCountMismatchError')
        .replace('{count}', String(ownGroupCount))
        .replace('{fields}', countMismatchFields.join(', ')));
      return;
    }

    setLoading(true);
    setError('');
    try {
      const created = await api.createMatch(form);
      setMatch(created);
      saveMatchId(created.id);
      setMatchHistory((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
      setToast(t('matchSubmittedToast'));
      go('complete');
    } catch (err) {
      setError(err.message || t('matchSubmitFailed'));
    } finally {
      setLoading(false);
    }
  };

  const refreshMatch = async () => {
    const matchId = match?.id || myMatchId;
    if (!matchId) return;
    setLoading(true);
    try {
      const next = await api.getMatch(matchId);
      setMatch(next);
      setToast(t('statusUpdatedToast'));
    } catch (err) {
      setError(err.message || t('statusLoadFailed'));
    } finally {
      setLoading(false);
    }
  };

  const findMatchByInstagram = async (instagram, openChatUrl = '') => {
    setLoading(true);
    setError('');
    try {
      const found = await api.findMatchByInstagram(instagram, openChatUrl);
      setMatch(found);
      saveMatchId(found.id);
      setToast(`매칭 코드를 찾았습니다: ${found.id}`);
      return found;
    } catch (err) {
      setError(err.message || '해당 인스타그램으로 신청된 매칭을 찾지 못했습니다.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const findMatchesByInstagram = async (instagram, openChatUrl = '') => {
    setLoading(true);
    setError('');
    try {
      const result = await api.findMatchesByInstagram(instagram, openChatUrl);
      const matches = result.matches || [];
      if (matches.length) {
        saveMatchIds(matches.map((item) => item.id), matches[0].id);
        setMatch(matches[0]);
        setMatchHistory((prev) => {
          const byId = new Map(prev.map((item) => [item.id, item]));
          matches.forEach((item) => byId.set(item.id, item));
          return [...matches, ...prev.filter((item) => !matches.some((found) => found.id === item.id))]
            .map((item) => byId.get(item.id) || item);
        });
      }
      return matches;
    } catch (err) {
      setError(err.message || '해당 인스타그램으로 신청된 매칭을 찾지 못했습니다.');
      return [];
    } finally {
      setLoading(false);
    }
  };

  const openMatchDetail = async (matchId) => {
    if (!matchId) return;
    setLoading(true);
    setError('');
    try {
      const detail = await api.getMatch(matchId);
      setSelectedMatch(detail);
      setMatchHistory((prev) => [detail, ...prev.filter((item) => item.id !== detail.id)]);
      go('matchDetail');
    } catch (err) {
      setError(err.message || t('statusLoadFailed'));
    } finally {
      setLoading(false);
    }
  };

  const submitPost = async (payload) => {
    if (communityAuthorId === 'ANON') {
      setError(t('communityIdRequired'));
      return;
    }
    setLoading(true);
    setModerationLoading(true);
    setError('');
    try {
      const created = await api.createPost({ ...payload, authorId: communityAuthorId });
      setPosts((prev) => [created, ...prev]);
      setToast(t('postCreatedToast'));
      go('community');
    } catch (err) {
      setError(err.message || t('postCreateFailed'));
    } finally {
      setModerationLoading(false);
      setLoading(false);
    }
  };

  const deletePost = async (postId, authorIdOverride) => {
    const authorId = authorIdOverride || communityAuthorId;
    if (!authorId) return;
    setLoading(true);
    setError('');
    try {
      await api.deletePost(postId, authorId);
      setPosts((prev) => prev.filter((post) => post.id !== postId));
      setSelectedPost(null);
      setToast(t('postDeletedToast'));
      go('community');
    } catch (err) {
      setError(err.message || t('postDeleteFailed'));
    } finally {
      setLoading(false);
    }
  };

  const updatePost = async (postId, payload, authorIdOverride) => {
    const authorId = authorIdOverride || communityAuthorId;
    if (!authorId) return;
    setLoading(true);
    setModerationLoading(true);
    setError('');
    try {
      const updated = await api.updatePost(postId, { ...payload, authorId });
      setPosts((prev) => prev.map((post) => (post.id === postId ? updated : post)));
      setSelectedPost(updated);
      setToast(t('postUpdatedToast'));
    } catch (err) {
      setError(err.message || t('postUpdateFailed'));
    } finally {
      setModerationLoading(false);
      setLoading(false);
    }
  };

  const loadPostMessages = async (postId) => {
    if (!postId) return;
    try {
      const messages = await api.getPostMessages(postId);
      setPostMessages(messages);
    } catch (err) {
      setError(err.message || t('chatLoadFailed'));
    }
  };

  const sendPostMessage = async (postId, body) => {
    setLoading(true);
    setModerationLoading(true);
    setError('');
    try {
      const created = await api.createPostMessage(postId, { authorId: communityAuthorId, body });
      setPostMessages((prev) => [...prev, created]);
    } catch (err) {
      setError(err.message || t('chatSendFailed'));
    } finally {
      setModerationLoading(false);
      setLoading(false);
    }
  };

  const loadChatThreads = async () => {
    if (!myMatchId && !communityUserId) {
      setChatThreads([]);
      return;
    }
    try {
      const threads = await api.getChatThreads(communityAuthorId);
      setChatThreads(threads);
    } catch (err) {
      setError(err.message || t('chatLoadFailed'));
    }
  };

  const loadGroupMessages = async () => {
    try {
      const messages = await api.getGroupChatMessages();
      setGroupMessages(messages);
    } catch (err) {
      setError(err.message || t('chatLoadFailed'));
    }
  };

  const refreshCommunity = async () => {
    setLoading(true);
    setError('');
    try {
      const [nextPosts, nextMessages] = await Promise.all([
        api.getPosts(),
        api.getGroupChatMessages(),
      ]);
      setPosts(nextPosts);
      setGroupMessages(nextMessages);
      setToast(t('communityRefreshedToast'));
    } catch (err) {
      setError(err.message || t('communityRefreshFailed'));
    } finally {
      setLoading(false);
    }
  };

  const sendGroupMessage = async (body) => {
    if (communityAuthorId === 'ANON') {
      setError(t('chatLoginRequired'));
      return;
    }
    setLoading(true);
    setModerationLoading(true);
    setError('');
    try {
      const created = await api.createGroupChatMessage({ authorId: communityAuthorId, body });
      setGroupMessages((prev) => [...prev, created]);
    } catch (err) {
      setError(err.message || t('chatSendFailed'));
    } finally {
      setModerationLoading(false);
      setLoading(false);
    }
  };

  const props = {
    event,
    posts,
    selectedPost,
    form,
    setForm,
    match,
    matchHistory,
    selectedMatch,
    loading,
    moderationLoading,
    go,
    startNewMatch,
    startMatchForm,
    openMatchDetail,
    submitMatch,
    refreshMatch,
    submitPost,
    deletePost,
    updatePost,
    loadPostMessages,
    sendPostMessage,
    loadChatThreads,
    loadGroupMessages,
    refreshCommunity,
    sendGroupMessage,
    openPost,
    myMatchId,
    communityUserId,
    communityAuthorId,
    registerCommunityUser,
    findCommunityUserByInstagram,
    verifyInstagram,
    verifyOpenChat,
    findMatchesByInstagram,
    findMatchByInstagram,
    saveCommunityUserId,
    postMessages,
    chatThreads,
    groupMessages,
    saveMatchId,
    setToast,
    showMatchingClosedModal,
    matchingClosed: isMatchingApplicationClosed(event),
    locale,
    t,
  };

  if (adminRoute) {
    return (
      <>
        <AdminScreen setToast={setToast} locale={locale} t={t} toggleLocale={toggleLocale} />
        {toast && <div className="wf-toast">{toast}</div>}
      </>
    );
  }

  return (
    <div className="wf-web">
      <div className="wf-phone">
        <div className="wf-screen">
          <button className="wf-lang-toggle" type="button" onClick={toggleLocale}>{t('langLabel')}</button>
          {error && (
            <div
              className="wf-error"
              role="alert"
              onClick={dismissError}
              onTouchStart={startErrorSwipe}
              onTouchEnd={endErrorSwipe}
            >
              {error}
            </div>
          )}
          {route === 'home' && <HomeScreen {...props} />}
          {route === 'intro' && <IntroScreen {...props} />}
          {route === 'form' && <FormScreen {...props} />}
          {route === 'complete' && <CompleteScreen {...props} />}
          {route === 'status' && <StatusScreen {...props} />}
          {route === 'matchDetail' && <MatchDetailScreen {...props} />}
          {route === 'community' && <CommunityScreen {...props} />}
          {route === 'postDetail' && <PostDetailScreen {...props} />}
          {route === 'write' && <WriteScreen {...props} />}
          {route === 'my' && <MyScreen {...props} />}
          {toast && <div className="wf-toast">{toast}</div>}
          {matchingClosedModalOpen && (
            <div className="wf-modal" role="dialog" aria-modal="true" aria-labelledby="matching-closed-title">
              <div className="wf-modal__panel">
                <h2 id="matching-closed-title">{t('matchingClosedModalTitle')}</h2>
                <p>{t('matchingClosedModalBody')}</p>
                <button className="wf-btn" type="button" onClick={() => setMatchingClosedModalOpen(false)}>
                  {t('matchingClosedModalConfirm')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
