(() => {
  'use strict';
  const form = document.getElementById('contact-form');
  const button = form.querySelector('button[type=submit]');
  const status = form.querySelector('.form-status');
  const retry = document.getElementById('retry-contact');
  const fields = [...form.querySelectorAll('[required]')];
  const messages = {
    name: 'Please enter your name.',
    email: 'Please enter your email address.',
    _subject: 'Please enter a subject.',
    message: 'Please enter a message.'
  };

  function report(text, error = false) {
    retry.hidden = true;
    status.classList.toggle('error', error);
    status.textContent = text;
  }
  form.addEventListener('input', event => {
    event.target.setCustomValidity('');
    report('');
  });
  form.addEventListener('submit', async event => {
    // A manual retry uses the standard HTML form, including the provider's
    // verification page. Never resend automatically after an ambiguous response.
    if (event.submitter === retry && !retry.hidden && !button.disabled) return;
    event.preventDefault();
    if (button.disabled) return;
    for (const field of fields) {
      field.value = field.value.trim();
      field.setCustomValidity(field.value ? '' : messages[field.name]);
    }
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    if (data.get('_honey')) return;
    data.set('_subject', '[Portfolio] ' + data.get('_subject'));
    const endpoint = new URL(form.action);
    endpoint.pathname = '/ajax' + endpoint.pathname;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);
    button.disabled = true;
    button.textContent = 'Sending…';
    fields.forEach(field => { field.readOnly = true; });
    report('');
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: data,
        signal: controller.signal,
        credentials: 'omit'
      });
      const result = await response.json();
      if (!response.ok || ![true, 'true'].includes(result.success)) {
        if (/needs? activation|activate (this|your) form/i.test(result.message || '')) {
          report('This form is awaiting inbox confirmation. Please contact me on LinkedIn for now.', true);
        } else {
          report('FormSubmit could not accept this message. You can retry on its website or reach me on LinkedIn.', true);
          retry.hidden = false;
        }
        return;
      }
      form.reset();
      report('Thanks for getting in touch. Your message was submitted.');
    } catch {
      report('Couldn’t confirm receipt. Your draft is still here. Retrying may send a duplicate.', true);
      retry.hidden = false;
    } finally {
      clearTimeout(timeout);
      button.disabled = false;
      button.textContent = 'Send message';
      fields.forEach(field => { field.readOnly = false; });
    }
  });
})();
