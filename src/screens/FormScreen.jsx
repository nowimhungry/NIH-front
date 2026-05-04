import { useState } from 'react';
import TopBar from '../components/TopBar';
import Stepper from '../components/Stepper';
import Field from '../components/Field';
import ChipGroup from '../components/ChipGroup';
import { colleges, timeSlots } from '../constants/matching';
import './FormScreen.css';

function FormScreen({ form, setForm, submitMatch, loading, go }) {
  const [step, setStep] = useState(0);
  const [collegeOpen, setCollegeOpen] = useState(false);
  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const toggleTime = (time) => {
    setForm((prev) => ({
      ...prev,
      timeSlots: prev.timeSlots.includes(time)
        ? prev.timeSlots.filter((item) => item !== time)
        : [...prev.timeSlots, time],
    }));
  };

  const pages = [
    (
      <>
        <Field label="출생연도"><input className="wf-input" value={form.birthYear} onChange={(e) => update('birthYear', e.target.value)} placeholder="예: 2000" /></Field>
        <Field label="성별">
          <ChipGroup value={form.gender} set={(value) => { update('gender', value); if (value !== '혼성') update('genderMix', ''); }} items={['여성', '남성', '혼성']} />
          {form.gender === '혼성' && (
            <div className="gender-mix-panel">
              <ChipGroup value={form.genderMix} set={(value) => update('genderMix', value)} items={['남자 다수', '여자 다수', '남자:여자 반반']} />
            </div>
          )}
        </Field>
        <Field label="학번"><input className="wf-input" value={form.studentNo} onChange={(e) => update('studentNo', e.target.value)} placeholder="예: 27" /></Field>
        <Field label="단과대">
          <button type="button" className={`wf-input college-toggle${collegeOpen ? ' college-toggle--open' : ''}`} onClick={() => setCollegeOpen((v) => !v)}>
            <span className={form.college ? '' : 'college-placeholder'}>{form.college || '단과대를 선택해주세요'}</span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
          {collegeOpen && (
            <div className="college-panel">
              <div className="chip-group">
                {colleges.map((college) => (
                  <button type="button" key={college} data-on={form.college === college} onClick={() => { update('college', college); setCollegeOpen(false); }}>
                    {college}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Field>
      </>
    ),
    (
      <>
        <Field label="MBTI (선택)"><input className="wf-input" value={form.mbti} onChange={(e) => update('mbti', e.target.value.toUpperCase())} placeholder="예: ENFP" /></Field>
        <Field label="참여 가능 시간대">
          <div className="time-grid">
            {timeSlots.map(([label, hint]) => (
              <button key={label} className="time-chip" data-on={form.timeSlots.includes(label)} onClick={() => toggleTime(label)}>
                <b>{label}</b><span>{hint}</span>
              </button>
            ))}
          </div>
        </Field>
        <Field label="총 인원 (본인 포함)"><ChipGroup value={form.groupSize} set={(value) => update('groupSize', value)} items={['1명','2명','3명', '4명','5명','6명','7명', '상관없음']} /></Field>
      </>
    ),
    (
      <>
        <Field label="연락 수단"><ChipGroup value={form.contactType} set={(value) => update('contactType', value)} items={['instagram', 'kakao']} /></Field>
        <Field label={form.contactType === 'instagram' ? '인스타그램 ID' : '카카오 오픈채팅 링크'}>
          <input className="wf-input" value={form.contact} onChange={(e) => update('contact', e.target.value)} placeholder={form.contactType === 'instagram' ? '@ 없이 입력해주세요' : 'open.kakao.com/...'} />
        </Field>
        <Field label="사용 언어"><ChipGroup value={form.language} set={(value) => update('language', value)} items={['한국어', 'English']} /></Field>
        <Field label="국적"><input className="wf-input" value={form.nationality} onChange={(e) => update('nationality', e.target.value)} /></Field>
      </>
    ),
    (
      <>
        <Field label="매칭 선호"><ChipGroup value={form.preference} set={(value) => update('preference', value)} items={['한국인', '외국인', '상관없음']} /></Field>
        <label className="agree">
          <input type="checkbox" checked={form.agree} onChange={(e) => update('agree', e.target.checked)} />
          <span>개인정보 수집·이용에 동의합니다.</span>
        </label>
        <p className="privacy">연락처는 매칭 안내 목적으로만 사용되고 축제 종료 후 삭제됩니다.</p>
      </>
    ),
  ];

  return (
    <>
      <TopBar title="매칭 정보" onBack={() => go('intro')} />
      <Stepper total={4} current={step} />
      <div className="wf-scroll form">
        <p className="step-label">{['기본 정보', '성향 · 시간', '연락 수단', '선호'][step]}</p>
        {pages[step]}
      </div>
      <div className="wf-cta two">
        <button className="wf-btn wf-btn--ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>이전</button>
        <button className="wf-btn" disabled={loading} onClick={() => step === 3 ? submitMatch() : setStep(step + 1)}>
          {step === 3 ? (loading ? '신청 중...' : '매칭 신청하기') : '다음'}
        </button>
      </div>
    </>
  );
}

export default FormScreen;
