import { useEffect, useState } from 'react';
import TopBar from '../components/TopBar';
import './PostDetailScreen.css';

function PostDetailScreen({
  selectedPost,
  go,
  myMatchId,
  communityUserId,
  deletePost,
  updatePost,
  loading,
  moderationLoading,
  t,
}) {
  const post = selectedPost || {
    id: null,
    category: '커뮤니티',
    title: t('postNotFound'),
    body: t('postNotFoundBody'),
    createdAt: '-',
  };
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ title: post.title, body: post.body });
  const canManage = post.authorId && [myMatchId, communityUserId].filter(Boolean).includes(post.authorId);

  useEffect(() => {
    setEditing(false);
    setDraft({ title: post.title, body: post.body });
  }, [post.id, post.title, post.body]);

  const save = async () => {
    await updatePost(post.id, draft, post.authorId);
    setEditing(false);
  };

  const [comments, setComments] = useState([]);
  const [commentBody, setCommentBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!post.id) return;
    api.getComments(post.id).then(setComments).catch(() => {});
  }, [post.id]);

  const handleSubmit = async () => {
    if (!commentBody.trim() || submitting) return;
    setSubmitting(true);
    try {
      const created = await api.createComment(post.id, { body: commentBody.trim(), authorId: myMatchId || '' });
      setComments((prev) => [...prev, created]);
      setCommentBody('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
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
                  <button className="post-action" disabled={loading || !draft.title.trim() || !draft.body.trim()} onClick={save}>{moderationLoading ? t('llmModerating') : loading ? t('saving') : t('save')}</button>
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
      </div>
    </>
  );
}

export default PostDetailScreen;
