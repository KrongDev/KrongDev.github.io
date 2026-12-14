# KrongDev.github.io

Geon Lee의 포트폴리오. https://krongdev.github.io

한 화면에 슬라이드 한 장씩, PPT처럼 아래로 넘기는 정적 페이지다. 빌드 도구와 의존성 없이 HTML · CSS · JS만 쓴다.

## 구조

```
index.html            슬라이드 전부 (<section class="slide" data-title="…">)
404.html              없는 주소 → 안내와 첫 화면 링크
assets/css/deck.css   디자인 토큰, 슬라이드 레이아웃, 인쇄(PDF) 스타일
assets/js/deck.js     점 목차, 진행 막대, 키보드 이동
.github/workflows/    main에 push하면 GitHub Pages로 배포
```

## 로컬에서 보기

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## 슬라이드 추가

`index.html`에 `<section class="slide" data-title="목차에 보일 이름">`을 넣는다. 번호, 점 목차, 진행 막대는 `deck.js`가 자동으로 채운다.

## 조작

- `↓` `Space` `PageDown` 다음 장, `↑` `Shift+Space` `PageUp` 이전 장, `Home` `End`
- 브라우저 인쇄(⌘P / Ctrl+P) → PDF로 저장하면 슬라이드 한 장이 한 쪽이 된다.
- 폭 1080px 이하이거나 높이가 640px보다 낮으면 스냅을 끄고 일반 스크롤로 본다. 본문은 1080px 이하에서 한 칸으로 접힌다.
- 스냅이 켜진 창에서 한 화면에 안 들어가는 장은 `deck.js`가 그 장의 본문만 줄여 맞춘다(0.6배까지).
- 스크립트가 꺼져 있어도 글은 전부 보인다. 등장 효과, 목차, 키보드 이동만 빠진다.
