# 제주다실: 이어서 작업하는 사람(클라우드 Claude 포함)을 위한 안내

제주 찻집 32곳을 소개하는 한국어·영어 정적 사이트, 그리고 그 사이트를 보여 주는 안드로이드 앱입니다.
전체 기획은 [기획서.md](기획서.md), 사용법은 [README.md](README.md)에 있어요.

## 주소
- 사이트(Vercel, `main`에 푸시하면 자동 배포): https://jeju-dasil.vercel.app
- 앱 받기 페이지: https://jeju-dasil.vercel.app/app.html
- APK(공개 릴리스 `app`): https://github.com/kminsu991/jeju-dasil/releases/download/app/jeju-dasil.apk
- 저장소: https://github.com/kminsu991/jeju-dasil

## 작업 방식 (사용자 선호)
- 쉽고 친절한 한국어로 답해요.
- 정할 것이 있으면 한국어 선택지로 묻고, 추천안에 "(추천)"을 붙여요.
- 결과를 먼저 보여 줘요.
- 커밋 메시지는 한국어로 쓰고, 파일은 이름을 하나씩 지정해서 add 해요(`git add -A` 금지).

## 구조
- 빌드 없는 HTML/CSS/JS: `index.html`, `app.js`, `data.js`(찻집 데이터), `en.js`(영어), `zh.js`·`ja.js`(중국어·일본어, 고를 때만 불러옴), `art.js`, `style.css`
- 내 찻집(찜·다녀왔어요, `#mine`): 이 기기(localStorage `mine`)에 저장하고, 로그인하면 Supabase `my_places` 표와 합쳐요. 다실 지도(kminsu991/dasil-map)에서 옮겨 온 기능이에요.
- `chat.html`: 차 추천 도우미 대화창
- `account.js`: Supabase 가입·로그인과 '내 기록'. 아이디는 `아이디@jeju-dasil.invalid` 가짜 메일로 바꿔서 써요.
- `supabase.sql`: 테이블과 RLS(본인 기록만 읽고 쓰기)
- `app.html`, `app-qr.svg`: 앱 받기·공유 페이지
- `android/`: WebView 앱(패키지 `io.github.kminsu991.jejudasil`, AGP 8.5.2, Gradle 8.9, Java 17)
- `.github/workflows/android.yml`: `android/**` 바꿔서 푸시하거나 수동 실행하면 APK를 만들어 릴리스 `app`에 올려요.
- `AI 추천 시험/`: 50명 AI 시험 결과와 로컬 테스트 서버(`server.ps1`)
- `presentation.html`, `slides/`, `cards/`: 발표자료와 이미지

## 보안 규칙 (꼭 지키기)
- 저장소에는 Supabase **publishable 키**만 넣어요. service_role·관리자 키, 비밀번호는 절대 넣지 않아요.
- 앱 서명 키(`.p12`)와 비밀번호는 GitHub Secrets(`JD_KEYSTORE_BASE64`, `JD_KEYSTORE_PASSWORD`, `JD_KEY_ALIAS`)에만 있어요. `.gitignore`가 `*.p12`, `*.jks`, `*.keystore`를 막아요.
- 비밀번호와 인증 번호는 사용자가 직접 입력해요. 묻거나 대신 입력하지 않아요.
- 로컬 테스트 서버를 인터넷에 공개하지 않아요.
- 커밋하지 않는 개인 파일: `김민수1차.hwpx`, `제주 찻집 위치추천.txt`, `전화 확인 목록.txt`, `다듬을 곳 캡처/`

## 개발 기록
| 순서 | 커밋 | 내용 |
|---|---|---|
| 1 | db655ca | 제주다실 웹과 발표자료 |
| 2 | 552ddc6 | 찻집 정보 재확인, 새 찻집 5곳 추가 |
| 3 | 403f7cb | 영업 표시, 목록 순서, 상세 화면, 휴대폰 첫 화면, 결과 공유 |
| 4 | 56f3b5f | 영어 화면과 언어 전환 |
| 5 | 46319fc | 오늘의 찻집 추천, 결과 사진 저장 |
| 6 | b429711~a0fa22c | 카카오톡 안에서 결과 사진 저장 지원 |
| 7 | d3c6527 | 이어서 작업할 사람을 위한 안내 |
| 8 | 36a7705 | 추천 결과에 전화 단추, 거리, 출발지 질문 |
| 9 | 3855e06, 9a7d58a | AI 추천 시험(50명) 파일과 안내 |
| 10 | c0031b8, 3e8b541 | 차 추천 도우미 대화창과 첫 화면 단추 |
| 11 | 19b867e | 가입·로그인, 내 추천 기록(테스트 서버) |
| 12 | 9eccd13 | 가입·로그인과 기록을 Supabase로 이전 |
| 13 | (설정) | Vercel 배포, 휴대폰 크기·비로그인·로그인 기록 점검 통과 |
| 14 | f2012ba, df1fafb | 안드로이드 앱(APK)과 GitHub 자동 빌드 |
| 15 | f422bc4, 6bf0039 | 앱 받기 페이지와 공개 다운로드 링크 |
| 16 | 0119f63 | 기획서 최신화, README 주소 추가 |
| 17 | 2fed76b | 클라우드 이어하기용 안내(CLAUDE.md) |
| 18 | (이 커밋) | 내 찻집(찜·다녀왔어요, 이미지 저장, 로그인 시 계정 저장)과 4개 언어(한·영·중·일) |
| 19 | c0678e4 | '차 추천 도우미' 이름을 'AI 차 추천 도우미'로 |
| 20 | (이 커밋) | 내 추천 기록은 AI 차 추천 도우미만 남기고, 오늘의 추천은 기록하지 않음 |

## 아직 확인하지 못한 것
- 실제 휴대폰에 APK 설치, 카카오톡 안에서 내려받기, 앱 안에서 결과 사진 저장
- 첫 화면에 '앱 받기' 링크 넣기(제안만 함)
- 실제 계정으로 로그인해서 내 찻집이 다른 기기에도 보이는지 (표 규칙과 화면 동작은 따로 시험해서 통과)
- 중국어·일본어 번역의 원어민 검토

## 클라우드에서 할 수 없는 것
- 서명 키가 클라우드에 없으니 APK는 GitHub Actions로만 만들어요.
- Vercel·Supabase 대시보드 설정은 사용자 로그인이 필요해요.
