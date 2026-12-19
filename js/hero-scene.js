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
    ['Exceptions', 'No evidence for an exception', 'Show deadline'],
    ['Expired', 'Paused for sign-in', 'Restore session'],
    ['Organization B', 'Access denied', 'Return to organization A']
  ];
  document.querySelectorAll('.scenario').forEach(panel => {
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
})();
