import { useState } from 'react';
import TopBar from '../components/TopBar';
import './CompleteScreen.css';

function CompleteScreen({ match, go }) {
  const [copied, setCopied] = useState(false);
  const matchId = match?.id || 'WF-000000';
  const copyId = () => {
    navigator.clipboard.writeText(matchId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <>
      <TopBar title="신청 완료" onBack={() => go('home')} />
      <div className="wf-scroll complete">
        <div className="check-circle">✓</div>
        <h1>매칭 신청 완료!</h1>
        <p>운영자가 신청 정보를 확인한 뒤,<br />축제 시작 전 안내를 드립니다.</p>
        <section className="ticket-card">
          <span>신청번호</span>
          <div className="ticket-id-row">
            <strong>{matchId}</strong>
            <button type="button" className={`copy-btn${copied ? ' copy-btn--done' : ''}`} onClick={copyId}>
              {copied ? '✓ 복사됨' : '복사'}
            </button>
          </div>
          <div className="ticket-notice">
            <p>⚠ 마이페이지 및 커뮤니티 이용 시 신청번호가 필요합니다.⚠</p>
            <p>매칭 진행은 신청번호를 기억하지 않아도 자동으로 진행됩니다.</p>
          </div>
        </section>
        <section className="schedule-card">
          <b>안내 일정</b>
          <p>축제 1일차 17시 · 1차 매칭 DM 발송</p>
          <p>축제 2일차 17시 · 2일차 매칭 DM 발송</p>
          <p>축제 3일차 17시 · 3일차 매칭 DM 발송</p>
        </section>
      </div>
      <div className="wf-cta">
        <button className="wf-btn" onClick={() => go('status')}>매칭 상태 확인</button>
        <button className="link-btn" onClick={() => go('home')}>홈으로</button>
      </div>
    </>
  );
}

export default CompleteScreen;
