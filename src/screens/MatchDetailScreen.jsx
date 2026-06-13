import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import { statusSteps } from '../constants/matching';
import { tv } from '../i18n';
import './StatusScreen.css';

const statusLabel = {
  pending: '대기',
  excluded: '제외',
  matching: 'AI',
  completed: '매칭완료',
};

function MatchDetailScreen({ selectedMatch, loading, openMatchDetail, go, matchingClosed, showMatchingClosedModal, locale, t }) {
  const match = selectedMatch;
  const summary = match?.summary || match || {};
  const step = match?.step ?? (match?.status === 'completed' ? 4 : match?.status === 'pending' ? 0 : 2);
  const timeSlotText = (summary.timeSlots || match?.timeSlots || [])
    .map((item) => tv(locale, item))
    .join(', ');

  return (
    <>
      <TopBar title="매칭 상세" onBack={() => go('my')} />
      <div className="wf-scroll status">
        {!match ? (
          <div className="empty-card">
            <h2>매칭 내역을 불러오지 못했습니다.</h2>
            <p>마이페이지에서 다시 선택해주세요.</p>
            <button className="wf-btn" onClick={() => go('my')}>마이페이지로</button>
          </div>
        ) : (
          <>
            <section className="status-hero">
              <span className="pulse-dot" />
              <h1>{statusLabel[match.status] || tv(locale, match.status || 'matching')}</h1>
              <p>{match.id} · {match.eta || t('today1700')}</p>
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
              <p>{t('eventDate')}: {summary.eventDate || match.eventDate || '-'}</p>
              <p>{t('timeSlots')}: {timeSlotText || '-'}</p>
              <p>{t('groupSizeRange')}: {summary.groupSize || match.groupSize || '-'}</p>
              <p>{t('contact')}: {summary.contactType || match.contactType || '-'}</p>
            </section>
          </>
        )}
      </div>
      {match && (
        <div className="wf-cta">
          <button className="wf-btn" disabled={loading} onClick={() => openMatchDetail?.(match.id)}>
            {loading ? t('refreshing') : t('refreshStatus')}
          </button>
        </div>
      )}
      <BottomNav active="my" go={go} matchingClosed={matchingClosed} showMatchingClosedModal={showMatchingClosedModal} t={t} />
    </>
  );
}

export default MatchDetailScreen;
