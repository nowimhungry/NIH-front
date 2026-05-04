# withfesti API 명세서

**Base URL** : `VITE_API_BASE_URL` 환경변수로 설정 (예: `https://api.withfesti.kr`)  
**Content-Type** : `application/json`  
**인증** : 별도 로그인 없음. 매칭 신청 후 발급되는 `신청번호(matchId, 예: WF-123456)`를 식별자로 사용.

---

## 공통 에러 응답

| HTTP 상태 | 설명 |
|-----------|------|
| 400 | 요청 값 오류 (본문에 오류 메시지 포함) |
| 404 | 리소스 없음 |
| 500 | 서버 내부 오류 |

에러 응답 바디 (text/plain):
```
필수 정보가 누락되었습니다.
```

---

## 1. 이벤트

### GET /api/events/current
현재 진행 중인 축제 정보를 반환합니다.

**Response `200`**
```json
{
  "id": 1,
  "title": "전북대학교 대동제 2026",
  "period": "5월 6일 - 8일",
  "waitingCount": 24
}
```

| 필드 | 타입 | 설명 |
|------|------|------|
| id | number | 이벤트 ID |
| title | string | 이벤트 이름 |
| period | string | 기간 표시 문자열 |
| waitingCount | number | 현재 매칭 대기 인원 수 |

---

## 2. 매칭

### POST /api/matches
매칭 신청을 생성합니다. 성공 시 신청번호가 발급됩니다.

**Request Body**
```json
{
  "birthYear": "2000",
  "gender": "여성",
  "genderMix": "",
  "studentNo": "27",
  "college": "공과대학",
  "mbti": "ENFP",
  "timeSlots": ["오후", "저녁"],
  "groupSize": "4명",
  "contactType": "instagram",
  "contact": "example_id",
  "language": "한국어",
  "nationality": "한국",
  "preference": "상관없음",
  "agree": true
}
```

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| birthYear | string | ✓ | 출생연도 (예: "2000") |
| gender | string | ✓ | `"여성"` / `"남성"` / `"혼성"` |
| genderMix | string | | gender가 `"혼성"`일 때: `"남자 다수"` / `"여자 다수"` / `"남자:여자 반반"` |
| studentNo | string | ✓ | 학번 (예: "27") |
| college | string | ✓ | 단과대 (예: "공과대학") |
| mbti | string | | MBTI (예: "ENFP"), 미입력 시 빈 문자열 |
| timeSlots | string[] | ✓ | `"오전"` / `"오후"` / `"저녁"` / `"밤"` 중 1개 이상 |
| groupSize | string | ✓ | `"1명"` ~ `"7명"` 또는 `"상관없음"` |
| contactType | string | ✓ | `"instagram"` / `"kakao"` |
| contact | string | ✓ | 인스타그램 ID 또는 카카오 오픈채팅 링크 |
| language | string | ✓ | `"한국어"` / `"English"` |
| nationality | string | ✓ | 국적 문자열 |
| preference | string | ✓ | `"한국인"` / `"외국인"` / `"상관없음"` |
| agree | boolean | ✓ | 개인정보 수집·이용 동의 (반드시 `true`) |

**Response `201`**
```json
{
  "id": "WF-483920",
  "status": "matching",
  "eta": "오늘 17:00"
}
```

| 필드 | 타입 | 설명 |
|------|------|------|
| id | string | 신청번호 (`WF-` 접두사 + 6자리 숫자) |
| status | string | 초기값 항상 `"matching"` |
| eta | string | 예상 그룹 공개 시각 문자열 |

---

### GET /api/matches/:matchId
신청번호로 매칭 진행 상황을 조회합니다.

**Path Parameter**

| 파라미터 | 설명 |
|----------|------|
| matchId | 신청번호 (예: `WF-483920`) |

**Response `200`**
```json
{
  "id": "WF-483920",
  "status": "matching",
  "step": 2,
  "eta": "오늘 17:00",
  "summary": {
    "timeSlots": ["저녁", "밤"],
    "groupSize": "3-4명",
    "contactType": "instagram"
  }
}
```

| 필드 | 타입 | 설명 |
|------|------|------|
| id | string | 신청번호 |
| status | string | `"matching"` / `"confirmed"` / `"completed"` |
| step | number | 현재 단계 (0~5, statusSteps 인덱스 기준) |
| eta | string | 예상 그룹 공개 시각 |
| summary.timeSlots | string[] | 신청한 시간대 |
| summary.groupSize | string | 희망 인원 |
| summary.contactType | string | 연락 수단 |

**status 단계표**

| step | 상태 텍스트 |
|------|------------|
| 0 | 신청 완료 |
| 1 | 매칭 중 |
| 2 | 운영자 확인 |
| 3 | DM 안내 예정 |
| 4 | 매칭 완료 |

---

## 3. 커뮤니티

### GET /api/community/posts
전체 게시글 목록을 반환합니다.

**Query Parameter (선택)**

| 파라미터 | 타입 | 설명 |
|----------|------|------|
| authorId | string | 신청번호로 필터링 (마이페이지 "내가 쓴 후기" 용도) |
| category | string | `"후기"` / `"모집"` / `"공지"` 로 필터링 |

**Response `200`**
```json
[
  {
    "id": 1,
    "category": "후기",
    "title": "어제 공연 같이 본 팀 너무 좋았어요",
    "body": "처음엔 어색했는데 푸드트럭 돌고 공연 보니까 금방 친해졌어요.",
    "authorId": "WF-483920",
    "createdAt": "방금 전",
    "comments": 8
  }
]
```

| 필드 | 타입 | 설명 |
|------|------|------|
| id | number | 게시글 ID |
| category | string | `"후기"` / `"모집"` / `"공지"` |
| title | string | 제목 |
| body | string | 본문 |
| authorId | string | 작성자 신청번호 |
| createdAt | string | 작성 시각 표시 문자열 |
| comments | number | 댓글 수 |

---

### POST /api/community/posts
게시글을 작성합니다. 신청번호 보유자만 이용 가능합니다.

**Request Body**
```json
{
  "category": "후기",
  "title": "오늘 같이 간 팀 너무 좋았어요",
  "body": "공연도 보고 야시장도 같이 돌았는데 정말 즐거웠습니다!",
  "authorId": "WF-483920"
}
```

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| category | string | ✓ | `"후기"` / `"모집"` |
| title | string | ✓ | 제목 |
| body | string | ✓ | 본문 |
| authorId | string | ✓ | 작성자 신청번호 |

**Response `201`**
```json
{
  "id": 4,
  "category": "후기",
  "title": "오늘 같이 간 팀 너무 좋았어요",
  "body": "공연도 보고 야시장도 같이 돌았는데 정말 즐거웠습니다!",
  "authorId": "WF-483920",
  "createdAt": "방금 전",
  "comments": 0
}
```

---

### GET /api/community/posts/:postId/comments
특정 게시글의 댓글 목록을 반환합니다.

**Path Parameter**

| 파라미터 | 설명 |
|----------|------|
| postId | 게시글 ID |

**Response `200`**
```json
[
  {
    "id": 1,
    "name": "익명",
    "body": "저도 관심 있어요. 시간대 맞으면 같이 가고 싶습니다.",
    "createdAt": "5분 전"
  }
]
```

| 필드 | 타입 | 설명 |
|------|------|------|
| id | number | 댓글 ID |
| name | string | 작성자 표시명 (현재 항상 `"익명"`) |
| body | string | 댓글 내용 |
| createdAt | string | 작성 시각 표시 문자열 |

---

### POST /api/community/posts/:postId/comments
댓글을 작성합니다.

**Request Body**
```json
{
  "body": "저도 가고 싶어요!",
  "authorId": "WF-483920"
}
```

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| body | string | ✓ | 댓글 내용 |
| authorId | string | ✓ | 작성자 신청번호 |

**Response `201`**
```json
{
  "id": 2,
  "name": "익명",
  "body": "저도 가고 싶어요!",
  "createdAt": "방금 전"
}
```

---

## 4. 관리자

> 관리자 기능은 클라이언트 단에서 `VITE_ADMIN_PASSWORD` 환경변수와 비교하여 세션(`wf_admin_auth`)을 발급합니다.  
> 서버 측 인증이 필요한 경우 아래 엔드포인트에 별도 토큰 헤더(`Authorization: Bearer <token>`)를 추가하세요.

---

### GET /api/admin/matches
전체 매칭 신청 목록을 반환합니다.

**Response `200`**
```json
[
  {
    "id": "WF-483920",
    "birthYear": "2000",
    "gender": "여성",
    "genderMix": "",
    "studentNo": "27",
    "college": "공과대학",
    "mbti": "ENFP",
    "timeSlots": ["오후", "저녁"],
    "groupSize": "4명",
    "contactType": "instagram",
    "contact": "example_id",
    "language": "한국어",
    "nationality": "한국",
    "preference": "상관없음",
    "agree": true,
    "status": "matching",
    "step": 1,
    "eta": "오늘 17:00",
    "createdAt": "2026-05-06T10:00:00Z"
  }
]
```

| 필드 | 타입 | 설명 |
|------|------|------|
| id | string | 신청번호 |
| status | string | `"matching"` / `"confirmed"` / `"completed"` |
| step | number | 현재 단계 (0~4) |
| eta | string | 예상 그룹 공개 시각 |
| createdAt | string | 신청 시각 (ISO 8601) |
| 나머지 필드 | - | POST /api/matches 요청 본문과 동일 |

---

### PATCH /api/admin/matches/:matchId
특정 매칭의 상태 또는 단계를 수정합니다.

**Path Parameter**

| 파라미터 | 설명 |
|----------|------|
| matchId | 신청번호 (예: `WF-483920`) |

**Request Body** (변경할 필드만 포함)
```json
{
  "status": "confirmed",
  "step": 3
}
```

| 필드 | 타입 | 설명 |
|------|------|------|
| status | string | (선택) `"matching"` / `"confirmed"` / `"completed"` |
| step | number | (선택) 0~4 |

**Response `200`**
```json
{
  "id": "WF-483920",
  "status": "confirmed",
  "step": 3,
  "eta": "오늘 17:00"
}
```

---

### DELETE /api/admin/community/posts/:postId
게시글을 삭제합니다. (관리자 전용)

**Path Parameter**

| 파라미터 | 설명 |
|----------|------|
| postId | 게시글 ID |

**Response `200`**
```json
{ "deleted": true }
```

---

### POST /api/admin/matches/suggest
현재 접수된 전체 매칭 신청을 LLM이 분석하여 최적의 그룹 조합(2그룹 1쌍)을 생성합니다.  
관리자가 "추천 결과" 탭에서 실행 버튼을 누를 때 호출하며, 백엔드는 전체 신청 목록을 LLM에 전달해 페어링 결과를 반환합니다.

> **처리 시간** : LLM 추론이 포함되어 수 초 소요될 수 있습니다. 클라이언트는 로딩 상태를 표시하세요.

**Request Body** : 없음 (서버가 DB에서 전체 매칭 신청 목록을 직접 조회)

**Response `200`**
```json
{
  "generatedAt": "2026-05-06T10:30:00Z",
  "pairs": [
    {
      "pairId": "PAIR-001",
      "score": 0.92,
      "reason": "시간대·언어·선호도 일치율이 높고 단과대가 달라 새로운 만남에 적합합니다.",
      "groupA": {
        "id": "WF-120431",
        "college": "사회과학대학",
        "timeSlots": ["오후", "저녁"],
        "groupSize": "4명",
        "contactType": "instagram",
        "contact": "festival_mate_a",
        "language": "한국어",
        "preference": "상관없음"
      },
      "groupB": {
        "id": "WF-120578",
        "college": "공과대학",
        "timeSlots": ["저녁"],
        "groupSize": "2명",
        "contactType": "kakao",
        "contact": "https://open.kakao.com/o/sample-room",
        "language": "한국어",
        "preference": "한국인"
      }
    }
  ],
  "unmatched": ["WF-999999"]
}
```

**응답 필드**

| 필드 | 타입 | 설명 |
|------|------|------|
| generatedAt | string | 추천 생성 시각 (ISO 8601) |
| pairs | object[] | LLM이 생성한 그룹 페어 목록 |
| pairs[].pairId | string | 페어 식별자 (`PAIR-` 접두사 + 3자리 번호) |
| pairs[].score | number | LLM 매칭 신뢰도 (0.0 ~ 1.0) |
| pairs[].reason | string | LLM이 판단한 매칭 근거 한 줄 요약 |
| pairs[].groupA | object | 첫 번째 그룹 정보 |
| pairs[].groupB | object | 두 번째 그룹 정보 |
| pairs[].groupA.id | string | 신청번호 |
| pairs[].groupA.college | string | 단과대 |
| pairs[].groupA.timeSlots | string[] | 신청 시간대 |
| pairs[].groupA.groupSize | string | 희망 인원 |
| pairs[].groupA.contactType | string | 연락 수단 |
| pairs[].groupA.contact | string | 연락처 |
| pairs[].groupA.language | string | 사용 언어 |
| pairs[].groupA.preference | string | 선호 국적 |
| pairs[].groupB | object | groupA와 동일 구조 |
| unmatched | string[] | 페어를 찾지 못한 신청번호 목록 |

**LLM 매칭 판단 기준 (백엔드 프롬프트 참고용)**

| 항목 | 가중치 | 설명 |
|------|--------|------|
| 시간대 겹침 | 높음 | 두 그룹의 `timeSlots` 교집합이 1개 이상이어야 함 |
| 언어 일치 | 높음 | `language`가 같은 그룹 우선 |
| 선호 국적 | 중간 | `preference`가 서로 허용 가능한 조합인지 확인 |
| 희망 인원 유사도 | 중간 | `groupSize` 숫자 차이가 적을수록 높은 점수 |
| 단과대 다양성 | 낮음 | 같은 단과대보다 다른 단과대 조합 선호 |

**에러 응답**

| 상태 | 설명 |
|------|------|
| 400 | 신청 인원이 2명 미만이어서 페어링 불가 |
| 502 | LLM 서비스 응답 실패 |

---

### GET /api/admin/matches/suggestions
가장 최근에 생성된 LLM 추천 결과를 조회합니다.  
관리자 페이지 진입 시 이전 추천 결과를 복원할 때 사용합니다.

**Response `200`** : `POST /api/admin/matches/suggest` 응답과 동일한 구조

**Response `404`** : 아직 생성된 추천 결과가 없을 때

---

## 단과대 목록

```
간호대학, 경상대학, 사범대학, 사회과학대학, 생활과학대학,
수의과대학, 약학대학, 예술대학, 의과대학, 인문대학,
치과대학, 환경생명자원대학, AI대학, 공과대학, 상과대학,
자연과학대학, 농업생명과학대학
```

---

## 환경변수

| 변수명 | 설명 |
|--------|------|
| `VITE_API_BASE_URL` | 백엔드 API 주소. 미설정 시 Mock 데이터로 동작. |
| `VITE_ADMIN_PASSWORD` | 관리자 화면 접근 비밀번호. 미설정 시 기본값 사용. |
