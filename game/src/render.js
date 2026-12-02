// The painter: everything the player sees, drawn on one canvas.
// The sky, the stars, the constellation lines, the side panel, the
// title and end cards. Buttons are drawn here and hit-tested here too.
import { cellRowCol } from './sky.js';
import { GAME_SECONDS } from './scoring.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

/** Star field geometry: 6 x 6 stars, origin and spacing. */
export const FIELD = { x: 90, y: 130, spacing: 104, radius: 30 };
/** Right panel geometry. */
export const PANEL = { x: 690, y: 20, w: 560, h: 760 };

const GOLD = '#ffd76a';
const STAR_WHITE = '#eaf2ff';
const CYAN = '#7fd4ff';
const INK = '#dfe9ff';
const DIM = '#8fa3c8';

/** Screen position of a star cell. */
export function starPos(index, size) {
  const { row, col } = cellRowCol({ size }, index);
  return { x: FIELD.x + col * FIELD.spacing, y: FIELD.y + row * FIELD.spacing };
}

/** Which star cell, if any, sits under point (x, y). */
export function starAt(x, y, size) {
  for (let index = 0; index < size * size; index += 1) {
    const p = starPos(index, size);
    const dx = x - p.x;
    const dy = y - p.y;
    if (dx * dx + dy * dy <= (FIELD.radius + 14) * (FIELD.radius + 14)) return index;
  }
  return -1;
}

/** The buttons on screen right now, as { id, x, y, w, h, label, enabled }. */
export function buttons(state) {
  const list = [];
  if (state.screen === 'title') {
    list.push({ id: 'play', x: 490, y: 640, w: 300, h: 64, label: '▶  PLAY — 2 MINUTES', enabled: true });
    return list;
  }
  if (state.screen === 'over') {
    list.push({ id: 'again', x: 490, y: 640, w: 300, h: 64, label: '↻  PLAY AGAIN', enabled: true });
    return list;
  }
  if (state.rulesOpen) {
    list.push({ id: 'resume', x: 490, y: 640, w: 300, h: 64, label: '▶  BACK TO THE SKY', enabled: true });
    return list;
  }
  list.push({ id: 'submit', x: 720, y: 700, w: 240, h: 56, label: '✓  SUBMIT WORD', enabled: state.path.length >= 3 });
  list.push({ id: 'clear', x: 980, y: 700, w: 240, h: 56, label: '✕  CLEAR', enabled: state.path.length > 0 });
  list.push({ id: 'rules', x: 1120, y: 24, w: 120, h: 40, label: '?  RULES', enabled: true });
  return list;
}

/** The button under point (x, y), or null. */
export function buttonAt(state, x, y) {
  for (const b of buttons(state)) {
    if (b.enabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawButton(ctx, b) {
  ctx.save();
  ctx.globalAlpha = b.enabled ? 1 : 0.35;
  const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  grad.addColorStop(0, '#2a3f6e');
  grad.addColorStop(1, '#16264d');
  ctx.fillStyle = grad;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  ctx.restore();
}

function drawBackground(ctx, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#0a1230');
  grad.addColorStop(0.55, '#0d1b3e');
  grad.addColorStop(1, '#050914');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Moon glow, top right of the field.
  const moon = ctx.createRadialGradient(648, 58, 4, 648, 58, 120);
  moon.addColorStop(0, 'rgba(255, 244, 200, 0.28)');
  moon.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = moon;
  ctx.fillRect(500, 0, 300, 180);
  ctx.fillStyle = '#fff6cf';
  ctx.beginPath();
  ctx.arc(648, 58, 20, 0, Math.PI * 2);
  ctx.fill();
  // Twinkling background dust stars (fixed pseudo-random positions).
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 137.5) % VIEW_W;
    const y = (i * 89.3) % VIEW_H;
    const tw = 0.25 + 0.55 * Math.abs(Math.sin(now / 900 + i * 1.7));
    ctx.globalAlpha = tw * 0.7;
    ctx.fillStyle = '#cfe0ff';
    ctx.fillRect(x, y, i % 5 === 0 ? 2.5 : 1.5, i % 5 === 0 ? 2.5 : 1.5);
  }
  ctx.globalAlpha = 1;
}

function drawConstellations(ctx, state, now) {
  for (const c of state.constellations) {
    const age = now - c.born;
    const alpha = Math.max(0, 1 - age / 2600);
    if (alpha <= 0 || c.points.length < 2) continue;
    ctx.save();
    ctx.globalAlpha = alpha * 0.55;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(c.points[0].x, c.points[0].y);
    for (let i = 1; i < c.points.length; i += 1) ctx.lineTo(c.points[i].x, c.points[i].y);
    ctx.stroke();
    ctx.restore();
  }
}

function drawStars(ctx, state, now) {
  const { sky } = state;
  for (let index = 0; index < sky.cells.length; index += 1) {
    const cell = sky.cells[index];
    const p = starPos(index, sky.size);
    const inPath = state.path.indexOf(index);
    const isCursor = state.cursor === index && state.screen === 'play';
    const fresh = Math.min(1, (now - cell.born) / 500);
    const pulse = cell.nova ? 1 + 0.12 * Math.sin(now / 220) : 1;
    const r = FIELD.radius * pulse * (0.6 + 0.4 * fresh);
    // Halo.
    const halo = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, r + 26);
    halo.addColorStop(0, cell.nova ? 'rgba(255, 215, 106, 0.5)' : 'rgba(150, 190, 255, 0.28)');
    halo.addColorStop(1, 'rgba(150, 190, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 26, 0, Math.PI * 2);
    ctx.fill();
    // Star disc.
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = inPath >= 0 ? '#3a2f10' : '#16264d';
    ctx.fill();
    ctx.lineWidth = inPath >= 0 ? 3 : 1.5;
    ctx.strokeStyle = cell.nova ? GOLD : inPath >= 0 ? GOLD : '#5f7fc0';
    ctx.stroke();
    // Nova rays.
    if (cell.nova) {
      ctx.save();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2;
      for (let k = 0; k < 4; k += 1) {
        const a = (k * Math.PI) / 2 + now / 3000;
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a) * (r + 6), p.y + Math.sin(a) * (r + 6));
        ctx.lineTo(p.x + Math.cos(a) * (r + 16), p.y + Math.sin(a) * (r + 16));
        ctx.stroke();
      }
      ctx.restore();
    }
    // Cursor ring for keyboard play.
    if (isCursor) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = CYAN;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // Letter.
    ctx.save();
    ctx.globalAlpha = fresh;
    ctx.fillStyle = cell.nova ? GOLD : STAR_WHITE;
    ctx.font = `bold ${inPath >= 0 ? 30 : 28}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cell.letter, p.x, p.y + 1);
    if (inPath >= 0) {
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(String(inPath + 1), p.x + r - 4, p.y - r + 6);
    }
    ctx.restore();
  }
}

function drawPath(ctx, state) {
  if (state.path.length < 2) return;
  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = GOLD;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  const first = starPos(state.path[0], state.sky.size);
  ctx.moveTo(first.x, first.y);
  for (let i = 1; i < state.path.length; i += 1) {
    const p = starPos(state.path[i], state.sky.size);
    ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawPopups(ctx, state, now) {
  for (const pop of state.popups) {
    const age = now - pop.born;
    if (age > 1400) continue;
    const alpha = 1 - age / 1400;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pop.color;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pop.text, pop.x, pop.y - age * 0.045);
    ctx.restore();
  }
}

function drawPanel(ctx, state, now) {
  const { x, y, w } = PANEL;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 18, 48, 0.72)';
  roundRect(ctx, x, y, w, 760, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Score.
  ctx.fillStyle = DIM;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('S C O R E', x + 28, y + 36);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(String(state.score), x + 28, y + 88);
  ctx.fillStyle = DIM;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`best word  ${state.bestWord || '—'}`, x + 28, y + 116);
  ctx.fillText(`streak  ${state.streak} in a row`, x + 300, y + 116);

  // Timer bar.
  const frac = Math.max(0, state.timeLeft / GAME_SECONDS);
  ctx.fillStyle = '#16264d';
  roundRect(ctx, x + 28, y + 138, w - 56, 14, 7);
  ctx.fill();
  ctx.fillStyle = frac > 0.3 ? CYAN : '#ff7a6a';
  if (frac > 0) {
    roundRect(ctx, x + 28, y + 138, (w - 56) * frac, 14, 7);
    ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.font = 'bold 22px system-ui, sans-serif';
  const mm = Math.floor(state.timeLeft / 60);
  const ss = String(Math.floor(state.timeLeft % 60)).padStart(2, '0');
  ctx.fillText(`${mm}:${ss}  left in the night`, x + 28, y + 186);

  // Current word.
  ctx.fillStyle = DIM;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Y O U R   W O R D', x + 28, y + 224);
  ctx.fillStyle = '#0a1230';
  roundRect(ctx, x + 28, y + 238, w - 56, 62, 10);
  ctx.fill();
  ctx.strokeStyle = state.path.length >= 3 ? GOLD : 'rgba(127, 212, 255, 0.35)';
  ctx.stroke();
  ctx.fillStyle = state.currentWord ? INK : DIM;
  ctx.font = state.currentWord ? 'bold 34px system-ui, sans-serif' : '22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.currentWord || 'draw a line through the stars…', x + w / 2, y + 280);
  ctx.textAlign = 'left';

  // Feedback message.
  if (state.message && now < state.message.until) {
    ctx.fillStyle = state.message.kind === 'good' ? '#9fe8a8' : state.message.kind === 'bad' ? '#ff9a8a' : CYAN;
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(state.message.text, x + 28, y + 332);
  }

  // Found words.
  ctx.fillStyle = DIM;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`W O R D S   F O U N D   (${state.found.length})`, x + 28, y + 368);
  ctx.font = '19px system-ui, sans-serif';
  const shown = state.found.slice(-9);
  shown.forEach((entry, i) => {
    const rowY = y + 396 + i * 28;
    ctx.fillStyle = INK;
    ctx.fillText(entry.word, x + 28, rowY);
    ctx.fillStyle = GOLD;
    ctx.textAlign = 'right';
    ctx.fillText(`+${entry.points}`, x + w - 28, rowY);
    ctx.textAlign = 'left';
  });
  if (state.found.length === 0) {
    ctx.fillStyle = DIM;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('No constellations yet — spell your first word.', x + 28, y + 396);
  }

  // Hint line.
  ctx.fillStyle = DIM;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Drag across neighbouring stars · Enter submits · Esc clears', x + 28, y + 668);
  ctx.fillStyle = GOLD;
  ctx.fillText('★  A gold nova star doubles the whole word.', x + 28, y + 692);

  for (const b of buttons(state)) drawButton(ctx, b);
  ctx.restore();
}

function drawHeader(ctx, state) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('✦  STARSPELL', 60, 62);
  ctx.fillStyle = DIM;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('spell words among the stars', 292, 61);
  ctx.restore();
}

function drawRulesCard(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 6, 18, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = 240;
  const cw = 800;
  ctx.fillStyle = '#0d1b3e';
  roundRect(ctx, cx, 60, cw, 560, 20);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('✦  STARSPELL', VIEW_W / 2, 140);
  ctx.fillStyle = INK;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Letters are stars. Draw a line through them to spell words.', VIEW_W / 2, 178);
  ctx.textAlign = 'left';
  const lines = [
    ['HOW TO PLAY', GOLD, true],
    ['Drag the mouse across neighbouring stars (up, down, sideways, diagonal)', INK, false],
    ['to spell a word of 3 letters or more — then release to submit it.', INK, false],
    ['Keyboard: arrow keys move, Space adds a star, Enter submits, Esc clears.', INK, false],
    ['', INK, false],
    ['THE TWIST', GOLD, true],
    ['Every accepted word burns its stars out and draws a constellation', INK, false],
    ['in the sky — then new stars are born in their place.', INK, false],
    ['A gold NOVA star doubles the whole word. Chain words in a row', INK, false],
    ['for a streak bonus: +25, +50, +75…', INK, false],
    ['', INK, false],
    ['SCORING', GOLD, true],
    ['Points = 10 × word length² — a 3-letter word is 90, a 6-letter word 360.', INK, false],
    ['You have 2 minutes. The longest word pays best — hunt the nova!', INK, false],
  ];
  let rowY = 216;
  for (const [text, color, head] of lines) {
    if (text === '') { rowY += 10; continue; }
    ctx.fillStyle = color;
    ctx.font = head ? 'bold 19px system-ui, sans-serif' : '18px system-ui, sans-serif';
    ctx.fillText(text, cx + 44, rowY);
    rowY += head ? 30 : 26;
  }
  for (const b of buttons(state)) drawButton(ctx, b);
  ctx.restore();
}

function drawOverCard(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 6, 18, 0.8)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = 290;
  const cw = 700;
  ctx.fillStyle = '#0d1b3e';
  roundRect(ctx, cx, 110, cw, 480, 20);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('THE NIGHT IS OVER', VIEW_W / 2, 190);
  ctx.fillStyle = INK;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(String(state.score), VIEW_W / 2, 268);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('points', VIEW_W / 2, 296);
  ctx.textAlign = 'left';
  const rows = [
    ['Words found', String(state.found.length)],
    ['Longest word', state.longestWord ? `${state.longestWord} (${state.longestWord.length} letters)` : '—'],
    ['Best word', state.bestWord || '—'],
    ['Constellations drawn', String(state.constellationCount)],
  ];
  let rowY = 350;
  for (const [label, value] of rows) {
    ctx.fillStyle = DIM;
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(label, cx + 90, rowY);
    ctx.fillStyle = INK;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, cx + cw - 90, rowY);
    ctx.textAlign = 'left';
    rowY += 38;
  }
  ctx.fillStyle = DIM;
  ctx.font = '17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('The stars are already being reborn for your next night.', VIEW_W / 2, 530);
  for (const b of buttons(state)) drawButton(ctx, b);
  ctx.restore();
}

/** Draw the whole game for `state` at time `now` (ms). */
export function draw(ctx, state, now) {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawBackground(ctx, now);
  drawHeader(ctx, state);
  drawConstellations(ctx, state, now);
  drawStars(ctx, state, now);
  drawPath(ctx, state);
  drawPopups(ctx, state, now);
  drawPanel(ctx, state, now);
  if (state.screen === 'title' || state.rulesOpen) drawRulesCard(ctx, state);
  if (state.screen === 'over') drawOverCard(ctx, state);
  ctx.restore();
}
