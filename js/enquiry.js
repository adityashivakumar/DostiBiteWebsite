/* ---------------------------------------------------------------------
   Enquiry form + WhatsApp.
   Email route:     form -> php/send.php -> your inbox
   WhatsApp route:  opens WhatsApp with the details filled in, and also
                    sends a copy to your inbox so nothing is lost.
   Needs js/config.js to be loaded first.
   --------------------------------------------------------------------- */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---- 1. WhatsApp setup: show the buttons only when a number is set ---- */
  const cfg = window.DOSTI || {};
  const number = String(cfg.whatsappNumber || '').replace(/\D/g, '');
  const hasWhatsApp = number.length >= 10;
  const waUrl = text => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

  if (hasWhatsApp) {
    $$('[data-wa]').forEach(el => { el.href = waUrl(cfg.greeting || 'Hello Dosti Bites'); el.hidden = false; });
    $$('[data-wa-only]').forEach(el => { el.hidden = false; });
  }

  /* ---- 2. Form elements ---- */
  const form = $('#enquiry-form'), sendMail = $('#send'), sendWa = $('#send-wa');
  const status = $('#status'), thanks = $('#thanks'), thanksWa = $('#thanks-wa');

  /* ---- 3. Validation ---- */
  const checks = {
    name: v => v.length >= 2 ? '' : 'Enter your name.',
    contact: v => {
      const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      const digits = v.replace(/\D/g, '').length;
      const phone = /^\+?[\d\s()-]+$/.test(v) && digits >= 7 && digits <= 15;
      return email || phone ? '' : 'Enter an email like name@example.com, or a phone number.';
    },
    place: v => v.length >= 2 ? '' : 'Enter your city, college or brand name.'
  };
  const check = key => {
    const field = form.elements[key], message = checks[key](field.value.trim());
    field.setAttribute('aria-invalid', !!message);
    $('#' + key + '-err').textContent = message;
    return !message;
  };
  Object.keys(checks).forEach(key => {
    const field = form.elements[key];
    field.addEventListener('blur', () => field.value && check(key));
    field.addEventListener('input', () => field.getAttribute('aria-invalid') === 'true' && check(key));
  });
  const isValid = () => {
    const bad = Object.keys(checks).filter(key => !check(key));
    if (bad.length) form.elements[bad[0]].focus();
    return !bad.length;
  };

  /* ---- 4. Helpers ---- */
  const read = () => ({
    name: form.elements.name.value.trim(),
    contact: form.elements.contact.value.trim(),
    type: form.elements.type.value,
    place: form.elements.place.value.trim(),
    note: form.elements.note.value.trim()
  });

  // The text that appears ready-typed inside WhatsApp
  const waMessage = v => [
    'Hello Dosti Bites,',
    `I would like to enquire about: ${v.type}`,
    `Name: ${v.name}`,
    `Email / Phone: ${v.contact}`,
    `City / College / Brand: ${v.place}`,
    v.note ? `Last bite shared with: ${v.note}` : ''
  ].filter(Boolean).join('\n');

  const post = via => {
    const data = new FormData(form);
    data.set('via', via);
    return fetch(form.getAttribute('action'), {
      method: 'POST', body: data, headers: { Accept: 'application/json' }, keepalive: true
    }).then(res => res.json());
  };

  const busy = on => {
    sendMail.disabled = on;
    sendMail.innerHTML = on ? '<span class="spin" aria-hidden="true"></span> Sending' : 'Send my enquiry';
  };

  const showThanks = (v, via) => {
    const first = v.name.split(/\s+/)[0];
    if (via === 'whatsapp') {
      $('#thanks-text').textContent = `Thank you, ${first}. WhatsApp should have opened with your message ready. Tap Send there and we will reply soon.`;
      thanksWa.textContent = 'Open WhatsApp again';
    } else {
      $('#thanks-text').textContent = `Thank you, ${first}. We have your enquiry and will write back soon.`;
      thanksWa.textContent = 'Message us on WhatsApp too';
    }
    if (hasWhatsApp) { thanksWa.href = waUrl(waMessage(v)); thanksWa.hidden = false; }
    form.reset();
    form.hidden = true;
    thanks.hidden = false;
    thanks.focus();
  };

  /* ---- 5. Send by email ---- */
  form.addEventListener('submit', async e => {
    e.preventDefault();
    status.textContent = '';
    if (!isValid()) return;

    const v = read();
    busy(true);
    try {
      const data = await post('email');
      if (!data.ok) throw new Error(data.message);
      showThanks(v, 'email');
    } catch (err) {
      // A reply that is not JSON, or no connection, lands here too
      status.textContent = err.name === 'Error' && err.message
        ? err.message
        : 'Your enquiry was not sent. Check your connection and try again.';
    }
    busy(false);
  });

  /* ---- 6. Send by WhatsApp (also emails a copy) ---- */
  if (sendWa) {
    sendWa.addEventListener('click', () => {
      status.textContent = '';
      if (!isValid()) return;

      const v = read();
      // Open WhatsApp first, inside the tap, so phones do not block it
      const tab = window.open(waUrl(waMessage(v)), '_blank');
      if (tab) tab.opener = null;
      post('whatsapp').catch(() => {});   // the email copy is best effort
      showThanks(v, 'whatsapp');
    });
  }

  $('#again').addEventListener('click', () => {
    thanks.hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });
})();
