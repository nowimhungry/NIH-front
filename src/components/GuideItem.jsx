function GuideItem({ no, title, body }) {
  return (
    <article className="guide-item">
      <span>{no}</span>
      <div><h2>{title}</h2><p>{body}</p></div>
    </article>
  );
}

export default GuideItem;
