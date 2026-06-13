import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import { statusSteps } from '../constants/matching';
import { tv } from '../i18n';
import './StatusScreen.css';

function StatusScreen({ match, form, refreshMatch, loading, go, myMatchId, matchingClosed, showMatchingClosedModal, locale, t }) {
  const step = match?.step ?? 2;
  const summary = match?.summary || form;
  return (
    <>
      <TopBar title={t('statusTitle')} onBack={() => go('home')} />
      <div className="wf-scroll status">
        {!match ? (
          <div className="empty-card">
            <h2>{myMatchId ? t('loadingMatch') : t('noMatchYet')}</h2>
            <p>{myMatchId ? t('tryAgainLater') : (matchingClosed ? t('matchingClosedNotice') : t('applyFirst'))}</p>
            {!myMatchId && (
              <button className={`wf-btn${matchingClosed ? ' wf-btn--closed' : ''}`} onClick={matchingClosed ? showMatchingClosedModal : (() => go('form'))}>
                {matchingClosed ? t('matchingClosedButton') : t('submitMatching')}
              </button>
            )}
          </div>
        ) : (
          <>
            <section className="status-hero">
              <span className="pulse-dot" />
              <h1>{tv(locale, match.status || 'matching')}</h1>
              <p>{t('expectedGroup')} · {match.eta || t('today1700')}</p>
            </section>
            <div className="status-list">
              {statusSteps.map((item, index) => (
                <div key={item} data-done={index < step}>
                  <span>{index + 1}</span>
                  <p>{tv(locale, item)}</p>
                </div>
              ))}
            </div>
            <section className="summary-card">
              <h2>{t('summary')}</h2>
              <p>{t('timeSlots')}: {(summary.timeSlots || []).map((item) => tv(locale, item)).join(', ') || '-'}</p>
              <p>{t('groupSizeRange')}: {summary.groupSize || '-'}</p>
              <p>{t('contact')}: {summary.contactType || '-'}</p>
            </section>
          </>
        )}
      </div>
      {(match || myMatchId) && <div className="wf-cta"><button className="wf-btn" disabled={loading} onClick={refreshMatch}>{loading ? t('refreshing') : t('refreshStatus')}</button></div>}
      <BottomNav active="intro" go={go} matchingClosed={matchingClosed} showMatchingClosedModal={showMatchingClosedModal} t={t} />
    </>
  );
}

export default StatusScreen;
