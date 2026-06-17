/* Shop page interactions:
   - Buy Now → checkout modal → createOrder → Razorpay → verifyPayment → success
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
     LAARISH_PAYMENTS — Razorpay integration config
     ----------------------------------------------------------------
     These values are filled in by the user / deploy pipeline.
     • RAZORPAY_KEY_ID   → public Razorpay key (rzp_test_… or rzp_live_…)
     • API_BASE          → Cloud Functions base URL once deployed
                           e.g. https://us-central1-laarishwebsite.cloudfunctions.net
                           OR a Hosting rewrite path like '/api'
     • COMPANY_NAME / LOGO / THEME → Razorpay Checkout UI customisation
     ==================================================================== */
  var LAARISH_PAYMENTS = (window.LAARISH_PAYMENTS || {});
  var CFG = {
    keyId:        LAARISH_PAYMENTS.keyId        || '',                       // TODO: rzp_test_XXXX once issued
    apiBase:      LAARISH_PAYMENTS.apiBase      || '/api',                    // hosting rewrite → cloud functions
    companyName:  LAARISH_PAYMENTS.companyName  || 'Laarish',
    companyLogo:  LAARISH_PAYMENTS.companyLogo  || '/assets/img/logo-laarish.png',
    themeColor:   LAARISH_PAYMENTS.themeColor   || '#1A1433'                  // navy from tokens
  };

  // Product catalogue used by the summary card. Keep in sync with shop.html data-product values.
  var PRODUCTS = {
    'agriculturist': {
      name: 'I Am An Agriculturist',
      meta: 'Ages 5–12 · Includes companion app',
      thumb: '/assets/img/stages/dream-makers.jpg'
    },
    'agriculturist-gift': {
      name: 'I Am An Agriculturist (Gift)',
      meta: 'Ages 5–12 · Gift wrapped + handwritten note',
      thumb: '/assets/img/stages/dream-makers.jpg'
    },
    'architect': {
      name: 'I Am An Architect',
      meta: 'Ages 7–14 · Includes companion app',
      thumb: '/assets/img/stages/architect.png'
    },
    'architect-gift': {
      name: 'I Am An Architect (Gift)',
      meta: 'Ages 7–14 · Gift wrapped + handwritten note',
      thumb: '/assets/img/stages/architect.png'
    },
    'doctor': {
      name: 'I Am A Doctor',
      meta: 'Ages 6–13 · Includes companion app',
      thumb: '/assets/img/stages/doctor.png'
    },
    'doctor-gift': {
      name: 'I Am A Doctor (Gift)',
      meta: 'Ages 6–13 · Gift wrapped + handwritten note',
      thumb: '/assets/img/stages/doctor.png'
    }
  };

  /* ====================================================================
     Buy Now → open the checkout modal
     ==================================================================== */
  var checkoutModal = document.getElementById('checkout-modal');
  var checkoutForm = document.getElementById('checkout-form');
  var checkoutCloseBtn = checkoutModal ? checkoutModal.querySelector('.checkout-modal__close') : null;
  var checkoutLastTrigger = null;
  var checkoutCtx = null; // { productId, amount, productName, productMeta, productThumb }

  function formatRupees(paise) {
    var r = Math.round((paise || 0) / 100);
    return '₹' + r.toLocaleString('en-IN');
  }

  function setCheckoutView(view) {
    if (!checkoutModal) return;
    var card = checkoutModal.querySelector('.checkout-modal__card');
    card.dataset.view = view;
    var panes = checkoutModal.querySelectorAll('[data-view-pane]');
    panes.forEach(function (p) {
      var match = p.getAttribute('data-view-pane') === view;
      if (match) p.removeAttribute('hidden');
      else p.setAttribute('hidden', '');
    });
    // Reset scroll to top of modal on view change so success/failure header is visible
    card.scrollTop = 0;
  }

  function openCheckout(triggerBtn) {
    if (!checkoutModal) return;
    checkoutLastTrigger = triggerBtn;

    var productId = triggerBtn.dataset.product || 'agriculturist';
    var amount = parseInt(triggerBtn.dataset.amount || '0', 10); // paise
    var product = PRODUCTS[productId] || PRODUCTS.agriculturist;

    checkoutCtx = {
      productId: productId,
      amount: amount,
      productName: product.name,
      productMeta: product.meta,
      productThumb: product.thumb
    };

    // Populate summary card
    var thumb = checkoutModal.querySelector('.checkout-summary__thumb');
    if (thumb) { thumb.src = product.thumb; thumb.alt = product.name; }
    var nameEl = checkoutModal.querySelector('[data-checkout-product]');
    if (nameEl) nameEl.textContent = product.name;
    var metaEl = checkoutModal.querySelector('[data-checkout-meta]');
    if (metaEl) metaEl.textContent = product.meta;
    var amountEl = checkoutModal.querySelector('[data-checkout-amount]');
    if (amountEl) amountEl.textContent = formatRupees(amount);

    // Hidden fields the form will submit
    var pidInput = checkoutForm.querySelector('[data-checkout-pid]');
    var paiseInput = checkoutForm.querySelector('[data-checkout-paise]');
    if (pidInput) pidInput.value = productId;
    if (paiseInput) paiseInput.value = String(amount);

    // Reset any prior error / success state
    var errEl = checkoutForm.querySelector('.checkout-form__error');
    if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
    setCheckoutView('form');

    checkoutModal.classList.add('is-open');
    checkoutModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    setTimeout(function () {
      var firstField = checkoutForm.querySelector('input:not([readonly]):not([type="hidden"])');
      if (firstField) firstField.focus();
    }, 60);
  }

  function closeCheckout() {
    if (!checkoutModal) return;
    checkoutModal.classList.remove('is-open');
    checkoutModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (checkoutLastTrigger) checkoutLastTrigger.focus();
  }

  // ----- Buy Now: requires Google sign-in. Triggers popup if not signed in. ---
  // The customer's verified Google email is then carried into the form (and
  // ultimately into the Razorpay order + Firestore doc).
  function requireGoogleUser() {
    if (!window.LAARISH_FB_INIT) {
      return Promise.reject(new Error('auth-not-loaded'));
    }
    return window.LAARISH_FB_INIT.then(function (fb) {
      var user = fb.getCurrentUser();
      if (user && user.providerData && user.providerData.length) {
        // Already signed in
        return user;
      }
      // Open Google account picker. Returns the signed-in user.
      return fb.signInWithGoogle();
    });
  }

  function applyGoogleUserToForm(user) {
    if (!user || !checkoutForm) return;
    var emailEl = checkoutForm.querySelector('#c-email');
    var nameEl  = checkoutForm.querySelector('#c-name');
    if (emailEl && user.email) {
      emailEl.value = user.email;
      emailEl.setAttribute('readonly', 'readonly');           // Google-verified email
      emailEl.setAttribute('aria-readonly', 'true');
    }
    if (nameEl && !nameEl.value && user.displayName) {
      nameEl.value = user.displayName;                         // pre-fill but editable
    }
    // Show "Signed in as …" indicator inside the form view
    var who = checkoutForm.querySelector('[data-checkout-who]');
    if (who) {
      who.hidden = false;
      var emailSpan = who.querySelector('[data-checkout-who-email]');
      if (emailSpan) emailSpan.textContent = user.email || '';
    }
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.js-buy-now');
    if (!btn) return;
    e.preventDefault();
    requireGoogleUser().then(function (user) {
      openCheckout(btn);
      applyGoogleUserToForm(user);
    }).catch(function (err) {
      var msg = 'Sign-in was cancelled. Please sign in with Google to continue.';
      if (err && err.code === 'auth/popup-blocked') {
        msg = 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
      } else if (err && err.code === 'auth/operation-not-allowed') {
        msg = 'Google sign-in is not enabled on this site yet. Please contact laarish@laarish.com.';
      }
      alert(msg);  // eslint-disable-line no-alert
    });
  });

  // ----- Sign out link inside checkout modal ---------------------------------
  document.addEventListener('click', function (e) {
    var signOutBtn = e.target.closest('[data-checkout-signout]');
    if (!signOutBtn) return;
    e.preventDefault();
    if (!window.LAARISH_FB_INIT) return;
    window.LAARISH_FB_INIT.then(function (fb) { return fb.signOut(); }).then(function () {
      closeCheckout();
    });
  });

  if (checkoutCloseBtn) checkoutCloseBtn.addEventListener('click', closeCheckout);
  if (checkoutModal) {
    checkoutModal.addEventListener('click', function (e) {
      // Close on backdrop click, BUT not while the success view is animating in
      if (e.target === checkoutModal) closeCheckout();
      var closeAttr = e.target.closest('[data-checkout-close]');
      if (closeAttr) { e.preventDefault(); closeCheckout(); }
      var retry = e.target.closest('[data-checkout-retry]');
      if (retry) { e.preventDefault(); setCheckoutView('form'); }
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && checkoutModal && checkoutModal.classList.contains('is-open')) closeCheckout();
  });

  /* ====================================================================
     Checkout form submit → Razorpay flow
     ==================================================================== */
  function showError(msg) {
    var errEl = checkoutForm.querySelector('.checkout-form__error');
    if (!errEl) return;
    errEl.textContent = msg;
    errEl.hidden = false;
    errEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest' });
  }

  function setSubmitLoading(loading) {
    var btn = checkoutForm.querySelector('[data-checkout-submit]');
    if (!btn) return;
    btn.dataset.loading = loading ? 'true' : 'false';
    btn.disabled = !!loading;
    var label = btn.querySelector('[data-checkout-submit-label]');
    if (label) label.textContent = loading ? 'Preparing your order…' : 'Continue to Payment';
  }

  function collectFormData() {
    var fd = new FormData(checkoutForm);
    return {
      productId: String(fd.get('productId') || ''),
      amount: parseInt(fd.get('amount') || '0', 10),
      customer: {
        name:  String(fd.get('name')  || '').trim(),
        email: String(fd.get('email') || '').trim(),
        phone: String(fd.get('phone') || '').trim()
      },
      shipping: {
        line1:   String(fd.get('line1')   || '').trim(),
        line2:   String(fd.get('line2')   || '').trim(),
        city:    String(fd.get('city')    || '').trim(),
        state:   String(fd.get('state')   || '').trim(),
        pin:     String(fd.get('pin')     || '').trim(),
        country: String(fd.get('country') || 'India').trim()
      },
      honeypot: String(fd.get('website') || '')
    };
  }

  function validatePayload(p) {
    if (p.honeypot) return 'Submission rejected.'; // bot
    if (!p.customer.name || p.customer.name.length < 2) return 'Please enter your full name.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.customer.email)) return 'Please enter a valid email address.';
    if (!/[0-9 +()-]{10,}/.test(p.customer.phone)) return 'Please enter a valid phone number (at least 10 digits).';
    if (!p.shipping.line1 || p.shipping.line1.length < 3) return 'Please enter your address.';
    if (!p.shipping.city) return 'Please enter your city.';
    if (!p.shipping.state) return 'Please select your state.';
    if (!/^[1-9][0-9]{5}$/.test(p.shipping.pin)) return 'Please enter a valid 6-digit PIN code.';
    if (!p.amount || p.amount < 100) return 'Invalid order amount.';
    return null;
  }

  // --- Razorpay launcher ----------------------------------------------------
  function launchRazorpay(order, payload) {
    if (!window.Razorpay) {
      showError('Payment library failed to load. Please refresh the page and try again.');
      setSubmitLoading(false);
      return;
    }
    var options = {
      key: order.keyId || CFG.keyId,
      amount: order.amount,           // paise
      currency: order.currency || 'INR',
      name: CFG.companyName,
      description: (PRODUCTS[payload.productId] && PRODUCTS[payload.productId].name) || 'Laarish Kit',
      image: CFG.companyLogo,
      order_id: order.id,
      prefill: {
        name:  payload.customer.name,
        email: payload.customer.email,
        contact: payload.customer.phone
      },
      notes: {
        productId: payload.productId,
        shipping: [payload.shipping.line1, payload.shipping.line2, payload.shipping.city,
                   payload.shipping.state, payload.shipping.pin].filter(Boolean).join(', ')
      },
      theme: { color: CFG.themeColor },
      modal: {
        ondismiss: function () {
          setSubmitLoading(false);
        }
      },
      handler: function (response) {
        verifyPayment(response, order, payload);
      }
    };
    try {
      var rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp) {
        setSubmitLoading(false);
        var reason = (resp && resp.error && resp.error.description) || 'Payment failed. Please try a different method.';
        showFailure(reason);
      });
      rzp.open();
    } catch (err) {
      setSubmitLoading(false);
      showError('Could not open payment. ' + (err && err.message ? err.message : ''));
    }
  }

  // --- Backend calls (Firebase callable functions, auth-required) -----------
  // window.LAARISH_FB_INIT is a Promise set by firebase-init.js that resolves
  // once anonymous Firebase Auth completes. It exposes pre-bound httpsCallable
  // wrappers so the Firebase SDK can attach the user's ID token to every call.
  function getFb() {
    if (!window.LAARISH_FB_INIT) {
      return Promise.reject(new Error('Firebase not loaded. Please refresh.'));
    }
    return window.LAARISH_FB_INIT;
  }

  // Map Firebase HttpsError → readable user message. Callable errors come with
  // .code (e.g. 'invalid-argument', 'unauthenticated') and .message.
  function callableErr(err) {
    if (!err) return 'Unknown error.';
    if (err.code === 'unauthenticated') return 'Could not sign in for checkout. Please refresh and try again.';
    if (err.code === 'failed-precondition') return 'Payments are not configured yet. Please contact laarish@laarish.com.';
    if (err.code === 'invalid-argument') return err.message || 'Please re-check the form.';
    return err.message || 'Could not complete the request.';
  }

  function createOrder(payload) {
    return getFb()
      .then(function (fb) { return fb.createOrder(payload); })
      .then(function (result) { return result.data; });   // callable wraps data in .data
  }

  function verifyPayment(rzpResponse, order, payload) {
    return getFb()
      .then(function (fb) {
        return fb.verifyPayment({
          orderId:   order.id,
          paymentId: rzpResponse.razorpay_payment_id,
          signature: rzpResponse.razorpay_signature
        });
      })
      .then(function (result) {
        var data = result.data || {};
        showSuccess({
          name:      payload.customer.name,
          email:     payload.customer.email,
          orderId:   data.orderId   || order.id,
          paymentId: data.paymentId || rzpResponse.razorpay_payment_id,
          shipping:  payload.shipping
        });
      })
      .catch(function (err) {
        showFailure('We received your payment but could not verify it. Email laarish@laarish.com with payment ID ' +
                    rzpResponse.razorpay_payment_id + ' and we’ll sort it out.');
        try { console.warn('verifyPayment failed:', err); } catch (_) {}
      });
  }

  // --- Result views ---------------------------------------------------------
  function showSuccess(info) {
    setSubmitLoading(false);
    var card = checkoutModal.querySelector('.checkout-modal__card');
    if (info.name)      card.querySelector('[data-checkout-success-name]').textContent = info.name;
    if (info.email)     card.querySelector('[data-checkout-success-email]').textContent = info.email;
    if (info.orderId)   card.querySelector('[data-checkout-success-order]').textContent = info.orderId;
    if (info.paymentId) card.querySelector('[data-checkout-success-payment]').textContent = info.paymentId;
    if (info.shipping) {
      var s = info.shipping;
      var line = [s.line1, s.line2, s.city, s.state, s.pin].filter(Boolean).join(', ');
      card.querySelector('[data-checkout-success-ship]').textContent = line;
    }
    setCheckoutView('success');
  }

  function showFailure(reason) {
    setSubmitLoading(false);
    var el = checkoutModal.querySelector('[data-checkout-failure-reason]');
    if (el && reason) el.textContent = reason;
    setCheckoutView('failure');
  }

  // --- Form submit handler --------------------------------------------------
  if (checkoutForm) {
    checkoutForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var errEl = checkoutForm.querySelector('.checkout-form__error');
      if (errEl) { errEl.hidden = true; errEl.textContent = ''; }

      var payload = collectFormData();
      var error = validatePayload(payload);
      if (error) { showError(error); return; }

      setSubmitLoading(true);

      // No keyId yet → developer-friendly fallback so the UI is still demoable.
      // Once Razorpay keys + backend are deployed, this branch is skipped.
      if (!CFG.keyId) {
        showError('Razorpay is not configured yet. Add your Key ID to window.LAARISH_PAYMENTS.keyId once approval comes through. (See SETUP_RAZORPAY.md.)');
        setSubmitLoading(false);
        return;
      }

      createOrder(payload)
        .then(function (order) { launchRazorpay(order, payload); })
        .catch(function (err) {
          setSubmitLoading(false);
          showError(callableErr(err));
        });
    });
  }

  /* ====================================================================
     Featured gallery — thumbs switch the active slide
     ==================================================================== */
  (function gallery() {
    // Each featured panel has its own gallery; scope thumbs to their own panel
    // so switching an image in one kit doesn't affect another. Each panel also
    // exposes _galleryStep(dir) so the carousel's side arrows can page THIS
    // kit's images (wrapping around at the ends).
    var galleries = Array.prototype.slice.call(document.querySelectorAll('[data-gallery]'));
    galleries.forEach(function (stage) {
      var panel = stage.closest('.featured-panel');
      var scope = panel || document;
      var slides = Array.prototype.slice.call(stage.querySelectorAll('.featured__slide'));
      var thumbs = Array.prototype.slice.call(scope.querySelectorAll('.featured__thumb'));
      if (!slides.length) return;
      var current = 0;

      function setActive(idx) {
        current = (idx % slides.length + slides.length) % slides.length; // wrap
        slides.forEach(function (s, i) { s.classList.toggle('is-active', i === current); });
        thumbs.forEach(function (t, i) {
          t.classList.toggle('is-active', i === current);
          t.setAttribute('aria-selected', i === current ? 'true' : 'false');
        });
      }
      thumbs.forEach(function (thumb, i) {
        thumb.addEventListener('click', function () { setActive(i); });
      });

      if (panel) panel._galleryStep = function (dir) { setActive(current + dir); };
    });
  })();

  /* ====================================================================
     Featured tabs
     ==================================================================== */
  (function tabs() {
    // One tab group per featured panel — scope each group to its own root.
    var roots = Array.prototype.slice.call(document.querySelectorAll('[data-tabs]'));
    roots.forEach(function (root) {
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
    });
  })();

  /* ====================================================================
     Featured carousel — side-scroll between the big product showcases
     (Agriculturist / Architect / Doctor). Pills + horizontal swipe switch
     kits and sync the active pill; the side arrows page the CURRENT kit's
     gallery images (not the kits).
     ==================================================================== */
  (function featuredCarousel() {
    var root = document.querySelector('[data-featured]');
    if (!root) return;
    var track = root.querySelector('[data-featured-track]');
    if (!track) return;
    var panels = Array.prototype.slice.call(track.querySelectorAll('.featured-panel'));
    if (panels.length < 2) return;
    var prevBtn = root.querySelector('[data-featured-prev]');
    var nextBtn = root.querySelector('[data-featured-next]');
    var pills = Array.prototype.slice.call(document.querySelectorAll('[data-featured-goto]'));
    var index = 0;

    function syncControls() {
      pills.forEach(function (p, pi) {
        var active = pi === index;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    function goTo(i, animate) {
      index = Math.max(0, Math.min(panels.length - 1, i));
      track.scrollTo({ left: index * track.clientWidth, behavior: (animate && !prefersReducedMotion) ? 'smooth' : 'auto' });
      syncControls();
    }

    // Side arrows page the CURRENT kit's gallery images, not the kits.
    function stepImages(dir) {
      var panel = panels[index];
      if (panel && typeof panel._galleryStep === 'function') panel._galleryStep(dir);
    }

    pills.forEach(function (pill) {
      pill.addEventListener('click', function () { goTo(parseInt(pill.dataset.featuredGoto, 10) || 0, true); });
    });
    if (prevBtn) prevBtn.addEventListener('click', function () { stepImages(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { stepImages(1); });

    // Sync active state as the user swipes/scrolls the track horizontally.
    var scrollTimer = null;
    track.addEventListener('scroll', function () {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () {
        var i = Math.round(track.scrollLeft / track.clientWidth);
        if (i !== index) { index = i; syncControls(); }
      }, 90);
    }, { passive: true });

    // Arrow keys page the current kit's images too (matches the side arrows).
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft')  { e.preventDefault(); stepImages(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); stepImages(1); }
    });

    // Deep-link from kit cards: a click on [data-featured-link="architect"]
    // jumps the carousel to that kit (the href="#featured" handles the scroll).
    document.addEventListener('click', function (e) {
      var link = e.target.closest('[data-featured-link]');
      if (!link) return;
      var name = link.getAttribute('data-featured-link');
      for (var i = 0; i < panels.length; i++) {
        if ((panels[i].getAttribute('aria-labelledby') || '').indexOf(name) !== -1) {
          goTo(i, true);
          break;
        }
      }
    });

    // Keep the active panel aligned if the viewport width changes.
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { goTo(index, false); }, 150);
    });

    syncControls();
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
    var zoomBtns = Array.prototype.slice.call(document.querySelectorAll('.featured__zoom'));
    if (!zoomBtns.length) return;

    function openLB(zoomBtn) {
      // Open the active slide of the panel whose zoom button was clicked.
      var scope = zoomBtn.closest('.featured-panel') || document;
      var active = scope.querySelector('.featured__slide.is-active');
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

    zoomBtns.forEach(function (zoomBtn) {
      zoomBtn.addEventListener('click', function () { openLB(zoomBtn); });
    });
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
