/* The illustration runs on one timeline so the tools meet the components
   as they land. The unanimated SVG shows the complete application. */
(() => {
  const scene = document.querySelector('.studio');
  if (!scene || !scene.animate) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const caption = scene.querySelector('#stage');
  const summary = caption.textContent;
  const toggle = scene.querySelector('#motion');
  const controls = scene.querySelector('.playback');
  const duration = 12000;
  const tracks = [];
  const stages = [
    [0, 'Data agent builds the database'],
    [2500, 'API agent connects the server'],
    [5000, 'UI agent assembles the dashboard'],
    [8100, 'Data flows into the dashboard']
  ];
  let visible = true;
  let paused = motion.matches;
  let timer;

  function animate(selector, frames, period = duration, delay = 0) {
    for (const el of scene.querySelectorAll(selector)) {
      const track = el.animate(frames, {duration:period, delay, iterations:Infinity, fill:'both'});
      track.pause();
      tracks.push(track);
    }
  }
  ['disk', 'api', 'ui'].forEach((part, i) => {
    const start = i * 2500;
    animate('.' + part + ' .hover', [
      {transform:'translateY(-6px)', easing:'ease-in-out'},
      {transform:'translateY(6px)', easing:'ease-in-out'},
      {transform:'translateY(-6px)'}
    ], 4000, -i * 1100);
    animate('.' + part + ' .beam', [
      {opacity:0}, {opacity:1, offset:.035}, {opacity:1, offset:.145},
      {opacity:0, offset:.19}, {opacity:0}
    ], duration, start);
    const lifted = {transform:'translateY(-22px)', opacity:.35};
    const seated = {transform:'translateY(0)', opacity:1};
    animate('.install.' + part, [
      {...lifted, easing:'ease-in-out'}, {...seated, offset:.14},
      {...seated, offset:.94, easing:'ease-in-out'}, lifted
    ], duration, start);
  });
  animate('.packet', [{strokeDashoffset:'0'}, {strokeDashoffset:'-237'}], 2000);
  animate('.lights, .glints', [{opacity:1}, {opacity:.28}, {opacity:1}], 2000);
  animate('.load', [{strokeDasharray:'12 55'}, {strokeDasharray:'45 55'}, {strokeDasharray:'12 55'}], 3000);
  animate('.chart', [
    {strokeDashoffset:1}, {strokeDashoffset:0, offset:.17},
    {strokeDashoffset:0, offset:.95}, {strokeDashoffset:1}
  ], duration, 6060);
  animate('.fill-chart, .point', [
    {opacity:0}, {opacity:1, offset:.05}, {opacity:1, offset:.79},
    {opacity:0, offset:.83}, {opacity:0}
  ], duration, 8010);

  function showStage() {
    const time = tracks[0].currentTime % duration;
    const next = stages.findIndex(([start]) => start > time);
    const index = next === -1 ? stages.length - 1 : next - 1;
    caption.textContent = stages[index][1];
    timer = setTimeout(showStage, (stages[next]?.[0] ?? duration) - time + 24);
  }
  function sync() {
    clearTimeout(timer);
    const running = visible && !paused && !document.hidden;
    for (const track of tracks) {
      if (running) track.play();
      else track.pause();
    }
    toggle.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    if (running) showStage();
  }
  function init() {
    paused = motion.matches;
    tracks.forEach(track => { track.currentTime = paused ? 9700 : duration; });
    caption.textContent = summary;
    controls.hidden = false;
    sync();
  }
  toggle.addEventListener('click', () => {
    paused = !paused;
    sync();
  });
  scene.querySelector('#replay').addEventListener('click', () => {
    paused = false;
    tracks.forEach(track => { track.currentTime = duration; });
    sync();
  });
  motion.addEventListener('change', init);
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(scene);
  }
  init();
})();
