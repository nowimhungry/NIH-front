import { useState } from 'react';
import TopBar from '../components/TopBar';
import Field from '../components/Field';
import ChipGroup from '../components/ChipGroup';
import './WriteScreen.css';

function WriteScreen({ submitPost, loading, go }) {
  const [post, setPost] = useState({ category: '후기', title: '', body: '' });
  const categoryItems = ['후기', '모집'];

  return (
    <>
      <TopBar title="글쓰기" onBack={() => go('community')} />
      <div className="wf-scroll form">
        <Field label="카테고리"><ChipGroup value={post.category} set={(value) => setPost((prev) => ({ ...prev, category: value }))} items={categoryItems} /></Field>

        <Field label="제목"><input className="wf-input" value={post.title} onChange={(e) => setPost((prev) => ({ ...prev, title: e.target.value }))} placeholder="제목을 입력해주세요" /></Field>
        <Field label="내용"><textarea className="wf-input" value={post.body} onChange={(e) => setPost((prev) => ({ ...prev, body: e.target.value }))} placeholder="축제 이야기를 나눠보세요" rows={8} /></Field>
      </div>
      <div className="wf-cta"><button className="wf-btn" disabled={!post.title || !post.body || loading} onClick={() => submitPost(post)}>{loading ? '등록 중...' : '등록하기'}</button></div>
    </>
  );
}

export default WriteScreen;
