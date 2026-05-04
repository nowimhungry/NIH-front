function Comment({ name, body }) {
  return (
    <article className="comment">
      <b>{name}</b>
      <p>{body}</p>
    </article>
  );
}

export default Comment;
