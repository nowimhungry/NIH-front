import { useEffect, useRef, useState } from 'react';
import TopBar from '../components/TopBar';
import Comment from '../components/Comment';
import { api } from '../services/api';
import './PostDetailScreen.css';

function PostDetailScreen({ selectedPost, myMatchId, go }) {
  const post = selectedPost || {
    id: null,
    category: '커뮤니티',
    title: '게시글을 찾을 수 없습니다',
    body: '목록에서 다시 게시글을 선택해주세요.',
    createdAt: '-',
    comments: 0,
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
          {comments.map((c) => (
            <Comment key={c.id} name={c.name} body={c.body} />
          ))}
          {comments.length === 0 && <p className="no-comments">첫 댓글을 남겨보세요.</p>}
          <div className="comment-input">
            <input
              ref={inputRef}
              className="wf-input"
              placeholder="댓글을 입력하세요"
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={submitting}
            />
            <button onClick={handleSubmit} disabled={!commentBody.trim() || submitting}>
              {submitting ? '...' : '등록'}
            </button>
          </div>
        </section>
      </div>
    </>
  );
}

export default PostDetailScreen;
