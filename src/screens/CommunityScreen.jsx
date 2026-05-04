import { useState } from 'react';
import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import './CommunityScreen.css';

const TABS = ['전체', '후기', '모집'];

function CommunityScreen({ posts, go, openPost, myMatchId }) {
  const [showGate, setShowGate] = useState(false);
  const [activeTab, setActiveTab] = useState('전체');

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
    if (!myMatchId) { setShowGate(true); return; }
    go('write');
  };

  return (
    <>
      <TopBar title="커뮤니티" right={<button className="icon-only" onClick={handleWrite}>＋</button>} />
      <div className="wf-scroll community">
        <section className="community-hero">
          <h1>같이 축제 즐긴 사람들과<br />후기·모임을 나눠보세요</h1>
          <button onClick={handleWrite}>글쓰기</button>
        </section>
        <div className="tabs">
          {TABS.map((tab) => (
            <button key={tab} data-on={activeTab === tab} onClick={() => setActiveTab(tab)}>{tab}</button>
          ))}
        </div>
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

      {showGate && (
        <div className="write-gate-overlay" onClick={() => setShowGate(false)}>
          <div className="write-gate" onClick={(e) => e.stopPropagation()}>
            <p className="write-gate-title">신청번호 인증이 필요합니다</p>
            <p className="write-gate-desc">글쓰기는 매칭 신청자만 이용할 수 있습니다.<br />마이페이지에서 신청번호를 입력해주세요.</p>
            <div className="write-gate-btns">
              <button className="wf-btn--ghost wf-btn" onClick={() => setShowGate(false)}>취소</button>
              <button className="wf-btn" onClick={() => { setShowGate(false); go('my'); }}>마이페이지로</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default CommunityScreen;
