import { useState } from 'react';
import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import Stepper from '../components/Stepper';
import Field from '../components/Field';
import ChipGroup from '../components/ChipGroup';
import { colleges, emptyForm, festivalDates, groupSizeNumbers, timeSlots } from '../constants/matching';
import { option, tv } from '../i18n';
import { api } from '../services/api';
import './FormScreen.css';

function FormScreen({ form, setForm, submitMatch, loading, go, matchingClosed, showMatchingClosedModal, locale, t, verifyOpenChat }) {
  const [step, setStep] = useState(0);
  const [collegeOpen, setCollegeOpen] = useState(false);
  const [birthYearDraft, setBirthYearDraft] = useState('');
  const [studentNoDraft, setStudentNoDraft] = useState('');
  const [formNotice, setFormNotice] = useState('');
  const [openChatVerified, setOpenChatVerified] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpQuestion, setHelpQuestion] = useState('');
  const [helpAnswer, setHelpAnswer] = useState('');
  const [helpLoading, setHelpLoading] = useState(false);
  const [helpError, setHelpError] = useState('');
  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const splitOrderedValues = (value) => (value ? value.split(', ').filter(Boolean) : []);
  const countValue = (items, value) => items.filter((item) => item === value).length;
  const maxOwnMembers = Number(form.groupSizeMin) || 0;
  const mbtiOptions = ['ENFP', 'ENFJ', 'ENTP', 'ENTJ', 'ESFP', 'ESFJ', 'ESTP', 'ESTJ', 'INFP', 'INFJ', 'INTP', 'INTJ', 'ISFP', 'ISFJ', 'ISTP', 'ISTJ'];
  const formatGroupSize = (min, max) => (min === max ? `${min}명` : `${min}-${max}명`);
  const maxTargetMembers = Math.max(1, 8 - (Number(form.groupSizeMin) || 1));
  const ownGroupSizeOptions = groupSizeNumbers.filter((number) => number < 8);
  const targetGroupSizeOptions = groupSizeNumbers.filter((number) => number <= maxTargetMembers);
  const updateOwnGroupSize = (value) => {
    if (!value) {
      setForm((prev) => ({ ...prev, birthYear: '', ownNationality: '', gender: '', studentNo: '', college: '', mbti: '', groupSizeMin: '', groupSizeMax: '', groupSize: '', targetGroupSizeMin: 1, targetGroupSizeMax: 7, targetGroupSize: '1-7명' }));
      return;
    }
    const number = Number(value);
    setForm((prev) => {
      const birthYearsInOrder = splitOrderedValues(prev.birthYear).slice(0, number);
      const ownNationalitiesInOrder = splitOrderedValues(prev.ownNationality).slice(0, number);
      const gendersInOrder = splitOrderedValues(prev.gender).slice(0, number);
      const studentNosInOrder = splitOrderedValues(prev.studentNo).slice(0, number);
      const collegesInOrder = prev.college ? prev.college.split(', ').filter(Boolean).slice(0, number) : [];
      const mbtisInOrder = splitOrderedValues(prev.mbti).slice(0, number);
      const nextTargetMax = Math.max(1, 8 - number);
      const targetMin = Math.min(Number(prev.targetGroupSizeMin) || 1, nextTargetMax);
      const targetMax = Math.min(Number(prev.targetGroupSizeMax) || nextTargetMax, nextTargetMax);
      return {
        ...prev,
        birthYear: birthYearsInOrder.join(', '),
        ownNationality: ownNationalitiesInOrder.join(', '),
        gender: gendersInOrder.join(', '),
        studentNo: studentNosInOrder.join(', '),
        college: collegesInOrder.join(', '),
        mbti: mbtisInOrder.join(', '),
        groupSizeMin: number,
        groupSizeMax: number,
        groupSize: `${number}명`,
        targetGroupSizeMin: targetMin,
        targetGroupSizeMax: targetMax,
        targetGroupSize: formatGroupSize(targetMin, targetMax),
      };
    });
  };
  const updateTargetGroupSize = (key, value) => {
    const number = Number(value);
    setForm((prev) => {
      const limit = Math.max(1, 8 - (Number(prev.groupSizeMin) || 1));
      const clamped = Math.min(number, limit);
      const next = { ...prev, [key]: clamped };
      if (key === 'targetGroupSizeMin' && clamped > next.targetGroupSizeMax) next.targetGroupSizeMax = clamped;
      if (key === 'targetGroupSizeMax' && clamped < next.targetGroupSizeMin) next.targetGroupSizeMin = clamped;
      next.targetGroupSizeMin = Math.min(next.targetGroupSizeMin, limit);
      next.targetGroupSizeMax = Math.min(next.targetGroupSizeMax, limit);
      next.targetGroupSize = formatGroupSize(next.targetGroupSizeMin, next.targetGroupSizeMax);
      return next;
    });
  };
  const selectedGenders = splitOrderedValues(form.gender);
  const selectedColleges = splitOrderedValues(form.college);
  const selectedBirthYears = splitOrderedValues(form.birthYear);
  const selectedOwnNationalities = splitOrderedValues(form.ownNationality);
  const selectedStudentNos = splitOrderedValues(form.studentNo);
  const selectedMbtis = splitOrderedValues(form.mbti);
  const canAddOwnValue = (items) => maxOwnMembers > 0 && items.length < maxOwnMembers;
  const removeLastOrderedValue = (key) => {
    setForm((prev) => {
      const selected = splitOrderedValues(prev[key]);
      return { ...prev, [key]: selected.slice(0, -1).join(', ') };
    });
  };
  const showMemberCountNotice = () => {
    setFormNotice(t('memberCountRequiredNotice'));
    window.clearTimeout(showMemberCountNotice.timer);
    showMemberCountNotice.timer = window.setTimeout(() => setFormNotice(''), 1800);
  };
  const addInputValue = (key, value, clearDraft) => {
    if (!maxOwnMembers) {
      showMemberCountNotice();
      return;
    }
    const nextValue = value.trim().toUpperCase();
    if (!nextValue) return;
    setForm((prev) => {
      const selected = splitOrderedValues(prev[key]);
      if (!canAddOwnValue(selected)) return prev;
      return { ...prev, [key]: [...selected, nextValue].join(', ') };
    });
    clearDraft('');
  };
  const isEmptyApplication = JSON.stringify(form) === JSON.stringify(emptyForm);
  const goBack = () => {
    if (step > 0) {
      setStep(step - 1);
      return;
    }
    if (isEmptyApplication) {
      go('intro');
      return;
    }
    go('intro');
  };
  const askHelp = async () => {
    const question = helpQuestion.trim();
    if (!question) return;
    setHelpLoading(true);
    setHelpError('');
    setHelpAnswer('');
    try {
      const result = await api.askHelp(question, `application-step-${step + 1}`);
      setHelpAnswer(result.answer || '답변을 생성하지 못했습니다.');
    } catch (error) {
      setHelpError(error.message || '도움말 답변을 불러오지 못했습니다.');
    } finally {
      setHelpLoading(false);
    }
  };
  const GuideBanner = ({ title, body }) => (
    <div className="form-guide-banner form-guide-banner--solid">
      <div>
        <strong>{title}</strong>
        <span>{body}</span>
      </div>
      <button className="form-help-trigger" type="button" aria-label="도움말 질문" onClick={() => setHelpOpen(true)}>?</button>
    </div>
  );
  const updateOrderedValue = (key, value) => {
    if (!maxOwnMembers) {
      showMemberCountNotice();
      return;
    }
    setForm((prev) => {
      const selected = splitOrderedValues(prev[key]);
      if (!canAddOwnValue(selected)) return prev;
      const next = [...selected, value];
      return { ...prev, [key]: next.join(', ') };
    });
  };
  const toggleTime = (time) => {
    setForm((prev) => ({
      ...prev,
      timeSlots: prev.timeSlots.includes(time)
        ? prev.timeSlots.filter((item) => item !== time)
        : [...prev.timeSlots, time],
    }));
  };
  const normalizedContact = form.contact.trim().replace(/^@+/, '').toLowerCase();
  const normalizedOpenChat = form.openChatUrl.trim();
  const isInstagramValid = /^[a-z0-9._]{1,30}$/i.test(normalizedContact)
    && !normalizedContact.startsWith('.')
    && !normalizedContact.endsWith('.')
    && !normalizedContact.includes('..');
  const isOpenChatVerified = Boolean(normalizedOpenChat && openChatVerified === normalizedOpenChat);
  const isContactReady = Boolean(isInstagramValid && isOpenChatVerified);
  const verifyOpenChatContact = async () => {
    if (!normalizedOpenChat) {
      setFormNotice('오픈채팅 링크를 입력해주세요.');
      return;
    }
    const result = await verifyOpenChat(normalizedOpenChat);
    if (result?.exists) {
      setOpenChatVerified(result.openChatUrl);
      setFormNotice('오픈채팅 링크 확인 완료');
      window.clearTimeout(showMemberCountNotice.timer);
      showMemberCountNotice.timer = window.setTimeout(() => setFormNotice(''), 1800);
    }
  };
  const translateList = (value) => splitOrderedValues(value).map((item) => tv(locale, item)).join(', ');
  const summaryItems = [
    [t('instagramId'), form.contact ? `@${form.contact.replace(/^@/, '')}` : '-'],
    ['오픈채팅 링크', form.openChatUrl || '-'],
    [t('ownGroupSize'), form.groupSize || '-'],
    [t('birthYear'), form.birthYear || '-'],
    [t('ownNationality'), translateList(form.ownNationality) || '-'],
    [t('gender'), translateList(form.gender) || '-'],
    [t('studentNo'), form.studentNo || '-'],
    [t('college'), form.college || '-'],
    [t('eventDate'), tv(locale, form.eventDate) || '-'],
    [t('timeSlots'), form.timeSlots.length ? form.timeSlots.map((item) => tv(locale, item)).join(', ') : '-'],
    [t('mbti'), form.mbti || '-'],
    [t('desiredGender'), tv(locale, form.desiredGender) || '-'],
    [t('targetGroupSizeRange'), form.targetGroupSize || '-'],
    [t('language'), tv(locale, form.language) || '-'],
    [t('targetNationality'), tv(locale, form.nationality) || '-'],
    [Number(form.groupSizeMin) === 1 ? t('selfIntroLabel') : t('teamIntroLabel'), form.teamIntro || '-'],
    [t('targetMessageLabel'), form.targetMessage || '-'],
  ];

  const pages = [
    (
      <>
        {formNotice && <div className="form-notice">{formNotice}</div>}
        <GuideBanner title={t('ownInfoBannerTitle')} body={t('formStep0')} />
        <Field label={t('instagramId')}>
          <input className="wf-input" value={form.contact} onChange={(e) => { update('contactType', 'instagram'); update('contact', e.target.value); }} placeholder={t('instagramPlaceholder')} />
          <p className="field-warning field-warning--muted">인스타그램 ID는 운영진이 수동으로 확인합니다.</p>
          {normalizedContact && !isInstagramValid && <p className="field-warning">영문, 숫자, 밑줄(_), 점(.)만 입력할 수 있습니다.</p>}
        </Field>
        <Field label="오픈채팅방 링크">
          <div className="verify-row verify-row--wide">
            <input className="wf-input" value={form.openChatUrl} onChange={(e) => { update('openChatUrl', e.target.value); setOpenChatVerified(''); }} placeholder="https://open.kakao.com/o/..." />
            <button type="button" data-verified={isOpenChatVerified || undefined} disabled={!normalizedOpenChat || loading || isOpenChatVerified} onClick={verifyOpenChatContact}>
              {isOpenChatVerified ? '완료' : '확인'}
            </button>
          </div>
          <p className="field-warning">보조연락처인 오픈채팅 링크를 꼭 넣어주세요.</p>
          {normalizedOpenChat && !isOpenChatVerified && <p className="field-warning">*오픈채팅 링크 확인 후 다음 단계로 이동할 수 있습니다.</p>}
        </Field>
        <Field label={t('ownGroupSize')}>
          <select className="wf-input" value={form.groupSizeMin} onChange={(e) => updateOwnGroupSize(e.target.value)}>
            <option value="">{t('groupSizePlaceholder')}</option>
            {ownGroupSizeOptions.map((number) => <option key={number} value={number}>{number}{locale === 'ko' ? t('peopleUnit') : ''}</option>)}
          </select>
        </Field>
        <section className="team-member-card">
          <div className="team-member-card__head">
            <strong>{t('teamMemberInfoTitle')}</strong>
            <span>{form.groupSize || t('groupSizePlaceholder')}</span>
          </div>
          <Field label={t('birthYear')}>
            <div className="selected-values">
              <span>{form.birthYear || t('birthYearAddPlaceholder')}</span>
              {form.birthYear && <button type="button" onClick={() => removeLastOrderedValue('birthYear')}>{t('clear')}</button>}
            </div>
            <div className="add-row">
              <input className="wf-input" value={birthYearDraft} onChange={(e) => setBirthYearDraft(e.target.value)} placeholder={t('birthYearPlaceholder')} />
              <button type="button" className="add-row__btn" disabled={!canAddOwnValue(selectedBirthYears)} onClick={() => addInputValue('birthYear', birthYearDraft, setBirthYearDraft)}>{t('add')}</button>
            </div>
          </Field>
          <Field label={t('ownNationality')}>
            <div className="selected-values">{translateList(form.ownNationality) || t('ownNationalityAddPlaceholder')}</div>
            <div className="chip-group">
              {['한국', '그외'].map((value) => (
                <button type="button" key={value} className="count-chip" data-on={selectedOwnNationalities.includes(value)} disabled={!canAddOwnValue(selectedOwnNationalities)} onClick={() => updateOrderedValue('ownNationality', value)}>
                  {tv(locale, value)}
                  {countValue(selectedOwnNationalities, value) > 0 && <span>{countValue(selectedOwnNationalities, value)}</span>}
                </button>
              ))}
            </div>
            {form.ownNationality && <button type="button" className="clear-inline" onClick={() => removeLastOrderedValue('ownNationality')}>{t('clear')}</button>}
          </Field>
          <Field label={t('gender')}>
            <div className="selected-values">{form.gender || t('genderAddPlaceholder')}</div>
            <div className="chip-group">
              {['여성', '남성'].map((value) => (
                <button type="button" key={value} className="count-chip" data-on={selectedGenders.includes(value)} disabled={!canAddOwnValue(selectedGenders)} onClick={() => updateOrderedValue('gender', value)}>
                  {tv(locale, value)}
                  {countValue(selectedGenders, value) > 0 && <span>{countValue(selectedGenders, value)}</span>}
                </button>
              ))}
            </div>
          {form.gender && <button type="button" className="clear-inline" onClick={() => removeLastOrderedValue('gender')}>{t('clear')}</button>}
          </Field>
          <Field label={t('studentNo')}>
            <div className="selected-values">
              <span>{form.studentNo || t('studentNoAddPlaceholder')}</span>
              {form.studentNo && <button type="button" onClick={() => removeLastOrderedValue('studentNo')}>{t('clear')}</button>}
            </div>
            <div className="add-row">
              <input className="wf-input" value={studentNoDraft} onChange={(e) => setStudentNoDraft(e.target.value)} placeholder={t('studentNoPlaceholder')} />
              <button type="button" className="add-row__btn" disabled={!canAddOwnValue(selectedStudentNos)} onClick={() => addInputValue('studentNo', studentNoDraft, setStudentNoDraft)}>{t('add')}</button>
            </div>
          </Field>
          <Field label={t('college')}>
            <div className="selected-values">
              <span>{form.college || t('collegeAddPlaceholder')}</span>
              {form.college && <button type="button" onClick={() => removeLastOrderedValue('college')}>{t('clear')}</button>}
            </div>
            <div className={`college-picker${collegeOpen ? ' college-picker--open' : ''}`}>
              <div className="field-action-row">
                <button type="button" className={`college-toggle${collegeOpen ? ' college-toggle--open' : ''}`} disabled={!maxOwnMembers} onClick={() => setCollegeOpen((v) => !v)}>
                  <span>{t('collegeButtonLabel')}</span>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </button>
              </div>
              {collegeOpen && (
                <div className="college-panel">
                  <div className="chip-group">
                    {colleges.map((college) => (
                      <button type="button" key={college} className="count-chip" data-on={selectedColleges.includes(college)} disabled={!canAddOwnValue(selectedColleges)} onClick={() => updateOrderedValue('college', college)}>
                        {college}
                        {countValue(selectedColleges, college) > 0 && <span>{countValue(selectedColleges, college)}</span>}
                      </button>
                    ))}
                  </div>
                  {Number(form.groupSizeMin) > 1 && <p className="form-hint form-hint--college">{t('collegeMultiGuide')}</p>}
                </div>
              )}
            </div>
          </Field>
        </section>
      </>
    ),
    (
      <>
        <GuideBanner title={t('ownInfoBannerTitle')} body={t('preferenceTimeBannerBody')} />
        <Field label={t('eventDate')} note={<span className="field-note-alert">{t('eventDateWarning')}</span>}>
          <ChipGroup value={form.eventDate} set={(value) => update('eventDate', value)} items={festivalDates.map((value) => option(locale, value))} />
        </Field>
        <Field label={t('timeSlots')}>
          <div className="time-grid">
            {timeSlots.map(([label, hint]) => (
              <button type="button" key={label} className="time-chip" data-on={form.timeSlots.includes(label)} onClick={() => toggleTime(label)}>
                <b>{tv(locale, label)}</b><span>{hint}</span>
              </button>
            ))}
          </div>
        </Field>
        <Field label={t('mbti')}>
          <div className="selected-values">
            <span>{form.mbti || t('mbtiAddPlaceholder')}</span>
            {form.mbti && <button type="button" onClick={() => removeLastOrderedValue('mbti')}>{t('clear')}</button>}
          </div>
          <div className="chip-group mbti-grid">
            {mbtiOptions.map((value) => (
              <button type="button" key={value} className="count-chip" data-on={selectedMbtis.includes(value)} disabled={!canAddOwnValue(selectedMbtis)} onClick={() => updateOrderedValue('mbti', value)}>
                {value}
                {countValue(selectedMbtis, value) > 0 && <span>{countValue(selectedMbtis, value)}</span>}
              </button>
            ))}
          </div>
        </Field>
        <Field label={`${Number(form.groupSizeMin) === 1 ? t('selfIntroLabel') : t('teamIntroLabel')} ${t('optionalMark')}`}>
          <input className="wf-input" value={form.teamIntro} onChange={(e) => update('teamIntro', e.target.value)} placeholder={Number(form.groupSizeMin) === 1 ? t('selfIntroPlaceholder') : t('teamIntroPlaceholder')} />
        </Field>
      </>
    ),
    (
      <>
        <GuideBanner title={t('targetTeamBannerTitle')} body={t('formStep2')} />
        <Field label={t('desiredGender')}>
          <ChipGroup value={form.desiredGender === '혼성' ? '상관없음' : form.desiredGender} set={(value) => update('desiredGender', value)} items={['여성', '남성', '상관없음'].map((value) => option(locale, value))} />
        </Field>
        <Field label={t('targetGroupSizeRange')}>
          <div className="range-row">
            <label>
              <span>{t('minPeople')}</span>
              <select className="wf-input" value={form.targetGroupSizeMin} onChange={(e) => updateTargetGroupSize('targetGroupSizeMin', e.target.value)}>
                {targetGroupSizeOptions.map((number) => <option key={number} value={number}>{number}{locale === 'ko' ? t('peopleUnit') : ''}</option>)}
              </select>
            </label>
            <label>
              <span>{t('maxPeople')}</span>
              <select className="wf-input" value={form.targetGroupSizeMax} onChange={(e) => updateTargetGroupSize('targetGroupSizeMax', e.target.value)}>
                {targetGroupSizeOptions.map((number) => <option key={number} value={number}>{number}{locale === 'ko' ? t('peopleUnit') : ''}</option>)}
              </select>
            </label>
          </div>
        </Field>
        <Field label={t('language')}><ChipGroup value={form.language} set={(value) => update('language', value)} items={['한국어', 'English', '상관없음'].map((value) => option(locale, value))} /></Field>
        <Field label={t('targetNationality')}><ChipGroup value={form.nationality} set={(value) => update('nationality', value)} items={['한국', '그외', '상관없음'].map((value) => option(locale, value))} /></Field>
        <Field label={`${t('targetMessageLabel')} ${t('optionalMark')}`}>
          <input className="wf-input" value={form.targetMessage} onChange={(e) => update('targetMessage', e.target.value)} placeholder={t('targetMessagePlaceholder')} />
        </Field>
      </>
    ),
    (
      <>
        <section className="agreement-box">
          <label className="agree">
            <input type="checkbox" checked={form.agree} onChange={(e) => update('agree', e.target.checked)} />
            <span>{t('privacyAgree')}</span>
          </label>
          <label className="agree">
            <input type="checkbox" checked={form.instagramShareAgree} onChange={(e) => update('instagramShareAgree', e.target.checked)} />
            <span>{t('instagramShareAgree')}</span>
          </label>
          <p className="privacy privacy--inline">
            <span>{t('privacyNote')}</span>
            <span className="privacy--warning">{t('instagramShareRequiredNote')}</span>
          </p>
        </section>
        <section className="application-review">
          <h2>{t('reviewApplicationTitle')}</h2>
          <dl>
            {summaryItems.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </>
    ),
  ];

  return (
    <>
      <TopBar title={t('submitMatching')} />
      <Stepper total={4} current={step} />
      <div className="wf-scroll form">
        {pages[step]}
      </div>
      <div className="wf-cta two">
        <button className="wf-btn wf-btn--ghost" onClick={goBack}>{t('prev')}</button>
        <button
          className="wf-btn"
          disabled={loading || (!matchingClosed && step === 0 && !isContactReady)}
          onClick={() => (matchingClosed ? showMatchingClosedModal() : (step === 3 ? submitMatch() : setStep(step + 1)))}
        >
          {matchingClosed ? t('matchingClosedButton') : (step === 3 ? (loading ? t('submitting') : t('submitMatching')) : t('next'))}
        </button>
      </div>
      {helpOpen && (
        <div className="form-help-modal" role="dialog" aria-modal="true" aria-label="신청 도움말">
          <div className="form-help-modal__panel">
            <button className="form-help-close" type="button" aria-label="닫기" onClick={() => setHelpOpen(false)}>×</button>
            <div className="form-help-head">
              <span>?</span>
              <div>
                <h2>신청 도움말</h2>
                <p>신청 중 궁금한 점을 물어보세요.</p>
              </div>
            </div>
            <a className="form-help-contact" href="https://open.kakao.com/o/s9WWRxti" target="_blank" rel="noreferrer">
              운영진 문의창구: https://open.kakao.com/o/s9WWRxti
            </a>
            <textarea
              className="form-help-question"
              value={helpQuestion}
              onChange={(event) => { setHelpQuestion(event.target.value); setHelpError(''); }}
              placeholder="예: 상대 팀 인원은 어떻게 고르면 되나요?"
              rows={5}
            />
            {helpError && <p className="form-help-error">{helpError}</p>}
            <div className="form-help-answer">
              {helpAnswer || (helpLoading ? '답변을 생성하고 있습니다.' : '질문을 입력하고 아래 버튼을 눌러주세요.')}
            </div>
            <button className="form-help-submit" type="button" disabled={helpLoading || !helpQuestion.trim()} onClick={askHelp}>
              {helpLoading ? '생성 중' : '질문하기'}
            </button>
          </div>
        </div>
      )}
      <BottomNav active="intro" go={go} matchingClosed={matchingClosed} showMatchingClosedModal={showMatchingClosedModal} t={t} />
    </>
  );
}

export default FormScreen;
