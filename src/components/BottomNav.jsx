function BottomNav({ active, go }) {
  const items = [
    ['home', '홈', '⌂'],
    ['intro', '매칭', '✦'],
    ['community', '커뮤니티', '◌'],
    ['my', '마이', '◉'],
  ];
  return (
    <nav className="wf-bottomnav">
      {items.map(([id, label, icon]) => (
        <button key={id} className="wf-bottomnav__item" data-on={active === id} onClick={() => go(id)}>
          <b>{icon}</b><span>{label}</span>
        </button>
      ))}
    </nav>
  );
}

export default BottomNav;
