import { useState } from 'react';
import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import './MyScreen.css';

function MyScreen({ myMatchId, saveMatchId, match, go, locale, t }) {
  const [inputId, setInputId] = useState('');
  const [inputError, setInputError] = useState('');

  const confirm = () => {
    const trimmed = inputId.trim().toUpperCase();
    if (!trimmed) { setInputError(t('idRequired')); return; }
    if (!trimmed.startsWith('WF-')) { setInputError(t('idInvalid')); return; }
    saveMatchId(trimmed);
    setInputId('');
    setInputError('');
  };

  const reset = () => {
    saveMatchId('');
  };

  if (!myMatchId) {
    return (
      <>
        <TopBar title={t('myTitle')} />
        <div className="wf-scroll my">
          <div className="my-gate">
            <div className="my-gate-icon">ID</div>
            <h2>{t('verifyById')}</h2>
            <p>{t('verifyDesc').split('\n').map((line) => <span key={line}>{line}<br /></span>)}</p>
            <input
              className="wf-input"
              value={inputId}
              onChange={(e) => { setInputId(e.target.value); setInputError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && confirm()}
              placeholder={t('matchIdPlaceholder')}
            />
            {inputError && <p className="my-gate-error">{inputError}</p>}
            <button className="wf-btn" onClick={confirm}>{t('confirm')}</button>
            <p className="my-gate-hint">{t('idHint')}</p>
          </div>
        </div>
        <BottomNav active="my" go={go} t={t} />
      </>
    );
  }

  const displayMatch = match?.id === myMatchId ? match : null;

  return (
    <>
      <TopBar title={t('myTitle')} />
      <div className="wf-scroll my">
        <div className="my-id-card">
          <span className="my-id-label">{t('matchId')}</span>
          <strong className="my-id-value">{myMatchId}</strong>
          {displayMatch && (
            <div className="my-id-status">
              {t('matchStatus')}: <b>{displayMatch.status === 'matching' ? t('matchingNow') : displayMatch.status}</b>
            </div>
          )}
        </div>

        <div className="my-stats">
          <div>
            <b>{displayMatch ? 1 : 0}</b>
            <span>{t('matchApply')}</span>
          </div>
          <div>
            <b>0</b>
            <span>{t('myReviews')}</span>
          </div>
        </div>

        <button className="menu-row" onClick={() => go('status')}>
          {t('matchHistory')}<span>›</span>
        </button>
        <button className="menu-row" onClick={() => {}}>
          {t('myWrittenReviews')}<span>›</span>
        </button>
        <button className="menu-row menu-row--danger" onClick={reset}>
          {t('resetId')}<span>›</span>
        </button>
      </div>
      <BottomNav active="my" go={go} t={t} />
    </>
  );
}

export default MyScreen;
