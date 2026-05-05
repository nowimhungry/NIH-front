import { useEffect, useState } from 'react';
import TopBar from '../components/TopBar';
import './PostDetailScreen.css';

function PostDetailScreen({
  selectedPost,
  go,
  myMatchId,
  communityUserId,
  communityAuthorId,
  deletePost,
  updatePost,
  loadPostMessages,
  sendPostMessage,
  postMessages,
  loading,
  t,
}) {
  const post = selectedPost || {
    category: '커뮤니티',
    title: t('postNotFound'),
    body: t('postNotFoundBody'),
    createdAt: '-',
  };
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ title: post.title, body: post.body });
  const [chatDraft, setChatDraft] = useState('');
  const canManage = post.authorId && [myMatchId, communityUserId].filter(Boolean).includes(post.authorId);

  useEffect(() => {
    setEditing(false);
    setDraft({ title: post.title, body: post.body });
    if (post.id) loadPostMessages(post.id);
  }, [post.id, post.title, post.body]);

  const save = async () => {
    await updatePost(post.id, draft, post.authorId);
    setEditing(false);
  };

  const sendChat = async () => {
    const body = chatDraft.trim();
    if (!body) return;
    await sendPostMessage(post.id, body);
    setChatDraft('');
  };

  return (
    <>
      <TopBar title={t('postTitle')} onBack={() => go('community')} />
      <div className="wf-scroll post-detail">
        <article className="post-detail-card">
          <span data-category={post.category}>{post.category}</span>
          {editing ? (
            <>
              <input className="wf-input post-edit-title" value={draft.title} onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))} />
              <textarea className="wf-input post-edit-body" value={draft.body} onChange={(e) => setDraft((prev) => ({ ...prev, body: e.target.value }))} rows={8} />
            </>
          ) : (
            <>
              <h1>{post.title}</h1>
              <p className="post-meta">{post.createdAt}</p>
              <div className="post-body">{post.body}</div>
            </>
          )}
          {canManage && (
            <div className="post-actions">
              {editing ? (
                <>
                  <button className="post-action post-action--ghost" disabled={loading} onClick={() => { setEditing(false); setDraft({ title: post.title, body: post.body }); }}>{t('cancel')}</button>
                  <button className="post-action" disabled={loading || !draft.title.trim() || !draft.body.trim()} onClick={save}>{loading ? t('saving') : t('save')}</button>
                </>
              ) : (
                <>
                  <button className="post-action post-action--ghost" disabled={loading} onClick={() => setEditing(true)}>{t('edit')}</button>
                  <button className="post-action post-action--danger" disabled={loading} onClick={() => deletePost(post.id, post.authorId)}>{loading ? t('deleting') : t('delete')}</button>
                </>
              )}
            </div>
          )}
        </article>
        <section className="post-chat">
          <div className="post-chat__head">
            <h2>{t('chat')}</h2>
            <span>{postMessages.length}</span>
          </div>
          <div className="post-chat__list">
            {postMessages.length ? postMessages.map((message) => (
              <article className="chat-message" key={message.id} data-mine={[myMatchId, communityUserId].filter(Boolean).includes(message.authorId) || undefined}>
                <p>{message.body}</p>
                <small>{message.authorId} · {message.createdAt}</small>
              </article>
            )) : <p className="chat-empty">{t('chatEmpty')}</p>}
          </div>
          {communityAuthorId ? (
            <div className="chat-form">
              <input value={chatDraft} onChange={(e) => setChatDraft(e.target.value)} placeholder={t('chatPlaceholder')} onKeyDown={(e) => { if (e.key === 'Enter') sendChat(); }} />
              <button disabled={!chatDraft.trim() || loading} onClick={sendChat}>{t('send')}</button>
            </div>
          ) : (
            <p className="chat-login-note">{t('chatLoginRequired')}</p>
          )}
        </section>
      </div>
    </>
  );
}

export default PostDetailScreen;
