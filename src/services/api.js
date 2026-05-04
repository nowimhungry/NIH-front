const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const STORAGE_KEYS = {
  matches: 'wf_mock_matches',
  posts: 'wf_mock_posts',
};

const defaultEvent = {
  id: 1,
  title: '전북대학교 대동제 2026',
  period: '5월 6일 - 8일',
  waitingCount: 24,
};

const defaultPosts = [
  {
    id: 3,
    category: '공지',
    title: '매칭 결과는 축제 3시간 전에 순차적으로 안내됩니다.',
    body: '연락 수단이 정확한지 다시 한 번 확인해주세요.',
    createdAt: '1시간 전',
    comments: 0,
  },
  {
    id: 1,
    category: '후기',
    title: '어제 공연 같이 본 분들 덕분에 너무 즐거웠어요',
    body: '처음에는 어색했는데 밴드 공연 같이 보고 나니 금방 친해졌어요.',
    createdAt: '방금 전',
    comments: 8,
  },
  {
    id: 2,
    category: '모집',
    title: '오늘 저녁 7시 중앙무대 같이 가실 분 있을까요?',
    body: '공연 보고 야식까지 같이 갈 분 구해요.',
    createdAt: '12분 전',
    comments: 3,
  },
];

const defaultMatches = [
  {
    id: 'WF-120431',
    birthYear: '2002',
    gender: '여성',
    studentNo: '22',
    college: '사회과학대학',
    mbti: 'ENFP',
    timeSlots: ['오후', '저녁'],
    groupSize: '4명',
    contactType: 'instagram',
    contact: 'festival_mate_a',
    language: '한국어',
    nationality: '한국',
    preference: '상관없음',
    agree: true,
    status: 'matching',
    step: 2,
    eta: '오늘 17:00',
    createdAt: '2026-05-04 10:20',
  },
  {
    id: 'WF-120578',
    birthYear: '2001',
    gender: '남성',
    studentNo: '21',
    college: '공과대학',
    mbti: 'ISTP',
    timeSlots: ['저녁'],
    groupSize: '2명',
    contactType: 'kakao',
    contact: 'https://open.kakao.com/o/sample-room',
    language: '한국어',
    nationality: '한국',
    preference: '한국인',
    agree: true,
    status: 'pending',
    step: 0,
    eta: '오늘 19:00',
    createdAt: '2026-05-04 10:47',
  },
];

const defaultComments = [
  { id: 1, name: '익명', body: '저도 관심 있어요. 시간대 맞으면 같이 가고 싶습니다.', createdAt: '5분 전' },
  { id: 2, name: 'withfesti', body: '매칭 신청 정보와 커뮤니티 모집 글은 별도로 운영됩니다.', createdAt: '3분 전' },
];

const mockDelay = (value) =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve(value), 180);
  });

const readStorage = (key, fallback) => {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const writeStorage = (key, value) => {
  window.localStorage.setItem(key, JSON.stringify(value));
  return value;
};

const getMockMatches = () => readStorage(STORAGE_KEYS.matches, defaultMatches);
const saveMockMatches = (matches) => writeStorage(STORAGE_KEYS.matches, matches);
const getMockPosts = () => readStorage(STORAGE_KEYS.posts, defaultPosts);
const saveMockPosts = (posts) => writeStorage(STORAGE_KEYS.posts, posts);

const statusToStep = (status) => {
  if (status === 'pending') return 0;
  if (status === 'matching') return 2;
  if (status === 'completed') return 4;
  return 0;
};

const request = async (path, options = {}) => {
  if (!API_BASE_URL) {
    throw new Error('API base URL is not configured');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed: ${response.status}`);
  }

  if (response.status === 204) return null;
  return response.json();
};

// 실제 API 호출 실패 시 fallback 값을 반환
const withFallback = async (fn, fallback) => {
  try {
    return await fn();
  } catch {
    const value = typeof fallback === 'function' ? fallback() : fallback;
    return mockDelay(value);
  }
};

export const api = {
  isMock: !API_BASE_URL,

  async getEvent() {
    if (!API_BASE_URL) return mockDelay(defaultEvent);
    return withFallback(() => request('/api/events/current'), defaultEvent);
  },

  async createMatch(payload) {
    const mockCreate = () => {
      const matches = getMockMatches();
      const created = {
        ...payload,
        id: `WF-${Date.now().toString().slice(-6)}`,
        status: 'pending',
        step: 0,
        eta: '오늘 17:00',
        createdAt: new Date().toLocaleString('ko-KR'),
      };
      saveMockMatches([created, ...matches]);
      return created;
    };

    if (!API_BASE_URL) return mockDelay(mockCreate());
    return withFallback(
      () => request('/api/matches', { method: 'POST', body: JSON.stringify(payload) }),
      mockCreate,
    );
  },

  async getMatch(matchId) {
    const mockGet = () => {
      const match = getMockMatches().find((item) => item.id === matchId);
      if (!match) throw new Error('매칭 정보를 찾지 못했습니다.');
      return { ...match, summary: { timeSlots: match.timeSlots, groupSize: match.groupSize, contactType: match.contactType } };
    };

    if (!API_BASE_URL) return mockDelay(mockGet());
    return withFallback(() => request(`/api/matches/${matchId}`), mockGet);
  },

  async getAdminMatches() {
    if (!API_BASE_URL) return mockDelay(getMockMatches());
    return withFallback(() => request('/api/admin/matches'), getMockMatches);
  },

  async updateAdminMatch(matchId, patch) {
    const mockUpdate = () => {
      const nextMatches = getMockMatches().map((item) => {
        if (item.id !== matchId) return item;
        const nextStatus = patch.status || item.status;
        return { ...item, ...patch, status: nextStatus, step: patch.step ?? statusToStep(nextStatus) };
      });
      const updated = nextMatches.find((item) => item.id === matchId);
      saveMockMatches(nextMatches);
      return updated;
    };

    if (!API_BASE_URL) return mockDelay(mockUpdate());
    return withFallback(
      () => request(`/api/admin/matches/${matchId}`, { method: 'PATCH', body: JSON.stringify(patch) }),
      mockUpdate,
    );
  },

  async getPosts() {
    if (!API_BASE_URL) return mockDelay(getMockPosts());
    return withFallback(() => request('/api/community/posts'), getMockPosts);
  },

  async createPost(payload) {
    const mockCreate = () => {
      const posts = getMockPosts();
      const created = {
        id: Date.now(),
        category: payload.category || '후기',
        title: payload.title,
        body: payload.body,
        authorId: payload.authorId || '',
        createdAt: '방금 전',
        comments: 0,
      };
      saveMockPosts([created, ...posts]);
      return created;
    };

    if (!API_BASE_URL) return mockDelay(mockCreate());
    return withFallback(
      () => request('/api/community/posts', { method: 'POST', body: JSON.stringify(payload) }),
      mockCreate,
    );
  },

  async deletePost(postId) {
    const mockDelete = () => {
      saveMockPosts(getMockPosts().filter((post) => post.id !== postId));
      return true;
    };

    if (!API_BASE_URL) return mockDelay(mockDelete());
    return withFallback(
      () => request(`/api/admin/community/posts/${postId}`, { method: 'DELETE' }),
      mockDelete,
    );
  },

  async getComments(postId) {
    if (!API_BASE_URL) return mockDelay(defaultComments);
    return withFallback(() => request(`/api/community/posts/${postId}/comments`), defaultComments);
  },

  async createComment(postId, payload) {
    const mockCreate = () => ({
      id: Date.now(),
      name: '익명',
      body: payload.body,
      createdAt: '방금 전',
    });

    if (!API_BASE_URL) return mockDelay(mockCreate());
    return withFallback(
      () => request(`/api/community/posts/${postId}/comments`, { method: 'POST', body: JSON.stringify(payload) }),
      mockCreate,
    );
  },
};
