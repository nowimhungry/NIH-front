import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import StepCard from '../components/StepCard';
import gemmaIcon from '../../public/gemma-icon.png';
import './HomeScreen.css';

function HomeScreen({ event, go, t }) {
  return (
    <>
      <TopBar title="with Festival" />
      <div className="wf-scroll home">
        <div className="hero-badge">JBNU FESTIVAL · MAY 6-8</div>
        <h1>{t('homeHeroTitleA')}<br /><span>{t('homeHeroTitleB')}</span></h1>
        <p className="hero-sub">{t('homeHeroSub').split('\n').map((line) => <span key={line}>{line}<br /></span>)}</p>

        <section className="event-card">
          <div>
            <strong>{event?.title || '전북대학교 대동제 2026'}</strong>
            <p>{event?.period || '5월 6일 - 8일'}</p>
          </div>
          <div>
            <b>{event?.waitingCount ?? 24}</b>
            <span>{t('waitingNow')}</span>
          </div>
        </section>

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
        <button className="wf-btn" onClick={() => go('intro')}>{t('startMatching')}</button>
        <button className="link-btn" onClick={() => go('community')}>{t('browseCommunity')}</button>
      </div>
      <BottomNav active="home" go={go} t={t} />
    </>
  );
}

export default HomeScreen;
