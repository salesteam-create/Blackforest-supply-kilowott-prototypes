/* Blackforest Supply prototype: motion, interactions, finder and lead tracking */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const motion = hasGsap && !reduce;
  const ease = 'expo.out';
  window.dataLayer = window.dataLayer || [];

  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------------- Smooth scroll ---------------- */
  let lenis = null;
  if (motion && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const headerOffset = () => (document.body.classList.contains('hdr-hidden') ? 0 : 64) + ($('.subnav') ? 52 : 0) + 12;
  function scrollToEl(el) {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -headerOffset(), duration: 1.4 });
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - headerOffset(), behavior: reduce ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="#"]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    const el = document.getElementById(url.hash.slice(1));
    if (!el) return;
    e.preventDefault();
    closeMenu();
    scrollToEl(el);
    history.replaceState(null, '', url.hash);
  });

  /* ---------------- Split text ---------------- */
  function splitWords(el) {
    if (el.dataset.splitDone) return [];
    el.dataset.splitDone = '1';
    const inners = [];
    const make = (word, wrapper) => {
      const mask = document.createElement('span');
      mask.className = 'line';
      mask.style.display = 'inline-block';
      const inner = document.createElement('span');
      if (wrapper) { const w = wrapper.cloneNode(false); w.textContent = word; inner.appendChild(w); }
      else inner.textContent = word;
      mask.appendChild(inner);
      inners.push(inner);
      return mask;
    };
    const frag = document.createDocumentFragment();
    const walk = (node, wrapper) => {
      node.childNodes.forEach(n => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(' '));
            else frag.appendChild(make(part, wrapper));
          });
        } else if (n.nodeType === 1) {
          if (n.tagName === 'BR') frag.appendChild(document.createElement('br'));
          else walk(n, n);
        }
      });
    };
    walk(el, null);
    el.textContent = '';
    el.appendChild(frag);
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    return inners;
  }

  /* ---------------- Preloader + hero intro ---------------- */
  const loader = $('.loader');
  const showLoader = loader && !document.documentElement.classList.contains('no-loader') && motion;

  function heroIntro() {
    const hero = $('[data-hero]');
    if (!hero) return;
    const words = $$('[data-split="hero"]', hero).flatMap(splitWords);
    const ins = $$('[data-hero-in]', hero);
    if (!motion) return;
    const tl = gsap.timeline({ defaults: { ease } });
    const slide = $('.hero__slide.is-on, [data-hero-img]', hero);
    if (slide) tl.fromTo(slide, { scale: 1.25, opacity: 0 }, { scale: 1.12, opacity: 1, duration: 2.2, ease: 'power3.out' }, 0);
    tl.fromTo(words, { yPercent: 115 }, { yPercent: 0, duration: 1.3, stagger: 0.055 }, 0.25)
      .fromTo(ins, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: 0.09 }, 0.6);
    const scroll = $('.hero__scroll', hero);
    if (scroll) tl.fromTo(scroll, { opacity: 0 }, { opacity: 1, duration: 1 }, 1.2);
  }

  if (showLoader) {
    if (lenis) lenis.stop();
    const counter = $('.loader__count', loader);
    const obj = { v: 0 };
    gsap.timeline({
      onComplete: () => {
        try { sessionStorage.setItem('bf-loaded', '1'); } catch (e) {}
        loader.remove();
        if (lenis) lenis.start();
      }
    })
      .to($('.loader__mark', loader), { opacity: 1, duration: .6, ease: 'power2.out' }, 0)
      .to($('.loader__bar i', loader), { scaleX: 1, duration: 1.3, ease: 'power3.inOut' }, 0.1)
      .to(obj, { v: 100, duration: 1.3, ease: 'power3.inOut', onUpdate: () => { counter.textContent = String(Math.round(obj.v)).padStart(3, '0'); } }, 0.1)
      .to(loader.firstElementChild, { opacity: 0, y: -12, duration: .45, ease: 'power2.in' }, 1.5)
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut' }, 1.7)
      .add(heroIntro, 1.95);
  } else {
    if (loader) loader.remove();
    heroIntro();
  }

  /* ---------------- Hero slideshow ---------------- */
  const slides = $$('.hero__slide');
  if (slides.length > 1) {
    const dots = $$('.hero__dots i');
    let cur = 0;
    const DUR = 6.5;
    const kenBurns = i => {
      if (!motion) return;
      gsap.fromTo(slides[i], { scale: 1.12, xPercent: 0 }, { scale: 1.02, xPercent: i % 2 ? 1.5 : -1.5, duration: DUR + 2, ease: 'none' });
      if (dots[i]) gsap.fromTo(dots[i], { scaleY: 0 }, { scaleY: 1, duration: DUR, ease: 'none' });
    };
    const next = () => {
      const prev = cur;
      cur = (cur + 1) % slides.length;
      slides[cur].classList.add('is-on');
      if (motion) {
        gsap.fromTo(slides[cur], { opacity: 0 }, { opacity: 1, duration: 1.8, ease: 'power2.inOut' });
        gsap.to(slides[prev], { opacity: 0, duration: 1.8, ease: 'power2.inOut', onComplete: () => slides[prev].classList.remove('is-on') });
        if (dots[prev]) gsap.to(dots[prev], { scaleY: 0, transformOrigin: 'bottom', duration: .6 });
      } else {
        slides[prev].classList.remove('is-on');
        slides[prev].style.opacity = 0; slides[cur].style.opacity = 1;
      }
      kenBurns(cur);
    };
    kenBurns(0);
    if (!reduce) setInterval(() => { if (!document.hidden) next(); }, DUR * 1000);
  }

  /* Hero scroll-away parallax */
  if (motion) {
    const hero = $('[data-hero]');
    if (hero) {
      const content = $('.hero__grid, .phero__grid', hero);
      const media = $('.hero__media, [data-hero-img]', hero);
      gsap.to(content, { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      if (media) gsap.to(media, { yPercent: 14, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    }
  }

  /* ---------------- Header ---------------- */
  const hdr = $('#hdr');
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    hdr.classList.toggle('is-scrolled', y > 40);
    const hide = y > lastY && y > 400 && !document.body.classList.contains('menu-open') && !$('.nav__drop.is-open');
    hdr.classList.toggle('is-hidden', hide);
    document.body.classList.toggle('hdr-hidden', hide);
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Mega menu */
  $$('[data-drop]').forEach(drop => {
    const btn = $('button', drop);
    let t;
    const set = open => { drop.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', open); };
    btn.addEventListener('click', () => set(!drop.classList.contains('is-open')));
    if (fine) {
      drop.addEventListener('mouseenter', () => { clearTimeout(t); set(true); });
      drop.addEventListener('mouseleave', () => { t = setTimeout(() => set(false), 180); });
    }
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    document.addEventListener('click', e => { if (!drop.contains(e.target)) set(false); });
  });

  /* Mobile menu */
  const burger = $('.burger');
  function closeMenu() {
    if (!document.body.classList.contains('menu-open')) return;
    document.body.classList.remove('menu-open');
    burger && burger.setAttribute('aria-expanded', 'false');
    if (lenis) lenis.start();
  }
  if (burger) burger.addEventListener('click', () => {
    const open = !document.body.classList.contains('menu-open');
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    if (lenis) open ? lenis.stop() : lenis.start();
  });
  $$('.mnav a').forEach(a => a.addEventListener('click', closeMenu));

  /* ---------------- Reveals ---------------- */
  $$('[data-stagger]').forEach(g => Array.from(g.children).forEach((c, i) => c.style.setProperty('--i', i)));
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      io.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
  $$('[data-reveal], [data-stagger], [data-clip]').forEach(el => {
    if (el.closest('[data-hero]') && el.hasAttribute('data-hero-in')) return;
    if (reduce) el.classList.add('is-in'); else io.observe(el);
  });

  /* Split headings reveal */
  $$('[data-split]:not([data-split="hero"])').forEach(el => {
    const words = splitWords(el);
    if (!motion) return;
    gsap.set(words, { yPercent: 115 });
    ScrollTrigger.create({
      trigger: el, start: 'top 88%', once: true,
      onEnter: () => gsap.to(words, { yPercent: 0, duration: 1.2, ease, stagger: 0.045 })
    });
  });

  /* ---------------- Counters ---------------- */
  $$('[data-count]').forEach(el => {
    const to = parseFloat(el.dataset.count);
    if (!motion) return;
    const o = { v: 0 };
    el.textContent = '0';
    ScrollTrigger.create({
      trigger: el, start: 'top 92%', once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 1.8, delay: el.closest('[data-hero]') ? 1.6 : 0, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } })
    });
  });

  /* Stat rows: lines draw in */
  if (motion) {
    $$('[data-row]').forEach((row, i) => {
      gsap.set(row, { '--x': 0 });
      const line = document.createElement('i');
      Object.assign(line.style, { position: 'absolute', left: 0, right: 0, top: 0, height: '1px', background: 'var(--text-2)', transformOrigin: 'left', transform: 'scaleX(0)' });
      row.appendChild(line);
      const kids = Array.from(row.children).filter(k => k !== line);
      gsap.set(kids, { opacity: 0, y: 14 });
      ScrollTrigger.create({
        trigger: row, start: 'top 90%', once: true,
        onEnter: () => {
          gsap.timeline()
            .to(line, { scaleX: 1, duration: 1.2, ease: 'expo.inOut' })
            .to(line, { opacity: 0, duration: 1.2 }, 1)
            .to(kids, { opacity: 1, y: 0, duration: 1, ease, stagger: 0.08 }, 0.35);
        }
      });
    });
  }

  /* ---------------- Parallax ---------------- */
  if (motion) {
    $$('[data-parallax]').forEach(el => {
      const amt = parseFloat(el.dataset.parallax) || 8;
      gsap.fromTo(el, { yPercent: -amt }, { yPercent: amt, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  /* ---------------- Pinned flow: quote to delivery ---------------- */
  const flow = $('[data-flow]');
  if (flow) {
    const tabs = $$('[data-flow-tab]', flow);
    const panels = $$('[data-flow-panel]', flow);
    const bar = $('[data-flow-bar]', flow);
    let active = 0;
    const setStep = i => {
      if (i === active) return;
      active = i;
      tabs.forEach((t, k) => { t.classList.toggle('is-on', k === i); t.setAttribute('aria-selected', k === i); });
      panels.forEach((p, k) => p.classList.toggle('is-on', k === i));
    };
    let st = null;
    const desktop = window.matchMedia('(min-width: 1081px)').matches;
    if (motion && desktop) {
      /* fit heading + stage inside one viewport while pinned */
      flow.classList.add('is-pinned');
      const fit = () => flow.style.setProperty('--fh', $('.flow__head', flow).offsetHeight + 'px');
      fit(); window.addEventListener('resize', fit);
      st = ScrollTrigger.create({
        trigger: flow, start: 'top top', end: '+=' + window.innerHeight * 2.2, pin: true, scrub: true,
        onUpdate: self => {
          setStep(Math.min(panels.length - 1, Math.floor(self.progress * panels.length * 0.999)));
          if (bar) bar.style.transform = `scaleX(${self.progress})`;
        }
      });
    }
    tabs.forEach((t, i) => t.addEventListener('click', () => {
      if (st) {
        const y = st.start + (st.end - st.start) * ((i + 0.5) / panels.length);
        lenis ? lenis.scrollTo(y, { duration: 1.2 }) : window.scrollTo({ top: y, behavior: 'smooth' });
      } else {
        setStep(i);
        if (bar) bar.style.transform = `scaleX(${(i + 1) / panels.length})`;
      }
    }));
    if (!st && bar) bar.style.transform = `scaleX(${1 / panels.length})`;
  }

  /* ---------------- Markets tabs ---------------- */
  $$('[data-markets]').forEach(root => {
    const btns = $$('[data-mkt]', root);
    const panes = $$('[data-mkt-pane]', root);
    let cur = 0, timer;
    const go = i => {
      if (i === cur) return;
      panes[cur].classList.remove('is-on');
      panes[cur].classList.add('is-out');
      const old = panes[cur];
      setTimeout(() => old.classList.remove('is-out'), 1000);
      cur = i;
      panes[i].classList.add('is-on');
      btns.forEach((b, k) => b.classList.toggle('is-on', k === i));
    };
    btns.forEach((b, i) => {
      b.addEventListener('click', () => { go(i); clearInterval(timer); });
      if (fine) b.addEventListener('mouseenter', () => { go(i); clearInterval(timer); });
    });
  });

  /* ---------------- Process rail ---------------- */
  if (motion) {
    $$('[data-proc]').forEach(p => {
      const bar = $('[data-proc-bar]', p);
      gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 55%', scrub: 0.6 } });
    });
  }

  /* ---------------- Mission scrub (about) ---------------- */
  $$('[data-scrub-words]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => `<span class="w">${w}</span>`).join(' ');
    const ws = $$('.w', el);
    if (!motion) { ws.forEach(w => (w.style.opacity = 1)); return; }
    gsap.to(ws, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true } });
  });

  /* ---------------- Footer giant wordmark ---------------- */
  const giant = $('[data-giant]');
  if (giant && motion) {
    const letters = $$('span', giant);
    gsap.set(letters, { yPercent: 100, opacity: 0 });
    ScrollTrigger.create({ trigger: giant, start: 'top 95%', once: true, onEnter: () => gsap.to(letters, { yPercent: 0, opacity: 1, duration: 1.4, ease, stagger: 0.04 }) });
  }

  /* ---------------- FAQ smooth accordion ---------------- */
  $$('.qa').forEach(d => {
    const sum = $('summary', d);
    const body = $('.qa__a', d);
    sum.addEventListener('click', e => {
      if (!motion) return;
      e.preventDefault();
      if (d.open) {
        gsap.to(body, { height: 0, opacity: 0, duration: .5, ease: 'power3.inOut', onComplete: () => { d.open = false; gsap.set(body, { clearProps: 'all' }); ScrollTrigger.refresh(); } });
      } else {
        d.open = true;
        gsap.fromTo(body, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: .6, ease: 'power3.out', onComplete: () => { gsap.set(body, { clearProps: 'all' }); ScrollTrigger.refresh(); } });
      }
    });
  });

  /* ---------------- Cursor ---------------- */
  const cursor = $('.cursor');
  if (cursor && fine && !reduce) {
    const label = $('.cursor__label', cursor);
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    window.addEventListener('mousemove', e => { x = e.clientX; y = e.clientY; }, { passive: true });
    const loop = () => { cx += (x - cx) * 0.2; cy += (y - cy) * 0.2; cursor.style.transform = `translate3d(${cx}px,${cy}px,0)`; requestAnimationFrame(loop); };
    loop();
    document.addEventListener('mouseover', e => {
      const t = e.target.closest('a, button, label.opt, summary, [data-cursor]');
      cursor.classList.toggle('is-link', !!t && !t.matches('input, textarea, select'));
      const c = e.target.closest('[data-cursor]');
      cursor.classList.toggle('has-label', !!c);
      if (c) label.textContent = c.dataset.cursor;
    });
    document.addEventListener('mouseleave', () => cursor.classList.add('is-hidden'));
    document.addEventListener('mouseenter', () => cursor.classList.remove('is-hidden'));
    $$('input, textarea, select').forEach(f => { f.addEventListener('mouseenter', () => cursor.classList.add('is-hidden')); f.addEventListener('mouseleave', () => cursor.classList.remove('is-hidden')); });
  }
  if (fine && motion) {
    /* subtle tilt on framed cards */
    $$('.cat, .aud, .spec').forEach(c => {
      const rx = gsap.quickTo(c, 'rotationX', { duration: .8, ease: 'power3' });
      const ry = gsap.quickTo(c, 'rotationY', { duration: .8, ease: 'power3' });
      gsap.set(c, { transformPerspective: 900 });
      c.addEventListener('mousemove', e => { const r = c.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - 0.5) * 5); rx(-((e.clientY - r.top) / r.height - 0.5) * 5); });
      c.addEventListener('mouseleave', () => { rx(0); ry(0); });
    });
  }

  /* ---------------- Category sub-nav active state ---------------- */
  const subLinks = $$('.subnav a[href^="#"]:not(.btn)');
  if (subLinks.length) {
    const map = new Map(subLinks.map(a => [a.getAttribute('href').slice(1), a]));
    const sio = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { subLinks.forEach(a => a.classList.remove('is-on')); const a = map.get(en.target.id); a && a.classList.add('is-on'); }
    }), { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((a, id) => { const s = document.getElementById(id); s && sio.observe(s); });
  }

  /* ---------------- Smart Product & Solution Finder (stepped console) ---------------- */
  const finder = $('[data-finder]');
  if (finder) {
    const rules = JSON.parse($('[data-frules]', finder).textContent);
    const list = $('[data-flist]', finder);
    const count = $('[data-fcount]', finder);
    const quote = $('[data-fquote]', finder);
    const out = $('.fx__out', finder);
    const steps = $$('.fx__s', finder);
    const prog = $$('[data-goto]', finder);
    const stepLbl = $('[data-fstep]', finder);
    const prev = $('[data-fprev]', finder);
    const next = $('[data-fnext]', finder);
    const nextLbl = $('[data-fnl]', finder);
    const idle = list.innerHTML;
    const labels = {};
    $$('input', finder).forEach(i => { labels[i.value] = i.nextElementSibling.textContent; });
    let cur = 0;
    const answered = i => !!$('input:checked', steps[i]);
    const show = (i, dir = 1) => {
      const from = steps[cur];
      cur = Math.max(0, Math.min(steps.length - 1, i));
      steps.forEach((s, k) => s.classList.toggle('is-on', k === cur));
      prog.forEach((b, k) => { b.classList.toggle('is-on', k === cur); b.classList.toggle('is-done', k !== cur && answered(k)); });
      if (stepLbl) stepLbl.textContent = 'Step 0' + (cur + 1) + ' / 0' + steps.length;
      prev.disabled = cur === 0;
      nextLbl.textContent = cur === steps.length - 1 ? 'See my matches' : 'Next';
      if (motion && from !== steps[cur]) {
        const s = steps[cur];
        gsap.fromTo($('legend', s), { y: 24 * dir, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease });
        gsap.fromTo($('.fx__hint', s), { opacity: 0 }, { opacity: 1, duration: .6, delay: .1 });
        gsap.fromTo($$('.fx__o', s), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease, stagger: .035, delay: .12 });
      }
    };
    prog.forEach(b => b.addEventListener('click', () => show(+b.dataset.goto, +b.dataset.goto >= cur ? 1 : -1)));
    prev.addEventListener('click', () => show(cur - 1, -1));
    next.addEventListener('click', () => {
      if (cur < steps.length - 1) { show(cur + 1, 1); return; }
      out.classList.remove('is-ping'); void out.offsetWidth; out.classList.add('is-ping');
      if (window.innerWidth < 992) out.scrollIntoView({ behavior: motion ? 'smooth' : 'auto', block: 'start' });
    });
    /* cursor-following glow */
    if (fine) finder.addEventListener('mousemove', e => {
      const r = finder.getBoundingClientRect();
      finder.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      finder.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });

    const update = () => {
      const type = ($('input[name=type]:checked', finder) || {}).value;
      const areas = $$('input[name=area]:checked', finder).map(i => i.value);
      const needs = $$('input[name=need]:checked', finder).map(i => i.value);
      prog.forEach((b, k) => b.classList.toggle('is-done', k !== cur && answered(k)));
      if (!type && !areas.length && !needs.length) {
        list.innerHTML = idle; count.textContent = '0 systems'; quote.href = 'contact.html'; return;
      }
      const max = (type ? 1 : 0) + areas.length * 3 + needs.length * 2;
      const res = Object.entries(rules).map(([slug, r]) => {
        let s = 0;
        if (type && r.type.includes(type)) s += 1;
        areas.forEach(a => { if (r.area.includes(a)) s += 3; });
        needs.forEach(n => { if (r.need.includes(n)) s += 2; });
        const areaOk = !areas.length || areas.some(a => r.area.includes(a));
        const typeOk = !type || r.type.includes(type);
        return { slug, r, s, ok: areaOk && typeOk && s > 0 };
      }).filter(x => x.ok).sort((a, b) => b.s - a.s);
      count.textContent = res.length + (res.length === 1 ? ' system' : ' systems');
      list.innerHTML = res.length ? res.map(x => {
        const fit = Math.max(35, Math.round(x.s / Math.max(max, 1) * 100));
        return '<a class="fx__item" href="' + x.slug + '.html">' +
          '<img src="assets/img/' + x.r.image + '" alt="">' +
          '<span><b>' + x.r.name + '</b><small>' + x.r.brands + '</small><span class="fx__meter"><i data-fit="' + (fit / 100) + '"></i></span></span>' +
          '<span class="fx__pct">' + fit + '%</span></a>';
      }).join('') : '<p class="fx__none">No direct match yet. Talk to a specialist and we will point you to the right system.</p>';
      requestAnimationFrame(() => requestAnimationFrame(() => $$('.fx__meter i', list).forEach(i => i.style.setProperty('--fit', i.dataset.fit))));
      if (motion) gsap.fromTo($$('.fx__item', list), { x: 16, opacity: 0 }, { x: 0, opacity: 1, duration: .7, ease, stagger: .06 });
      const p = new URLSearchParams();
      if (res[0]) p.set('product', res[0].r.name);
      if (type) p.set('project_type', labels[type]);
      p.set('notes', 'Solution Finder shortlist: ' + (res.map(x => x.r.name).join(', ') || 'none') +
        (areas.length ? ' | Areas: ' + areas.map(a => labels[a]).join(', ') : '') +
        (needs.length ? ' | Priorities: ' + needs.map(n => labels[n]).join(', ') : ''));
      quote.href = 'contact.html?' + p.toString() + '#quote';
      window.dataLayer.push({ event: 'finder_update', finder_type: type || '', finder_matches: res.length });
    };
    finder.addEventListener('change', e => {
      update();
      if (e.target.name === 'type' && cur === 0) setTimeout(() => show(1, 1), 420);
    });
    show(0);
  }

  /* ---------------- Consultation slots ---------------- */
  const slotsEl = $('[data-slots]');
  if (slotsEl) {
    const d = new Date(); let n = 0; const out = [];
    while (out.length < 8) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === 0 || d.getDay() === 6) continue;
      const lbl = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      out.push(`${lbl}, morning`, `${lbl}, afternoon`); n++;
    }
    slotsEl.innerHTML = out.slice(0, 8).map(s => `<label class="opt"><input type="checkbox" name="slots" value="${s}"><span>${s}</span></label>`).join('');
  }

  /* ---------------- Lead tracking + forms ---------------- */
  const params = new URLSearchParams(location.search);
  const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'];
  let ft = null;
  try {
    ft = JSON.parse(localStorage.getItem('bf_first_touch') || 'null');
    if (!ft) {
      ft = { source: params.get('utm_source') || (document.referrer ? new URL(document.referrer).hostname : 'direct'), landing: location.pathname, at: new Date().toISOString() };
      utmKeys.forEach(k => { if (params.get(k)) ft[k] = params.get(k); });
      localStorage.setItem('bf_first_touch', JSON.stringify(ft));
    }
  } catch (e) {}

  $$('form.qform').forEach(form => {
    const set = (n, v) => { const f = form.elements[n]; if (f && v) f.value = v; };
    set('page_url', location.href);
    set('landing_page', ft && ft.landing);
    set('referrer', document.referrer || 'direct');
    utmKeys.forEach(k => set(k, params.get(k) || (ft && ft[k])));
    set('first_touch', ft && JSON.stringify(ft));

    /* prefill from the Solution Finder or a product link */
    const sel = form.elements.product;
    if (sel && params.get('product')) { $$('option', sel).forEach(o => { if (o.text === params.get('product')) sel.value = o.text; }); }
    const pt = form.elements.project_type;
    if (pt && params.get('project_type')) { $$('option', pt).forEach(o => { if (o.text === params.get('project_type')) pt.value = o.text; }); }
    if (form.elements.message && params.get('notes')) form.elements.message.value = params.get('notes');

    const file = $('input[type=file]', form);
    if (file) file.addEventListener('change', () => { const l = $('[data-file-label]', form); l.textContent = file.files.length ? Array.from(file.files).map(f => f.name).join(', ') : l.dataset.orig || l.textContent; });

    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      $$('[required]', form).forEach(f => {
        const bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
        f.style.borderBottomColor = bad ? 'var(--accent)' : '';
        if (bad && ok) { f.focus(); ok = false; }
      });
      if (!ok) return;
      const data = {};
      new FormData(form).forEach((v, k) => { if (v && !(v instanceof File)) data[k] = data[k] ? data[k] + '; ' + v : v; });
      window.dataLayer.push({ event: 'quote_submit', form_name: data.form_name, product_category: data.product || data.product_category || '', lead_source: data.utm_source || (ft && ft.source) || 'direct' });
      const box = form.parentElement;
      const okEl = $('.ok', box);
      const pre = $('[data-captured]', box);
      const show = ['form_name', 'product', 'project_type', 'zip', 'timeline', 'topic', 'slots', 'page_url', 'landing_page', 'referrer', 'utm_source', 'utm_medium', 'utm_campaign', 'gclid'];
      pre.textContent = show.filter(k => data[k]).map(k => `${k}: ${data[k]}`).join('\n');
      const swap = () => { form.style.display = 'none'; okEl.classList.add('is-on'); if (motion) gsap.fromTo(okEl, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .8, ease }); ScrollTrigger && ScrollTrigger.refresh(); };
      motion ? gsap.to(form, { opacity: 0, y: -10, duration: .35, onComplete: swap }) : swap();
    });
  });

  /* "Quote this" buttons and downloads prefill the page's quote form */
  const qf = $('#quote form');
  $$('[data-quote-line], [data-download]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    if (!qf) return;
    const msg = qf.elements.message;
    const line = b.dataset.quoteLine ? `Quote requested for: ${b.dataset.quoteLine}` : `Please send: ${b.dataset.download}`;
    if (msg && !msg.value.includes(line)) msg.value = (msg.value ? msg.value + '\n' : '') + line;
    window.dataLayer.push({ event: b.dataset.download ? 'spec_request' : 'quote_line_click', item: b.dataset.download || b.dataset.quoteLine });
    scrollToEl($('#quote'));
  }));

  $$('[data-track]').forEach(a => a.addEventListener('click', () => window.dataLayer.push({ event: a.dataset.track + '_click', page: location.pathname })));

  /* Arriving with a hash (e.g. contact.html#book) */
  if (location.hash) {
    const el = document.getElementById(location.hash.slice(1));
    if (el) setTimeout(() => scrollToEl(el), showLoader ? 2600 : 400);
  }

  window.addEventListener('load', () => hasGsap && ScrollTrigger.refresh());
})();
