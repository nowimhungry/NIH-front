function StepCard({ no, title, body, icon }) {
  return (
    <article className="step-card">
      <span>{no}</span>
      <div><h3>{title}</h3><p>{body}</p></div>
      <i>{icon}</i>
    </article>
  );
}

export default StepCard;
