import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import StepCard from '../components/StepCard';
import './HomeScreen.css';

function HomeScreen({ event, go }) {
  return (
    <>
      <TopBar title="with Festival" />
      <div className="wf-scroll home">
        <div className="hero-badge">JBNU FESTIVAL · MAY 6-8</div>
        <h1>축제 같이 갈 사람,<br /><span>바로 찾아드려요</span></h1>
        <p className="hero-sub">전북대 축제, 혼자 가기 애매할 때<br />with Festi에서 같이 놀 사람을 찾아보세요.</p>

        <section className="event-card">
          <div>
            <strong>{event?.title || '전북대학교 대동제 2026'}</strong>
            <p>{event?.period || '5월 6일 - 8일'}</p>
          </div>
          <div>
            <b>{event?.waitingCount ?? 24}</b>
            <span>지금 매칭 대기중</span>
          </div>
        </section>

        <h2 className="section-title">어떻게 진행되나요?</h2>
        <StepCard no="01" title="간단 정보 입력" body="회원가입 없이 1분이면 끝" icon="✎" />
        <StepCard no="02" title="AI + 운영자 매칭" body="성향·시간대 맞는 그룹 구성" icon="✣" />
        <StepCard no="03" title="DM으로 안내" body="AI로 분석한 그룹을 매칭시켜드립니다" icon="□" />
      </div>
      <div className="wf-cta">
        <button className="wf-btn" onClick={() => go('intro')}>매칭 시작하기</button>
        <button className="link-btn" onClick={() => go('community')}>커뮤니티 둘러보기 →</button>
      </div>
      <BottomNav active="home" go={go} />
    </>
  );
}

export default HomeScreen;
