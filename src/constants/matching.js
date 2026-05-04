const emptyForm = {
  birthYear: '',
  gender: '',
  studentNo: '',
  college: '',
  genderMix: '',
  mbti: '',
  timeSlots: [],
  groupSize: '4명',
  contactType: 'instagram',
  contact: '',
  language: '한국어',
  nationality: '한국',
  preference: '상관없음',
  agree: false,
};

const colleges = ['간호대학','경상대학','사범대학','사회과학대학','생활과학대학','수의과대학','약햑대학','예술대학','의과대학','인문대학','치과대학','환경생명자원대학','AI대학','공과대학', '상과대학', '자연과학대학', '농업생명과학대학'];
const timeSlots = [
  ['오전', '10-13시'],
  ['오후', '13-17시'],
  ['저녁', '17-21시'],
  ['밤', '21시-'],
];
const statusSteps = ['신청 완료', '매칭 중', '운영자 확인', 'DM 안내 예정', '매칭 완료'];

export { emptyForm, colleges, timeSlots, statusSteps };
