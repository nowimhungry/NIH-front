function Field({ label, note, children }) {
  return (
    <label className="field">
      <span className="field-label">
        <span>{label}</span>
        {note}
      </span>
      {children}
    </label>
  );
}

export default Field;
