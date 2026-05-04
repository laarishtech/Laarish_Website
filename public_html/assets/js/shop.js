/* Shop page interactions:
   - Buy Now → Razorpay (key + webhook to be wired by Maaz; stub alerts for now)
   - Notify Me / Join Waitlist → opens shared modal, captures lead
   - Featured gallery (thumbnails switch slides; lightbox zoom)
   - Featured tabs (what's inside / learn / shipping)
   - Kit filter pills (all / available / soon / age range)
   - Testimonials slider (next/prev/dots, swipe)
   - Sticky sub-nav reveal + active section tracking
   - Sticky buy bar reveal after hero leaves viewport
   - Scroll reveal observer for [data-reveal] elements
   - Hero stat counters
*/
(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ====================================================================
     Buy Now (Razorpay stub)
     When Maaz supplies the Razorpay key + order endpoint, replace the
     alert below with a Razorpay checkout init using
     `Razorpay({ key, amount, ... })`. data-amount is in paise.
     ==================================================================== */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.js-buy-now');
    if (!btn) return;
    e.preventDefault();
    var product = btn.dataset.product || 'kit';
    /* eslint-disable no-alert */
    alert('Checkout for "' + product + '" will open here once Razorpay keys are wired up. For now, please reach out to info@laarish.com to place your order.');
  });

  /* ====================================================================
     Featured gallery — thumbs switch the active slide
     ==================================================================== */
  (function gallery() {
    var stage = document.querySelector('[data-gallery]');
    if (!stage) return;
    var slides = Array.prototype.slice.call(stage.querySelectorAll('.featured__slide'));
    var thumbs = Array.prototype.slice.call(document.querySelectorAll('.featured__thumb'));

    function setActive(idx) {
      slides.forEach(function (s, i) { s.classList.toggle('is-active', i === idx); });
      thumbs.forEach(function (t, i) {
        t.classList.toggle('is-active', i === idx);
        t.setAttribute('aria-selected', i === idx ? 'true' : 'false');
      });
    }
    thumbs.forEach(function (thumb, i) {
      thumb.addEventListener('click', function () { setActive(i); });
    });
  })();

  /* ====================================================================
     Featured tabs
     ==================================================================== */
  (function tabs() {
    var root = document.querySelector('[data-tabs]');
    if (!root) return;
    var tabs = Array.prototype.slice.call(root.querySelectorAll('.featured__tab'));
    var panels = Array.prototype.slice.call(root.querySelectorAll('.featured__panel'));

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var key = tab.dataset.tab;
        tabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        panels.forEach(function (p) {
          var match = p.dataset.panel === key;
          p.classList.toggle('is-active', match);
          if (match) p.removeAttribute('hidden');
          else p.setAttribute('hidden', '');
        });
      });
    });
  })();

  /* ====================================================================
     Kit filters — show/hide cards by status / age
     ==================================================================== */
  (function filters() {
    var pills = Array.prototype.slice.call(document.querySelectorAll('.kit-filter'));
    var cards = Array.prototype.slice.call(document.querySelectorAll('.kit-card'));
    if (!pills.length || !cards.length) return;

    function applyFilter(filter) {
      cards.forEach(function (card) {
        var status = card.dataset.status || '';
        var age = card.dataset.age || '';
        var match = filter === 'all' ||
                    filter === status ||
                    filter === age;
        card.classList.toggle('is-hidden', !match);
      });
    }

    pills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        pills.forEach(function (p) {
          p.classList.toggle('is-active', p === pill);
          p.setAttribute('aria-selected', p === pill ? 'true' : 'false');
        });
        applyFilter(pill.dataset.filter || 'all');
      });
    });
  })();

  /* ====================================================================
     Testimonials slider
     ==================================================================== */
  (function tslider() {
    var slider = document.querySelector('[data-slider]');
    if (!slider) return;
    var track = slider.querySelector('.t-slider__track');
    var slides = Array.prototype.slice.call(slider.querySelectorAll('.t-card'));
    var prev = slider.querySelector('.t-slider__nav--prev');
    var next = slider.querySelector('.t-slider__nav--next');
    var dotsHost = slider.querySelector('.t-slider__dots');
    var idx = 0;

    function render() {
      track.style.transform = 'translateX(-' + (idx * 100) + '%)';
      Array.prototype.slice.call(dotsHost.children).forEach(function (d, i) {
        d.classList.toggle('is-active', i === idx);
        d.setAttribute('aria-selected', i === idx ? 'true' : 'false');
      });
      prev.disabled = idx === 0;
      next.disabled = idx === slides.length - 1;
    }
    function go(n) { idx = Math.max(0, Math.min(slides.length - 1, n)); render(); }

    slides.forEach(function (_, i) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 't-slider__dot';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', 'Go to testimonial ' + (i + 1));
      dot.addEventListener('click', function () { go(i); });
      dotsHost.appendChild(dot);
    });

    prev.addEventListener('click', function () { go(idx - 1); });
    next.addEventListener('click', function () { go(idx + 1); });

    // Touch / swipe
    var startX = null;
    track.addEventListener('touchstart', function (e) {
      startX = e.touches[0].clientX;
    }, { passive: true });
    track.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var delta = e.changedTouches[0].clientX - startX;
      if (Math.abs(delta) > 40) go(idx + (delta < 0 ? 1 : -1));
      startX = null;
    });

    // Keyboard
    slider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft')  { e.preventDefault(); go(idx - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
    });

    render();
  })();

  /* ====================================================================
     Sticky sub-nav reveal + active section highlighting
     ==================================================================== */
  (function subnav() {
    var subnav = document.getElementById('shop-subnav');
    if (!subnav) return;
    var hero = document.querySelector('.shop-hero');
    var links = Array.prototype.slice.call(subnav.querySelectorAll('.shop-subnav__link'));

    if (hero && 'IntersectionObserver' in window) {
      // Mark sub-nav as "pinned" (stuck to top) once we scroll past the hero —
      // adds the elevation shadow so it visually separates from page content.
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          subnav.classList.toggle('is-pinned', !entry.isIntersecting);
        });
      }, { threshold: 0, rootMargin: '-40% 0px 0px 0px' });
      io.observe(hero);
    }

    // Active section tracking
    var sections = links
      .map(function (a) { return document.querySelector(a.getAttribute('href')); })
      .filter(Boolean);

    if ('IntersectionObserver' in window && sections.length) {
      var sectIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = '#' + entry.target.id;
          links.forEach(function (a) {
            a.classList.toggle('is-active', a.getAttribute('href') === id);
          });
        });
      }, { rootMargin: '-45% 0px -45% 0px' });
      sections.forEach(function (s) { sectIO.observe(s); });
    }

    // Smooth scroll for anchor clicks (account for sticky header + subnav)
    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        var target = document.querySelector(a.getAttribute('href'));
        if (!target) return;
        e.preventDefault();
        var headerH = (document.querySelector('.site-header') || {}).offsetHeight || 72;
        var subnavH = subnav.offsetHeight || 60;
        var top = target.getBoundingClientRect().top + window.pageYOffset - headerH - subnavH - 8;
        window.scrollTo({ top: top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
    });
  })();

  /* ====================================================================
     Sticky buy bar — reveal after hero leaves the viewport
     Hidden on FAQ-and-below sections (where the final CTA is the focus)
     ==================================================================== */
  (function buybar() {
    var bar = document.getElementById('buy-bar');
    if (!bar) return;
    var hero = document.querySelector('.shop-hero');
    var finalCta = document.querySelector('.final-cta');
    if (!('IntersectionObserver' in window) || !hero) {
      bar.classList.add('is-revealed');
      bar.setAttribute('aria-hidden', 'false');
      return;
    }
    var heroVisible = true;
    var finalVisible = false;

    function update() {
      var show = !heroVisible && !finalVisible;
      bar.classList.toggle('is-revealed', show);
      bar.setAttribute('aria-hidden', show ? 'false' : 'true');
    }

    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { heroVisible = e.isIntersecting; });
      update();
    }, { threshold: 0, rootMargin: '0px 0px -60% 0px' }).observe(hero);

    if (finalCta) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { finalVisible = e.isIntersecting; });
        update();
      }, { threshold: 0.2 }).observe(finalCta);
    }
  })();

  /* ====================================================================
     Scroll reveal observer for [data-reveal]
     ==================================================================== */
  (function reveal() {
    var els = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (!els.length) return;
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var delay = parseInt(entry.target.dataset.revealDelay || '0', 10);
        setTimeout(function () { entry.target.classList.add('is-visible'); }, delay);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  })();

  /* ====================================================================
     Hero stat counters
     ==================================================================== */
  (function counters() {
    var els = Array.prototype.slice.call(document.querySelectorAll('[data-counter]'));
    if (!els.length) return;
    if (prefersReducedMotion) {
      els.forEach(function (el) {
        var target = parseInt(el.dataset.target, 10);
        el.textContent = (el.dataset.prefix || '') + formatInt(target) + (el.dataset.suffix || '');
      });
      return;
    }

    function formatInt(n) {
      // Add Indian-style thousands grouping for the price counter only
      if (n >= 1000) return n.toLocaleString('en-IN');
      return String(n);
    }

    function animate(el) {
      var target = parseInt(el.dataset.target, 10) || 0;
      var prefix = el.dataset.prefix || '';
      var suffix = el.dataset.suffix || '';
      var duration = 1400;
      var start = performance.now();
      function step(now) {
        var p = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - p, 3);
        var val = Math.floor(eased * target);
        el.textContent = prefix + formatInt(val) + suffix;
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = prefix + formatInt(target) + suffix;
      }
      requestAnimationFrame(step);
    }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animate(entry.target);
          io.unobserve(entry.target);
        });
      }, { threshold: 0.4 });
      els.forEach(function (el) { io.observe(el); });
    } else {
      els.forEach(animate);
    }
  })();

  /* ====================================================================
     Lightbox (zoom featured image)
     ==================================================================== */
  (function lightbox() {
    var lb = document.getElementById('lightbox');
    var img = document.getElementById('lightbox-img');
    if (!lb || !img) return;
    var closeBtn = lb.querySelector('.lightbox__close');
    var zoomBtn = document.querySelector('.featured__zoom');
    if (!zoomBtn) return;

    function openLB() {
      var active = document.querySelector('.featured__slide.is-active');
      if (!active) return;
      img.src = active.src;
      img.alt = active.alt || '';
      lb.classList.add('is-open');
      lb.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }
    function closeLB() {
      lb.classList.remove('is-open');
      lb.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    zoomBtn.addEventListener('click', openLB);
    closeBtn.addEventListener('click', closeLB);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLB(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && lb.classList.contains('is-open')) closeLB();
    });
  })();

  /* ====================================================================
     Notify Me / Join Waitlist — modal
     ==================================================================== */
  var modal = document.getElementById('notify-modal');
  if (!modal) return;
  var modalKitInput = modal.querySelector('[data-notify-kit]');
  var modalProductLabel = modal.querySelector('[data-notify-product]');
  var modalCloseBtn = modal.querySelector('.notify-modal__close');
  var form = modal.querySelector('.notify-form');
  var successMsg = modal.querySelector('.notify-form__success');
  var lastTrigger = null;

  function openNotifyModal(triggerBtn) {
    lastTrigger = triggerBtn;
    var kit = triggerBtn.dataset.product || '';
    var label = triggerBtn.dataset.productName || 'this kit';
    if (modalKitInput) modalKitInput.value = kit;
    if (modalProductLabel) modalProductLabel.textContent = label;
    successMsg.hidden = true;
    var actions = form.querySelector('.form__actions');
    if (actions) actions.style.display = '';
    form.reset();
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var firstField = form.querySelector('input[type="text"]');
    if (firstField) setTimeout(function () { firstField.focus(); }, 50);
  }

  function closeNotifyModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastTrigger) lastTrigger.focus();
  }

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('.js-notify-me');
    if (!trigger) return;
    e.preventDefault();
    openNotifyModal(trigger);
  });

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeNotifyModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeNotifyModal(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeNotifyModal();
  });

  // Form submit — TODO: wire to Google Sheets / Zapier endpoint when Maaz
  // supplies the URL. For now, just reveal the success message.
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.querySelector('[name="name"]');
    var email = form.querySelector('[name="email"]');
    if (!name.value.trim() || !email.value.trim()) {
      if (!name.value.trim()) name.focus();
      else email.focus();
      return;
    }
    // Endpoint placeholder — replace with actual fetch when ready.
    // fetch('https://hooks.zapier.com/hooks/catch/XXXX/YYYY/', {
    //   method: 'POST', headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(Object.fromEntries(new FormData(form)))
    // });
    successMsg.hidden = false;
    var actions = form.querySelector('.form__actions');
    if (actions) actions.style.display = 'none';
  });
})();
