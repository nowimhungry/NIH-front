function TopBar({ title, onBack, right }) {
  return (
    <header className="wf-topbar">
      {onBack ? <button className="wf-iconbtn" onClick={onBack}>‹</button> : <div className="brand-mini"><span>w</span></div>}
      <div className="wf-topbar__title">{title}</div>
      <div className="top-right">{right}</div>
    </header>
  );
}

export default TopBar;
