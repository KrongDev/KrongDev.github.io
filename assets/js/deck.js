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

  function settleSoon() {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => { moving = false; }, 140);
  }
  window.addEventListener('scroll', () => {
    if (moving) settleSoon();
    if (!syncQueued) { syncQueued = true; requestAnimationFrame(syncCurrent); }
  }, { passive: true });
  window.addEventListener('scrollend', () => { clearTimeout(settleTimer); moving = false; });

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const scrollMode = () => (reducedMotion.matches ? 'auto' : 'smooth');

  function go(i) {
    const k = Math.max(0, Math.min(total - 1, i));
    if (moving && k === target) return;
    target = k;
    moving = true;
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

  // 한 화면에 안 들어가는 슬라이드는 그 장의 본문만 줄여서 맞춘다(스냅이 켜진 창에서만).
  // 기준 창 크기마다 여백 규칙(deck.css)을 두었지만 그 사이 크기나 글꼴을 못 받은 경우에는
  // 몇십 px씩 넘칠 수 있다. 0.6배까지만 줄이고, 그래도 넘치면 그 장 안에서 스크롤한다.
  const snapQuery = matchMedia('(min-width: 1081px) and (min-height: 640px)');
  const canZoom = !!(window.CSS && CSS.supports && CSS.supports('zoom', '0.9'));
  function fitSlides() {
    slides.forEach((s) => {
      const body = s.querySelector('.slide__body');
      if (!body) return;
      body.style.zoom = '';
      if (!canZoom || !snapQuery.matches) return;
      // offsetHeight는 정수로 반올림돼서 1px쯤 넘친 것을 놓친다. 소수점까지 잰다.
      const limit = window.innerHeight + 0.5;
      const tall = () => s.getBoundingClientRect().height > limit;
      if (!tall()) return;
      let lo = 0.6;
      let hi = 1;
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) / 2;
        body.style.zoom = mid;
        if (tall()) hi = mid; else lo = mid;
      }
      body.style.zoom = lo;
    });
  }

  // 폰에서 가로로 넘치는 그림은 키보드로도 밀어 볼 수 있게 초점을 받게 한다.
  function markScrollables() {
    document.querySelectorAll('.diagram').forEach((d) => {
      if (d.scrollWidth > d.clientWidth + 1) d.tabIndex = 0; else d.removeAttribute('tabindex');
    });
  }

  let resizeTimer = 0;
  function relayout() {
    fitSlides();
    markScrollables();
    // 줄인 뒤에는 슬라이드 위치가 달라진다. 스냅이 켜져 있으면 보던 장의 머리에 다시 맞춘다.
    if (snapQuery.matches && current >= 0 && !moving) slides[current].scrollIntoView({ behavior: 'instant', block: 'start' });
    syncCurrent();
  }
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(relayout, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  window.addEventListener('load', relayout);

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
    else if (e.key === 'Home') { e.preventDefault(); go(0); return; }
    else if (e.key === 'End') { e.preventDefault(); go(total - 1); return; }
    if (!dir) return;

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
      if (!snapQuery.matches) return; // 스냅이 없는 폭에서는 브라우저의 기본 스크롤에 맡긴다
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
  const start = slides.findIndex((s) => '#' + s.id === location.hash);
  if (start > 0) slides[start].scrollIntoView({ behavior: 'instant', block: 'start' });
  setCurrent(start > 0 ? start : slideAtLine());
})();
