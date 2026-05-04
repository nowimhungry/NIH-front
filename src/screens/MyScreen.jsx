import { useState } from 'react';
import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import './MyScreen.css';

function MyScreen({ myMatchId, saveMatchId, match, go }) {
  const [inputId, setInputId] = useState('');
  const [inputError, setInputError] = useState('');

  const confirm = () => {
    const trimmed = inputId.trim().toUpperCase();
    if (!trimmed) { setInputError('신청번호를 입력해주세요.'); return; }
    if (!trimmed.startsWith('WF-')) { setInputError('올바른 신청번호 형식이 아닙니다. (예: WF-123456)'); return; }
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
        <TopBar title="내 정보" />
        <div className="wf-scroll my">
          <div className="my-gate">
            <div className="my-gate-icon">ID</div>
            <h2>신청번호로 인증하기</h2>
            <p>매칭 신청 시 받은 신청번호를 입력하면<br />매칭 내역과 내가 쓴 후기를 확인할 수 있어요.</p>
            <input
              className="wf-input"
              value={inputId}
              onChange={(e) => { setInputId(e.target.value); setInputError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && confirm()}
              placeholder="신청번호 입력 (예: WF-123456)"
            />
            {inputError && <p className="my-gate-error">{inputError}</p>}
            <button className="wf-btn" onClick={confirm}>확인하기</button>
            <p className="my-gate-hint">신청번호는 매칭 신청 완료 화면에서 확인할 수 있습니다.</p>
          </div>
        </div>
        <BottomNav active="my" go={go} />
      </>
    );
  }

  const displayMatch = match?.id === myMatchId ? match : null;

  return (
    <>
      <TopBar title="내 정보" />
      <div className="wf-scroll my">
        <div className="my-id-card">
          <span className="my-id-label">신청번호</span>
          <strong className="my-id-value">{myMatchId}</strong>
          {displayMatch && (
            <div className="my-id-status">
              매칭 상태: <b>{displayMatch.status === 'matching' ? '매칭 중' : displayMatch.status}</b>
            </div>
          )}
        </div>

        <div className="my-stats">
          <div>
            <b>{displayMatch ? 1 : 0}</b>
            <span>매칭 신청</span>
          </div>
          <div>
            <b>0</b>
            <span>작성 후기</span>
          </div>
        </div>

        <button className="menu-row" onClick={() => go('status')}>
          매칭 내역<span>›</span>
        </button>
        <button className="menu-row" onClick={() => {}}>
          내가 쓴 후기<span>›</span>
        </button>
        <button className="menu-row menu-row--danger" onClick={reset}>
          신청번호 초기화<span>›</span>
        </button>
      </div>
      <BottomNav active="my" go={go} />
    </>
  );
}

export default MyScreen;
