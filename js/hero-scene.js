// A focused adaptation of the invoice and receipt flows in
// Gouthamraju11/MultiAgent-AI-DocPipeline/frontend/src/browserPipeline.js
/*
MIT License

Copyright (c) 2026 Goutham Raju

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(() => {
  'use strict';
  const invoice = 'INVOICE\nVendor: Cascade Studio\nInvoice number: 1042\nInvoice date: 2026-12-01\nTotal due: $840.00\nPayment terms: Net 30';
  const samples = {
    invoice,
    receipt: 'RECEIPT\nMerchant: Pine Street Coffee\nDate: 2026-12-03\nSubtotal: $10.00\nTax: $1.00\nTotal: $11.00\nPayment: Card',
    missing: invoice.replace('$840.00', '')
  };
  const schemas = {
    Invoice: {
      required: ['Vendor', 'Invoice number', 'Total due'],
      optional: ['Invoice date', 'Due date', 'Payment terms', 'Tax']
    },
    Receipt: {
      required: ['Merchant', 'Total'],
      optional: ['Date', 'Subtotal', 'Tax', 'Payment']
    }
  };

  // Match one line at a time. An empty value must never absorb the next label.
  function processDocument(text) {
    const lines = text.split(/\r?\n/).map(line => line.trim());
    const values = new Map();
    const duplicates = new Set();
    for (const line of lines) {
      const split = line.indexOf(':');
      if (split < 1) continue;
      const label = line.slice(0, split).trim().toLowerCase();
      if (values.has(label)) duplicates.add(label);
      values.set(label, line.slice(split + 1).trim());
    }
    const matches = Object.keys(schemas).filter(type => {
      const heading = lines.some(line => line.toLowerCase() === type.toLowerCase());
      const signal = type === 'Invoice' ? ['invoice number','vendor','total due','payment terms'] : ['merchant','subtotal','payment'];
      return heading || signal.filter(key => values.has(key)).length >= 2;
    });
    const type = matches.length === 1 ? matches[0] : 'Unknown';
    const fields = {};
    const issues = [];
    if (type === 'Unknown') {
      issues.push(matches.length ? 'Use one document at a time.' : 'Choose an invoice or receipt sample.');
    } else {
      const {required, optional} = schemas[type];
      for (const field of [...required, ...optional]) {
        const key = field.toLowerCase();
        if (!required.includes(field) && !values.has(key)) continue;
        fields[field] = values.get(key) || null;
        if (duplicates.has(key)) issues.push('Duplicate field: ' + field);
        if (required.includes(field) && !fields[field]) issues.push('Missing ' + key + '.');
      }
      const amount = type === 'Invoice' ? fields['Total due'] : fields.Total;
      if (amount && !/^\$?\s*(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(amount)) {
        issues.push('Use a numeric total, such as $840.00.');
      }
    }
    return {type, fields, human_review_required: !!issues.length, issues};
  }

  const find = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function highlight(element, delay = 0) {
    if (reduced.matches || !element.animate) return;
    element.getAnimations().forEach(animation => animation.cancel());
    element.animate([{opacity:.4, transform:'translateY(4px)'}, {opacity:1, transform:'none'}],
      {duration:240, delay, fill:'backwards', easing:'ease-out'});
  }

  // These are illustrative scenarios. No request goes to an employer or external service.
  const alternatives = [
    ['Missing', 'Human review · Missing total due', 'Restore total'],
    ['Exceptions', 'No supporting passage · Answer withheld', 'Show deadline'],
    ['Expired', 'Replay paused · Sign-in required', 'Restore session'],
    ['Organization B', 'Outside organization A · Access denied', 'Return to organization A']
  ];
  all('.scenario').forEach(panel => {
    const button = panel.querySelector('button');
    const value = panel.querySelector('strong');
    const outcome = panel.querySelector('.outcome');
    const initial = [value.textContent, outcome.textContent, button.firstChild.textContent.trim()];
    button.hidden = false;
    button.addEventListener('click', () => {
      const changed = panel.classList.toggle('changed');
      const [next, result, action] = changed ? alternatives[panel.dataset.case] : initial;
      value.textContent = next;
      outcome.textContent = result;
      button.textContent = action;
      highlight(value);
      highlight(outcome, 140);
    });
  });

  const input = find('#document');
  const raw = find('#raw');
  const json = find('#json');
  const trace = find('#trace');
  const fields = find('#fields');
  const verdict = find('#verdict');
  const sampleButtons = all('[data-sample]');
  let current = 'invoice';
  let announceTimer;
  function render(animate) {
    const result = processDocument(input.value);
    const empty = !input.value.trim();
    const review = !empty && result.human_review_required;
    find('#type').textContent = empty ? 'Waiting for text' : result.type;
    fields.replaceChildren();
    for (const [key, value] of Object.entries(result.fields)) {
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = key;
      detail.textContent = value || '—';
      detail.classList.toggle('warning', !value);
      fields.append(term, detail);
    }
    if (!fields.childElementCount) fields.textContent = 'No fields';
    verdict.textContent = empty ? 'Waiting' : review ? 'Human review required' : 'Passed';
    verdict.classList.toggle('warning', review);
    const reason = empty ? 'Enter sample text to begin.' : result.issues.join(' ') || 'All required fields found.';
    find('#reason').textContent = reason;
    json.textContent = empty ? '{}' : JSON.stringify(result, null, 2);
    sampleButtons.forEach(button => button.setAttribute('aria-pressed', String(samples[button.dataset.sample] === input.value)));
    clearTimeout(announceTimer);
    if (animate) {
      announceTimer = setTimeout(() => {
        find('#announce').textContent = find('#type').textContent + '. ' + verdict.textContent + '. ' + reason;
      }, 350);
      if (trace.hidden) highlight(json);
      else all('.trace-line').forEach((row, i) => highlight(row, i * 120));
    }
  }
  function loadSample(key, animate = true) {
    clearTimeout(pending);
    current = key;
    input.value = samples[current];
    render(animate);
  }
  sampleButtons.forEach(button => button.addEventListener('click', () => loadSample(button.dataset.sample)));
  find('#reset').addEventListener('click', () => loadSample(current));
  raw.addEventListener('click', () => {
    trace.hidden = !trace.hidden;
    json.hidden = !trace.hidden;
    raw.setAttribute('aria-pressed', String(trace.hidden));
    raw.textContent = trace.hidden ? 'Show fields' : 'Show JSON';
  });
  let pending;
  input.addEventListener('input', () => {
    render(false);
    clearTimeout(announceTimer);
    clearTimeout(pending);
    pending = setTimeout(() => {
      find('#announce').textContent = verdict.textContent + '. ' + find('#reason').textContent;
    }, 450);
  });
  loadSample(current, false);
  find('.bench').hidden = false;
})();
