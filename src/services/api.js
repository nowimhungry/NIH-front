const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL || '';
const runtimeApiBaseUrl = typeof window === 'undefined'
  ? ''
  : `${window.location.protocol}//${window.location.hostname}:8080`;
const API_BASE_URL = configuredApiBaseUrl || runtimeApiBaseUrl;
const ADMIN_TOKEN_KEY = 'wf_admin_token';

const mockDelay = (value) => new Promise((resolve) => {
  window.setTimeout(() => resolve(value), 250);
});

const mock = {
  event: {
    id: 1,
    title: '전북대학교 대동제 2026',
    period: '5월 6일 - 8일',
    waitingCount: 24,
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

export const api = {
  isMock: !API_BASE_URL,

  getAdminToken() {
    return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
  },

  clearAdminToken() {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  },

  async getEvent() {
    if (!API_BASE_URL) return mockDelay(mock.event);
    return request('/api/events/current');
  },

  async createMatch(payload) {
    if (!API_BASE_URL) {
      return mockDelay({
        id: `WF-${Date.now().toString().slice(-6)}`,
        status: 'matching',
        eta: '오늘 17:00',
        ...payload,
      });
    }
    return request('/api/matches', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getMatch(matchId) {
    if (!API_BASE_URL) {
      return mockDelay({
        id: matchId,
        status: 'matching',
        step: 2,
        eta: '오늘 17:00',
        summary: {
          timeSlots: ['저녁', '밤'],
          groupSize: '3-4명',
          contactType: 'instagram',
        },
      });
    }
    return request(`/api/matches/${matchId}`);
  },

  async getPosts() {
    if (!API_BASE_URL) return mockDelay(mock.posts);
    return request('/api/community/posts');
  },

  async createPost(payload) {
    if (!API_BASE_URL) {
      return mockDelay({
        id: Date.now(),
        category: payload.category || '후기',
        title: payload.title,
        body: payload.body,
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
        instagram: payload.instagram.replace(/^@/, '').toLowerCase(),
      });
    }
    return request('/api/community/users', {
      method: 'POST',
      body: JSON.stringify(payload),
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
    localStorage.setItem(ADMIN_TOKEN_KEY, result.token);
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

  async deleteAdminPost(postId) {
    return request(`/api/admin/community/posts/${postId}`, {
      method: 'DELETE',
      headers: { 'x-admin-key': this.getAdminToken() },
    });
  },
};
