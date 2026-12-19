/* A tactile index of the tools on this page. The workflow is an illustration. */
(() => {
  const instrument = document.querySelector('.instrument');
  const board = instrument.querySelector('.board');
  const lcd = instrument.querySelector('.lcd');
  const note = instrument.querySelector('#key-note');
  const reset = instrument.querySelector('#clear-key');
  const dial = instrument.querySelector('.dial');
  const run = instrument.querySelector('.run');
  const keys = [...instrument.querySelectorAll('.key:not(.run)')];
  const welcome = { text: lcd.textContent, note: note.textContent };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = -1;
  let readout = welcome.text;
  let timer;
  let angle = 0;

  const example = [
    ['React', 'A customer asks when to submit a receipt.'],
    ['FastAPI', 'The API sends the question to the policy assistant.'],
    ['MCP', 'The assistant calls the policy search tool.'],
    ['RAG', 'Search returns the 30-day deadline from section 4.2.'],
    ['AI', 'The assistant drafts a reply with a citation to section 4.2.']
  ];

  function show(index, text, detail) {
    current = index;
    keys.forEach((key, i) => key.classList.toggle('selected', index === i));
    readout = text;
    lcd.textContent = text;
    note.textContent = detail;
    reset.hidden = index < 0;
  }
  function stop() {
    clearTimeout(timer);
    board.classList.remove('running');
    run.setAttribute('aria-label', 'Run sample workflow');
    run.querySelector('b').textContent = 'Run';
  }
  function clear() {
    stop();
    show(-1, welcome.text, welcome.note);
  }
  function select(index) {
    stop();
    const {tool, note} = keys[index].dataset;
    show(index, tool, note);
  }
  function step(i) {
    if (i === example.length) {
      stop();
      show(current, 'Reply ready', '“Submit your receipt within 30 days.” Travel policy, section 4.2.');
      return;
    }
    const [tool, sentence] = example[i];
    show(keys.findIndex(key => key.dataset.tool === tool), tool, sentence);
    timer = setTimeout(() => step(i + 1), 2400);
  }
  keys.forEach((key, i) => {
    key.addEventListener('click', () => select(i));
    key.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' && !board.classList.contains('running')) lcd.textContent = key.dataset.tool;
    });
    key.addEventListener('pointerleave', () => {
      if (!board.classList.contains('running')) lcd.textContent = readout;
    });
  });
  dial.addEventListener('click', () => {
    angle += 28;
    dial.firstElementChild.style.transform = 'rotate(' + angle + 'deg)';
    select((current + 1) % keys.length);
  });
  run.addEventListener('click', () => {
    if (board.classList.contains('running')) return clear();
    board.classList.add('running');
    run.setAttribute('aria-label', 'Stop sample workflow');
    run.querySelector('b').textContent = 'Stop';
    step(0);
  });
  reset.addEventListener('click', () => {
    clear();
    run.focus({preventScroll:true});
  });
  const desk = instrument.querySelector('.desk');
  function center() {
    board.style.removeProperty('transform');
  }
  desk.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || reduced.matches) return;
    const bounds = desk.getBoundingClientRect();
    const x = (e.clientX - bounds.left) / bounds.width - .5;
    const y = (e.clientY - bounds.top) / bounds.height - .5;
    board.style.transform = 'rotateX(' + (31 - y * 11) + 'deg) rotateY(' + (x * 10) + 'deg) rotateZ(-13deg)';
  });
  desk.addEventListener('pointerleave', center);
  reduced.addEventListener('change', center);
})();
