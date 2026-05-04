import { useEffect, useState } from 'react';
import { api } from './services/api';
import { emptyForm } from './constants/matching';
import HomeScreen from './screens/HomeScreen';
import IntroScreen from './screens/IntroScreen';
import FormScreen from './screens/FormScreen';
import CompleteScreen from './screens/CompleteScreen';
import StatusScreen from './screens/StatusScreen';
import CommunityScreen from './screens/CommunityScreen';
import PostDetailScreen from './screens/PostDetailScreen';
import WriteScreen from './screens/WriteScreen';
import MyScreen from './screens/MyScreen';
import AdminScreen from './screens/AdminScreen';

function App() {
  const isAdminPath = window.location.pathname === '/admin';
  const [route, setRoute] = useState('home');
  const [event, setEvent] = useState(null);
  const [posts, setPosts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [match, setMatch] = useState(null);
  const [selectedPost, setSelectedPost] = useState(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [myMatchId, setMyMatchId] = useState(() => localStorage.getItem('wf_match_id') || '');

  const saveMatchId = (id) => {
    if (id) localStorage.setItem('wf_match_id', id);
    else localStorage.removeItem('wf_match_id');
    setMyMatchId(id);
  };

  useEffect(() => {
    if (isAdminPath) return undefined;

    api.getEvent().then(setEvent).catch(() => setError('축제 정보를 불러오지 못했습니다.'));
    api.getPosts().then(setPosts).catch(() => {});
    return undefined;
  }, [isAdminPath]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 1800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const go = (next) => {
    setError('');
    setRoute(next);
  };

  const openPost = (post) => {
    setSelectedPost(post);
    go('postDetail');
  };

  const submitMatch = async () => {
    if (!form.birthYear || !form.gender || !form.studentNo || !form.college || !form.contact || !form.agree) {
      setError('필수 정보를 모두 입력하고 개인정보 동의에 체크해주세요.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const created = await api.createMatch(form);
      setMatch(created);
      saveMatchId(created.id);
      setToast('매칭 신청이 완료되었습니다.');
      go('complete');
    } catch (err) {
      setError(err.message || '매칭 신청에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const refreshMatch = async () => {
    if (!match?.id) return;
    setLoading(true);
    try {
      const next = await api.getMatch(match.id);
      setMatch(next);
      setToast('상태를 업데이트했습니다.');
    } catch (err) {
      setError(err.message || '상태를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const submitPost = async (payload) => {
    setLoading(true);
    setError('');
    try {
      const created = await api.createPost({ ...payload, authorId: myMatchId });
      setPosts((prev) => [created, ...prev]);
      setToast('게시글이 등록되었습니다.');
      go('community');
    } catch (err) {
      setError(err.message || '게시글 등록에 실패했습니다.');
    } finally {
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
    loading,
    go,
    submitMatch,
    refreshMatch,
    submitPost,
    openPost,
    myMatchId,
    saveMatchId,
    setToast,
  };

  if (isAdminPath) {
    return <AdminScreen />;
  }

  return (
    <div className="wf-web">
      <div className="wf-phone">
        <div className="wf-screen">
          {error && <div className="wf-error">{error}</div>}
          {route === 'home' && <HomeScreen {...props} />}
          {route === 'intro' && <IntroScreen {...props} />}
          {route === 'form' && <FormScreen {...props} />}
          {route === 'complete' && <CompleteScreen {...props} />}
          {route === 'status' && <StatusScreen {...props} />}
          {route === 'community' && <CommunityScreen {...props} />}
          {route === 'postDetail' && <PostDetailScreen {...props} />}
          {route === 'write' && <WriteScreen {...props} />}
          {route === 'my' && <MyScreen {...props} />}
          {toast && <div className="wf-toast">{toast}</div>}
        </div>
      </div>
    </div>
  );
}

export default App;
