# 내 도구함 (pocket tools)

기기 안에서만 동작하는 생활 도구 4종을 GitHub Pages로 배포한 정적 사이트입니다.
각 폴더는 안드로이드 Chrome에서 홈 화면에 앱(PWA)처럼 추가할 수 있습니다.

| 경로 | 도구 |
| --- | --- |
| `/pdf-image/` | PDF ↔ 이미지 변환기 |
| `/qr/` | 만료 없는 QR 생성기 |
| `/url-cleaner/` | URL 추적 제거기 |
| `/pdf-reader/` | 광고 없는 PDF 리더기 |

모든 처리는 브라우저 안에서 이루어지며 파일을 서버로 보내지 않습니다.
Service Worker는 동일 출처의 정적 파일만 캐시합니다.
