const emptyForm = {
  birthYear: '',
  ownNationality: '',
  gender: '',
  desiredGender: '상관없음',
  studentNo: '',
  college: '',
  genderMix: '',
  mbti: '',
  teamIntro: '',
  eventDate: '',
  timeSlots: [],
  groupSizeMin: '',
  groupSizeMax: '',
  groupSize: '',
  targetGroupSizeMin: 1,
  targetGroupSizeMax: 7,
  targetGroupSize: '1-7명',
  contactType: 'instagram',
  contact: '',
  openChatUrl: '',
  language: '한국어',
  nationality: '한국',
  preference: '상관없음',
  targetMessage: '',
  agree: false,
  instagramShareAgree: false,
};

const colleges = ['간호대학','경상대학','사범대학','사회과학대학','생활과학대학','수의과대학','약햑대학','예술대학','의과대학','인문대학','치과대학','환경생명자원대학','AI대학','공과대학', '상과대학', '자연과학대학', '농업생명과학대학'];
const timeSlots = [
  ['오전', '10-13시'],
  ['오후', '13-17시'],
  ['저녁', '17-21시'],
  ['밤', '21시-'],
];
const festivalDates = ['5월 6일', '5월 7일', '5월 8일'];
const statusSteps = ['신청 완료', '매칭 중', '운영자 확인', 'DM 안내 예정', '매칭 완료'];
const groupSizeNumbers = [1, 2, 3, 4, 5, 6, 7, 8];

export { emptyForm, colleges, festivalDates, groupSizeNumbers, timeSlots, statusSteps };
