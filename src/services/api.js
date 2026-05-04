const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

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
      comments: 0,
    },
    {
      id: 1,
      category: '후기',
      title: '어제 공연 같이 본 팀 너무 좋았어요',
      body: '처음엔 어색했는데 푸드트럭 돌고 공연 보니까 금방 친해졌어요.',
      createdAt: '방금 전',
      comments: 8,
    },
    {
      id: 2,
      category: '모집',
      title: '오늘 저녁 7시 중앙무대 같이 갈 사람?',
      body: '공연 보고 야시장까지 같이 갈 분 구해요.',
      createdAt: '12분 전',
      comments: 3,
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

export const api = {
  isMock: !API_BASE_URL,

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
        comments: 0,
      });
    }
    return request('/api/community/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getComments(postId) {
    if (!API_BASE_URL) {
      return mockDelay([
        { id: 1, name: '익명', body: '저도 관심 있어요. 시간대 맞으면 같이 가고 싶습니다.', createdAt: '5분 전' },
        { id: 2, name: 'with Festival', body: '매칭 신청 정보와 커뮤니티 모집 글은 별도로 운영됩니다.', createdAt: '3분 전' },
      ]);
    }
    return request(`/api/community/posts/${postId}/comments`);
  },

  async createComment(postId, payload) {
    if (!API_BASE_URL) {
      return mockDelay({
        id: Date.now(),
        name: '익명',
        body: payload.body,
        createdAt: '방금 전',
      });
    }
    return request(`/api/community/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
