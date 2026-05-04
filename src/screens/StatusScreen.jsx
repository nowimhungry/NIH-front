import TopBar from '../components/TopBar';
import { statusSteps } from '../constants/matching';
import './StatusScreen.css';

function StatusScreen({ match, form, refreshMatch, loading, go }) {
  const step = match?.step ?? 2;
  return (
    <>
      <TopBar title="매칭 진행 상황" onBack={() => go('home')} />
      <div className="wf-scroll status">
        {!match ? (
          <div className="empty-card">
            <h2>아직 신청 내역이 없어요</h2>
            <p>매칭을 먼저 신청하면 진행 상황을 확인할 수 있습니다.</p>
            <button className="wf-btn" onClick={() => go('form')}>매칭 신청하기</button>
          </div>
        ) : (
          <>
            <section className="status-hero">
              <span className="pulse-dot" />
              <h1>매칭 중</h1>
              <p>예상 그룹 공개 · {match.eta || '오늘 17:00'}</p>
            </section>
            <div className="status-list">
              {statusSteps.map((item, index) => (
                <div key={item} data-done={index < step}>
                  <span>{index + 1}</span>
                  <p>{item}</p>
                </div>
              ))}
            </div>
            <section className="summary-card">
              <h2>신청 요약</h2>
              <p>시간대: {form.timeSlots.join(', ') || '-'}</p>
              <p>인원: {form.groupSize}</p>
              <p>연락: {form.contactType}</p>
            </section>
          </>
        )}
      </div>
      {match && <div className="wf-cta"><button className="wf-btn" disabled={loading} onClick={refreshMatch}>{loading ? '확인 중...' : '상태 새로고침'}</button></div>}
    </>
  );
}

export default StatusScreen;
