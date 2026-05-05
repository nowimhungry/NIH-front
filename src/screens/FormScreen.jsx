import { useState } from 'react';
import TopBar from '../components/TopBar';
import Stepper from '../components/Stepper';
import Field from '../components/Field';
import ChipGroup from '../components/ChipGroup';
import { colleges, festivalDates, groupSizeNumbers, timeSlots } from '../constants/matching';
import { option, tv } from '../i18n';
import './FormScreen.css';

function FormScreen({ form, setForm, submitMatch, loading, go, locale, t }) {
  const [step, setStep] = useState(0);
  const [collegeOpen, setCollegeOpen] = useState(false);
  const [birthYearDraft, setBirthYearDraft] = useState('');
  const [studentNoDraft, setStudentNoDraft] = useState('');
  const [formNotice, setFormNotice] = useState('');
  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const splitOrderedValues = (value) => (value ? value.split(', ').filter(Boolean) : []);
  const countValue = (items, value) => items.filter((item) => item === value).length;
  const maxOwnMembers = Number(form.groupSizeMin) || 0;
  const mbtiOptions = ['ENFP', 'ENFJ', 'ENTP', 'ENTJ', 'ESFP', 'ESFJ', 'ESTP', 'ESTJ', 'INFP', 'INFJ', 'INTP', 'INTJ', 'ISFP', 'ISFJ', 'ISTP', 'ISTJ'];
  const formatGroupSize = (min, max) => (min === max ? `${min}명` : `${min}-${max}명`);
  const updateOwnGroupSize = (value) => {
    if (!value) {
      setForm((prev) => ({ ...prev, birthYear: '', gender: '', studentNo: '', college: '', mbti: '', groupSizeMin: '', groupSizeMax: '', groupSize: '' }));
      return;
    }
    const number = Number(value);
    setForm((prev) => {
      const birthYearsInOrder = splitOrderedValues(prev.birthYear).slice(0, number);
      const gendersInOrder = splitOrderedValues(prev.gender).slice(0, number);
      const studentNosInOrder = splitOrderedValues(prev.studentNo).slice(0, number);
      const collegesInOrder = prev.college ? prev.college.split(', ').filter(Boolean).slice(0, number) : [];
      const mbtisInOrder = splitOrderedValues(prev.mbti).slice(0, number);
      return {
        ...prev,
        birthYear: birthYearsInOrder.join(', '),
        gender: gendersInOrder.join(', '),
        studentNo: studentNosInOrder.join(', '),
        college: collegesInOrder.join(', '),
        mbti: mbtisInOrder.join(', '),
        groupSizeMin: number,
        groupSizeMax: number,
        groupSize: `${number}명`,
      };
    });
  };
  const updateTargetGroupSize = (key, value) => {
    const number = Number(value);
    setForm((prev) => {
      const next = { ...prev, [key]: number };
      if (key === 'targetGroupSizeMin' && number > next.targetGroupSizeMax) next.targetGroupSizeMax = number;
      if (key === 'targetGroupSizeMax' && number < next.targetGroupSizeMin) next.targetGroupSizeMin = number;
      next.targetGroupSize = formatGroupSize(next.targetGroupSizeMin, next.targetGroupSizeMax);
      return next;
    });
  };
  const selectedGenders = splitOrderedValues(form.gender);
  const selectedColleges = splitOrderedValues(form.college);
  const selectedBirthYears = splitOrderedValues(form.birthYear);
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
  const translateList = (value) => splitOrderedValues(value).map((item) => tv(locale, item)).join(', ');
  const summaryItems = [
    [t('instagramId'), form.contact ? `@${form.contact.replace(/^@/, '')}` : '-'],
    [t('ownGroupSize'), form.groupSize || '-'],
    [t('birthYear'), form.birthYear || '-'],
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
        <div className="form-guide-banner form-guide-banner--solid">
          <strong>{t('ownInfoBannerTitle')}</strong>
          <span>{t('formStep0')}</span>
        </div>
        <Field label={t('instagramId')}>
          <input className="wf-input" value={form.contact} onChange={(e) => { update('contactType', 'instagram'); update('contact', e.target.value); }} placeholder={t('instagramPlaceholder')} />
          <p className="field-warning">{t('instagramWarning')}</p>
        </Field>
        <Field label={t('ownGroupSize')}>
          <select className="wf-input" value={form.groupSizeMin} onChange={(e) => updateOwnGroupSize(e.target.value)}>
            <option value="">{t('groupSizePlaceholder')}</option>
            {groupSizeNumbers.map((number) => <option key={number} value={number}>{number}{locale === 'ko' ? t('peopleUnit') : ''}</option>)}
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
          <Field label={t('gender')}>
            <div className="selected-values">{form.gender || t('genderAddPlaceholder')}</div>
            <div className="chip-group">
              {['여성', '남성', '기타'].map((value) => (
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
        <div className="form-guide-banner form-guide-banner--solid">
          <strong>{t('ownInfoBannerTitle')}</strong>
          <span>{t('preferenceTimeBannerBody')}</span>
        </div>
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
        <div className="form-guide-banner form-guide-banner--solid">
          <strong>{t('targetTeamBannerTitle')}</strong>
          <span>{t('formStep2')}</span>
        </div>
        <Field label={t('desiredGender')}>
          <ChipGroup value={form.desiredGender} set={(value) => update('desiredGender', value)} items={['여성', '남성', '혼성', '상관없음'].map((value) => option(locale, value))} />
        </Field>
        <Field label={t('targetGroupSizeRange')}>
          <div className="range-row">
            <label>
              <span>{t('minPeople')}</span>
              <select className="wf-input" value={form.targetGroupSizeMin} onChange={(e) => updateTargetGroupSize('targetGroupSizeMin', e.target.value)}>
                {groupSizeNumbers.map((number) => <option key={number} value={number}>{number}{locale === 'ko' ? t('peopleUnit') : ''}</option>)}
              </select>
            </label>
            <label>
              <span>{t('maxPeople')}</span>
              <select className="wf-input" value={form.targetGroupSizeMax} onChange={(e) => updateTargetGroupSize('targetGroupSizeMax', e.target.value)}>
                {groupSizeNumbers.map((number) => <option key={number} value={number}>{number}{locale === 'ko' ? t('peopleUnit') : ''}</option>)}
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
        <label className="agree">
          <input type="checkbox" checked={form.agree} onChange={(e) => update('agree', e.target.checked)} />
          <span>{t('privacyAgree')}</span>
        </label>
        <p className="privacy">{t('privacyNote')}</p>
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
      <TopBar title={t('matchInfo')} onBack={() => go('intro')} />
      <Stepper total={4} current={step} />
      <div className="wf-scroll form">
        {pages[step]}
      </div>
      <div className="wf-cta two">
        <button className="wf-btn wf-btn--ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>{t('prev')}</button>
        <button className="wf-btn" disabled={loading} onClick={() => step === 3 ? submitMatch() : setStep(step + 1)}>
          {step === 3 ? (loading ? t('submitting') : t('submitMatching')) : t('next')}
        </button>
      </div>
    </>
  );
}

export default FormScreen;
