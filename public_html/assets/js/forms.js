/* Laarish — forms.js
   Lightweight client-side validation + submission for:
   - #contact-form  (Contact)

   Submission strategy:
   - Forms POST to a configured endpoint (set via data-endpoint attribute on <form>).
   - If no endpoint is set, falls back to mailto: link generated from form data.
   - Honeypot: any input named "company" filled => silently treat as success.

   See SPEC.md §7 for the contract this implements. */

(function () {
  'use strict';

  // ---- Validators --------------------------------------------------------
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var PHONE_RE = /^[+]?[0-9\s\-()]{7,20}$/;

  function setError(field, message) {
    var wrapper = field.closest('.field');
    var errorEl = wrapper && wrapper.querySelector('.field__error');
    if (wrapper) wrapper.classList.add('field--invalid');
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }
    field.setAttribute('aria-invalid', 'true');
  }
  function clearError(field) {
    var wrapper = field.closest('.field');
    var errorEl = wrapper && wrapper.querySelector('.field__error');
    if (wrapper) wrapper.classList.remove('field--invalid');
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
    field.removeAttribute('aria-invalid');
  }

  function validateField(field) {
    if (field.name === 'company') return true; // honeypot — never validated
    var value = (field.value || '').trim();
    if (field.required && !value) {
      setError(field, 'Please fill in this field.');
      return false;
    }
    if (field.type === 'email' && value && !EMAIL_RE.test(value)) {
      setError(field, 'Please enter a valid email address.');
      return false;
    }
    if (field.type === 'tel' && value && !PHONE_RE.test(value)) {
      setError(field, 'Please enter a valid phone number.');
      return false;
    }
    if (field.minLength && value.length < field.minLength) {
      setError(field, 'Please enter at least ' + field.minLength + ' characters.');
      return false;
    }
    clearError(field);
    return true;
  }

  function validateForm(form) {
    var ok = true;
    var firstInvalid = null;
    var fields = form.querySelectorAll('input, select, textarea');
    fields.forEach(function (f) {
      if (!validateField(f) && !firstInvalid) firstInvalid = f;
      if (firstInvalid) ok = false;
    });
    if (firstInvalid) firstInvalid.focus();
    return ok;
  }

  function showSuccess(form) {
    var success = form.querySelector('.form__success');
    if (success) {
      success.hidden = false;
      form.querySelector('.form__fields').hidden = true;
      success.setAttribute('tabindex', '-1');
      success.focus();
    }
  }
  function showSubmitError(form, msg) {
    var err = form.querySelector('.form__submit-error');
    if (err) {
      err.textContent = msg || 'Something went wrong. Please try again or email us directly.';
      err.hidden = false;
    }
  }

  function serialize(form) {
    var data = {};
    new FormData(form).forEach(function (value, key) {
      data[key] = value;
    });
    return data;
  }

  function submitToEndpoint(form, endpoint) {
    var data = serialize(form);
    return fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data),
    }).then(function (res) {
      if (!res.ok) throw new Error('Bad status: ' + res.status);
      return res;
    });
  }

  function attach(form) {
    if (!form) return;

    // Live-clear errors on input.
    form.addEventListener('input', function (e) {
      var t = e.target;
      if (t.matches('input, select, textarea')) clearError(t);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      // Honeypot — if filled, pretend success and stop.
      var honey = form.querySelector('input[name="company"]');
      if (honey && honey.value) {
        showSuccess(form);
        return;
      }

      if (!validateForm(form)) return;

      // FormSubmit: route reply-to to the visitor so the team can reply
      // directly from their inbox without copying the address by hand.
      var replyToInput = form.querySelector('input[name="_replyto"]');
      var emailInput = form.querySelector('input[name="email"]');
      if (replyToInput && emailInput) replyToInput.value = emailInput.value || '';

      var submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.dataset.originalLabel = submitBtn.textContent;
        submitBtn.textContent = 'Submitting…';
      }

      var endpoint = form.getAttribute('data-endpoint');

      var done = function () {
        showSuccess(form);
        // Optional analytics hook
        if (window.gtag) {
          var name = 'contact_form_submit';
          window.gtag('event', name);
        }
      };
      var fail = function (err) {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitBtn.dataset.originalLabel || 'Submit';
        }
        showSubmitError(form);
        // Log to console for QA
        if (window.console) console.error('[forms]', err);
      };

      if (endpoint && endpoint.length > 1) {
        submitToEndpoint(form, endpoint).then(done).catch(fail);
      } else {
        // No endpoint configured yet → mailto fallback so launch isn't blocked.
        var data = serialize(form);
        var lines = Object.keys(data).map(function (k) { return k + ': ' + data[k]; });
        var subject = 'Contact Form Submission';
        var body = encodeURIComponent(lines.join('\n'));
        var to = form.getAttribute('data-mailto') || 'laarish@laarish.com';
        window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + body;
        done();
      }
    });
  }

  attach(document.getElementById('contact-form'));
})();
