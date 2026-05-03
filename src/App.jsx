import React, { useEffect, useState } from 'react';
import { api } from './services/api';

const emptyForm = {
  birthYear: '',
  gender: '',
  studentNo: '',
  college: '',
  mbti: '',
  timeSlots: [],
  groupSize: '4명',
  contactType: 'instagram',
  contact: '',
  language: '한국어',
  nationality: '한국',
  preference: '상관없음',
  agree: false,
};

const colleges = ['공과대학', '상과대학', '사회과학대학', '인문대학', '자연과학대학', '농업생명과학대학', '간호대학'];
const timeSlots = [
  ['오전', '10-13시'],
  ['오후', '13-17시'],
  ['저녁', '17-21시'],
  ['밤', '21시-'],
];
const statusSteps = ['신청 완료', '매칭 중', '운영자 확인', 'DM 안내 예정', '매칭 완료'];

function App() {
  const [route, setRoute] = useState('home');
  const [event, setEvent] = useState(null);
  const [posts, setPosts] = useState([]);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [match, setMatch] = useState(null);
  const [selectedPost, setSelectedPost] = useState(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.getEvent().then(setEvent).catch(() => setError('축제 정보를 불러오지 못했습니다.'));
    api.getPosts().then(setPosts).catch(() => {});
    api.getProfile().then(setProfile).catch(() => {});
  }, []);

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
    if (payload.category === '공지' && profile?.role !== 'admin') {
      setError('공지글은 관리자 계정만 작성할 수 있습니다.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const created = await api.createPost(payload);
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
    profile,
    form,
    setForm,
    match,
    loading,
    go,
    submitMatch,
    refreshMatch,
    submitPost,
    openPost,
  };

  return (
    <div className="wf-web">
      <div className="wf-phone">
        <div className="wf-screen">
          {api.isMock && <div className="api-ribbon">Mock API</div>}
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

function HomeScreen({ event, go }) {
  return (
    <>
      <TopBar title="with Festival" right={<button className="icon-only">♧</button>} />
      <div className="wf-scroll home">
        <div className="hero-badge">JBNU FESTIVAL · MAY 15-17</div>
        <h1>축제 같이 갈 사람,<br /><span>바로 찾아드려요</span></h1>
        <p className="hero-sub">전북대 축제, 혼자 가기 애매할 때<br />with Festival에서 같이 놀 사람을 찾아보세요.</p>

        <section className="event-card">
          <div>
            <strong>{event?.title || '전북대학교 가을축제 2026'}</strong>
            <p>{event?.period || '5월 15일 - 17일'}</p>
          </div>
          <div>
            <b>{event?.waitingCount ?? 24}</b>
            <span>지금 매칭 대기중</span>
          </div>
        </section>

        <h2 className="section-title">어떻게 진행되나요?</h2>
        <StepCard no="01" title="간단 정보 입력" body="회원가입 없이 1분이면 끝" icon="✎" />
        <StepCard no="02" title="AI + 운영자 매칭" body="성향·시간대 맞는 그룹 구성" icon="✣" />
        <StepCard no="03" title="DM으로 안내" body="축제 3시간 전 그룹 공개" icon="□" />
      </div>
      <div className="wf-cta">
        <button className="wf-btn" onClick={() => go('intro')}>매칭 시작하기</button>
        <button className="link-btn" onClick={() => go('community')}>커뮤니티 둘러보기 →</button>
      </div>
      <BottomNav active="home" go={go} />
    </>
  );
}

function IntroScreen({ go }) {
  return (
    <>
      <TopBar title="매칭 안내" onBack={() => go('home')} />
      <div className="wf-scroll intro">
        <h1>매칭은 이렇게<br />진행됩니다</h1>
        {[
          ['01', '정보를 입력해요', '성별, 학번, 시간대, 연락 수단을 입력합니다.'],
          ['02', '서버에 신청돼요', '입력값은 POST /api/matches로 전송됩니다.'],
          ['03', '상태를 확인해요', '신청 번호로 매칭 진행 상황을 조회합니다.'],
        ].map(([no, title, body]) => <GuideItem key={no} no={no} title={title} body={body} />)}
        <div className="faq-card">
          <b>Q. 백엔드가 아직 없어도 되나요?</b>
          <p>네. API 주소가 없으면 목데이터로 동작하고, `.env`에 주소를 넣으면 실제 서버와 연결됩니다.</p>
        </div>
      </div>
      <div className="wf-cta"><button className="wf-btn" onClick={() => go('form')}>신청 시작</button></div>
    </>
  );
}

function FormScreen({ form, setForm, submitMatch, loading, go }) {
  const [step, setStep] = useState(0);
  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const toggleTime = (time) => {
    setForm((prev) => ({
      ...prev,
      timeSlots: prev.timeSlots.includes(time)
        ? prev.timeSlots.filter((item) => item !== time)
        : [...prev.timeSlots, time],
    }));
  };

  const pages = [
    (
      <>
        <Field label="출생연도"><input className="wf-input" value={form.birthYear} onChange={(e) => update('birthYear', e.target.value)} placeholder="예: 2003" /></Field>
        <Field label="성별"><ChipGroup value={form.gender} set={(value) => update('gender', value)} items={['여성', '남성']} /></Field>
        <Field label="학번"><input className="wf-input" value={form.studentNo} onChange={(e) => update('studentNo', e.target.value)} placeholder="예: 23" /></Field>
        <Field label="단과대">
          <select className="wf-input" value={form.college} onChange={(e) => update('college', e.target.value)}>
            <option value="">단과대를 선택해주세요</option>
            {colleges.map((college) => <option key={college}>{college}</option>)}
          </select>
        </Field>
      </>
    ),
    (
      <>
        <Field label="MBTI (선택)"><input className="wf-input" value={form.mbti} onChange={(e) => update('mbti', e.target.value.toUpperCase())} placeholder="예: ENFP" /></Field>
        <Field label="참여 가능 시간대">
          <div className="time-grid">
            {timeSlots.map(([label, hint]) => (
              <button key={label} className="time-chip" data-on={form.timeSlots.includes(label)} onClick={() => toggleTime(label)}>
                <b>{label}</b><span>{hint}</span>
              </button>
            ))}
          </div>
        </Field>
        <Field label="희망 인원"><ChipGroup value={form.groupSize} set={(value) => update('groupSize', value)} items={['2명', '4명', '상관없음']} /></Field>
      </>
    ),
    (
      <>
        <Field label="연락 수단"><ChipGroup value={form.contactType} set={(value) => update('contactType', value)} items={['instagram', 'kakao']} /></Field>
        <Field label={form.contactType === 'instagram' ? '인스타그램 ID' : '카카오 오픈채팅 링크'}>
          <input className="wf-input" value={form.contact} onChange={(e) => update('contact', e.target.value)} placeholder={form.contactType === 'instagram' ? '@ 없이 입력해주세요' : 'open.kakao.com/...'} />
        </Field>
        <Field label="사용 언어"><ChipGroup value={form.language} set={(value) => update('language', value)} items={['한국어', 'English']} /></Field>
        <Field label="국적"><input className="wf-input" value={form.nationality} onChange={(e) => update('nationality', e.target.value)} /></Field>
      </>
    ),
    (
      <>
        <Field label="매칭 선호"><ChipGroup value={form.preference} set={(value) => update('preference', value)} items={['한국인', '외국인', '상관없음']} /></Field>
        <label className="agree">
          <input type="checkbox" checked={form.agree} onChange={(e) => update('agree', e.target.checked)} />
          <span>개인정보 수집·이용에 동의합니다.</span>
        </label>
        <p className="privacy">연락처는 매칭 안내 목적으로만 사용되고 축제 종료 후 삭제됩니다.</p>
      </>
    ),
  ];

  return (
    <>
      <TopBar title="매칭 정보" onBack={() => go('intro')} />
      <Stepper total={4} current={step} />
      <div className="wf-scroll form">
        <p className="step-label">{['기본 정보', '성향 · 시간', '연락 수단', '선호'][step]}</p>
        {pages[step]}
      </div>
      <div className="wf-cta two">
        <button className="wf-btn wf-btn--ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>이전</button>
        <button className="wf-btn" disabled={loading} onClick={() => step === 3 ? submitMatch() : setStep(step + 1)}>
          {step === 3 ? (loading ? '신청 중...' : '매칭 신청하기') : '다음'}
        </button>
      </div>
    </>
  );
}

function CompleteScreen({ match, go }) {
  return (
    <>
      <TopBar title="신청 완료" onBack={() => go('home')} />
      <div className="wf-scroll complete">
        <div className="check-circle">✓</div>
        <h1>매칭 신청 완료!</h1>
        <p>운영자가 신청 정보를 확인한 뒤,<br />축제 시작 전 안내를 드립니다.</p>
        <section className="ticket-card">
          <span>신청번호</span>
          <strong>{match?.id || 'WF-000000'}</strong>
        </section>
        <section className="schedule-card">
          <b>안내 일정</b>
          <p>축제 3시간 전 · 1차 준비 안내</p>
          <p>축제 20분 전 · 그룹 DM 발송</p>
        </section>
      </div>
      <div className="wf-cta">
        <button className="wf-btn" onClick={() => go('status')}>매칭 상태 확인</button>
        <button className="link-btn" onClick={() => go('home')}>홈으로</button>
      </div>
    </>
  );
}

function StatusScreen({ match, form, refreshMatch, loading, go }) {
  const step = match?.step ?? 2;
  return (
    <>
      <TopBar title="매칭 진행 상황" onBack={() => go('home')} />
      <div className="wf-scroll status">
        {!match ? (
          <div className="empty-card">
            <h2>아직 신청 내역이 없어요</h2>
            <p>매칭을 먼저 신청하면 진행 상황을 확인할 수 있습니다.</p>
            <button className="wf-btn" onClick={() => go('form')}>매칭 신청하기</button>
          </div>
        ) : (
          <>
            <section className="status-hero">
              <span className="pulse-dot" />
              <h1>매칭 중</h1>
              <p>예상 그룹 공개 · {match.eta || '오늘 17:00'}</p>
            </section>
            <div className="status-list">
              {statusSteps.map((item, index) => (
                <div key={item} data-done={index < step}>
                  <span>{index + 1}</span>
                  <p>{item}</p>
                </div>
              ))}
            </div>
            <section className="summary-card">
              <h2>신청 요약</h2>
              <p>시간대: {form.timeSlots.join(', ') || '-'}</p>
              <p>인원: {form.groupSize}</p>
              <p>연락: {form.contactType}</p>
            </section>
          </>
        )}
      </div>
      {match && <div className="wf-cta"><button className="wf-btn" disabled={loading} onClick={refreshMatch}>{loading ? '확인 중...' : '상태 새로고침'}</button></div>}
    </>
  );
}

function CommunityScreen({ posts, go, openPost }) {
  const sortedPosts = [...posts].sort((a, b) => {
    if (a.category === '공지' && b.category !== '공지') return -1;
    if (a.category !== '공지' && b.category === '공지') return 1;
    return 0;
  });

  return (
    <>
      <TopBar title="커뮤니티" right={<button className="icon-only" onClick={() => go('write')}>＋</button>} />
      <div className="wf-scroll community">
        <section className="community-hero">
          <h1>같이 축제 즐긴 사람들과<br />후기·모임을 나눠보세요</h1>
          <button onClick={() => go('write')}>글쓰기</button>
        </section>
        <div className="tabs"><button data-on>전체</button><button>후기</button><button>같이 놀 사람</button></div>
        {sortedPosts.map((post) => (
          <article className="post post-clickable" key={post.id} onClick={() => openPost(post)}>
            <span data-category={post.category}>{post.category}</span>
            <h2>{post.title}</h2>
            <p>{post.body}</p>
            <small>{post.createdAt} · 댓글 {post.comments}</small>
          </article>
        ))}
      </div>
      <BottomNav active="community" go={go} />
    </>
  );
}

function PostDetailScreen({ selectedPost, go }) {
  const post = selectedPost || {
    category: '커뮤니티',
    title: '게시글을 찾을 수 없습니다',
    body: '목록에서 다시 게시글을 선택해주세요.',
    createdAt: '-',
    comments: 0,
  };

  return (
    <>
      <TopBar title="게시글" onBack={() => go('community')} />
      <div className="wf-scroll post-detail">
        <article className="post-detail-card">
          <span data-category={post.category}>{post.category}</span>
          <h1>{post.title}</h1>
          <p className="post-meta">{post.createdAt} · 댓글 {post.comments}</p>
          <div className="post-body">{post.body}</div>
        </article>

        <section className="comment-section">
          <h2>댓글</h2>
          <Comment name="익명" body="저도 관심 있어요. 시간대 맞으면 같이 가고 싶습니다." />
          <Comment name="with Festival" body="매칭 신청 정보와 커뮤니티 모집 글은 별도로 운영됩니다." />
          <div className="comment-input">
            <input className="wf-input" placeholder="댓글을 입력하세요" />
            <button>등록</button>
          </div>
        </section>
      </div>
    </>
  );
}

function Comment({ name, body }) {
  return (
    <article className="comment">
      <b>{name}</b>
      <p>{body}</p>
    </article>
  );
}

function WriteScreen({ submitPost, loading, go, profile }) {
  const [post, setPost] = useState({ category: '후기', title: '', body: '' });
  const isAdmin = profile?.role === 'admin';
  const categoryItems = isAdmin ? ['후기', '모집', '공지'] : ['후기', '모집'];

  return (
    <>
      <TopBar title="글쓰기" onBack={() => go('community')} />
      <div className="wf-scroll form">
        <Field label="카테고리"><ChipGroup value={post.category} set={(value) => setPost((prev) => ({ ...prev, category: value }))} items={categoryItems} /></Field>
        {!isAdmin && <p className="permission-note">공지글은 관리자 계정만 작성할 수 있습니다.</p>}
        <Field label="제목"><input className="wf-input" value={post.title} onChange={(e) => setPost((prev) => ({ ...prev, title: e.target.value }))} placeholder="제목을 입력해주세요" /></Field>
        <Field label="내용"><textarea className="wf-input" value={post.body} onChange={(e) => setPost((prev) => ({ ...prev, body: e.target.value }))} placeholder="축제 이야기를 나눠보세요" rows={8} /></Field>
      </div>
      <div className="wf-cta"><button className="wf-btn" disabled={!post.title || !post.body || loading} onClick={() => submitPost(post)}>{loading ? '등록 중...' : '등록하기'}</button></div>
    </>
  );
}

function MyScreen({ profile, go }) {
  return (
    <>
      <TopBar title="내 정보" />
      <div className="wf-scroll my">
        <div className="avatar">W</div>
        <h1>{profile?.name || '축제 메이트'}</h1>
        <p>{profile?.school || '전북대학교'} · {profile?.verified ? '인증 완료' : '인증 대기'}</p>
        <div className="my-stats">
          <div><b>{profile?.matches ?? 0}</b><span>매칭</span></div>
          <div><b>{profile?.reviews ?? 0}</b><span>후기</span></div>
        </div>
        {['매칭 내역', '내가 쓴 후기', '설정', '로그아웃'].map((item) => <button className="menu-row" key={item}>{item}<span>›</span></button>)}
      </div>
      <BottomNav active="my" go={go} />
    </>
  );
}

function TopBar({ title, onBack, right }) {
  return (
    <header className="wf-topbar">
      {onBack ? <button className="wf-iconbtn" onClick={onBack}>‹</button> : <div className="brand-mini"><span>w</span></div>}
      <div className="wf-topbar__title">{title}</div>
      <div className="top-right">{right}</div>
    </header>
  );
}

function BottomNav({ active, go }) {
  const items = [
    ['home', '홈', '⌂'],
    ['intro', '매칭', '✦'],
    ['community', '커뮤니티', '◌'],
    ['my', '마이', '◉'],
  ];
  return (
    <nav className="wf-bottomnav">
      {items.map(([id, label, icon]) => (
        <button key={id} className="wf-bottomnav__item" data-on={active === id} onClick={() => go(id)}>
          <b>{icon}</b><span>{label}</span>
        </button>
      ))}
    </nav>
  );
}

function Stepper({ total, current }) {
  return <div className="wf-stepper">{Array.from({ length: total }).map((_, i) => <div key={i} className="wf-stepper__dot" data-active={i === current} data-complete={i < current} />)}</div>;
}

function StepCard({ no, title, body, icon }) {
  return (
    <article className="step-card">
      <span>{no}</span>
      <div><h3>{title}</h3><p>{body}</p></div>
      <i>{icon}</i>
    </article>
  );
}

function GuideItem({ no, title, body }) {
  return (
    <article className="guide-item">
      <span>{no}</span>
      <div><h2>{title}</h2><p>{body}</p></div>
    </article>
  );
}

function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function ChipGroup({ value, set, items }) {
  return (
    <div className="chip-group">
      {items.map((item) => <button type="button" key={item} data-on={value === item} onClick={() => set(item)}>{item}</button>)}
    </div>
  );
}

export default App;
