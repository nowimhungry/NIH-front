import { useState } from 'react';
import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import './CommunityScreen.css';

function CommunityScreen({ posts, go, openPost, communityAuthorId, registerCommunityUser, loading, t }) {
  const [showGate, setShowGate] = useState(false);
  const [instagram, setInstagram] = useState('');
  const [activeTab, setActiveTab] = useState('전체');

  const visiblePosts = activeTab === '전체' ? posts : posts.filter((post) => post.category === activeTab);
  const sortedPosts = [...visiblePosts].sort((a, b) => {
    if (a.category === '공지' && b.category !== '공지') return -1;
    if (a.category !== '공지' && b.category === '공지') return 1;
    return 0;
  });

  const handleWrite = () => {
    if (!communityAuthorId) { setShowGate(true); return; }
    go('write');
  };

  const handleCommunityJoin = async () => {
    const user = await registerCommunityUser(instagram);
    if (!user) return;
    setShowGate(false);
    setInstagram('');
    go('write');
  };

  return (
    <>
      <TopBar title={t('communityTitle')} right={<button className="icon-only" onClick={handleWrite}>＋</button>} />
      <div className="wf-scroll community">
        <section className="community-hero">
          <h1>{t('communityHero').split('\n').map((line) => <span key={line}>{line}<br /></span>)}</h1>
          <button onClick={handleWrite}>{t('write')}</button>
        </section>
        <div className="tabs">
          {['전체', '후기', '자유'].map((tab) => (
            <button key={tab} data-on={activeTab === tab || undefined} onClick={() => setActiveTab(tab)}>
              {tab === '전체' ? t('all') : tab === '후기' ? t('review') : t('freeBoard')}
            </button>
          ))}
        </div>
        {sortedPosts.map((post) => (
          <article className="post post-clickable" key={post.id} onClick={() => openPost(post)}>
            <span data-category={post.category}>{post.category}</span>
            <h2>{post.title}</h2>
            <p>{post.body}</p>
            <small>{post.createdAt}</small>
          </article>
        ))}
      </div>
      <BottomNav active="community" go={go} t={t} />

      {showGate && (
        <div className="write-gate-overlay" onClick={() => setShowGate(false)}>
          <div className="write-gate" onClick={(e) => e.stopPropagation()}>
            <p className="write-gate-title">{t('gateTitle')}</p>
            <p className="write-gate-desc">{t('gateDesc').split('\n').map((line) => <span key={line}>{line}<br /></span>)}</p>
            <label className="community-join-field">
              <span>{t('instagramId')}</span>
              <input value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder={t('instagramPlaceholder')} />
            </label>
            <div className="write-gate-btns">
              <button className="wf-btn--ghost wf-btn" onClick={() => setShowGate(false)}>{t('cancel')}</button>
              <button className="wf-btn" disabled={!instagram.trim() || loading} onClick={handleCommunityJoin}>{loading ? t('checking') : t('communityJoin')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default CommunityScreen;
