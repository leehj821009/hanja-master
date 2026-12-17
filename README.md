# 한자 마스터 v2

## 이번 버전에 추가한 기능
- Google 로그인 및 사용자별 Firestore 저장
- 계정 UID 표시 및 복사
- 자녀 계정에서 부모 UID 등록
- 부모 계정에서 자녀 UID로 학습 요약 조회
- 오늘의 한자 5자 학습 완료 표시
- 10문항 예시 퀴즈 및 오답 저장
- 전날 학습한 한자와 오답 복습 목록
- 학습 기록 클라우드 동기화

## 중요: 아직 정식 완성판이 아닙니다
현재 한자 데이터는 기능 점검을 위한 예시 5자(一~五)입니다.
7급·6급·5급의 정식 한국어문회 한자 목록, 검증된 음·뜻, 공식 기출문제는 포함하지 않았습니다.
현재 10문항 퀴즈는 예시 한자에서 출제되며 공식 기출문제가 아닙니다.

## GitHub Pages 업데이트
1. ZIP 압축을 풉니다.
2. 저장소 `hanja-master`의 기존 파일 6개를 새 파일로 교체하고 `firestore.rules`도 추가합니다.
3. `index.html`, `app.js`, `style.css`, `manifest.json`, `sw.js`, `README.md`, `firestore.rules`가 저장소 최상위(root)에 있어야 합니다.
4. GitHub Pages 배포가 끝난 뒤 사이트를 새로고침합니다. 휴대폰에서는 Chrome의 사이트 설정/인터넷 사용 기록에서 캐시된 파일을 새로고침해야 할 수 있습니다.

## Firebase Firestore 보안 규칙 적용 (필수)
1. Firebase Console > Firestore Database > Rules로 이동합니다.
2. 현재 규칙을 백업해 둡니다.
3. ZIP 안의 `firestore.rules` 전체 내용을 Rules 편집기에 붙여넣습니다.
4. Publish를 누릅니다.

이 규칙은 자녀 계정이 자신의 `users/{자녀UID}/settings/family` 문서에 `parentUid`를 등록한 경우에만 부모가 자녀의 `progress` 문서를 읽도록 합니다. 부모는 자녀 기록을 수정할 수 없습니다.

## 가족 연결 순서
1. 자녀 기기/브라우저에서 자녀 Google 계정으로 로그인합니다.
2. 화면의 '내 계정 UID'를 복사해 부모에게 전달합니다.
3. 부모 기기/브라우저에서 부모 Google 계정으로 로그인하고 자신의 UID를 복사해 자녀에게 전달합니다.
4. 자녀 계정 화면의 '부모 UID 등록'에 부모 UID를 붙여넣고 '부모 계정 연결'을 누릅니다.
5. 부모 계정 화면의 '자녀 UID 입력'에 자녀 UID를 붙여넣고 '자녀 학습현황 조회'를 누릅니다.

UID는 계정 식별자이므로 가족끼리만 공유하세요. 비밀번호나 인증 코드는 공유하지 마세요.

## 현재 Firestore 경로
- `users/{uid}/progress/summary`
- `users/{uid}/settings/family`

## 참고
Firebase 웹 설정의 API 키는 웹 클라이언트 식별용 값이며, 실제 데이터 보호는 Firestore 보안 규칙이 담당합니다. 서비스 계정 키나 비밀번호는 GitHub에 올리지 마세요.
