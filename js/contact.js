(() => {
  'use strict';
  const form = document.getElementById('contact-form');
  const status = form.querySelector('.form-status');
  form.addEventListener('input', event => {
    event.target.setCustomValidity('');
    status.replaceChildren();
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    for (const field of form.querySelectorAll('[required]')) {
      field.setCustomValidity(field.value.trim() ? '' : 'Please fill in this field.');
    }
    if (!form.reportValidity()) return;

    const data = new FormData(form);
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
