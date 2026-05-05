function BottomNav({ active, go, t }) {
  const items = [
    ['home', t('navHome'), '⌂'],
    ['intro', t('navMatch'), '✦'],
    ['community', t('navCommunity'), '◌'],
    ['my', t('navMy'), '◉'],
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
