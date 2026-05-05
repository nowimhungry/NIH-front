function StepCard({ no, title, body, icon, children }) {
  return (
    <article className="step-card">
      <span>{no}</span>
      <div>
        <h3>{title}</h3>
        <p>{body}</p>
        {children}
      </div>
      <i>{icon}</i>
    </article>
  );
}

export default StepCard;
