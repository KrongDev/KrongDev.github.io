// 슬라이드 이동: 오른쪽 점 목차, 상단 진행 막대, 키보드(↑↓ · Space · PageUp/Down · Home/End)
(function () {
  const slides = Array.from(document.querySelectorAll('.slide'));
  if (!slides.length) return;

  const total = slides.length;
  const pad = (n) => String(n).padStart(2, '0');

  // 가운뎃점(·)이 줄 첫머리에 오지 않게 한다.
  // word-break: keep-all은 글자·숫자 사이의 줄바꿈만 막는다. 가운뎃점은 문장부호라서
  // "스키마 / ·API"처럼 점 앞에서 줄이 바뀔 수 있다. 점 앞에 폭 없는 단어 결합자(U+2060)를
  // 넣으면 점 앞에서는 끊기지 않고 점 뒤에서는 끊길 수 있다. 제목은 글자가 커서 점 뒤에서도
  // 끊기지 않게 한다. " · "처럼 띄어 쓴 구분점은 앞 낱말에 붙여 둔다.
  // 화면에 그릴 때만 바꾸므로 index.html의 글은 그대로다.
  (function keepMiddleDots() {
    const WJ = '\u2060';
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (n.nodeValue.indexOf('·') === -1) continue;
      if (!n.parentElement || n.parentElement.closest('svg, code, script, style')) continue;
      nodes.push(n);
    }
    nodes.forEach((n) => {
      let s = n.nodeValue.replace(/(\S)·/g, '$1' + WJ + '·').replace(/ ·/g, '\u00A0·');
      if (n.parentElement.closest('h1, h2')) s = s.replace(/·(?=\S)/g, '·' + WJ);
      n.nodeValue = s;
    });
  })();

  // 슬라이드 머리의 번호 채우기
  slides.forEach((slide, i) => {
    if (!slide.id) slide.id = 's' + (i + 1);
    const num = slide.querySelector('[data-num]');
    if (num) num.textContent = pad(i + 1) + ' / ' + pad(total);
  });

  // 점 목차
  const dots = document.createElement('nav');
  dots.className = 'dots';
  dots.setAttribute('aria-label', '슬라이드 목차');
  slides.forEach((slide, i) => {
    const a = document.createElement('a');
    a.href = '#' + slide.id;
    a.setAttribute('aria-label', (i + 1) + '. ' + (slide.dataset.title || ''));
    const tip = document.createElement('span');
    tip.textContent = pad(i + 1) + '  ' + (slide.dataset.title || '');
    a.appendChild(tip);
    a.addEventListener('click', (e) => {
      e.preventDefault();
      go(i);
    });
    dots.appendChild(a);
  });
  document.body.appendChild(dots);

  const progress = document.createElement('div');
  progress.className = 'progress';
  document.body.appendChild(progress);

  let current = 0;

  function setCurrent(i) {
    current = i;
    dots.querySelectorAll('a').forEach((a, k) => a.classList.toggle('is-current', k === i));
    progress.style.width = ((i + 1) / total) * 100 + '%';
    document.body.classList.toggle('on-night', slides[i].classList.contains('slide--night'));
    document.body.classList.toggle('on-dalock-dark', slides[i].classList.contains('slide--dalock-dark'));
    if (history.replaceState) history.replaceState(null, '', '#' + slides[i].id);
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
  window.addEventListener('scroll', () => { if (moving) settleSoon(); }, { passive: true });
  window.addEventListener('scrollend', () => { clearTimeout(settleTimer); moving = false; });

  function go(i) {
    const k = Math.max(0, Math.min(total - 1, i));
    if (moving && k === target) return;
    target = k;
    moving = true;
    settleSoon();
    slides[k].scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }

  // 지금 보이는 슬라이드 추적 + 등장 애니메이션
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        if (entry.intersectionRatio >= 0.5) setCurrent(slides.indexOf(entry.target));
      }
    });
  }, { threshold: [0.15, 0.5] });
  slides.forEach((s) => io.observe(s));

  // 화면보다 긴 슬라이드 안에서는 키보드로 먼저 스크롤한다.
  // 화면이 이미 그 슬라이드 안에 들어가 있을 때만이다. 이동 중이라 아직 올라오고 있는 슬라이드는
  // 아래쪽이 화면 밖에 있어 "긴 슬라이드"처럼 보이므로, 위쪽 끝이 화면 위에 닿았는지도 본다.
  function canScrollWithin(dir) {
    const r = slides[current].getBoundingClientRect();
    const vh = window.innerHeight;
    return dir > 0 ? r.top <= 2 && r.bottom - vh > 8 : r.top < -8 && r.bottom >= vh - 2;
  }

  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;

    let dir = 0;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) dir = 1;
    else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) dir = -1;
    else if (e.key === 'Home') { e.preventDefault(); go(0); return; }
    else if (e.key === 'End') { e.preventDefault(); go(total - 1); return; }
    if (!dir) return;

    if (!moving && canScrollWithin(dir)) return; // 기본 스크롤에 맡긴다
    e.preventDefault();
    // 꾹 누르고 있을 때의 자동 반복은 한 장에 도착한 뒤에만 다음 장으로 넘긴다.
    if (moving && e.repeat) return;
    // 이동 중에 새로 누르면 가고 있던 장을 기준으로 한 장 더 간다.
    go((moving ? target : current) + dir);
  });

  // 처음 들어왔을 때 주소의 #번호로 이동
  const start = slides.findIndex((s) => '#' + s.id === location.hash);
  if (start > 0) slides[start].scrollIntoView({ block: 'start' });
  setCurrent(Math.max(0, start));
})();
