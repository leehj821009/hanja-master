# 한자 마스터 초기 웹앱

## 포함 기능
- 8~5급 선택 UI
- 하루 새 한자 5개 예시 화면
- 10문항 퀴즈 UI
- Firebase Google 로그인
- 사용자별 Firestore 경로 `users/{uid}/progress/summary`
- PWA 기본 파일

## 중요: 현재 초기 프로토타입
한자 목록은 화면 테스트용 8급 예시 5개이며, 공식 한국어문회 전체 급수 데이터가 아닙니다.
퀴즈는 UI 확인용 예시이며 실제 문제은행/오답 복습 로직은 추가 구현이 필요합니다.
부모-아이 간 상호 열람, 가족 초대/권한 기능은 아직 구현되지 않았습니다.

## 배포 전 설정
1. Firebase Authentication에서 Google 제공업체 활성화
2. Authentication > Settings > Authorized domains에 배포 도메인 추가
3. Firestore 보안 규칙을 확인하고 게시
4. HTTPS 호스팅에 업로드

## 현재 Firestore 규칙과 호환되는 경로
`users/{uid}/progress/summary`
