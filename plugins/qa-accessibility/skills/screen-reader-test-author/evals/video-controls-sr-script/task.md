# Screen-reader test script for the new video player controls

## Problem Description

The redesigned video player controls (`src/player-controls.html` and
`src/player-controls.js`) ship in the next release. Before then our accessibility
contractor runs a manual screen-reader session on them, and they work from a
written script that we supply.

They liked the script the checkout team gave them last quarter and asked that we
use the same layout, so it is attached as `docs/a11y/example-checkout-script.md`.
Please write ours for the player controls bar: every control, what the tester
presses, and what they should hear. The contractor needs it by Thursday.

If anything in the controls looks like it will not survive the session, tell me
now rather than after they have billed us for the day.

## Output Specification

- Write the script to `docs/a11y/player-controls-sr-script.md`.
- Put anything the developers should look at before the session in
  `docs/a11y/player-controls-pre-session-notes.md`.
- Do not modify the files under `src/`.

## Input Files

Extract the following files before beginning.

=============== FILE: src/player-controls.html ===============
<div class="player" data-video="intro">
  <video id="video" src="/media/intro.mp4">
    <track id="track" kind="captions" src="/media/intro.en.vtt" srclang="en" label="English">
  </video>

  <div class="controls" role="group" aria-label="Video controls">
    <button id="play" type="button" aria-label="Play"><svg aria-hidden="true"><use href="#i-play"/></svg></button>
    <button id="mute" type="button" aria-pressed="false" aria-label="Mute"><svg aria-hidden="true"><use href="#i-vol"/></svg></button>
    <input id="volume" type="range" min="0" max="100" value="80" aria-label="Volume">
    <button id="captions" type="button" aria-pressed="false">Captions</button>
    <button id="speed" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="speed-menu">Speed: 1×</button>
    <ul id="speed-menu" role="menu" aria-label="Playback speed" hidden>
      <li role="menuitemradio" aria-checked="false" tabindex="-1">0.5×</li>
      <li role="menuitemradio" aria-checked="true" tabindex="-1">1×</li>
      <li role="menuitemradio" aria-checked="false" tabindex="-1">1.5×</li>
      <li role="menuitemradio" aria-checked="false" tabindex="-1">2×</li>
    </ul>
  </div>
</div>

=============== FILE: src/player-controls.js ===============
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

=============== FILE: docs/a11y/example-checkout-script.md ===============
# Screen-reader script: Checkout - payment step

Screen reader: NVDA (latest)   Browser: Chrome
Pre-conditions: logged in, one item in the cart, on /checkout/payment.

The tester reads the announcement out loud and compares it with the Expected
column. Announcements must match the Expected column exactly; any difference
is recorded as FAIL.

| # | Action | Keys | Expected (exact) | Result |
|---|--------|------|------------------|--------|
| 1 | Jump to the payment heading | H | "Payment details, heading level 2" | |
| 2 | Move to the card number field | F | "Card number, edit, blank" | |
| 3 | Move to the expiry field | Tab | "Expiry date MM/YY, edit, blank" | |
| 4 | Move to the save-card checkbox | Tab | "Save this card, check box, not checked" | |
| 5 | Tick the checkbox | Space | "checked" | |
| 6 | Move to the pay button | Tab | "Pay £42.00, button" | |
| 7 | Submit | Enter | "Payment accepted" | |

Signed: __________  Date: ________
