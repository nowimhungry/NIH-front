import TopBar from '../components/TopBar';
import GuideItem from '../components/GuideItem';
import './IntroScreen.css';

function IntroScreen({ go }) {
  return (
    <>
      <TopBar title="매칭 안내" onBack={() => go('home')} />
      <div className="wf-scroll intro">
        <h1>매칭은 이렇게<br />진행됩니다</h1>
        {[
          ['01', '정보를 입력해요', '성별, 학번, 시간대, 연락 수단을 입력합니다.'],
          ['02', '매칭을 시작해요', '입력한 정보를 토대로 AI가 그룹을 매칭합니다.'],
          ['03', '연락해요!', '상대 그룹과 연락하여 소통해요!'],
        ].map(([no, title, body]) => <GuideItem key={no} no={no} title={title} body={body} />)}
        <div className="faq-card">
          <b>Q. 남녀 혼성도 신청 가능한가요?</b>
          <p>네. 신청 정보에 남녀 혼성을 기입해주시면 혼성 그룹과 매칭해드립니다!</p>
        </div>
      </div>
      <div className="wf-cta"><button className="wf-btn" onClick={() => go('form')}>신청 시작</button></div>
    </>
  );
}

export default IntroScreen;
