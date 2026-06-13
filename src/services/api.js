const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL || '';
const runtimeApiBaseUrl = typeof window === 'undefined'
  ? ''
  : `${window.location.protocol}//${window.location.hostname}:8080`;
const API_BASE_URL = configuredApiBaseUrl || runtimeApiBaseUrl;
const ADMIN_TOKEN_KEY = 'wf_admin_token';
const legacyAdminToken = localStorage.getItem(ADMIN_TOKEN_KEY);
if (legacyAdminToken && !sessionStorage.getItem(ADMIN_TOKEN_KEY)) {
  sessionStorage.setItem(ADMIN_TOKEN_KEY, legacyAdminToken);
}
localStorage.removeItem(ADMIN_TOKEN_KEY);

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
    title: '전북대학교 대동제 2026',
    period: '5월 6일 - 8일',
    isApplicationClosed: true,
    applicationStatus: 'closed',
  },
  posts: [
    {
      id: 3,
      category: '공지',
      title: '매칭 결과는 축제 3시간 전부터 순차 안내됩니다',
      body: '연락 수단을 정확하게 입력했는지 다시 확인해주세요.',
      createdAt: '1시간 전',
    },
    {
      id: 1,
      category: '후기',
      title: '어제 공연 같이 본 팀 너무 좋았어요',
      body: '처음엔 어색했는데 푸드트럭 돌고 공연 보니까 금방 친해졌어요.',
      createdAt: '방금 전',
    },
    {
      id: 2,
      category: '자유',
      title: '오늘 저녁 푸드트럭 추천 받아요',
      body: '사람 덜 붐비는 메뉴 있으면 알려주세요.',
      createdAt: '10분 전',
    },
  ],
  profile: {
    name: '축제 메이트',
    school: '전북대학교',
    role: 'user',
    verified: true,
    matches: 2,
    reviews: 1,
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
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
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

  getAdminToken() {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
  },

  clearAdminToken() {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  },

  async getEvent() {
    if (!API_BASE_URL) return mockDelay(defaultEvent);
    return withFallback(() => request('/api/events/current'), defaultEvent);
  },

  async verifyInstagram(instagram) {
    if (!API_BASE_URL) return mockDelay({ instagram: instagram.replace(/^@/, '').toLowerCase(), exists: true });
    return request('/api/instagram/verify', {
      method: 'POST',
      body: JSON.stringify({ instagram }),
    });
  },

  async verifyOpenChat(openChatUrl) {
    if (!API_BASE_URL) return mockDelay({ openChatUrl, exists: true });
    return request('/api/openchat/verify', {
      method: 'POST',
      body: JSON.stringify({ openChatUrl }),
    });
  },

  async askHelp(question, source = 'application') {
    if (!API_BASE_URL) {
      return mockDelay({ answer: '신청 화면에서 필요한 정보를 입력하면 운영진 검토 후 매칭이 진행됩니다.' });
    }
    return request('/api/help/ask', {
      method: 'POST',
      body: JSON.stringify({ question, source }),
    });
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

  async findMatchByInstagram(instagram, openChatUrl = '') {
    if (!API_BASE_URL) {
      return mockDelay({
        id: `WF-${Date.now().toString().slice(-6)}`,
        status: 'pending',
        step: 0,
        eta: '오늘 17:00',
        contactType: 'instagram',
        contact: instagram.replace(/^@/, '').toLowerCase(),
        summary: {
          timeSlots: ['저녁'],
          groupSize: '1명',
          contactType: 'instagram',
        },
      });
    }
    return request('/api/matches/lookup-by-instagram', {
      method: 'POST',
      body: JSON.stringify({ instagram, openChatUrl }),
    });
  },

  async findMatchesByInstagram(instagram, openChatUrl = '') {
    if (!API_BASE_URL) {
      return mockDelay({
        matches: [
          {
            id: `WF-${Date.now().toString().slice(-6)}`,
            status: 'pending',
            createdAt: '방금 전',
            eventDate: '5월 6일',
            summary: { timeSlots: ['저녁'], groupSize: '1명' },
          },
        ],
      });
    }
    return request('/api/matches/lookup-by-instagram-list', {
      method: 'POST',
      body: JSON.stringify({ instagram, openChatUrl }),
    });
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
      });
    }
    return request('/api/community/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async createCommunityUser(payload) {
    if (!API_BASE_URL) {
      return mockDelay({
        id: `CU-${Date.now().toString().slice(-6)}`,
        instagram: payload.instagram ? payload.instagram.replace(/^@/, '').toLowerCase() : '',
        contactType: payload.contactType || (payload.openChatUrl ? 'openchat' : 'instagram'),
        openChatUrl: payload.openChatUrl || '',
        existing: false,
      });
    }
    return request('/api/community/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (!API_BASE_URL) return mockDelay(mockCreate());
    return withFallback(
      () => request(`/api/community/posts/${postId}/comments`, { method: 'POST', body: JSON.stringify(payload) }),
      mockCreate,
    );
  },

  async findCommunityUserByInstagram(instagram, openChatUrl = '') {
    if (!API_BASE_URL) return mockDelay(null);
    return request('/api/community/users/lookup-by-instagram', {
      method: 'POST',
      body: JSON.stringify({ instagram, openChatUrl }),
    });
  },

  async deletePost(postId, authorId) {
    return request(`/api/community/posts/${postId}`, {
      method: 'DELETE',
      body: JSON.stringify({ authorId }),
    });
  },

  async updatePost(postId, payload) {
    return request(`/api/community/posts/${postId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async getPostMessages(postId) {
    if (!API_BASE_URL) return mockDelay([]);
    return request(`/api/community/posts/${postId}/messages`);
  },

  async getChatThreads(authorId) {
    if (!API_BASE_URL) return mockDelay([]);
    return request(`/api/community/chats?authorId=${encodeURIComponent(authorId)}`);
  },

  async getGroupChatMessages() {
    if (!API_BASE_URL) return mockDelay([]);
    return request('/api/community/group-chat/messages');
  },

  async createGroupChatMessage(payload) {
    if (!API_BASE_URL) {
      return mockDelay({
        id: Date.now(),
        authorId: payload.authorId || 'ANON',
        body: payload.body,
        createdAt: '방금 전',
      });
    }
    return request('/api/community/group-chat/messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async createPostMessage(postId, payload) {
    if (!API_BASE_URL) {
      return mockDelay({
        id: Date.now(),
        postId,
        authorId: payload.authorId,
        body: payload.body,
        createdAt: '방금 전',
      });
    }
    return request(`/api/community/posts/${postId}/messages`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async adminLogin(payload) {
    const result = await request('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    sessionStorage.setItem(ADMIN_TOKEN_KEY, result.token);
    return result;
  },

  async getAdminMatches() {
    return request('/api/admin/matches', {
      headers: { 'x-admin-key': this.getAdminToken() },
    });
  },

  async updateAdminMatch(matchId, payload) {
    return request(`/api/admin/matches/${matchId}`, {
      method: 'PATCH',
      headers: { 'x-admin-key': this.getAdminToken() },
      body: JSON.stringify(payload),
    });
  },

  async runLlmRecommendations(matchIds) {
    return request('/api/admin/matches/llm-recommend', {
      method: 'POST',
      headers: { 'x-admin-key': this.getAdminToken() },
      body: JSON.stringify({ matchIds }),
    });
  },

  async clearLlmRecommendations(matchIds) {
    return request('/api/admin/matches/llm-clear', {
      method: 'POST',
      headers: { 'x-admin-key': this.getAdminToken() },
      body: JSON.stringify({ matchIds }),
    });
  },

  async completeManualTeam(matchIds) {
    return request('/api/admin/matches/manual-complete', {
      method: 'POST',
      headers: { 'x-admin-key': this.getAdminToken() },
      body: JSON.stringify({ matchIds }),
    });
  },

  async deleteAdminPost(postId) {
    return request(`/api/admin/community/posts/${postId}`, {
      method: 'DELETE',
      headers: { 'x-admin-key': this.getAdminToken() },
    });
  },

  async restoreAdminPost(postId) {
    return request(`/api/admin/community/posts/${postId}/restore`, {
      method: 'PATCH',
      headers: { 'x-admin-key': this.getAdminToken() },
    });
  },

  async getAdminPosts() {
    return request('/api/admin/community/posts', {
      headers: { 'x-admin-key': this.getAdminToken() },
    });
  },

  async getAdminChats() {
    return request('/api/admin/community/chats', {
      headers: { 'x-admin-key': this.getAdminToken() },
    });
  },

  async getAdminCommunityUsers() {
    return request('/api/admin/community/users', {
      headers: { 'x-admin-key': this.getAdminToken() },
    });
  },

  async updateAdminCommunityUser(userId, payload) {
    return request(`/api/admin/community/users/${userId}`, {
      method: 'PATCH',
      headers: { 'x-admin-key': this.getAdminToken() },
      body: JSON.stringify(payload),
    });
  },

  async deleteAdminGroupChatMessage(messageId) {
    return request(`/api/admin/community/group-chat/messages/${messageId}`, {
      method: 'DELETE',
      headers: { 'x-admin-key': this.getAdminToken() },
    });
  },

  async restoreAdminGroupChatMessage(messageId) {
    return request(`/api/admin/community/group-chat/messages/${messageId}/restore`, {
      method: 'PATCH',
      headers: { 'x-admin-key': this.getAdminToken() },
    });
  },

  async deleteAdminPostChatMessage(messageId) {
    return request(`/api/admin/community/post-chat/messages/${messageId}`, {
      method: 'DELETE',
      headers: { 'x-admin-key': this.getAdminToken() },
    });
  },

  async restoreAdminPostChatMessage(messageId) {
    return request(`/api/admin/community/post-chat/messages/${messageId}/restore`, {
      method: 'PATCH',
      headers: { 'x-admin-key': this.getAdminToken() },
    });
  },
};
