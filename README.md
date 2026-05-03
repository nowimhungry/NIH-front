![with Festival preview](assets/image.png)

# with Festival Frontend

전북대학교 축제 동행 매칭 서비스 `with Festival`의 React + Vite 프론트엔드입니다.

보내준 프로토타입의 모바일 앱 디자인을 바탕으로 만들었고, 백엔드가 없어도 목데이터로 화면을 확인할 수 있습니다. `.env`에 API 주소를 설정하면 실제 백엔드로 요청을 보냅니다.

## Tech Stack

- React 18
- Vite
- CSS

## Getting Started

```bash
npm install
npm run dev
```

기본 개발 서버:

```text
http://localhost:5173
```

포트를 지정하려면:

```bash
npm run dev -- --port 5175
```

## Environment

`.env.example`을 참고해서 `.env`를 생성합니다.

```env
VITE_API_BASE_URL=http://localhost:8080
```

`VITE_API_BASE_URL`이 없으면 목데이터 모드로 동작합니다.

## API 연결 지점

API 호출은 `src/services/api.js`에 모여 있습니다.

- `GET /api/events/current`
- `POST /api/matches`
- `GET /api/matches/:id`
- `GET /api/community/posts`
- `POST /api/community/posts`
- `GET /api/me`

## Scripts

```bash
npm run dev
npm run build
npm run preview
```

## Project Structure

```text
.
├── assets
│   └── image.png
├── index.html
├── package.json
├── vite.config.js
├── src
│   ├── App.jsx
│   ├── main.jsx
│   ├── style.css
│   └── services
│       └── api.js
└── .env.example
```

## Notes

- `node_modules`와 `dist`는 GitHub에 올리지 않습니다.
- 실제 배포 전에는 백엔드 응답 형식과 `src/services/api.js`의 mock 응답 형식을 맞춰주세요.
