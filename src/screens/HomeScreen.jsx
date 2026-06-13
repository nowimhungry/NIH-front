import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import StepCard from '../components/StepCard';
import gemmaIcon from '../../public/gemma-icon.png';
import './HomeScreen.css';

function HomeScreen({ event, go, startNewMatch, matchingClosed, showMatchingClosedModal, t }) {
  return (
    <>
      <TopBar title="with Festi" />
      <div className="wf-scroll home">
        <div className="hero-badge">JBNU FESTIVAL · MAY 6-8</div>
        <h1>{t('homeHeroTitleA')}<br /><span>{t('homeHeroTitleB')}</span></h1>
        <p className="hero-sub">{t('homeHeroSub').split('\n').map((line) => <span key={line}>{line}<br /></span>)}</p>

        {(event?.title || event?.period) && (
          <section className="event-card">
            {event?.title && <strong>{event.title}</strong>}
            {event?.period && <p>{event.period}</p>}
          </section>
        )}

        <h2 className="section-title">{t('howItWorks')}</h2>
        <StepCard no="01" title={t('simpleInfo')} body={t('simpleInfoBody')} icon="✎" />
        <StepCard no="02" title={t('aiAdminMatching')} body={t('aiAdminMatchingBody')} icon="✣" />
        <StepCard no="03" title={t('dmGuide')} body={t('dmGuideBody')} icon="□" />
        <section className="gemma-note" aria-label={t('gemmaModelTitle')}>
          <img src={gemmaIcon} alt="Google Gemma" />
          <div>
            <strong>{t('gemmaModelTitle')}</strong>
            <small>{t('gemmaModelDesc')}</small>
            <code>{t('gemmaModelName')}</code>
          </div>
        </section>
      </div>
      <div className="wf-cta">
        {matchingClosed && <p className="cta-notice">{t('matchingClosedNotice')}</p>}
        <button className={`wf-btn${matchingClosed ? ' wf-btn--closed' : ''}`} onClick={matchingClosed ? showMatchingClosedModal : (startNewMatch || (() => go('intro')))}>
          {matchingClosed ? t('matchingClosedButton') : t('startMatching')}
        </button>
        <button className="link-btn" onClick={() => go('community')}>{t('browseCommunity')}</button>
      </div>
      <BottomNav active="home" go={go} matchingClosed={matchingClosed} showMatchingClosedModal={showMatchingClosedModal} t={t} />
    </>
  );
}

export default HomeScreen;
