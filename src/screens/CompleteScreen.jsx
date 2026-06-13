import { useState } from 'react';
import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import { tv } from '../i18n';
import './CompleteScreen.css';

function CompleteScreen({ match, form, go, startNewMatch, matchingClosed, showMatchingClosedModal, locale, t }) {
  const [copied, setCopied] = useState(false);
  const matchId = match?.id || 'WF-000000';
  const saved = { ...form, ...match };
  const translateList = (value) => (value ? value.split(', ').filter(Boolean).map((item) => tv(locale, item)).join(', ') : '');
  const detailRows = [
    [t('ownGroupSize'), saved.groupSize || '-'],
    [t('birthYear'), saved.birthYear || '-'],
    [t('ownNationality'), translateList(saved.ownNationality) || '-'],
    [t('gender'), saved.gender || '-'],
    [t('studentNo'), saved.studentNo || '-'],
    [t('college'), saved.college || '-'],
    [t('mbti'), saved.mbti || '-'],
    [t('eventDate'), saved.eventDate || '-'],
    [t('timeSlots'), saved.timeSlots?.join(', ') || '-'],
    [Number(saved.groupSizeMin) === 1 ? t('selfIntroLabel') : t('teamIntroLabel'), saved.teamIntro || '-'],
    [t('desiredGender'), saved.desiredGender || '-'],
    [t('targetGroupSizeRange'), saved.targetGroupSize || '-'],
    [t('language'), saved.language || '-'],
    [t('targetNationality'), saved.nationality || '-'],
    [t('targetMessageLabel'), saved.targetMessage || '-'],
  ];
  const copyId = () => {
    navigator.clipboard.writeText(matchId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  const saveInfoImage = () => {
    const canvas = document.createElement('canvas');
    const width = 900;
    const ctx = canvas.getContext('2d');
    canvas.width = width;
    ctx.font = '900 18px Arial, sans-serif';
    const wrapText = (text, maxWidth, maxLines = 2) => {
      const source = String(text || '-');
      const chars = [...source];
      const lines = [];
      let line = '';
      chars.forEach((char) => {
        const next = `${line}${char}`;
        if (ctx.measureText(next).width > maxWidth && line) {
          lines.push(line);
          line = char;
        } else {
          line = next;
        }
      });
      if (line) lines.push(line);
      if (lines.length > maxLines) {
        const clipped = lines.slice(0, maxLines);
        let last = clipped[maxLines - 1];
        while (ctx.measureText(`${last}...`).width > maxWidth && last.length > 0) {
          last = last.slice(0, -1);
        }
        clipped[maxLines - 1] = `${last}...`;
        return clipped;
      }
      return lines;
    };
    const valueWidth = 510;
    const preparedRows = detailRows.map(([label, value]) => {
      const lines = wrapText(value, valueWidth, 2);
      return { label, lines, height: Math.max(46, 26 + lines.length * 24) };
    });
    const rowsHeight = preparedRows.reduce((sum, row) => sum + row.height, 0);
    const height = 290 + rowsHeight;
    canvas.height = height;

    ctx.fillStyle = '#f7f9ff';
    ctx.fillRect(0, 0, width, height);

    const cardX = 48;
    const cardY = 44;
    const cardW = width - 96;
    const cardH = height - 88;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 34);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#dfe6ff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#162e93';
    ctx.beginPath();
    ctx.roundRect(78, 76, 160, 38, 19);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 19px Arial, sans-serif';
    ctx.fillText('with Festi', 104, 101);

    ctx.fillStyle = '#0e1116';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.fillText(t('savedInfoTitle'), 78, 158);
    ctx.fillStyle = '#162e93';
    ctx.font = '900 48px Arial, sans-serif';
    ctx.fillText(matchId, 78, 216);

    let y = 284;
    preparedRows.forEach(({ label, lines, height: rowHeight }) => {
      ctx.fillStyle = '#f2f5fc';
      ctx.beginPath();
      ctx.roundRect(78, y - 30, cardW - 60, rowHeight - 8, 18);
      ctx.fill();
      ctx.fillStyle = '#5c6475';
      ctx.font = '800 17px Arial, sans-serif';
      ctx.fillText(label, 102, y - 6);
      ctx.fillStyle = '#0e1116';
      ctx.font = '900 18px Arial, sans-serif';
      lines.forEach((line, index) => {
        ctx.fillText(line, 310, y - 6 + index * 23);
      });
      y += rowHeight;
    });

    const link = document.createElement('a');
    link.download = `${matchId}-with-festi.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <>
      <TopBar title={t('completeTitle')} onBack={() => go('home')} />
      <div className="wf-scroll complete">
        <div className="check-circle">✓</div>
        <h1>{t('completeHeading')}</h1>
        <p>{t('completeDesc').split('\n').map((line) => <span key={line}>{line}<br /></span>)}</p>
        <section className="ticket-card">
          <span>{t('matchId')}</span>
          <div className="ticket-id-row">
            <strong>{matchId}</strong>
            <button type="button" className={`copy-btn${copied ? ' copy-btn--done' : ''}`} onClick={copyId}>
              {copied ? t('copied') : t('copy')}
            </button>
          </div>
          <div className="ticket-notice">
            <p>{t('ticketNotice1')}</p>
            <p>{t('ticketNotice2')}</p>
          </div>
          <button type="button" className="save-image-btn" onClick={saveInfoImage}>{t('saveInfoImage')}</button>
        </section>
        <section className="schedule-card">
          <b>{t('scheduleTitle')}</b>
          <p>{t('scheduleMorning')}</p>
          <p>{t('schedule1')}</p>
          <p>{t('schedule2')}</p>
          <p>{t('schedule3')}</p>
        </section>
      </div>
      <div className="wf-cta">
        <button className="wf-btn" onClick={() => go('status')}>{t('checkStatus')}</button>
        <button className="link-btn" onClick={startNewMatch || (() => go('intro'))}>새 신청하기</button>
        <button className="link-btn" onClick={() => go('home')}>{t('goHome')}</button>
      </div>
      <BottomNav active="intro" go={go} matchingClosed={matchingClosed} showMatchingClosedModal={showMatchingClosedModal} t={t} />
    </>
  );
}

export default CompleteScreen;
