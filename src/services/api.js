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

export const api = {
  isMock: !API_BASE_URL,

  async getEvent() {
    if (!API_BASE_URL) return mockDelay(defaultEvent);
    return request('/api/events/current');
  },

  async createMatch(payload) {
    if (!API_BASE_URL) {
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
      return mockDelay(created);
    }

    return request('/api/matches', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getMatch(matchId) {
    if (!API_BASE_URL) {
      const match = getMockMatches().find((item) => item.id === matchId);
      if (!match) throw new Error('매칭 정보를 찾지 못했습니다.');
      return mockDelay({
        ...match,
        summary: {
          timeSlots: match.timeSlots,
          groupSize: match.groupSize,
          contactType: match.contactType,
        },
      });
    }

    return request(`/api/matches/${matchId}`);
  },

  async getAdminMatches() {
    if (!API_BASE_URL) {
      return mockDelay(getMockMatches());
    }

    return request('/api/admin/matches');
  },

  async updateAdminMatch(matchId, patch) {
    if (!API_BASE_URL) {
      const nextMatches = getMockMatches().map((item) => {
        if (item.id !== matchId) return item;
        const nextStatus = patch.status || item.status;
        return {
          ...item,
          ...patch,
          status: nextStatus,
          step: patch.step ?? statusToStep(nextStatus),
        };
      });
      const updated = nextMatches.find((item) => item.id === matchId);
      saveMockMatches(nextMatches);
      return mockDelay(updated);
    }

    return request(`/api/admin/matches/${matchId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  async getPosts() {
    if (!API_BASE_URL) return mockDelay(getMockPosts());
    return request('/api/community/posts');
  },

  async createPost(payload) {
    if (!API_BASE_URL) {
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
      return mockDelay(created);
    }

    return request('/api/community/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deletePost(postId) {
    if (!API_BASE_URL) {
      const nextPosts = getMockPosts().filter((post) => post.id !== postId);
      saveMockPosts(nextPosts);
      return mockDelay(true);
    }

    return request(`/api/admin/community/posts/${postId}`, {
      method: 'DELETE',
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
