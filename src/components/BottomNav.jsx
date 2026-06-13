function BottomNav({ active, go, matchingClosed, showMatchingClosedModal, t }) {
  const items = [
    ['home', t('navHome'), '⌂'],
    ['intro', t('navMatch'), '✦'],
    ['community', t('navCommunity'), '◌'],
    ['my', t('navMy'), '◉'],
  ];
  return (
    <nav className="wf-bottomnav">
      {items.map(([id, label, icon]) => {
        const isClosedMatchTab = id === 'intro' && matchingClosed;
        return (
          <button
            key={id}
            className="wf-bottomnav__item"
            data-on={active === id}
            data-closed={isClosedMatchTab || undefined}
            aria-label={isClosedMatchTab ? `${label} ${t('matchingClosedNotice')}` : label}
            onClick={() => (isClosedMatchTab ? showMatchingClosedModal?.() : go(id))}
          >
            <b>{icon}</b><span data-closed-label={isClosedMatchTab ? t('matchingClosedBadge') : undefined}>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default BottomNav;
