import { useState } from 'react';
import TopBar from '../components/TopBar';
import Field from '../components/Field';
import './WriteScreen.css';

function WriteScreen({ submitPost, loading, go, t }) {
  const [post, setPost] = useState({ category: '후기', title: '', body: '' });

  return (
    <>
      <TopBar title={t('writeTitle')} onBack={() => go('community')} />
      <div className="wf-scroll form">
        <Field label={t('title')}><input className="wf-input" value={post.title} onChange={(e) => setPost((prev) => ({ ...prev, title: e.target.value }))} placeholder={t('titlePlaceholder')} /></Field>
        <Field label={t('body')}><textarea className="wf-input" value={post.body} onChange={(e) => setPost((prev) => ({ ...prev, body: e.target.value }))} placeholder={t('bodyPlaceholder')} rows={8} /></Field>
      </div>
      <div className="wf-cta"><button className="wf-btn" disabled={!post.title || !post.body || loading} onClick={() => submitPost(post)}>{loading ? t('posting') : t('postSubmit')}</button></div>
    </>
  );
}

export default WriteScreen;
