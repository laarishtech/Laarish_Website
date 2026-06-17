/* journey.js — Home Section C interactions
   - Dynamic connector paths: computed from each blob's actual rendered center
     so the dotted lines always meet the blobs (resilient to resize/font-load).
   - Cover-wipe reveal: a cream cover stroke covers each dotted path; on cue,
     it animates off, exposing the dotted line beneath.
   - Sequential reveal chain: stage 1 → connector 1 wipes → stage 2 → connector
     2 wipes → … → stage 5. Each cycle ~800ms.
   - Tap-to-expand: the entire blob is a button toggling the description panel.
   - prefers-reduced-motion fully respected.
*/

(function () {
  'use strict';

  const deck = document.querySelector('.journey-deck');
  if (!deck) return;

  const stages = Array.from(deck.querySelectorAll('.journey-stage'));
  const blobs = stages.map((s) => s.querySelector('.journey-stage__blob'));
  const board = deck.querySelector('.journey-deck__board');
  const svg = deck.querySelector('.journey-deck__connectors');
  const dottedPaths = svg ? Array.from(svg.querySelectorAll('.connector-dotted')) : [];
  const coverPaths  = svg ? Array.from(svg.querySelectorAll('.connector-cover'))  : [];

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => window.matchMedia('(max-width: 900px)').matches;
  const deckMode = deck.dataset.mode || 'expand';  // 'expand' (home) or 'modal' (journey page)

  // ---- Layout: compute blob centers and write SVG path d-attrs -----------
  // Runs at every viewport — on mobile the deck becomes a horizontal-scroll
  // carousel that keeps the same alternating top/bottom layout, so the
  // connector dots still need to render between blob centers. We use
  // scrollWidth/scrollHeight (not clientWidth) so the SVG covers the entire
  // scrollable content area, including portions currently off-screen.
  function layout() {
    if (!svg || !board) return;
    svg.style.display = '';

    // Reset to 0 so getBoundingClientRect gives stable coordinates while we measure.
    const prevScroll = board.scrollLeft;
    if (prevScroll) board.scrollLeft = 0;

    const boardRect = board.getBoundingClientRect();
    const w = Math.max(board.scrollWidth, boardRect.width);
    const h = Math.max(board.scrollHeight, boardRect.height);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('width',  String(w));
    svg.setAttribute('height', String(h));
    // Inline style beats the base `width: 100%` rule so the SVG can extend
    // beyond the visible viewport on mobile (horizontal-scroll carousel).
    svg.style.width  = w + 'px';
    svg.style.height = h + 'px';

    const centers = blobs.map((b) => {
      const r = b.getBoundingClientRect();
      return {
        x: r.left - boardRect.left + r.width  / 2,
        y: r.top  - boardRect.top  + r.height / 2,
      };
    });

    for (let i = 0; i < dottedPaths.length; i++) {
      const a = centers[i];
      const b = centers[i + 1];
      if (!a || !b) continue;

      // Cubic Bezier — auto-detects flow direction from the larger delta.
      // Vertical layout (|dy| > |dx|): control points share blob x, pull along y.
      // Horizontal layout (|dx| > |dy|): control points share blob y, pull along x.
      // Either way, the curve exits and enters each blob along the dominant axis.
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      let c1x, c1y, c2x, c2y;
      if (Math.abs(dx) > Math.abs(dy)) {
        // Wider tension on the horizontal flow makes a single airy weave.
        c1x = a.x + dx * 0.62; c1y = a.y;
        c2x = b.x - dx * 0.62; c2y = b.y;
      } else {
        c1x = a.x;             c1y = a.y + dy * 0.45;
        c2x = b.x;             c2y = b.y - dy * 0.45;
      }

      const d = `M${a.x.toFixed(1)},${a.y.toFixed(1)} C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
      dottedPaths[i].setAttribute('d', d);
      coverPaths[i].setAttribute('d', d);

      // Cover wipe setup: dasharray = pathLength so the cover is a single dash.
      // dashoffset = 0 means cover fully visible (hides dotted line below).
      // Once a cover has been wiped (dataset.revealed), keep it wiped on
      // re-layout — otherwise resize/font-load events would re-cover the
      // dotted line and hide the path the user already saw drawn.
      const len = coverPaths[i].getTotalLength();
      const alreadyRevealed = coverPaths[i].dataset.revealed === '1';
      coverPaths[i].style.transition = 'none';
      coverPaths[i].style.strokeDasharray  = String(len);
      coverPaths[i].style.strokeDashoffset = alreadyRevealed ? String(len) : '0';
      coverPaths[i].dataset.pathLen = String(len);
    }

    // Force a reflow so `transition: none` settles, then restore transition
    // so subsequent dashoffset changes animate.
    if (coverPaths[0]) void coverPaths[0].getBoundingClientRect();
    coverPaths.forEach((p) => { p.style.transition = ''; });
  }

  // ---- Sequential reveal chain ------------------------------------------
  // t=0    : stage 1 visible
  // t=200  : connector 1 wipes (700ms)
  // t=800  : stage 2 visible
  // t=1000 : connector 2 wipes
  // t=1600 : stage 3 visible … etc.
  function startReveal() {
    if (!stages[0]) return;

    // Accessibility short-circuit only — mobile gets the same wipe animation
    // as desktop (vertical path connecting alternating-side blobs).
    if (reduceMotion) {
      stages.forEach((s) => s.classList.add('is-visible'));
      return;
    }

    stages[0].classList.add('is-visible');

    const cycle = 800;     // total per stage transition
    const wipeDelay = 200; // gap between stage reveal and next wipe start

    for (let i = 0; i < 4; i++) {
      const wipeAt   = wipeDelay + i * cycle;
      const revealAt = wipeAt + 600;

      setTimeout(() => {
        const cover = coverPaths[i];
        if (!cover) return;
        const len = parseFloat(cover.dataset.pathLen) || 100;
        cover.style.strokeDashoffset = String(len);
        cover.dataset.revealed = '1';
      }, wipeAt);

      setTimeout(() => {
        if (stages[i + 1]) stages[i + 1].classList.add('is-visible');
      }, revealAt);
    }
  }

  // ---- Click behavior: expand inline (home) OR open modal (journey page) -
  function attachToggles() {
    stages.forEach((stage) => {
      const toggle = stage.querySelector('.journey-stage__toggle');
      if (!toggle) return;

      toggle.addEventListener('click', () => {
        if (deckMode === 'modal') {
          openStageModal(stage);
          return;
        }
        const wasOpen = stage.classList.contains('is-expanded');
        stages.forEach((s) => {
          s.classList.remove('is-expanded');
          const t = s.querySelector('.journey-stage__toggle');
          if (t) t.setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) {
          stage.classList.add('is-expanded');
          toggle.setAttribute('aria-expanded', 'true');
        }
      });

      toggle.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && stage.classList.contains('is-expanded')) {
          stage.classList.remove('is-expanded');
          toggle.setAttribute('aria-expanded', 'false');
        }
      });
    });
  }

  // ---- Stage detail modal (only used in modal mode) ---------------------
  // Map stage slug → CSS color token, used to theme the modal accents.
  const STAGE_COLORS = {
    'toddlers':     'var(--color-orange)',
    'dream-makers': 'var(--color-yellow)',
    'mini-makers':  'var(--color-teal)',
    'inventors':    'var(--color-purple)',
    'legends':      'var(--color-navy)',
  };

  let stageModal = null;
  let stageModalLastTrigger = null;

  function ensureStageModal() {
    if (stageModal) return stageModal;
    stageModal = document.createElement('div');
    stageModal.id = 'stage-modal';
    stageModal.setAttribute('aria-hidden', 'true');
    stageModal.innerHTML =
      '<div class="stage-modal__card" role="dialog" aria-modal="true" aria-labelledby="stage-modal-title">' +
        '<button class="stage-modal__close" type="button" aria-label="Close">&times;</button>' +
        '<span class="stage-modal__age"></span>' +
        '<h2 class="stage-modal__title" id="stage-modal-title"></h2>' +
        '<p class="stage-modal__tagline"></p>' +
        '<p class="stage-modal__product"></p>' +
        '<ul class="stage-modal__skills"></ul>' +
      '</div>';
    document.body.appendChild(stageModal);

    stageModal.querySelector('.stage-modal__close').addEventListener('click', closeStageModal);
    stageModal.addEventListener('click', (e) => { if (e.target === stageModal) closeStageModal(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && stageModal.classList.contains('is-open')) closeStageModal();
    });
    return stageModal;
  }

  function getStageSlug(stage) {
    const m = (stage.className.match(/journey-stage--([a-z-]+)/));
    return m ? m[1] : '';
  }

  function openStageModal(stage) {
    ensureStageModal();
    stageModalLastTrigger = stage.querySelector('.journey-stage__toggle');

    const slug = getStageSlug(stage);
    const labelEl = stage.querySelector('.journey-stage__label');
    const ageEl = stage.querySelector('.journey-stage__age');
    const taglineEl = stage.querySelector('.journey-stage__tagline');
    const skillsEls = stage.querySelectorAll('.journey-stage__skills li');
    const productText = stage.dataset.stageProduct || (stage.querySelector('.journey-stage__product') || {}).textContent || '';
    const shopHref = stage.dataset.shopHref || '#';

    // Stage name = label text minus the age span
    const labelClone = labelEl ? labelEl.cloneNode(true) : null;
    if (labelClone) {
      const ageInClone = labelClone.querySelector('.journey-stage__age');
      if (ageInClone) ageInClone.remove();
    }
    const stageName = labelClone ? labelClone.textContent.trim() : '';
    const ageText = ageEl ? ageEl.textContent.replace(/[()]/g, '').trim() : '';

    const card = stageModal.querySelector('.stage-modal__card');
    card.style.setProperty('--stage-color', STAGE_COLORS[slug] || 'var(--color-navy)');
    card.dataset.stageKey = slug;

    stageModal.querySelector('.stage-modal__age').textContent = ageText;
    stageModal.querySelector('.stage-modal__title').textContent = stageName;
    stageModal.querySelector('.stage-modal__tagline').textContent = taglineEl ? taglineEl.textContent : '';
    stageModal.querySelector('.stage-modal__product').innerHTML =
      '<strong>Featured kit:</strong> ' + escapeHtml(productText);

    const skillsList = stageModal.querySelector('.stage-modal__skills');
    skillsList.innerHTML = '';
    skillsEls.forEach((li) => {
      const item = document.createElement('li');
      item.textContent = li.textContent;
      skillsList.appendChild(item);
    });

    stageModal.classList.add('is-open');
    stageModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    stageModal.querySelector('.stage-modal__close').focus();
  }

  function closeStageModal() {
    if (!stageModal) return;
    stageModal.classList.remove('is-open');
    stageModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (stageModalLastTrigger) stageModalLastTrigger.focus();
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  // ---- Init -------------------------------------------------------------
  if (reduceMotion) {
    stages.forEach((s) => s.classList.add('is-visible'));
    layout();
    coverPaths.forEach((p) => { p.style.display = 'none'; });
  } else {
    // Initial layout. Re-run after fonts/images settle so the blob centers
    // are accurate.
    layout();
    window.addEventListener('load', layout);

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(layout, 150);
    });

    // Trigger reveal when the deck enters the viewport.
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          startReveal();
          observer.disconnect();
        }
      });
    }, { threshold: 0.2 });
    observer.observe(deck);
  }

  attachToggles();
})();
