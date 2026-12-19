const $ = (id) => document.getElementById(id);
const video = $('video');
const track = $('track').track;
const play = $('play');
const mute = $('mute');
const captions = $('captions');
const speed = $('speed');
const menu = $('speed-menu');
const items = [...menu.querySelectorAll('[role="menuitemradio"]')];

play.addEventListener('click', () => {
  if (video.paused) { video.play(); play.setAttribute('aria-label', 'Pause'); }
  else { video.pause(); play.setAttribute('aria-label', 'Play'); }
});

mute.addEventListener('click', () => {
  video.muted = !video.muted;
  mute.setAttribute('aria-pressed', String(video.muted));
  mute.setAttribute('aria-label', video.muted ? 'Unmute' : 'Mute');
});

$('volume').addEventListener('input', (e) => { video.volume = e.target.value / 100; });

captions.addEventListener('click', () => {
  const on = captions.getAttribute('aria-pressed') !== 'true';
  captions.setAttribute('aria-pressed', String(on));
  track.mode = on ? 'showing' : 'hidden';
});

function openMenu() {
  menu.hidden = false;
  speed.setAttribute('aria-expanded', 'true');
  items.find((i) => i.getAttribute('aria-checked') === 'true').focus();
}

function closeMenu() {
  menu.hidden = true;
  speed.setAttribute('aria-expanded', 'false');
  speed.focus();
}

speed.addEventListener('click', openMenu);

menu.addEventListener('keydown', (e) => {
  const i = items.indexOf(document.activeElement);
  if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
  if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  if (e.key === 'Escape') { closeMenu(); }
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    items.forEach((it) => it.setAttribute('aria-checked', String(it === items[i])));
    video.playbackRate = parseFloat(items[i].textContent);
    speed.textContent = `Speed: ${items[i].textContent}`;
    closeMenu();
  }
});
