// Let every line of a tall layer scroll into view before the next one covers it.
const panels = [...document.querySelectorAll('.stratum')];
// Floating letters and the hover scatter are paused for now: set to true to bring them back.
const lettersMove = false;
document.documentElement.classList.toggle('still', !lettersMove);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const stages = [
  { start: -42, end: -12, spacing: 0 },
  { start: 42, end: 104, spacing: 0.018 },
  { start: 137, end: 185, spacing: 0.048 },
  { start: 137, end: 185, spacing: 0.048 }
];

const visibleWords = new IntersectionObserver(entries => {
  for (const entry of entries) {
    entry.target.classList.toggle('in-view', entry.isIntersecting);
  }
});

const endingBlocks = [];
for (const panel of panels) {
  const paragraph = panel.querySelector('.reading');
  if (!paragraph) continue; // The bibliography panel has no animated reading text.
  // Runs marked data-bone keep their stage's master on the BONE axis; plain text follows the panel's axis.
  const runs = [...paragraph.childNodes].map(node => ({ text: node.textContent, bone: node.dataset?.bone, closing: node.classList?.contains('closing') }));
  paragraph.replaceChildren();
  for (const run of runs) {
    let target = paragraph;
    // The closing text after the four stages is set smaller, in its own block.
    if (run.closing) {
      target = document.createElement('span');
      target.className = 'closing';
      paragraph.append(target);
    }
    if (run.bone !== undefined) {
      target = document.createElement('span');
      target.className = 'stage';
      // The four stage explanations each start on a new line, indented as a block; the short names in the intro stay inline.
      if (run.text.trim().length > 60) {
        target.classList.add('stage-block');
        // The stage name hangs in the indent beside the block.
        target.dataset.stage = { '-100': 'Burial', '0': 'Mineralization', '100': 'Exposure', '200': 'Fragmentation' }[run.bone] || '';
      }
      paragraph.append(target);
      const isKeyword = !target.classList.contains('stage-block');
      // The intro stays in the default face; its four stage names show their stage only while the cursor is on them
      // (progressive disclosure), and return to the default face when it leaves.
      target.style.fontVariationSettings = '"BONE" ' + (isKeyword ? 0 : run.bone);
      if (isKeyword) {
        const keyword = target;
        keyword.classList.add('keyword');
        keyword.addEventListener('pointerenter', () => {
          // Lock each letter's width at the default face first, so changing shape never moves the line.
          if (!keyword.dataset.locked) {
            const glyphs = [...keyword.querySelectorAll('.glyph')];
            const widths = glyphs.map(glyph => glyph.getBoundingClientRect().width);
            const size = parseFloat(getComputedStyle(keyword).fontSize);
            glyphs.forEach((glyph, i) => { glyph.style.width = widths[i] / size + 'em'; });
            keyword.dataset.locked = 'true';
          }
          keyword.style.fontVariationSettings = '"BONE" ' + run.bone;
        });
        keyword.addEventListener('pointerleave', () => { keyword.style.fontVariationSettings = '"BONE" 0'; });
      }
      // Burial, Exposure and Fragmentation close up to the readable master (BONE 0) while the cursor is over them.
      // 100 and 200 share BONE 0's letter widths; Burial (-100) is narrower, so its letters are locked to their width first.
      if (!isKeyword && Number(run.bone) !== 0) {
        const stage = target;
        stage.classList.add('fragment');
        stage.addEventListener('pointerenter', () => {
          if (lettersMove) return;
          if (Number(run.bone) < 0 && !stage.dataset.locked) {
            const glyphs = [...stage.querySelectorAll('.glyph')];
            const widths = glyphs.map(glyph => glyph.getBoundingClientRect().width);
            const size = parseFloat(getComputedStyle(stage).fontSize);
            // In em so the lock still fits after the window is resized.
            glyphs.forEach((glyph, i) => { glyph.style.width = widths[i] / size + 'em'; });
            stage.dataset.locked = 'true';
          }
          stage.classList.add('open');
        });
        // On touch screens a tap opens the paragraph and it stays open until the next tap elsewhere.
        stage.addEventListener('pointerleave', event => { if (event.pointerType !== 'touch') stage.classList.remove('open'); });
      }
    }
    for (const word of run.text.trim().split(/\s+/).filter(Boolean)) {
      const span = document.createElement('span');
      span.className = 'word';
      // Keep a whole word for screen readers while its visible letters move independently.
      const spoken = document.createElement('span');
      spoken.className = 'spoken';
      spoken.textContent = word;
      span.append(spoken);
      for (const character of word) {
        const glyph = document.createElement('span');
        glyph.className = 'glyph';
        glyph.setAttribute('aria-hidden', 'true');
        glyph.textContent = character;
        glyph.style.setProperty('--dx', Math.random() * 2 - 1);
        glyph.style.setProperty('--dy', Math.random() * 2 - 1);
        glyph.style.setProperty('--turn', (Math.random() * 22 - 11) + 'deg');
        glyph.style.setProperty('--period', (4 + Math.random() * 5) + 's');
        glyph.style.setProperty('--phase', (-Math.random() * 14) + 's');
        span.append(glyph);
      }
      target.append(span, ' ');
      if (lettersMove) visibleWords.observe(span);
    }
  }

  // No lone word on the last line, and no short line before it: see fitEndings() below.
  endingBlocks.push(...paragraph.querySelectorAll('.stage-block, .closing'));

  function release(event) {
    const word = event.target.closest('.word');
    if (!lettersMove || !word || reducedMotion.matches || word.classList.contains('releasing')) return;
    word.classList.add('releasing');
    const bounds = word.getBoundingClientRect();
    const glyphs = [...word.querySelectorAll('.glyph')];
    const flights = glyphs.map((glyph, i) => {
      const origin = bounds.left + bounds.width * (i + 0.5) / glyphs.length;
      const wind = (origin - event.clientX) * 1.3 + (Math.random() - 0.5) * 50;
      const rise = -(40 + Math.random() * 100);
      return glyph.animate([
        { translate: '0 0', rotate: '0deg', opacity: 1 },
        { translate: wind + 'px ' + rise + 'px', rotate: (wind / 3) + 'deg', opacity: 0, offset: 0.75 },
        { translate: '0 0', rotate: '0deg', opacity: 0, offset: 0.76 },
        { translate: '0 0', rotate: '0deg', opacity: 1 }
      ], { duration: 5200 + Math.random() * 2200, delay: Math.random() * 400, easing: 'ease-in-out' });
    });
    Promise.allSettled(flights.map(flight => flight.finished)).then(() => word.classList.remove('releasing'));
  }
  paragraph.addEventListener('pointerover', release);

  // While letters are still: hovering a word nudges its BONE a little toward the opposite side, then eases back.
  // Each letter's width is locked first, so the line and its neighbours never move.
  function drift(event) {
    const word = event.target.closest('.word');
    if (lettersMove || !word || reducedMotion.matches || word.dataset.drifting || word.closest('.fragment, .keyword') || word.parentElement === paragraph) return;
    word.dataset.drifting = 'true';
    const flights = [...word.querySelectorAll('.glyph')].map(glyph => {
      const bone = parseFloat(getComputedStyle(glyph).fontVariationSettings.split(' ').pop()) || 0;
      if (bone === 0 || glyph.classList.contains('picked') || glyph.style.fontVariationSettings) return null;
      glyph.style.width = glyph.getBoundingClientRect().width / parseFloat(getComputedStyle(glyph).fontSize) + 'em';
      // Push 120 across toward the opposite side (kept inside the axis range -100…200).
      const shifted = Math.max(-100, Math.min(200, bone - Math.sign(bone) * 120));
      return glyph.animate([
        { fontVariationSettings: '"BONE" ' + bone, easing: 'cubic-bezier(.2, .8, .3, 1)' },
        { fontVariationSettings: '"BONE" ' + shifted, offset: 0.2 },
        { fontVariationSettings: '"BONE" ' + shifted, offset: 0.4, easing: 'ease-in-out' },
        { fontVariationSettings: '"BONE" ' + bone }
      ], { duration: 3200 });
    }).filter(Boolean);
    Promise.allSettled(flights.map(flight => flight.finished)).then(() => delete word.dataset.drifting);
  }
  paragraph.addEventListener('pointerover', drift);

  // Highlight letters one by one as the cursor slides over them; clear the word when the cursor leaves it.
  paragraph.addEventListener('pointerover', event => {
    if (!lettersMove) event.target.closest('.glyph')?.classList.add('lit');
  });
  paragraph.addEventListener('pointerout', event => {
    const word = event.target.closest('.word');
    if (word && !word.contains(event.relatedTarget)) {
      for (const glyph of word.querySelectorAll('.lit')) glyph.classList.remove('lit');
    }
  });
  paragraph.addEventListener('pointerdown', release);
}

// Endings: the last line of each paragraph and stage should hold at least two words, ideally three,
// without leaving the line above it short. Words are tried as they fall; if the last line is too short,
// its last three (or else two) words are kept together, whichever leaves the line above at least 75% full.
function lineOf(word) { return Math.round(word.getBoundingClientRect().top); }
function fitEnding(block) {
  const old = block.querySelector(':scope > .keep-together');
  if (old) old.replaceWith(...old.childNodes);
  const own = [...block.children].filter(child => child.classList.contains('word'));
  if (own.length < 4) return;
  const words = [...block.querySelectorAll('.word')];
  const lastLine = lineOf(own[own.length - 1]);
  const natural = words.filter(word => lineOf(word) === lastLine).length;
  if (natural >= 3) return;
  const box = block.getBoundingClientRect();
  // Two words that fell together naturally are fine; only a lone word must get company.
  for (const count of natural === 2 ? [3] : [3, 2]) {
    const keep = document.createElement('span');
    keep.className = 'keep-together';
    const group = own.slice(-count);
    group[0].before(keep);
    let node = group[0];
    while (node) {
      const next = node.nextSibling;
      keep.append(node);
      if (node === group[group.length - 1]) break;
      node = next;
    }
    const bottom = lineOf(group[0]);
    const above = words.filter(word => !keep.contains(word) && lineOf(word) < bottom);
    const previousLine = above.length ? lineOf(above[above.length - 1]) : bottom;
    const lineEnd = Math.max(...above.filter(word => lineOf(word) === previousLine).map(word => word.getBoundingClientRect().right), box.left);
    if (count === 2 || (lineEnd - box.left) / box.width >= 0.75) return;
    keep.replaceWith(...keep.childNodes);
  }
}
// The intro (before the first stage block) is not a block of its own: its words and stage names sit straight in the
// paragraph. Same rule for its last line: never one word alone, so its last two or three words are kept together.
function fitIntro(paragraph) {
  const old = paragraph.querySelector(':scope > .keep-together');
  if (old) old.replaceWith(...old.childNodes);
  const units = [];
  for (const child of paragraph.children) {
    if (child.classList.contains('stage-block')) break;
    if (child.matches('.word, .keyword')) units.push(child);
  }
  if (units.length < 4) return;
  const lastLine = lineOf(units[units.length - 1]);
  if (units.filter(unit => lineOf(unit) === lastLine).length >= 2) return;
  const box = paragraph.getBoundingClientRect();
  for (const count of [3, 2]) {
    const group = units.slice(-count);
    const keep = document.createElement('span');
    keep.className = 'keep-together';
    group[0].before(keep);
    let node = group[0];
    while (node) {
      const next = node.nextSibling;
      keep.append(node);
      if (node === group[group.length - 1]) break;
      node = next;
    }
    const bottom = lineOf(group[0]);
    const above = units.filter(unit => !keep.contains(unit) && lineOf(unit) < bottom);
    const previousLine = above.length ? lineOf(above[above.length - 1]) : bottom;
    const lineEnd = Math.max(...above.filter(unit => lineOf(unit) === previousLine).map(unit => unit.getBoundingClientRect().right), box.left);
    if (count === 2 || (lineEnd - box.left) / box.width >= 0.75) return;
    keep.replaceWith(...keep.childNodes);
  }
}
function fitEndings() {
  endingBlocks.forEach(fitEnding);
  document.querySelectorAll('.burial .reading').forEach(fitIntro);
  centerReading();
}

// Centre the essay and the bibliography by their ink, not their boxes: the lines are ragged, so a box's right edge
// sits past where the longest line actually ends. Measure where the text really starts and ends, and slide the
// block so the gaps to the left and right edges of the page match.
const inkCentred = [...document.querySelectorAll('.burial .reading, .bibliography .sources-wrap')];
function inkBounds(el) {
  const range = document.createRange();
  range.selectNodeContents(el);
  const rects = [...range.getClientRects()].filter(rect => rect.width > 0);
  if (!rects.length) return null;
  return { left: Math.min(...rects.map(r => r.left)), right: Math.max(...rects.map(r => r.right)) };
}
function centerReading() {
  const page = document.documentElement.clientWidth;
  inkCentred.forEach(el => {
    el.style.left = '0px';
    const ink = inkBounds(el);
    if (!ink) return;
    el.style.left = `${(page - ink.right - ink.left) / 2}px`;
  });
}
window.addEventListener('resize', () => requestAnimationFrame(centerReading));
document.fonts.ready.then(centerReading);
window.addEventListener('load', centerReading);
let endingsFrame = 0;
const endingsWidth = new ResizeObserver(() => {
  cancelAnimationFrame(endingsFrame);
  endingsFrame = requestAnimationFrame(fitEndings);
});
endingBlocks.forEach(block => endingsWidth.observe(block));
document.fonts.ready.then(fitEndings);

// Count time only while a layer is visible and the document is active.
const exposureSeconds = panels.map(() => 0);
let lastUpdate = performance.now();
let framePending = false;
function updateLayers() {
  framePending = false;
  const now = performance.now();
  const elapsed = Math.min((now - lastUpdate) / 1000, 0.5);
  lastUpdate = now;
  const viewport = document.documentElement.clientHeight;
  const bounds = panels.map(panel => panel.getBoundingClientRect());
  panels.forEach((panel, index) => {
    const { top, height } = bounds[index];
    const progress = reducedMotion.matches ? 0.5 :
      Math.max(0, Math.min(1, (viewport - top) / Math.max(height, viewport)));
    const visibleBottom = Math.min(viewport, bounds[index + 1]?.top ?? viewport, top + height);
    if (!document.hidden && !reducedMotion.matches && visibleBottom > Math.max(0, top)) {
      exposureSeconds[index] += elapsed;
    }
    const age = 1 - Math.exp(-exposureSeconds[index] / 23);
    const looseness = 0.12 + index * 0.28 + age * 0.58 + progress * 0.14;
    if (lettersMove) {
      panel.style.setProperty('--looseness', looseness.toFixed(3));
      panel.style.setProperty('--wander', (looseness * 0.42).toFixed(3) + 'em');
    }
    panel.style.setProperty('--feather', Math.max(0, Math.min(88, top)) + 'px');
    const { start, end, spacing } = stages[index];
    panel.style.setProperty('--pin-top', Math.min(0, viewport - height) + 'px');
    // Changing the axis or tracking while scrolling reflows every letter and makes lines jump, so only do it while letters move.
    if (lettersMove) {
      panel.style.setProperty('--axis', Math.min(194, Math.round(start + (end - start) * progress + age * 12)));
      panel.style.setProperty('--tracking', (spacing + 0.016 * progress + age * 0.024).toFixed(4) + 'em');
    }
  });
}

function queueUpdate() {
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(updateLayers);
}

const observer = new ResizeObserver(queueUpdate);
panels.forEach(panel => observer.observe(panel));
window.addEventListener('scroll', queueUpdate, { passive: true });
window.addEventListener('resize', queueUpdate);
reducedMotion.addEventListener('change', queueUpdate);
updateLayers();

window.setInterval(() => {
  if (!document.hidden && !reducedMotion.matches) queueUpdate();
}, 400);

// Text stays navy while the background is light, then turns to #E0DCD7 where the background gets dark.
// Positions are fractions of the panel, the same as the background gradient: the switch happens between 64% and 74%,
// around 69% where both colours have equal contrast against the background.
const inkTop = [0x06, 0x1B, 0x3A];
const inkBottom = [0xE0, 0xDC, 0xD7];
const inkFrom = 0.64, inkTo = 0.74;
function tintWords() {
  for (const paragraph of document.querySelectorAll('.burial .reading')) {
    const height = paragraph.closest('.stratum').offsetHeight || 1;
    for (const word of paragraph.querySelectorAll('.word')) {
      const p = (word.offsetTop + word.offsetHeight / 2) / height;
      const x = Math.max(0, Math.min(1, (p - inkFrom) / (inkTo - inkFrom)));
      const t = x * x * (3 - 2 * x);
      const rgb = inkTop.map((from, i) => Math.round(from + (inkBottom[i] - from) * t));
      word.style.color = 'rgb(' + rgb.join(' ') + ')';
    }
    // Each stage's side label (Burial ... Fragmentation, drawn by ::before) takes the colour of its first line.
    for (const block of paragraph.querySelectorAll('.stage-block')) {
      const first = block.querySelector('.word');
      if (first) block.style.color = first.style.color;
    }
  }
}
let tintPending = false;
new ResizeObserver(() => {
  if (tintPending) return;
  tintPending = true;
  requestAnimationFrame(() => { tintPending = false; tintWords(); });
}).observe(document.querySelector('.burial .reading'));
document.fonts.ready.then(tintWords);

// Footnotes: hovering a superscript number shows its note in a box above it.
const footnotes = {
  '¹': ['Vestige', 'n.', 'A trace or surviving sign of something that no longer exists.', 'Cambridge Dictionary'],
  '²': ['Deterioration', 'n.', 'The fact or process of becoming worse.', 'Cambridge Dictionary'],
  '³': ['Burial', 'n.', 'The covering of an organism’s remains by sediment, protecting them from decomposition and weathering.', 'National Park Service'],
  '⁴': ['Mineralization', 'n.', 'The process by which minerals fill the spaces within organic material or replace the original material.', 'National Park Service'],
  '⁵': ['Exposure', 'n.', 'The uncovering of previously buried fossil remains through geological processes such as erosion.', 'The Australian Museum'],
  '⁶': ['Fragmentation', 'n.', 'The process of breaking into smaller, separate pieces.', 'Cambridge Dictionary'],
  '⁷': ['Illegibility', 'n.', 'The quality of being difficult or impossible to read.', 'Cambridge Dictionary'],
  '⁸': ['Remnants', 'n. pl.', 'Small pieces or portions remaining from a larger original whole.', 'Cambridge Dictionary']
};
const note = document.createElement('div');
note.className = 'footnote';
note.setAttribute('role', 'tooltip');
document.body.append(note);

for (const glyph of document.querySelectorAll('.glyph')) {
  if (!footnotes[glyph.textContent]) continue;
  glyph.classList.add('footnote-mark');
  glyph.addEventListener('pointerenter', () => {
    const [term, kind, definition, source] = footnotes[glyph.textContent];
    // Three lines: number, term and part of speech / definition / source in smaller type.
    // The text sits in an inline span, so its line boxes can be measured the same way in every browser.
    const line = (className, text) => {
      const part = Object.assign(document.createElement('div'), { className });
      part.append(Object.assign(document.createElement('span'), { textContent: text }));
      return part;
    };
    note.replaceChildren(
      line('footnote-term', glyph.textContent + ' ' + term + ' ' + kind),
      line('footnote-definition', definition),
      line('footnote-source', source)
    );
    note.classList.add('shown');
    // Shrink the box to its longest line so the border hugs the text.
    note.style.width = '';
    note.style.left = '0px';
    const rects = [...note.querySelectorAll('span')].flatMap(span => [...span.getClientRects()]).filter(r => r.width > 0);
    const textWidth = Math.max(...rects.map(r => r.right)) - Math.min(...rects.map(r => r.left));
    const frame = note.offsetWidth - note.clientWidth + parseFloat(getComputedStyle(note).paddingLeft) * 2;
    // A little slack: Safari rounds text widths differently, and a box even a fraction too narrow
    // would push the last word onto a new line (then balancing leaves a wide empty right side).
    let width = Math.ceil(textWidth + frame) + 2;
    note.style.width = width + 'px';
    const lineCount = () => [...note.querySelectorAll('span')].reduce((n, span) => n + [...span.getClientRects()].filter(r => r.width > 0).length, 0);
    const wanted = rects.length;
    for (let i = 0; i < 6 && lineCount() > wanted; i++) {
      width += 2;
      note.style.width = width + 'px';
    }
    const mark = glyph.getBoundingClientRect();
    const box = note.getBoundingClientRect();
    const left = Math.max(8, Math.min(mark.left - box.width * 0.2, innerWidth - box.width - 8));
    const top = mark.top - box.height - 6 < 8 ? mark.bottom + 6 : mark.top - box.height - 6;
    note.style.left = left + 'px';
    note.style.top = top + 'px';
  });
  glyph.addEventListener('pointerleave', event => { if (event.pointerType !== 'touch') note.classList.remove('shown'); });
}
window.addEventListener('scroll', () => note.classList.remove('shown'), { passive: true });
window.addEventListener('resize', () => note.classList.remove('shown'));
// Touch: a tap somewhere else closes the open footnote and paragraphs.
document.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch') return;
  if (!event.target.closest?.('.footnote-mark')) note.classList.remove('shown');
  for (const stage of document.querySelectorAll('.fragment.open')) {
    if (!stage.contains(event.target)) stage.classList.remove('open');
  }
});

// Time Bar: click (or tap) a letter to keep it highlighted and open a slider under it.
// The slider moves that letter along the whole BONE axis: left is Burial (-100), right is Fragmentation (200).
const timeBar = document.createElement('div');
timeBar.className = 'time-bar';
timeBar.innerHTML =
  '<div class="time-bar-head"><label class="time-bar-label" for="time-bar-input">Timeline</label>' +
  '<output class="time-bar-value" for="time-bar-input"></output></div>' +
  '<div class="time-bar-track">' +
  '<svg class="time-bar-curve" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">' +
  '<defs><linearGradient id="time-bar-grey" gradientUnits="userSpaceOnUse" x1="0" x2="100" y1="0" y2="0">' +
  '<stop offset="0" stop-color="#a09a94" stop-opacity=".3"/><stop offset="1" stop-color="#525a64" stop-opacity=".6"/></linearGradient>' +
  '</defs><path class="time-bar-fill"/><path class="time-bar-line"/>' +
  '</svg>' +
  '<input id="time-bar-input" type="range" min="-100" max="200" step="1" aria-valuetext="">' +
  '</div>' +
  '<div class="time-bar-stages"><span>Burial</span><span>Mineralization</span><span>Exposure</span><span>Fragmentation</span></div>';
document.body.append(timeBar);
const timeInput = timeBar.querySelector('input');
let picked = [];

function boneOf(glyph) {
  return parseFloat(getComputedStyle(glyph).fontVariationSettings.split(' ').pop()) || 0;
}
function placeTimeBar() {
  if (!picked.length) return;
  const first = picked[0].getBoundingClientRect();
  const last = picked[picked.length - 1].getBoundingClientRect();
  const box = timeBar.getBoundingClientRect();
  const below = Math.max(first.bottom, last.bottom) + 10;
  const top = below + box.height > innerHeight - 8 ? first.top - box.height - 10 : below;
  timeBar.style.left = Math.max(8, Math.min(first.left - box.width * 0.15, innerWidth - box.width - 8)) + 'px';
  timeBar.style.top = Math.max(8, top) + 'px';
}
function markPicked(glyphs) {
  const leaving = picked.filter(glyph => !glyphs.includes(glyph));
  for (const glyph of picked) glyph.classList.remove('picked');
  picked = glyphs;
  for (const glyph of picked) glyph.classList.add('picked');
  bridgeSpaces();
  settle(leaving);
}
// The space between two picked words is not a letter, so it would show as a gap in the red. Where two picked words
// sit on the same line, the last letter of the first word reaches a red strip exactly across the space (style.css).
let bridged = [];
function bridgeSpaces() {
  for (const glyph of bridged) { glyph.classList.remove('bridge'); glyph.style.removeProperty('--gap'); }
  bridged = [];
  for (const glyph of picked) {
    const next = pickable[Number(glyph.dataset.n) + 1];
    if (!next || !next.classList.contains('picked') || next.closest('.word') === glyph.closest('.word')) continue;
    const a = glyph.getBoundingClientRect();
    const b = next.getBoundingClientRect();
    if (Math.abs(a.top - b.top) > 2 || b.left <= a.right) continue;
    glyph.style.setProperty('--gap', (b.left - a.right) + 'px');
    glyph.classList.add('bridge');
    bridged.push(glyph);
  }
}
// Once the highlight is let go, letters the Time Bar changed slowly ease back to their paragraph's own shape
// and blend in with the letters around them again.
function settle(glyphs) {
  for (const glyph of glyphs) {
    if (!glyph.style.fontVariationSettings) continue;
    easing.delete(glyph);
    const from = boneOf(glyph);
    glyph.style.fontVariationSettings = '';
    // Head for the stage's own value (read from its setting, not its current look, which may be mid-transition);
    // an open stage shows its readable master, 0.
    const stage = glyph.closest('.stage');
    const to = !stage ? boneOf(glyph) : stage.classList.contains('open') ? 0 : parseFloat(stage.style.fontVariationSettings.split(' ').pop()) || 0;
    const back = glyph.animate([
      { fontVariationSettings: '"BONE" ' + from },
      { fontVariationSettings: '"BONE" ' + to }
    ], { duration: 1800, easing: 'cubic-bezier(.45, 0, .25, 1)' });
    // Release the width lock afterwards (unless the letter was picked again), so the line spacing is natural again.
    back.finished.then(() => {
      if (glyph.classList.contains('picked') || !('timeLock' in glyph.dataset)) return;
      glyph.style.width = '';
      delete glyph.dataset.timeLock;
    }, () => {});
  }
}
function closeTimeBar() {
  markPicked([]);
  timeBar.classList.remove('shown');
}
// Opens the bar for the picked letters: one letter, a dragged range, a word or a whole paragraph.
function openTimeBar(glyphs) {
  markPicked(glyphs);
  // Lock each letter's width so changing its shape never moves the line (read all widths first, then write).
  const unlocked = glyphs.filter(glyph => !glyph.style.width);
  const sizes = unlocked.map(glyph => [glyph.getBoundingClientRect().width, parseFloat(getComputedStyle(glyph).fontSize)]);
  unlocked.forEach((glyph, i) => { glyph.style.width = sizes[i][0] / sizes[i][1] + 'em'; glyph.dataset.timeLock = ''; });
  // Stop any hover animation so the slider value shows straight away.
  for (const glyph of glyphs) for (const animation of glyph.getAnimations()) animation.cancel();
  easing.clear();
  timeInput.value = Math.round(boneOf(glyphs[0]));
  showTimeValue();
  placeTimeBar();
  timeBar.classList.add('shown');
  // Arrow keys move the slider straight away (Shift + arrow jumps 10 by default in most browsers).
  timeInput.focus({ preventScroll: true });
}
// The four masters sit at -100, 0, 100 and 200; the readout names the nearest stage.
const stageNames = ['Burial', 'Mineralization', 'Exposure', 'Fragmentation'];
const timeValue = timeBar.querySelector('.time-bar-value');
const stageLabels = [...timeBar.querySelectorAll('.time-bar-stages span')];
// The curve: one gentle wave, up between Burial and Mineralization, down to Exposure, up again to Fragmentation.
function curvePath(to) {
  const point = x => x.toFixed(2) + ' ' + (6 - 4.5 * Math.sin(Math.PI * x / (100 / 3))).toFixed(2);
  let d = 'M' + point(0);
  for (let x = 0.5; x < to; x += 0.5) d += ' L' + point(x);
  return d + ' L' + point(to);
}
timeBar.querySelector('.time-bar-line').setAttribute('d', curvePath(100));
const timeFill = timeBar.querySelector('.time-bar-fill');
function showTimeValue() {
  const value = Number(timeInput.value);
  const nearest = Math.max(0, Math.min(3, Math.round((value + 100) / 100)));
  timeValue.textContent = stageNames[nearest] + '  ' + value;
  timeInput.setAttribute('aria-valuetext', stageNames[nearest] + ', ' + value);
  stageLabels.forEach((label, i) => label.classList.toggle('current', i === nearest));
  // The grey highlight follows the curve from Burial up to the value, with round ends (a round dot at -100).
  timeFill.setAttribute('d', curvePath(Math.max(0.01, (value + 100) / 3)));
}

// Letters glide toward the slider value instead of jumping, so dragging feels smooth.
const easing = new Map();
let gliding = false;
function glide() {
  gliding = false;
  const target = Number(timeInput.value);
  for (const [glyph, current] of easing) {
    const next = current + (target - current) * 0.22;
    const done = Math.abs(target - next) < 0.3;
    glyph.style.fontVariationSettings = '"BONE" ' + (done ? target : next.toFixed(2));
    if (done) easing.delete(glyph);
    else easing.set(glyph, next);
  }
  if (easing.size) { gliding = true; requestAnimationFrame(glide); }
}
timeInput.addEventListener('input', () => {
  showTimeValue();
  for (const glyph of picked) if (!easing.has(glyph)) easing.set(glyph, boneOf(glyph));
  if (!gliding) { gliding = true; requestAnimationFrame(glide); }
});
// Letting go of the thumb close to a master settles on it (arrow keys stay exact).
let draggingThumb = false;
timeInput.addEventListener('pointerdown', () => { draggingThumb = true; });
timeInput.addEventListener('change', () => {
  if (!draggingThumb) return;
  draggingThumb = false;
  const value = Number(timeInput.value);
  const master = Math.round(value / 100) * 100;
  if (value !== master && Math.abs(value - master) <= 8) {
    timeInput.value = master;
    timeInput.dispatchEvent(new Event('input'));
  }
});

// Picking always starts from one letter: press on a letter, drag to extend the highlight letter by letter
// (across words, lines or the whole paragraph), release to open the Time Bar for everything highlighted.
// Double-click picks a word, triple-click picks the whole paragraph (its stage).
const pickable = [...document.querySelectorAll('.burial .glyph')];
pickable.forEach((glyph, i) => { glyph.dataset.n = i; });
let anchor = null;
let toggleOff = false;
function rangeTo(glyph) {
  const from = Math.min(anchor, Number(glyph.dataset.n));
  const to = Math.max(anchor, Number(glyph.dataset.n));
  return pickable.slice(from, to + 1);
}
document.addEventListener('pointerdown', event => {
  if (lettersMove || timeBar.contains(event.target) || event.button > 0) return;
  const glyph = event.target.closest?.('.burial .glyph');
  if (!glyph) { closeTimeBar(); return; }
  if (event.detail > 1) return;
  // Clicking the one letter that is already open closes it again (unless the press turns into a drag).
  toggleOff = picked.length === 1 && picked[0] === glyph && timeBar.classList.contains('shown');
  anchor = Number(glyph.dataset.n);
  timeBar.classList.remove('shown');
  markPicked([glyph]);
});
document.addEventListener('pointermove', event => {
  if (anchor === null || event.pointerType === 'touch') return;
  const glyph = document.elementFromPoint(event.clientX, event.clientY)?.closest('.burial .glyph');
  if (glyph) markPicked(rangeTo(glyph));
});
document.addEventListener('pointerup', () => {
  if (anchor === null) return;
  anchor = null;
  if (toggleOff && picked.length === 1) closeTimeBar();
  else if (picked.length) openTimeBar(picked);
  toggleOff = false;
});
document.addEventListener('dblclick', event => {
  const word = event.target.closest?.('.burial .word');
  if (lettersMove || !word) return;
  openTimeBar([...word.querySelectorAll('.glyph')]);
});
document.addEventListener('click', event => {
  if (lettersMove || event.detail !== 3) return;
  const glyph = event.target.closest?.('.burial .glyph');
  if (!glyph) return;
  const block = glyph.closest('.stage') || glyph.closest('.reading');
  openTimeBar([...block.querySelectorAll('.glyph')]);
});
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeTimeBar(); });
window.addEventListener('scroll', () => requestAnimationFrame(placeTimeBar), { passive: true });
window.addEventListener('resize', () => requestAnimationFrame(placeTimeBar));

// Colophon: a panel that slides in from the right. Opens from the top-right link; closes with ×, Esc or a click outside.
const colophon = document.querySelector('.colophon');
const colophonOpen = document.querySelector('.colophon-open');
const colophonVeil = document.querySelector('.colophon-veil');
function setColophon(open) {
  if (open) colophonVeil.hidden = false;
  requestAnimationFrame(() => {
    document.documentElement.classList.toggle('colophon-shown', open);
  });
  colophon.setAttribute('aria-hidden', String(!open));
  colophonOpen.setAttribute('aria-expanded', String(open));
  if (open) colophon.querySelector('.colophon-close').focus({ preventScroll: true });
  else { colophonOpen.focus({ preventScroll: true }); settleColophon(); }
}
colophon.inert = true;
colophonOpen.addEventListener('click', () => { colophon.inert = false; setColophon(true); });
colophon.querySelector('.colophon-close').addEventListener('click', () => setColophon(false));
colophonVeil.addEventListener('click', () => setColophon(false));
// After the slide-out finishes, take the veil away so the page is clickable again.
let colophonTimer;
function settleColophon() {
  clearTimeout(colophonTimer);
  colophonTimer = setTimeout(() => {
    if (!document.documentElement.classList.contains('colophon-shown')) {
      colophonVeil.hidden = true;
      colophon.inert = true;
    }
  }, 850);
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.documentElement.classList.contains('colophon-shown')) setColophon(false);
});

// The Colophon link only appears once page 2 reaches the top, and takes the text colour of what is under it:
// navy over the light top of page 2, fading to light (#E0DCD7) over its dark end, the tester and the bibliography.
const burialPanel = document.querySelector('.burial');
const bibliographyPanel = document.querySelector('.bibliography');
let colophonFrame = false;
function tintColophonLink() {
  colophonFrame = false;
  const box = colophonOpen.getBoundingClientRect();
  const y = box.top + box.height / 2;
  const page2 = burialPanel.getBoundingClientRect();
  // Any later panel (the tester, the bibliography) that has slid up under the link is dark, so the link goes light.
  // The About panel is sticky, so its own top stays put while the tester covers it: check the panels after it too.
  // Their soft top edge passes under the link over about 32px, so the link fades with it instead of flipping.
  let cover = 0;
  for (const panel of document.querySelectorAll('.burial ~ .stratum')) {
    cover = Math.max(cover, Math.max(0, Math.min(1, (y + 12 - panel.getBoundingClientRect().top) / 32)));
  }
  colophonOpen.classList.toggle('on', page2.top <= box.bottom);
  const p = (y - page2.top) / (burialPanel.offsetHeight || 1);
  const x = Math.max(cover, Math.max(0, Math.min(1, (p - inkFrom) / (inkTo - inkFrom))));
  const t = x * x * (3 - 2 * x);
  const rgb = inkTop.map((from, i) => Math.round(from + (inkBottom[i] - from) * t));
  colophonOpen.style.setProperty('--over', 'rgb(' + rgb.join(' ') + ')');
}
function queueColophonTint() {
  if (colophonFrame) return;
  colophonFrame = true;
  requestAnimationFrame(tintColophonLink);
}
window.addEventListener('scroll', queueColophonTint, { passive: true });
window.addEventListener('resize', queueColophonTint);
tintColophonLink();

// Size the fossil from its panel's height, so its tail shows at the bottom whatever the screen width.
const fossilPanel = document.querySelector('.fossil')?.closest('.stratum');
if (fossilPanel) {
  const setPanelHeight = () => fossilPanel.style.setProperty('--panel-h', fossilPanel.offsetHeight + 'px');
  new ResizeObserver(setPanelHeight).observe(fossilPanel);
  setPanelHeight();
}

// Give every bone of the fossil its own slow, small drift.
// Distances are in SVG units (the skeleton is drawn about 2.5x larger), and small pieces such as teeth barely move.
for (const bone of document.querySelectorAll('.fossil path')) {
  const box = bone.getBBox();
  const size = Math.min(1, Math.max(box.width, box.height) / 120);
  const angle = Math.random() * Math.PI * 2;
  const reach = (1.5 + Math.random() * 3) * size;
  bone.style.setProperty('--bx', (Math.cos(angle) * reach).toFixed(2) + 'px');
  bone.style.setProperty('--by', (Math.sin(angle) * reach - 1.5 * size).toFixed(2) + 'px');
  bone.style.setProperty('--br', ((Math.random() * 3 - 1.5) * size).toFixed(2) + 'deg');
  bone.style.setProperty('--bt', (8 + Math.random() * 7).toFixed(2) + 's');
  bone.style.setProperty('--bd', (-Math.random() * 15).toFixed(2) + 's');
}

// Type Tester: the long curved Time Bar moves the typed text along the BONE axis; letters glideTester to the value.
// With nothing selected the bar moves the whole text. Selecting letters marks them red (like the letters above),
// and the bar then moves only those. Clicking anywhere else lets the selection go.
// Field Site: a large survey plan, lettered across and numbered down like an archaeological grid, that runs on past the
// screen to the right and below. Drag (mouse or finger) to move across it in any direction; the wheel is left alone,
// so it always moves on to the next panel. All 52 letters, capitals and small letters apart, lie scattered over the
// plan in no order, at uneven places and sizes, all in the Fragmentation stage (BONE 200). A soft
// letter under the cursor gets the site's red highlight and slowly goes back in time to its whole Burial form
// (BONE -100), crumbling again once the cursor has left.
const hunt = document.querySelector('.hunt');
if (hunt) {
  const view = hunt.querySelector('.hunt-scroll');
  const grid = hunt.querySelector('.hunt-grid');

  let seed = 20261215;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const colName = n => (n >= 26 ? colName(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + (n % 26));

  // All 52 letters, capitals and small letters apart, shuffled and scattered over the plan at uneven sizes. Each one
  // is dropped where it is farthest from the letters already down (best of many tries), so the spread stays even,
  // with no empty corners and nothing on top of another. Units are grid cells; a capital is taken as about .7 of its
  // size wide, a small letter .5 (M, W, m, w .95), both 1 size tall. The same empty margin is left on every side.
  const MARGIN = 2, AREA_W = 30, AREA_H = 22;
  const COLS = AREA_W + MARGIN * 2, ROWS = AREA_H + MARGIN * 2;
  const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].flatMap(letter => [letter, letter.toLowerCase()]);
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  const cells = [];
  const spots = [];
  // A letter's own box, without the padding its grain mask needs (style.css).
  const letterBox = el => {
    const r = el.getBoundingClientRect(), pad = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    return { left: r.left + pad, right: r.right - pad, top: r.top + pad, bottom: r.bottom - pad };
  };
  // Gap between two boxes (negative when they overlap).
  const gap = (p, q) => Math.max(Math.abs(p.x - q.x) - (p.w + q.w) / 2, Math.abs(p.y - q.y) - (p.h + q.h) / 2);
  letters.forEach((letter, i) => {
    const size = random() < .3 ? 1.1 + random() * .8 : 2 + random() * 2.4;
    const w = size * ('MWmw'.includes(letter) ? .95 : letter === letter.toUpperCase() ? .7 : .5), h = size;
    let best = null;
    for (let tries = 0; tries < 160; tries++) {
      const spot = { letter, size, w, h, x: MARGIN + w / 2 + random() * (AREA_W - w), y: MARGIN + h / 2 + random() * (AREA_H - h) };
      // The first letters reach for the edges so the plan is filled to its margins; the rest fill in between.
      spot.room = spots.length ? Math.min(...spots.map(q => gap(spot, q))) : random();
      if (!best || spot.room > best.room) best = spot;
    }
    spots.push(best);
  });
  spots.forEach(({ letter, size, x, y }) => {
    const pair = Object.assign(document.createElement('span'), { className: 'hunt-pair', textContent: letter });
    pair.style.left = `calc(var(--c) * (${x.toFixed(2)} + var(--nudge-x, 0)))`;
    pair.style.top = `calc(var(--c) * (${y.toFixed(2)} + var(--nudge-y, 0)))`;
    pair.style.setProperty('--s', size.toFixed(2));
    // Its grid square, shown like a footnote at the top right once the cursor finds it.
    const square = colName(Math.floor(x)) + (Math.floor(y) + 1);
    const tag = Object.assign(document.createElement('sup'), { className: 'hunt-tag' });
    tag.setAttribute('aria-label', square);
    // One span per character, so they can be written in one after another (style.css).
    [...square].forEach((ch, n) => {
      const mark = Object.assign(document.createElement('i'), { textContent: ch });
      mark.style.setProperty('--i', n);
      tag.append(mark);
    });
    pair.append(tag);
    grid.append(pair);
    cells.push({ pair, bone: 200 });
  });
  // Letter sizes above are estimates; once the font is in, measure the real outer edges of the letters and nudge
  // them all so the empty margin is truly the same left and right, and top and bottom.
  function evenSides() {
    grid.style.setProperty('--nudge-x', 0);
    grid.style.setProperty('--nudge-y', 0);
    const box = grid.getBoundingClientRect();
    const cell = box.height / ROWS;
    if (!cell) return;
    const ends = cells.map(({ pair }) => letterBox(pair));
    const left = Math.min(...ends.map(r => r.left)) - box.left, right = box.right - Math.max(...ends.map(r => r.right));
    const top = Math.min(...ends.map(r => r.top)) - box.top, bottom = box.bottom - Math.max(...ends.map(r => r.bottom));
    grid.style.setProperty('--nudge-x', ((right - left) / 2 / cell).toFixed(3));
    grid.style.setProperty('--nudge-y', ((bottom - top) / 2 / cell).toFixed(3));
  }
  document.fonts.ready.then(evenSides);
  window.addEventListener('load', evenSides);
  grid.style.setProperty('--cols', COLS);
  grid.style.setProperty('--rows', ROWS);

  const colStrip = Object.assign(document.createElement('div'), { className: 'hunt-cols' });
  for (let n = 0; n < COLS; n++) colStrip.append(Object.assign(document.createElement('span'), { className: 'hunt-col', textContent: colName(n), style: `left:calc(10cqh * ${n + .5})` }));
  const rowStrip = Object.assign(document.createElement('div'), { className: 'hunt-rows' });
  for (let r = 0; r < ROWS; r++) rowStrip.append(Object.assign(document.createElement('span'), { className: 'hunt-row', textContent: r + 1, style: `top:calc(10cqh * ${r + .5})` }));
  view.append(colStrip, rowStrip);

  // Panning: the map moves under the window; the edge strips follow along their own axis.
  const pan = { x: 0, y: 0 };
  function limits() {
    return { x: Math.max(0, grid.offsetWidth - view.clientWidth), y: Math.max(0, grid.offsetHeight - view.clientHeight) };
  }
  function setPan(x, y) {
    const max = limits();
    pan.x = Math.max(0, Math.min(max.x, x));
    pan.y = Math.max(0, Math.min(max.y, y));
    grid.style.transform = `translate(${-pan.x}px, ${-pan.y}px)`;
    colStrip.style.transform = `translateX(${-pan.x}px)`;
    rowStrip.style.transform = `translateY(${-pan.y}px)`;
    wake();
  }
  window.addEventListener('resize', () => setPan(pan.x, pan.y));

  let drag = null;
  let glide = 0;
  view.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    cancelAnimationFrame(glide);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, vx: 0, vy: 0, t: performance.now() };
    view.setPointerCapture(event.pointerId);
    view.classList.add('dragging');
  });
  view.addEventListener('pointermove', event => {
    placeLight(event.clientX, event.clientY);
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    const now = performance.now(), dt = Math.max(1, now - drag.t);
    const before = { ...pan };
    setPan(pan.x - dx, pan.y - dy);
    // On a touch screen, a drag that runs past the top or bottom of the plan scrolls the page on instead.
    if (event.pointerType !== 'mouse') {
      const spill = (before.y - dy) - pan.y;
      if (Math.abs(spill) > .5) window.scrollBy(0, spill);
    }
    drag.vx = dx / dt; drag.vy = dy / dt;
    drag.x = event.clientX; drag.y = event.clientY; drag.t = now;
  });
  const release = () => {
    if (!drag) return;
    // A little momentum after letting go.
    let vx = drag.vx * 16, vy = drag.vy * 16;
    drag = null;
    view.classList.remove('dragging');
    const coast = () => {
      if (Math.abs(vx) < .3 && Math.abs(vy) < .3) return;
      setPan(pan.x - vx, pan.y - vy);
      vx *= .92; vy *= .92;
      glide = requestAnimationFrame(coast);
    };
    glide = requestAnimationFrame(coast);
  };
  view.addEventListener('pointerup', release);
  view.addEventListener('pointercancel', release);
  view.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse' && !drag) hideLight(); });

  // The cursor, in the window's coordinates. The letter under it gets the same red highlight as the text above, and
  // slowly goes back in time to its whole Burial form (BONE -100); once the cursor leaves, the red clears and the
  // letter crumbles again.
  let lamp = null;
  let running = false;
  function placeLight(clientX, clientY) {
    lamp = { x: clientX, y: clientY };
    wake();
  }
  function hideLight() {
    lamp = null;
    wake();
  }

  function wake() {
    if (running) return;
    running = true;
    requestAnimationFrame(step);
  }
  function step() {
    let moving = false;
    for (const c of cells) {
      let hit = false;
      if (lamp && !drag) {
        const r = letterBox(c.pair);
        hit = lamp.x >= r.left && lamp.x <= r.right && lamp.y >= r.top && lamp.y <= r.bottom;
      }
      c.pair.classList.toggle('lit', hit);
      const target = hit ? -100 : 200;
      // Going back in time is slow and deliberate; falling apart again is slower still.
      const rate = target < c.bone ? 0.03 : 0.022;
      const next = c.bone + (target - c.bone) * rate;
      const settled = Math.abs(target - next) <= 0.4;
      if (!settled) moving = true;
      c.bone = settled ? target : next;
      c.pair.style.fontVariationSettings = `"BONE" ${c.bone.toFixed(1)}`;
      c.pair.classList.toggle('found', hit);
    }
    if (moving) requestAnimationFrame(step); else running = false;
  }
  setPan(0, 0);

  // The caption: each time the panel comes into view it rises in, rests for a few seconds, then fades away.
  const note = hunt.querySelector('.hunt-note');
  let noteTimer = 0;
  new IntersectionObserver(([entry]) => {
    clearTimeout(noteTimer);
    if (entry.isIntersecting) {
      note.classList.add('shown');
      noteTimer = setTimeout(() => note.classList.remove('shown'), 7000);
    } else {
      note.classList.remove('shown');
    }
  }, { threshold: .6 }).observe(hunt);
}

const tester = document.querySelector('.tester');
if (tester) {
  const text = tester.querySelector('.tester-text');
  const bar = tester.querySelector('.tester-bar');
  const input = tester.querySelector('.tester-input');
  const value = tester.querySelector('.tester-value');
  const fill = tester.querySelector('.tester-fill');
  const labels = [...tester.querySelectorAll('.tester-stages span')];
  const sample = 'Shaped by time.';
  tester.querySelector('.tester-line').setAttribute('d', curvePath(100));

  // Font size: only the sample text changes. The panel is one screen tall and never grows, so the size is capped
  // at whatever still fits the room left above the Timeline; long text or a small window lowers the cap.
  const sizeInput = tester.querySelector('.tester-size-input');
  const sizeValue = tester.querySelector('.tester-size-value');
  if (sizeInput) {
    let wanted = null;  // the size the reader asked for; null means the screen-relative CSS size
    const room = () => {
      const style = getComputedStyle(tester);
      let free = tester.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      for (const child of tester.children) {
        if (child === text) continue;
        const cs = getComputedStyle(child);
        free -= child.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
      }
      return free;
    };
    // Largest size at which the text still fits the room, searched between 16px and `top`.
    const largestFitting = (top, limit) => {
      text.style.fontSize = top + 'px';
      if (text.scrollHeight <= limit) return top;
      let lo = 16, hi = top;
      while (hi - lo > 1) {
        const mid = (lo + hi) / 2;
        text.style.fontSize = mid + 'px';
        if (text.scrollHeight > limit) hi = mid; else lo = mid;
      }
      return Math.floor(lo);
    };
    const fit = () => {
      const limit = room();
      // The slider's right end is the largest size that fits, so the whole track is usable.
      // Never above 170px, and rounded down to a whole ten so the end of the track reads as a clean number.
      const cap = Math.max(24, Math.floor(largestFitting(170, limit) / 10) * 10);
      sizeInput.max = cap;
      text.style.fontSize = '';
      // Always a whole, even number of pixels, like every other size on the site.
      const size = Math.floor(Math.min(cap, wanted ?? parseFloat(getComputedStyle(text).fontSize)) / 2) * 2;
      text.style.fontSize = wanted || size < parseFloat(getComputedStyle(text).fontSize) ? size + 'px' : '';
      sizeInput.value = Math.round(size);
      sizeValue.textContent = Math.round(size) + ' px';
    };
    sizeInput.addEventListener('input', () => { wanted = +sizeInput.value; fit(); });
    text.addEventListener('input', fit);
    window.addEventListener('resize', fit);
    document.fonts?.ready.then(fit);
    fit();
  }
  text.style.fontVariationSettings = '"BONE" ' + input.value;

  let savedRange = null; // the letters selected in the text, kept while the slider is used
  let targets = [];      // the spans the slider moves; empty means the whole text

  const boneOfEl = el => parseFloat(getComputedStyle(el).fontVariationSettings.split(' ').pop()) || 0;

  // Letters glideTester toward the slider value, each from where it is now.
  const glides = new Map();
  let frame = 0;
  function glideTester() {
    const target = Number(input.value);
    for (const [el, current] of glides) {
      const next = current + (target - current) * 0.2;
      const done = Math.abs(target - next) < 0.3;
      el.style.fontVariationSettings = '"BONE" ' + (done ? target : next.toFixed(2));
      if (done) glides.delete(el); else glides.set(el, next);
    }
    frame = glides.size ? requestAnimationFrame(glideTester) : 0;
  }
  function moveTo(els) {
    for (const el of els) if (!glides.has(el)) glides.set(el, boneOfEl(el));
    if (!frame) frame = requestAnimationFrame(glideTester);
  }

  function showValue() {
    const v = Number(input.value);
    const nearest = Math.max(0, Math.min(3, Math.round((v + 100) / 100)));
    value.textContent = stageNames[nearest] + '  ' + v;
    input.setAttribute('aria-valuetext', stageNames[nearest] + ', ' + v);
    labels.forEach((label, i) => label.classList.toggle('current', i === nearest));
    fill.setAttribute('d', curvePath(Math.max(0.01, (v + 100) / 3)));
  }

  // Wrap the selected letters in their own spans (splitting text where needed) so they can take their own value.
  function wrapRange(range) {
    const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (range.intersectsNode(walker.currentNode)) nodes.push(walker.currentNode);
    const spans = [];
    for (let node of nodes) {
      const start = node === range.startContainer ? range.startOffset : 0;
      const end = node === range.endContainer ? range.endOffset : node.length;
      if (end <= start) continue;
      const parent = node.parentElement;
      // A whole letter-span already: reuse it.
      if (parent.classList.contains('tester-pick') && start === 0 && end === node.length && parent.childNodes.length === 1) {
        spans.push(parent);
        continue;
      }
      if (end < node.length) node.splitText(end);
      if (start > 0) node = node.splitText(start);
      const span = document.createElement('span');
      span.className = 'tester-pick';
      span.style.fontVariationSettings = '"BONE" ' + boneOfEl(parent).toFixed(2);
      node.replaceWith(span);
      span.append(node);
      spans.push(span);
    }
    return spans;
  }
  function clearPicked() {
    for (const span of text.querySelectorAll('.tester-pick.picked')) span.classList.remove('picked');
    savedRange = null;
    targets = [];
  }
  // With nothing selected, the whole text moves as one again: letter-spans are dissolved.
  function unwrapAll() {
    for (const span of text.querySelectorAll('.tester-pick')) { glides.delete(span); span.replaceWith(...span.childNodes); }
    text.normalize();
  }

  document.addEventListener('selectionchange', () => {
    const selection = getSelection();
    if (!selection.rangeCount || selection.isCollapsed) return;
    const range = selection.getRangeAt(0);
    if (!text.contains(range.commonAncestorContainer)) return;
    clearPicked();
    savedRange = range.cloneRange();
    // The slider shows where the first selected letter is now.
    const first = range.startContainer.nodeType === 3 ? range.startContainer.parentElement : range.startContainer;
    input.value = Math.round(boneOfEl(first));
    showValue();
  });

  // Starting to use the slider: turn the selection into red-marked letters that keep their mark while the bar is used.
  input.addEventListener('pointerdown', prepare);
  input.addEventListener('focus', prepare);
  function prepare() {
    if (!savedRange || targets.length) return;
    targets = wrapRange(savedRange);
    for (const span of targets) span.classList.add('picked');
    getSelection().removeAllRanges();
  }

  input.addEventListener('input', () => {
    showValue();
    if (targets.length) moveTo(targets);
    else {
      unwrapAll();
      moveTo([text]);
    }
  });
  // Letting go close to a master settles on it, like the Time Bar.
  let dragging = false;
  input.addEventListener('pointerdown', () => { dragging = true; });
  input.addEventListener('change', () => {
    if (!dragging) return;
    dragging = false;
    const v = Number(input.value);
    const master = Math.round(v / 100) * 100;
    if (v !== master && Math.abs(v - master) <= 8) { input.value = master; input.dispatchEvent(new Event('input')); }
  });

  // A click anywhere outside the text, the bar and the size slider lets the selection go; a click in the text starts afresh.
  document.addEventListener('pointerdown', event => {
    if (bar.contains(event.target) || event.target.closest?.('.tester-size')) return;
    if (!text.contains(event.target)) getSelection().removeAllRanges();
    clearPicked();
    input.value = Math.round(boneOfEl(text));
    showValue();
  });

  // An emptied box shows the sample again when it loses focus.
  text.addEventListener('blur', () => { if (!text.textContent.trim()) { text.textContent = sample; } });
  showValue();
}
