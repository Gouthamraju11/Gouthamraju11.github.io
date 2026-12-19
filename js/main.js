/* Theme preference and accessible mobile navigation. */
document.documentElement.classList.add('js');
const root = document.documentElement;
const themeToggle = document.getElementById('theme-toggle');
const menu = document.getElementById('nav-links');
const menuToggle = document.getElementById('nav-hamburger');
const themeKey = 'portfolio-theme';

function applyTheme(theme) {
  root.dataset.theme = theme;
  themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
  themeToggle.setAttribute('aria-label', 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode');
}

let saved = null;
try { saved = localStorage.getItem(themeKey); } catch {}
applyTheme(saved === 'dark' ? 'dark' : 'light');
themeToggle.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem(themeKey, next); } catch {}
});

function setMenu(open, restoreFocus = false) {
  menu.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', (open ? 'Close' : 'Open') + ' navigation menu');
  if (restoreFocus) menuToggle.focus();
}
menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') setMenu(false, true);
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target) && !menuToggle.contains(event.target)) setMenu(false);
});
matchMedia('(min-width: 901px)').addEventListener('change', event => { if (event.matches) setMenu(false); });


const seattleClock = new Intl.DateTimeFormat('en-US', {
  timeZone:'America/Los_Angeles', hour:'numeric', minute:'2-digit', hour12:true
});
function refreshClock() {
  const now = new Date();
  const clock = document.getElementById('local-time');
  clock.dateTime = now.toISOString();
  clock.textContent = seattleClock.format(now);
  setTimeout(refreshClock, 60000 - now.getTime() % 60000);
}
refreshClock();
