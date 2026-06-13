import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import GuideItem from '../components/GuideItem';
import './IntroScreen.css';

function IntroScreen({ go, startMatchForm, matchingClosed, showMatchingClosedModal, t }) {
  return (
    <>
      <TopBar title={t('matchingGuide')} />
      <div className="wf-scroll intro">
        <h1>{t('guideTitle').split('\n').map((line) => <span key={line}>{line}<br /></span>)}</h1>
        {[
          ['01', t('guide1Title'), t('guide1Body')],
          ['02', t('guide2Title'), t('guide2Body')],
          ['03', t('guide3Title'), t('guide3Body')],
        ].map(([no, title, body]) => <GuideItem key={no} no={no} title={title} body={body} />)}
        <div className="faq-card">
          <b>{t('faqQ')}</b>
          <p>{t('faqA')}</p>
        </div>
      </div>
      <div className="wf-cta">
        {matchingClosed && <p className="cta-notice">{t('matchingClosedNotice')}</p>}
        <button className={`wf-btn${matchingClosed ? ' wf-btn--closed' : ''}`} onClick={matchingClosed ? showMatchingClosedModal : (startMatchForm || (() => go('form')))}>
          {matchingClosed ? t('matchingClosedButton') : t('startApply')}
        </button>
      </div>
      <BottomNav active="intro" go={go} matchingClosed={matchingClosed} showMatchingClosedModal={showMatchingClosedModal} t={t} />
    </>
  );
}

export default IntroScreen;
