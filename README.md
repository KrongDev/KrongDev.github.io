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

## 검색 노출

`index.html`과 `404.html`의 `<meta name="robots" content="noindex, …">`로 구글·네이버 검색 결과에 나오지 않게 한다. 링크로 공유했을 때의 미리보기(og·twitter 태그)는 그대로 나온다. `robots.txt`는 두지 않는다. 수집을 막으면 검색엔진이 noindex 태그를 읽지 못해 주소만 검색 결과에 남을 수 있다.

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
- 스크롤을 멈추면 가까운 장의 머리에 붙는다(스냅). 화면보다 긴 장에 스냅을 걸면 Chrome은 그 장 끝에서 휠이 멈추고 WebKit은 남은 부분을 건너뛰어서, 켜는 조건을 창 크기별로 나눴다.
  - 폭 1081px 이상, 높이 640px 이상: CSS가 항상 켠다. 한 화면에 안 들어가는 장은 `deck.js`가 그 장의 본문만 줄여 맞춘다(0.6배까지). 0.6배로도 넘치는 장이 있거나 스크립트가 꺼져 있어도 스냅은 켜진 채로 둔다.
  - 폭 960~1080px, 높이 640px 이상: 본문이 한 칸으로 접혀 장이 길어진다. `deck.js`가 0.85배까지 줄여 보고 모든 장이 들어가면 켠다. 한 장이라도 안 들어가거나 스크립트가 꺼져 있으면 일반 스크롤로 본다.
  - 폭 960px 미만이거나 높이 640px 미만: 일반 스크롤.
- 스냅이 켜진 창에서 창 크기를 바꾸면(바꾼 뒤 스냅이 꺼져도) 보던 장의 머리로 돌아간다. 스냅이 꺼진 창끼리 바꿀 때는 브라우저 기본 동작을 따른다.
- 주소의 장 번호(`#s11` 등)는 `deck.js`가 붙인다. 스크립트가 꺼져 있으면 장 번호 주소로는 이동하지 않고, 원래 id가 있는 장(`#rec` 등)만 이동한다.
- 스크립트가 꺼져 있어도 글은 전부 보인다. 등장 효과, 목차, 키보드 이동, 폭 960~1080px의 스냅, 장 번호 주소가 빠진다.
