(() => {
  'use strict';
  const form = document.getElementById('contact-form');
  const status = form.querySelector('.form-status');
  const endpoint = form.dataset.endpoint;
  const button = form.querySelector('button[type=submit]');
  if (endpoint) {
    button.textContent = 'Send message';
    document.querySelector('.contact__copy p').textContent = 'Have a role or a project in mind? Send me a note.';
  }
  form.addEventListener('input', event => {
    event.target.setCustomValidity('');
    status.replaceChildren();
  });

  form.addEventListener('submit', async event => {
    if (button.disabled) return event.preventDefault();
    event.preventDefault();
    for (const field of form.querySelectorAll('[required]')) {
      field.setCustomValidity(field.value.trim() ? '' : 'Please fill in this field.');
    }
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    if (endpoint) {
      button.disabled = true;
      const fields = form.querySelectorAll('[required]');
      fields.forEach(field => {field.readOnly = true;});
      status.textContent = 'Sending…';
      try {
        const response = await fetch(endpoint, {
          method:'POST', headers:{'Content-Type':'application/json'},
          body:JSON.stringify(Object.fromEntries(data)), signal:AbortSignal.timeout(15000)
        });
        if (response.status === 429) {
          status.textContent = 'Please wait a minute before trying again.';
          return;
        }
        if (!response.ok || (await response.json()).success !== true) throw Error();
        form.reset();
        status.textContent = 'Thanks for reaching out! I’ve received your message and will get back to you soon.';
      } catch {
        status.textContent = 'Unable to confirm delivery. Your draft is still here. Please try again later.';
      } finally {
        fields.forEach(field => {field.readOnly = false;});
        button.disabled = false;
      }
      return;
    }
    const value = key => data.get(key).trim();
    const subject = value('subject').replace(/[\r\n]+/g, ' ');
    const message = value('message').replace(/\r?\n/g, '\r\n');
    const body = message + '\r\n\r\n' + value('name') + '\r\n' + value('email');
    const draft = form.action + '?subject=' + encodeURIComponent(subject)
      + '&body=' + encodeURIComponent(body);

    status.textContent = 'Review the draft and press Send in your email app.';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'project-link';
    copy.textContent = 'Copy draft';
    copy.addEventListener('click', async () => {
      const text = 'To: ' + form.action.slice(7) + '\nSubject: ' + subject + '\n\n' + body;
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = 'Draft copied';
      } catch {
        const fallback = document.createElement('textarea');
        fallback.readOnly = true;
        fallback.setAttribute('aria-label', 'Copy email draft');
        fallback.value = text;
        copy.replaceWith(fallback);
        fallback.select();
      }
    });
    status.append(' No app opened? ', copy);
    window.location.href = draft;
  });
})();

