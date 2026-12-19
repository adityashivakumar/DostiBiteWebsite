/* ---------------------------------------------------------------------
   Page behaviour: header, scroll reveals, story beats, dabba selector.
   The enquiry form and WhatsApp live in enquiry.js.
   --------------------------------------------------------------------- */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 1. Image hook: a filled data-img replaces the picture ---- */
  $$('img[data-img]').forEach(img => { if (img.dataset.img) img.src = img.dataset.img; });
  $('#year').textContent = new Date().getFullYear();

  /* ---- 2. Header, progress bar and gentle hero drift ---- */
  const bar = $('#top-bar'), progress = $('#progress'), drift = $('[data-drift]');
  let ticking = false;
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.classList.toggle('solid', scrollY > 40);
    progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    if (!calm && drift && scrollY < innerHeight * 1.2) {
      drift.style.transform = `translateY(${-scrollY * drift.dataset.drift}px)`;
    }
    ticking = false;
  };
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---- 3. Scroll reveals, story beats and chapter dots ---- */
  if (!('IntersectionObserver' in window)) {
    $$('.rise').forEach(el => el.classList.add('in'));
  } else {
    const rise = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); rise.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('.rise').forEach(el => rise.observe(el));

    // Calls fn for whichever element crosses the middle of the screen
    const middle = (els, fn) => {
      const io = new IntersectionObserver(
        es => es.forEach(e => e.isIntersecting && fn(e.target)),
        { rootMargin: '-50% 0px -49% 0px' }
      );
      els.forEach(el => io.observe(el));
    };

    const beats = $$('.beat'), shots = $$('.stage figure');
    beats[0].classList.add('on');
    middle(beats, beat => beats.forEach((b, i) => {
      b.classList.toggle('on', b === beat);
      shots[i].classList.toggle('on', b === beat);
    }));

    const dots = $$('.dots a');
    middle(dots.map(a => $(a.getAttribute('href'))), sec =>
      dots.forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + sec.id)));
  }

  /* ---- 4. Dabba selector (mouse, touch and arrow keys) ---- */
  const tabs = $$('[role="tab"]');
  const open = tab => tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    $('#' + t.getAttribute('aria-controls')).classList.toggle('on', on);
  });
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => open(tab));
    tab.addEventListener('keydown', e => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = tabs[(i + step + tabs.length) % tabs.length];
      next.focus();
      open(next);
    });
  });
})();
