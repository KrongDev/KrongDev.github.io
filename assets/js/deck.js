// 슬라이드 이동: 오른쪽 점 목차, 상단 진행 막대, 키보드(↑↓ · Space · PageUp/Down · Home/End)
(function () {
  const slides = Array.from(document.querySelectorAll('.slide'));
  if (!slides.length) return;

  const total = slides.length;
  const pad = (n) => String(n).padStart(2, '0');

  // 가운뎃점(·)이 줄 첫머리에 오지 않게 한다.
  // word-break: keep-all은 글자·숫자 사이의 줄바꿈만 막는다. 가운뎃점은 문장부호라서
  // "스키마 / ·API"처럼 점 앞에서 줄이 바뀔 수 있다. 점과 그 앞 글자를 줄바꿈 없는 <no-break>로
  // 묶는다. 글자를 끼워 넣지 않으므로 복사한 글과 읽어 주는 글은 원문 그대로다.
  // span을 쓰지 않는 이유: deck.css에 ".dl-chapters span", ".meetings span"처럼 span을 고르는
  // 규칙이 많아서, 제목 안에 span을 넣으면 그 규칙에 걸려 글자 크기와 배치가 바뀐다.
  // 제목(h1·h2)은 글자가 커서 점 뒤 글자까지 묶는다. " · "처럼 띄어 쓴 구분점은 앞 낱말에 붙인다.
  (function keepMiddleDots() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (n.nodeValue.indexOf('·') === -1) continue;
      if (!n.parentElement || n.parentElement.closest('svg, code, script, style, no-break')) continue;
      // 부모가 flex·grid 상자면 건너뛴다. 그 안에 요소를 넣으면 글이 여러 칸으로 쪼개져
      // 칸 사이 간격(gap)이 글자 사이에 생긴다(슬라이드 머리의 "지점·유닛 추천" 등).
      if (/flex|grid/.test(getComputedStyle(n.parentElement).display)) continue;
      nodes.push(n);
    }
    nodes.forEach((n) => {
      const re = n.parentElement.closest('h1, h2') ? /\S ?·\S?/g : /\S ?·/g;
      const text = n.nodeValue;
      const frag = document.createDocumentFragment();
      let last = 0;
      let m;
      while ((m = re.exec(text))) {
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        const nb = document.createElement('no-break');
        nb.textContent = m[0];
        frag.appendChild(nb);
        last = m.index + m[0].length;
      }
      if (!last) return;
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
  })();

  // 슬라이드 머리의 번호 채우기
  slides.forEach((slide, i) => {
    if (!slide.id) slide.id = 's' + (i + 1);
    slide.tabIndex = -1; // 목차에서 키보드로 골랐을 때 초점을 받을 수 있게
    const num = slide.querySelector('[data-num]');
    if (num) num.textContent = pad(i + 1) + ' / ' + pad(total);
  });

  // 점 목차
  const dots = document.createElement('nav');
  dots.className = 'dots';
  dots.setAttribute('aria-label', '슬라이드 목차');
  const dotLinks = slides.map((slide, i) => {
    const a = document.createElement('a');
    a.href = '#' + slide.id;
    a.setAttribute('aria-label', (i + 1) + '. ' + (slide.dataset.title || ''));
    const tip = document.createElement('span');
    tip.textContent = pad(i + 1) + '  ' + (slide.dataset.title || '');
    a.appendChild(tip);
    a.addEventListener('click', (e) => {
      // 새 탭으로 열기(⌘·Ctrl·Shift 클릭, 가운데 버튼)는 브라우저에 맡긴다.
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      go(i);
      // 마우스가 아닌 방법(보조 기기 등)으로 눌렸으면 도착한 장으로 초점을 옮긴다.
      if (e.detail === 0) slide.focus({ preventScroll: true });
    });
    // 키보드(Enter)로 고르면 도착한 장으로 초점을 옮긴다. click의 detail만으로 키보드인지 가리면
    // Firefox에서 틀린다(Enter로 누른 링크의 click도 detail이 1). 그래서 Enter를 직접 받는다.
    a.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); // 같은 입력으로 click이 한 번 더 나지 않게
      e.stopPropagation();
      go(i);
      slide.focus({ preventScroll: true });
    });
    dots.appendChild(a);
    return a;
  });
  document.body.appendChild(dots);

  const progress = document.createElement('div');
  progress.className = 'progress';
  document.body.appendChild(progress);

  let current = -1;

  function setCurrent(i) {
    if (i === current) return;
    current = i;
    dotLinks.forEach((a, k) => {
      a.classList.toggle('is-current', k === i);
      if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    progress.style.width = ((i + 1) / total) * 100 + '%';
    document.body.classList.toggle('on-night', slides[i].classList.contains('slide--night'));
    document.body.classList.toggle('on-dalock-dark', slides[i].classList.contains('slide--dalock-dark'));
    // 주소의 #번호는 기록을 쌓지 않고 바꾼다. 뒤로 가기는 이 페이지에 오기 전 화면으로 돌아간다.
    if (history.replaceState) history.replaceState(null, '', '#' + slides[i].id);
  }

  // 지금 보는 장: 화면 위에서 40% 지점에 걸친 슬라이드.
  // 슬라이드 자기 넓이의 절반이 보여야 한다는 기준(IntersectionObserver 비율)은 화면보다 두 배 넘게
  // 긴 슬라이드(폰)에서 끝내 채워지지 않아, 진행 막대와 주소가 앞 장에 멈춰 있었다.
  function slideAtLine() {
    const y = window.scrollY + window.innerHeight * 0.4;
    let k = 0;
    for (let i = 0; i < total; i++) {
      if (slides[i].offsetTop <= y) k = i; else break;
    }
    return k;
  }
  let syncQueued = false;
  function syncCurrent() {
    syncQueued = false;
    setCurrent(slideAtLine());
  }

  // 이동 중(target으로 스크롤하는 동안)에는 같은 이동을 다시 시작하지 않는다.
  // 스크롤 이벤트가 잠시 멈추면(또는 scrollend) 도착한 것으로 본다.
  let target = 0;
  let moving = false;
  let settleTimer = 0;
  // 이동 중에 창 크기나 배율이 바뀌면 처음 계산한 도착 위치가 틀어진다. 그때는 도착한 뒤 목적지 머리에 다시 맞춘다.
  let realign = false;
  // 창 크기가 바뀌면 재측정(relayout)을 150ms 미뤄서 한 번에 한다. 그동안(pending) 맞출 장을 anchor에 둔다.
  // 크기가 바뀌면 장 높이가 달라져 같은 스크롤 위치가 다른 장을 가리키고, 그 뒤 스크롤 이벤트가
  // current를 바꿔 버리므로 첫 resize에서 보던(이동 중이면 가던) 장을 잡아 둔다. 기다리는 동안 키를
  // 누르면 옛 배치로 판단하지 않게 그 자리에서 재측정한 뒤 키를 처리하고(flushLayout), 장을 넘기면
  // 그 목적지로 바꾸고, 휠·터치로 직접 스크롤하면 버린다(userScroll).
  let pending = false;
  let anchor = -1;
  let anchorSnap = false; // anchor 장의 머리에 있었는지(스냅이 켜져 있었거나 장 단위로 이동 중이었는지)

  function arrived() {
    clearTimeout(settleTimer);
    moving = false;
    if (realign) {
      realign = false;
      slides[target].scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  }
  function settleSoon() {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(arrived, 140);
  }
  window.addEventListener('scroll', () => {
    if (moving) settleSoon();
    if (!syncQueued) { syncQueued = true; requestAnimationFrame(syncCurrent); }
  }, { passive: true });
  // 스냅이 켜진 창에서 한 화면에 들어가는 장의 중간에 멈춰 있으면 그 장 머리에 붙인다. 이동하는 동안
  // 배치가 바뀌면 Chrome은 옛 좌표에서 멈춘 채 스스로 다시 붙지 않는 경우가 있다. 화면보다 긴 장은
  // 그 안을 읽는 중일 수 있으니 건드리지 않는다.
  function snapIfBetween() {
    if (!snapOn()) return;
    const k = slideAtLine();
    const r = slides[k].getBoundingClientRect();
    if (Math.abs(r.top) > 2 && r.height <= window.innerHeight + 1) slides[k].scrollIntoView({ behavior: 'instant', block: 'start' });
  }
  window.addEventListener('scrollend', () => {
    if (moving) arrived(); else snapIfBetween();
  });

  // 사용자가 세로 휠이나 터치로 직접 스크롤하면 진행 중이던 장 이동은 끝난 것으로 보고, 도착 뒤 재정렬도
  // 하지 않는다. 크기 변경 때 잡아 둔 장도 버리고 사용자가 멈춘 자리를 따른다. 휠·터치 스크롤은 브라우저가
  // 리스너와 따로 바로 시작하므로 여기서 재측정하지 않고, 멈출 때까지 relayout을 미룬다.
  // 세로 성분이 없는 휠, 확대·축소(Ctrl+휠), 움직이지 않는 탭은 세로 위치를 바꾸지 않으므로 치지 않는다.
  // 대각선 휠은 세로로도 움직이므로 친다.
  let userScrollAt = -1e9;
  function userScroll() {
    realign = false;
    if (moving) { moving = false; clearTimeout(settleTimer); }
    if (pending) anchor = -1;
    userScrollAt = performance.now();
  }
  window.addEventListener('wheel', (e) => { if (e.deltaY !== 0 && !e.ctrlKey) userScroll(); }, { passive: true });
  window.addEventListener('touchmove', userScroll, { passive: true });

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const scrollMode = () => (reducedMotion.matches ? 'auto' : 'smooth');

  function go(i) {
    const k = Math.max(0, Math.min(total - 1, i));
    if (moving && k === target) return;
    target = k;
    moving = true;
    if (pending) { anchor = k; anchorSnap = true; }
    settleSoon();
    slides[k].scrollIntoView({ behavior: scrollMode(), block: 'start' });
  }

  // 등장 애니메이션. 화면 아래쪽 12% 안으로 들어오면 보인다. 슬라이드 길이와 상관없는 기준이다.
  // 관찰자를 만들지 못하면 <html>의 anim을 떼서 글이 그대로 보이게 한다(deck.css의 .anim .reveal).
  const root = document.documentElement;
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add('is-visible');
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    slides.forEach((s) => io.observe(s));
    window.__deckReady = true;
  } else {
    root.classList.remove('anim');
  }

  // 한 화면에 안 들어가는 슬라이드는 그 장의 본문만 줄여서 맞춘다. 스냅을 켜는 조건은 폭마다 다르다
  // (deck.css의 scroll-snap-type 주석).
  // - 1081px부터: 스냅은 CSS가 항상 켠다. 기준 창 크기마다 여백 규칙(deck.css)을 두었지만 그 사이
  //   크기나 글꼴을 못 받은 경우에는 몇십 px씩 넘칠 수 있다. 0.6배까지만 줄이고, 그래도 넘치면
  //   그 장 안에서 스크롤한다.
  // - 960~1080px: 본문이 한 칸으로 접혀 장이 길다. 글자가 너무 작아지지 않게 0.85배까지만 줄여 보고,
  //   모든 장이 들어가면 <html>에 snap-fit을 붙여 스냅을 켠다. 한 장이라도 안 들어가면 줄인 것을
  //   되돌리고 스냅 없이 일반 스크롤로 둔다.
  // snap-fit은 다음 재측정 때까지 남아 있으므로, 창이 그 폭·높이를 벗어났으면 CSS처럼 꺼진 것으로 본다.
  const wideQuery = matchMedia('screen and (min-width: 1081px) and (min-height: 640px)');
  const bandQuery = matchMedia('screen and (min-width: 960px) and (min-height: 640px)');
  const snapOn = () => wideQuery.matches || (bandQuery.matches && root.classList.contains('snap-fit'));
  const canZoom = !!(window.CSS && CSS.supports && CSS.supports('zoom', '0.9'));
  const WIDE_FLOOR = 0.6;
  const BAND_FLOOR = 0.85;

  // 한 장을 창 높이에 맞춘다. floor배로 줄여도 안 들어가면 false를 돌려준다. 그때 keepFloor면
  // floor배로 두고, 아니면 원래 크기로 되돌린다.
  // floor배에서 먼저 한 번 재 보고, 들어갈 때만 이분 탐색한다. 배율을 여러 번 바꾸면 WebKit은
  // 진행 중인 스크롤을 멈추므로, 들어가지 않을 장에서 헛되이 바꾸지 않는다.
  function fitOne(s, floor, keepFloor) {
    // offsetHeight는 정수로 반올림돼서 1px쯤 넘친 것을 놓친다. 소수점까지 잰다.
    const limit = window.innerHeight + 0.5;
    const tall = () => s.getBoundingClientRect().height > limit;
    if (!tall()) return true;
    const body = s.querySelector('.slide__body');
    if (!body || !canZoom) return false;
    body.style.zoom = floor;
    if (tall()) {
      if (!keepFloor) body.style.zoom = '';
      return false;
    }
    let lo = floor;
    let hi = 1;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      body.style.zoom = mid;
      if (tall()) hi = mid; else lo = mid;
    }
    body.style.zoom = lo;
    return true;
  }
  function clearZoom() {
    slides.forEach((s) => {
      const body = s.querySelector('.slide__body');
      if (body) body.style.zoom = '';
    });
  }
  function fitSlides() {
    const y = window.scrollY;
    clearZoom();
    let bandFit = false;
    if (wideQuery.matches) {
      slides.forEach((s) => fitOne(s, WIDE_FLOOR, true));
    } else if (bandQuery.matches) {
      bandFit = slides.every((s) => fitOne(s, BAND_FLOOR, false));
      if (!bandFit) clearZoom();
    }
    root.classList.toggle('snap-fit', bandFit);
    // 줄여 보는 동안 문서가 짧아지면 브라우저가 스크롤 위치를 잘라 낸다. 스냅이 꺼진 창에서는
    // relayout이 보던 장의 머리로 다시 맞추지 않으므로 재기 전 위치로 돌려놓는다.
    if (!snapOn() && Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: 'instant' });
  }

  // 폰에서 가로로 넘치는 그림은 키보드로도 밀어 볼 수 있게 초점을 받게 한다.
  function markScrollables() {
    document.querySelectorAll('.diagram').forEach((d) => {
      if (d.scrollWidth > d.clientWidth + 1) d.tabIndex = 0; else d.removeAttribute('tabindex');
    });
  }

  let resizeTimer = 0;
  let snapWas = false; // 마지막으로 맞췄을 때 스냅이 켜져 있었는지
  // now: 키를 처리하기 전처럼 바로 재측정해야 할 때. 미루지 않는다.
  function relayout(now) {
    // 휠·터치로 스크롤하는 중에 배율을 바꾸면 그 스크롤이 끊기거나 장 중간에 멈춘다. 멈춘 뒤에 맞춘다.
    // 그동안 중간 폭 스냅은 resize에서 이미 꺼 두었다.
    if (now !== true && performance.now() - userScrollAt < 200) {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(relayout, 200);
      return;
    }
    // 크기 변경을 기다리던 중이면 잡아 둔 장을 기준으로 한다.
    const tookOver = pending && anchor < 0; // 기다리는 동안 사용자가 휠·터치로 직접 스크롤했다
    const keep = pending ? anchor : (moving ? target : current);
    const wasSnap = pending ? anchorSnap : snapWas;
    pending = false;
    anchor = -1;
    // 재는 동안에는 스냅을 끈다. 켜 둔 채 배율을 바꾸면 Firefox가 그 중간 배치에서 스냅 위치를
    // 다시 잡아, 다 맞춘 뒤에도 장 머리에서 어긋난다.
    root.style.scrollSnapType = 'none';
    fitSlides();
    markScrollables();
    root.style.scrollSnapType = '';
    snapWas = snapOn();
    // 줄인 뒤에는 슬라이드 위치가 달라진다. 스냅이 켜져 있으면 보던 장의 머리에 다시 맞춘다.
    // 스냅이 켜져 있다가 꺼진 경우에도 그 장 머리에 있었으므로 같은 장 머리로 간다.
    // 사용자가 직접 스크롤했으면 그 자리를 두되, 한 화면에 들어가는 장의 중간이면 붙인다(snapIfBetween).
    // 스냅을 잠시 껐다 켜면 Chrome은 스스로 다시 붙지 않아 장 중간에 남을 수 있다.
    if (tookOver) snapIfBetween();
    else if ((snapWas || wasSnap) && keep >= 0) {
      if (moving) realign = true;
      else slides[keep].scrollIntoView({ behavior: 'instant', block: 'start' });
    }
    syncCurrent();
  }
  function flushLayout() {
    if (!pending) return;
    clearTimeout(resizeTimer);
    relayout(true);
  }
  window.addEventListener('resize', () => {
    if (!pending) {
      pending = true;
      anchor = moving ? target : current;
      anchorSnap = snapWas || moving;
      // 중간 폭 스냅은 옛 창 크기에서 잰 결과다. 새 크기에서 다시 잴 때까지 꺼 둔다. 레이아웃은 그대로라
      // 꺼져 있는 동안 화면이 움직이지 않고, 켜진 채 장이 화면보다 길어지는 일도 없다.
      root.classList.remove('snap-fit');
    }
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(relayout, 150);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => relayout());
  window.addEventListener('load', () => relayout());

  // 키보드 이동.
  // 보던 장의 머리가 화면 위에 닿지 않았으면 먼저 그 장의 머리로 간다. 장이 화면보다 길면
  // 끝까지 읽은 뒤에 다음 장으로 넘어간다. 스냅이 켜진 창에서는 장 안 스크롤을 직접 한다.
  // 브라우저 기본 동작에 맡기면 WebKit은 긴 장의 남은 부분을 건너뛰고 다음 장으로 붙는다.
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const el = e.target;
    const tag = (el && el.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    // 가로로 넘치는 그림에 초점이 있으면 ←·→로 그 그림을 민다.
    // 브라우저에 맡기면 WebKit은 초점이 있어도 밀지 않는다.
    const scroller = el && el.closest ? el.closest('.diagram[tabindex]') : null;
    if (scroller && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      scroller.scrollBy({ left: e.key === 'ArrowRight' ? 80 : -80, behavior: scrollMode() });
      return;
    }

    let dir = 0;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) dir = 1;
    else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) dir = -1;
    else if (e.key !== 'Home' && e.key !== 'End') return;
    // 창 크기를 바꾼 직후면 먼저 재측정한다. 옛 배치로 판단하면 장이 넘친다고 잘못 볼 수 있다.
    flushLayout();
    if (e.key === 'Home') { e.preventDefault(); go(0); return; }
    if (e.key === 'End') { e.preventDefault(); go(total - 1); return; }

    if (moving) {
      e.preventDefault();
      // 꾹 누르고 있을 때의 자동 반복은 한 장에 도착한 뒤에만 다음 장으로 넘긴다.
      if (e.repeat) return;
      // 이동 중에 새로 누르면 가고 있던 장을 기준으로 한 장 더 간다.
      go(target + dir);
      return;
    }

    const c = slideAtLine();
    setCurrent(c);
    const r = slides[c].getBoundingClientRect();
    const vh = window.innerHeight;
    const within = dir > 0 ? (r.top <= 8 ? r.bottom - vh : 0) : -r.top;
    if (dir > 0 && r.top > 8) { e.preventDefault(); go(c); return; }
    if (within > 8) {
      if (!snapOn()) return; // 스냅이 꺼진 창에서는 브라우저의 기본 스크롤에 맡긴다
      e.preventDefault();
      const step = (e.key === 'ArrowDown' || e.key === 'ArrowUp') ? 120 : vh * 0.85;
      window.scrollBy({ top: dir * Math.min(within, step), behavior: scrollMode() });
      return;
    }
    e.preventDefault();
    go(c + dir);
  });

  // 처음 들어왔을 때 주소의 #번호로 이동
  fitSlides();
  markScrollables();
  snapWas = snapOn();
  const start = slides.findIndex((s) => '#' + s.id === location.hash);
  if (start > 0) slides[start].scrollIntoView({ behavior: 'instant', block: 'start' });
  setCurrent(start > 0 ? start : slideAtLine());
})();
