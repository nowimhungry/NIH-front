import TopBar from '../components/TopBar';
import Comment from '../components/Comment';
import './PostDetailScreen.css';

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

export default PostDetailScreen;
