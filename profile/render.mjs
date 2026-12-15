import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT_DIR, 'README.md');

const FONT_400_PATH = path.join(
  ROOT_DIR,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-400-normal.woff2'
);
const FONT_700_PATH = path.join(
  ROOT_DIR,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-700-normal.woff2'
);

// 5x7 pixel font for header name (uppercase A-Z, 0-9, space, hyphen)
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['10010', '10010', '10010', '11111', '00010', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000']
};

// Simple line icon fallbacks when simple-icons doesn't include a brand
const LINE_ICONS = {
  linkedin:
    '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 11v5M8 8v.01M12 16v-5M16 16v-3a2 2 0 0 0-4 0"/></g>',
  globe:
    '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></g>',
  default:
    '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9l6 6M15 9l-6 6"/></g>'
};

function escXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function shortHash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(7, '0').slice(0, 7);
}

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function formatDateShort(iso) {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00Z');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

function buildSampleData(username) {
  const today = new Date();
  const weeks = [];
  const rand = seededRandom(42);
  let totalContributions = 0;

  // Build 52 full weeks ending this week
  const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 52 * 7 + 1);
  // Align start to Sunday
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());

  const cursor = new Date(start);
  let longestStart = null;
  let longestEnd = null;
  let curWeek = [];

  for (let i = 0; i < 52 * 7; i++) {
    const iso = cursor.toISOString().slice(0, 10);
    // Create a realistic-looking 14-day streak around week 34-36
    const inHighlightStreak = i >= 238 && i <= 251;
    let count = 0;
    if (inHighlightStreak) {
      count = 3 + Math.floor(rand() * 6);
      if (i === 238) longestStart = iso;
      if (i === 251) longestEnd = iso;
    } else {
      const r = rand();
      if (r > 0.45) count = 1 + Math.floor(rand() * 4);
      if (r > 0.85) count = 5 + Math.floor(rand() * 5);
    }

    totalContributions += count;
    const level =
      count === 0 ? 'NONE' : count <= 2 ? 'FIRST_QUARTILE' : count <= 4 ? 'SECOND_QUARTILE' : count <= 7 ? 'THIRD_QUARTILE' : 'FOURTH_QUARTILE';

    curWeek.push({ date: iso, contributionCount: count, contributionLevel: level });
    if (curWeek.length === 7) {
      weeks.push({ contributionDays: curWeek });
      curWeek = [];
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  if (curWeek.length) weeks.push({ contributionDays: curWeek });

  return {
    isSample: true,
    username,
    stats: {
      commits: 420,
      prs: 28,
      issues: 14,
      stars: 36,
      repos: 24,
      followers: 19
    },
    calendar: {
      totalContributions,
      weeks,
      streaks: {
        current: { count: 4, start: weeks[51].contributionDays[3].date, end: weeks[51].contributionDays[6].date },
        longest: { count: 14, start: longestStart, end: longestEnd }
      }
    },
    languages: [
      { name: 'TypeScript', size: 42000, color: '#3178c6' },
      { name: 'Java', size: 28000, color: '#b07219' },
      { name: 'JavaScript', size: 18000, color: '#f1e05a' },
      { name: 'Dart', size: 12000, color: '#00B4AB' },
      { name: 'C++', size: 8000, color: '#f34b7d' }
    ]
  };
}

/**
 * Extract 40x40 luminance grid from avatar.png cropped to the face.
 */
async function loadAvatarGrid(avatarCfg) {
  const imgPath = path.join(ROOT_DIR, avatarCfg.path);
  const meta = await sharp(imgPath).metadata();
  const crop = avatarCfg.crop || { left: 0.34, top: 0.19, width: 0.31, height: 0.31 };

  const extractOpts = {
    left: Math.round(meta.width * crop.left),
    top: Math.round(meta.height * crop.top),
    width: Math.round(meta.width * crop.width),
    height: Math.round(meta.height * crop.height)
  };

  const { data } = await sharp(imgPath)
    .extract(extractOpts)
    .resize(40, 40, { fit: 'cover' })
    .greyscale()
    .normalize()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Return 40x40 array of normalized brightness 0..1
  const grid = [];
  for (let y = 0; y < 40; y++) {
    const row = [];
    for (let x = 0; x < 40; x++) {
      row.push(data[y * 40 + x] / 255);
    }
    grid.push(row);
  }
  return grid;
}

/**
 * Get simple-icons path or fallback line icon SVG snippet.
 */
function getIconMarkup(iconKey, size, color) {
  const key = 'si' + iconKey.charAt(0).toUpperCase() + iconKey.slice(1);
  const icon = simpleIcons[key];
  if (icon) {
    return `<svg x="0" y="0" width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${icon.path}" fill="${color}"/></svg>`;
  }
  const fallback = LINE_ICONS[iconKey] || LINE_ICONS.default;
  return `<svg x="0" y="0" width="${size}" height="${size}" viewBox="0 0 24 24" color="${color}">${fallback}</svg>`;
}

/**
 * Subset JetBrains Mono (400 & 700) to only the characters used in this SVG.
 */
async function buildFontFaceCss(usedText, font400Buf, font700Buf) {
  const uniqueChars = [...new Set((usedText + ' 0123456789.-').split(''))].join('');
  const [sub400, sub700] = await Promise.all([
    subsetFont(font400Buf, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(font700Buf, uniqueChars, { targetFormat: 'woff2' })
  ]);
  return `
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  src: url(data:font/woff2;base64,${sub400.toString('base64')}) format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  src: url(data:font/woff2;base64,${sub700.toString('base64')}) format('woff2');
}`;
}

/**
 * Wrap SVG content with standard outer frame, embedded subset font, and reduced-motion rules.
 */
async function wrapSvg({ width, height, title, palette, extraCss, body, usedText, font400Buf, font700Buf }) {
  const fontCss = await buildFontFaceCss(usedText, font400Buf, font700Buf);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escXml(title)}">
  <title>${escXml(title)}</title>
  <style>
    ${fontCss}
    svg {
      font-family: 'JetBrains Mono', monospace;
    }
    .card-bg { fill: ${palette.card}; stroke: ${palette.border}; stroke-width: 1.5; }
    .text-main { fill: ${palette.text}; }
    .text-muted { fill: ${palette.secondaryText}; }
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      * {
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
  <rect class="card-bg" x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="12" />
  ${body}
</svg>
`;
}

function sampleBadge(palette, x, y) {
  return `<g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="84" height="20" rx="4" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <text x="42" y="13.5" text-anchor="middle" font-size="10" font-weight="700" class="text-muted">Sample data</text>
  </g>`;
}

// ---------------------------------------------------------------------------
// 1. HEADER CARD (1280 x 420)
// ---------------------------------------------------------------------------
async function renderHeader(config, avatarGrid, mode, palette, font400Buf, font700Buf) {
  const width = 1280;
  const height = 420;
  const isDark = mode === 'dark';

  // 7 shades for avatar: level 0 (empty) + 6 face shades
  const lightAvatarRamp = ['#F1E2DD', '#F9DAD5', '#F7C6BF', '#F08A80', '#E1141A', '#B80E14', '#8A080D'];
  const darkAvatarRamp = ['#24100F', '#3E0B0E', '#5A0D12', '#821015', '#B01218', '#E1141A', '#FF5A5E'];
  const ramp = isDark ? darkAvatarRamp : lightAvatarRamp;

  // Avatar 40x40 grid at x=48, y=50, pitch=8, size=6.6
  let avatarSvg = '<g transform="translate(48, 50)">';
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const lum = avatarGrid[y][x];
      // Soft elliptical mask so outer corners become empty background squares
      const dx = (x - 19.5) / 20;
      const dy = (y - 19.5) / 20;
      const dist = Math.sqrt(dx * dx + dy * dy);
      let shadeIdx = 0;
      if (dist < 0.98) {
        // Flip shades between light and dark mode so dark features stay dark in light mode,
        // and bright features stay bright in dark mode.
        const val = isDark ? lum : 1 - lum;
        // Boost contrast slightly around midtones
        const boosted = Math.max(0, Math.min(1, (val - 0.12) / 0.78));
        shadeIdx = Math.min(6, Math.max(0, Math.round(boosted * 6)));
      }
      const delay = ((x + y) * 0.018).toFixed(3);
      avatarSvg += `<rect class="sq-pop" x="${(x * 8).toFixed(1)}" y="${(y * 8).toFixed(1)}" width="6.6" height="6.6" rx="1.4" fill="${ramp[shadeIdx]}" style="animation-delay:${delay}s"/>`;
    }
  }
  avatarSvg += '</g>';

  // Name 5x7 pixel font grid on the right
  const name = (config.headerName || 'USER').toUpperCase().slice(0, 8);
  const nameCols = name.length * 6 - 1;
  const gridCols = Math.max(nameCols + 2, 49);
  const gridRows = 11;
  const colOffset = Math.floor((gridCols - nameCols) / 2);
  const rowOffset = 2;

  // Build set of active name pixels
  const activePixels = new Set();
  for (let c = 0; c < name.length; c++) {
    const glyph = PIXEL_FONT[name[c]] || PIXEL_FONT[' '];
    for (let r = 0; r < 7; r++) {
      for (let k = 0; k < 5; k++) {
        if (glyph[r][k] === '1') {
          activePixels.add(`${colOffset + c * 6 + k},${rowOffset + r}`);
        }
      }
    }
  }

  const rand = seededRandom(1337);
  const pitch = 16;
  const sqSize = 12.5;
  const gridX = 416;
  const gridY = 66;

  let nameGridSvg = `<g transform="translate(${gridX}, ${gridY})">`;
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const isName = activePixels.has(`${c},${r}`);
      const bgLevel = rand() > 0.65 ? (rand() > 0.7 ? 2 : 1) : 0;
      const x = c * pitch;
      const y = r * pitch;
      if (isName) {
        const delay = (c * 0.032 + r * 0.015).toFixed(3);
        // Base background square + lit name square popping left-to-right
        nameGridSvg += `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${palette.squares[bgLevel]}"/>`;
        nameGridSvg += `<rect class="name-lit" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${palette.squares[4]}" style="animation-delay:${delay}s"/>`;
        // Soft light sweep highlight
        const sweepDelay = (c * 0.025).toFixed(3);
        nameGridSvg += `<rect class="name-sweep" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="#FFFFFF" style="animation-delay:${sweepDelay}s"/>`;
      } else {
        nameGridSvg += `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${palette.squares[bgLevel]}"/>`;
      }
    }
  }
  nameGridSvg += '</g>';

  const infoSvg = `
    <g transform="translate(${gridX}, 288)">
      <text x="0" y="0" font-size="22" font-weight="700" class="text-main">${escXml(config.role)}</text>
      <g transform="translate(0, 34)">
        <rect x="0" y="-12" width="12" height="12" rx="2.5" fill="${palette.squares[3]}"/>
        <rect x="3.5" y="-8.5" width="5" height="5" rx="1" fill="${palette.card}"/>
        <text x="22" y="-1" font-size="16" font-weight="400" class="text-muted">${escXml(config.location)}  ·  @${escXml(config.username)}</text>
      </g>
    </g>
  `;

  const extraCss = `
    .sq-pop {
      animation: sqPop 12s ease-out infinite both;
    }
    .name-lit {
      animation: nameLit 12s ease-out infinite both;
    }
    .name-sweep {
      opacity: 0;
      animation: nameSweep 12s ease-in-out infinite both;
    }
    @keyframes sqPop {
      0%, 68% { opacity: 1; }
      72% { opacity: 0.12; }
      78%, 100% { opacity: 1; }
    }
    @keyframes nameLit {
      0%, 66% { opacity: 1; }
      71% { opacity: 0; }
      77%, 100% { opacity: 1; }
    }
    @keyframes nameSweep {
      0%, 78% { opacity: 0; }
      84% { opacity: 0.45; }
      90%, 100% { opacity: 0; }
    }
  `;

  const usedText = `${config.headerName}${config.role}${config.location}@${config.username}·`;
  return wrapSvg({
    width,
    height,
    title: `${config.headerName} — ${config.role}`,
    palette,
    extraCss,
    body: avatarSvg + nameGridSvg + infoSvg,
    usedText,
    font400Buf,
    font700Buf
  });
}

// ---------------------------------------------------------------------------
// 2. ABOUT CARD (1280 x 260) — git log --graph
// ---------------------------------------------------------------------------
async function renderAbout(config, palette, font400Buf, font700Buf) {
  const width = 1280;
  const height = 260;
  const commits = config.about.slice(0, 4);
  const startY = 74;
  const rowH = 44;
  const lineX = 52;
  const lineEndY = startY + (commits.length - 1) * rowH;
  const lineLen = lineEndY - startY;

  let usedText = 'git log --graph --oneline(HEAD -> main)';
  let rowsSvg = '';

  commits.forEach((item, idx) => {
    const y = startY + idx * rowH;
    const hash = shortHash(item.message + item.date);
    const delay = (idx * 0.25).toFixed(2);
    const isHead = idx === 0;
    const headTag = isHead ? ' (HEAD -> main)' : '';
    usedText += hash + item.message + item.date + headTag;

    rowsSvg += `
      <g class="commit-row" style="animation-delay:${delay}s">
        <rect x="${lineX - 6}" y="${y - 6}" width="12" height="12" rx="3" fill="${palette.squares[isHead ? 4 : 3]}" stroke="${palette.card}" stroke-width="2"/>
        <text x="80" y="${y + 4}" font-size="14" font-weight="700" fill="${palette.squares[3]}">${hash}</text>
        ${
          isHead
            ? `<text x="152" y="${y + 4}" font-size="14" font-weight="700" fill="${palette.squares[4]}">(HEAD -&gt; main)</text>`
            : ''
        }
        <text x="${isHead ? 286 : 152}" y="${y + 4}" font-size="15" font-weight="400" class="text-main">${escXml(item.message)}</text>
        <text x="1236" y="${y + 4}" text-anchor="end" font-size="13" font-weight="400" class="text-muted">${escXml(item.date)}</text>
      </g>
    `;
  });

  const body = `
    <text x="44" y="38" font-size="14" font-weight="700" class="text-muted">$ git log --graph --oneline</text>
    <line class="branch-line" x1="${lineX}" y1="${startY}" x2="${lineX}" y2="${lineEndY}" stroke="${palette.squares[2]}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${lineLen}" />
    ${rowsSvg}
  `;

  const extraCss = `
    .branch-line {
      animation: drawLine 12s ease-out infinite both;
    }
    .commit-row {
      animation: commitPop 12s ease-out infinite both;
    }
    @keyframes drawLine {
      0%, 68% { stroke-dashoffset: 0; opacity: 1; }
      72% { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
      82%, 100% { stroke-dashoffset: 0; opacity: 1; }
    }
    @keyframes commitPop {
      0%, 68% { opacity: 1; transform: translateX(0); }
      72% { opacity: 0; transform: translateX(-8px); }
      78%, 100% { opacity: 1; transform: translateX(0); }
    }
  `;

  return wrapSvg({
    width,
    height,
    title: 'About — git log --graph',
    palette,
    extraCss,
    body,
    usedText,
    font400Buf,
    font700Buf
  });
}

// ---------------------------------------------------------------------------
// 3. STACK CARD (1280 x 280) — 8 square tiles per row
// ---------------------------------------------------------------------------
async function renderStack(config, palette, font400Buf, font700Buf) {
  const width = 1280;
  const tools = config.stack.slice(0, 16);
  const cols = 8;
  const tileW = 136;
  const tileH = 92;
  const gapX = 15;
  const gapY = 14;
  const startX = 44;
  const startY = 60;
  const rows = Math.ceil(tools.length / cols);
  const height = startY + rows * tileH + (rows - 1) * gapY + 26;

  let usedText = 'TECH STACK';
  let tilesSvg = '';

  tools.forEach((tool, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = startX + c * (tileW + gapX);
    const y = startY + r * (tileH + gapY);
    const delay = (idx * 0.08).toFixed(2);
    const iconMarkup = getIconMarkup(tool.icon, 28, palette.squares[3]);
    usedText += tool.name;

    tilesSvg += `
      <g transform="translate(${x + tileW / 2}, ${y + tileH / 2})">
        <g class="stack-tile" style="animation-delay:${delay}s">
          <rect x="${-tileW / 2}" y="${-tileH / 2}" width="${tileW}" height="${tileH}" rx="8" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
          <g transform="translate(-14, -26)">${iconMarkup}</g>
          <text x="0" y="24" text-anchor="middle" font-size="13" font-weight="700" class="text-main">${escXml(tool.name)}</text>
        </g>
      </g>
    `;
  });

  const body = `
    <text x="44" y="38" font-size="14" font-weight="700" class="text-muted">TECH STACK</text>
    ${tilesSvg}
  `;

  const extraCss = `
    .stack-tile {
      animation: tileFlip 12s ease-out infinite both;
    }
    @keyframes tileFlip {
      0%, 68% { opacity: 1; transform: scaleX(1); }
      72% { opacity: 0; transform: scaleX(0.05); }
      78%, 100% { opacity: 1; transform: scaleX(1); }
    }
  `;

  return wrapSvg({
    width,
    height,
    title: 'Tech Stack',
    palette,
    extraCss,
    body,
    usedText,
    font400Buf,
    font700Buf
  });
}

// ---------------------------------------------------------------------------
// 4. STATS CARD (630 x 310, half width) — stacked block towers (log scale)
// ---------------------------------------------------------------------------
async function renderStats(data, palette, font400Buf, font700Buf) {
  const width = 630;
  const height = 310;
  const metrics = [
    { label: 'Commits', value: data.stats.commits },
    { label: 'PRs', value: data.stats.prs },
    { label: 'Issues', value: data.stats.issues },
    { label: 'Stars', value: data.stats.stars },
    { label: 'Repos', value: data.stats.repos }
  ];

  const maxBlocks = 10;
  const maxRef = Math.max(100, ...metrics.map((m) => m.value + 1));
  const baseY = 248;
  const blockW = 68;
  const blockH = 14;
  const blockGap = 4;
  const colGap = 38;
  const startX = 68;

  let usedText = 'GITHUB STATS' + (data.isSample ? 'Sample data' : '');
  let towersSvg = '';

  metrics.forEach((m, colIdx) => {
    const x = startX + colIdx * (blockW + colGap);
    const count =
      m.value <= 0
        ? 0
        : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(m.value + 1) / Math.log10(maxRef)) * maxBlocks)));
    usedText += m.label + String(m.value);

    // Draw background empty slots (subtle) + active stacked blocks
    for (let b = 0; b < maxBlocks; b++) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      if (b < count) {
        const shade = Math.min(4, 1 + Math.floor((b / maxBlocks) * 3.5));
        const delay = (colIdx * 0.12 + b * 0.05).toFixed(2);
        towersSvg += `<rect class="block-drop" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3" fill="${palette.squares[shade]}" style="animation-delay:${delay}s"/>`;
      } else {
        towersSvg += `<rect x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3" fill="${palette.squares[0]}" opacity="0.45"/>`;
      }
    }

    const topY = baseY - Math.max(1, count) * (blockH + blockGap) - 10;
    const numDelay = (colIdx * 0.12 + count * 0.05).toFixed(2);
    towersSvg += `<text class="block-drop text-main" x="${x + blockW / 2}" y="${topY}" text-anchor="middle" font-size="15" font-weight="700" style="animation-delay:${numDelay}s">${m.value}</text>`;
    towersSvg += `<text x="${x + blockW / 2}" y="${baseY + 24}" text-anchor="middle" font-size="13" font-weight="400" class="text-muted">${m.label}</text>`;
  });

  const body = `
    <text x="32" y="38" font-size="14" font-weight="700" class="text-muted">GITHUB STATS</text>
    ${data.isSample ? sampleBadge(palette, width - 116, 22) : ''}
    ${towersSvg}
  `;

  const extraCss = `
    .block-drop {
      animation: blockDrop 12s ease-out infinite both;
    }
    @keyframes blockDrop {
      0%, 68% { opacity: 1; transform: translateY(0); }
      72% { opacity: 0; transform: translateY(-16px); }
      78%, 100% { opacity: 1; transform: translateY(0); }
    }
  `;

  return wrapSvg({
    width,
    height,
    title: 'GitHub Stats',
    palette,
    extraCss,
    body,
    usedText,
    font400Buf,
    font700Buf
  });
}

// ---------------------------------------------------------------------------
// 5. LANGUAGES CARD (630 x 310, half width) — 10x10 1% square grid
// ---------------------------------------------------------------------------
async function renderLanguages(data, palette, font400Buf, font700Buf) {
  const width = 630;
  const height = 310;
  const totalSize = data.languages.reduce((s, l) => s + l.size, 0) || 1;
  const top = data.languages.slice(0, 4).map((l) => ({
    name: l.name,
    pct: Math.round((l.size / totalSize) * 100)
  }));
  const usedPct = top.reduce((s, l) => s + l.pct, 0);
  const otherPct = Math.max(0, 100 - usedPct);
  if (otherPct > 0) top.push({ name: 'Other', pct: otherPct });

  // Ensure sum is exactly 100
  const sum = top.reduce((s, l) => s + l.pct, 0);
  if (sum !== 100 && top.length > 0) {
    top[0].pct += 100 - sum;
  }

  // Assign shades from palette (4, 3, 2, 1, 0)
  const shadeOrder = [4, 3, 2, 1, 0];
  const cells = [];
  top.forEach((lang, idx) => {
    const color = palette.squares[shadeOrder[idx] ?? 0];
    for (let i = 0; i < lang.pct; i++) {
      cells.push({ color, name: lang.name });
    }
  });

  let usedText = 'TOP LANGUAGES' + (data.isSample ? 'Sample data' : '');
  let gridSvg = '<g transform="translate(34, 66)">';
  const pitch = 21;
  const size = 17;

  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const cell = cells[i] || { color: palette.squares[0] };
    const delay = (i * 0.015).toFixed(3);
    gridSvg += `<rect class="lang-sq" x="${c * pitch}" y="${r * pitch}" width="${size}" height="${size}" rx="3" fill="${cell.color}" style="animation-delay:${delay}s"/>`;
  }
  gridSvg += '</g>';

  let legendSvg = '<g transform="translate(278, 86)">';
  top.forEach((lang, idx) => {
    const y = idx * 38;
    const color = palette.squares[shadeOrder[idx] ?? 0];
    usedText += `${lang.name}${lang.pct}%`;
    legendSvg += `
      <rect x="0" y="${y - 12}" width="14" height="14" rx="3" fill="${color}" stroke="${palette.border}" stroke-width="0.8"/>
      <text x="24" y="${y}" font-size="14" font-weight="700" class="text-main">${escXml(lang.name)}</text>
      <text x="310" y="${y}" text-anchor="end" font-size="14" font-weight="400" class="text-muted">${lang.pct}%</text>
    `;
  });
  legendSvg += '</g>';

  const body = `
    <text x="32" y="38" font-size="14" font-weight="700" class="text-muted">TOP LANGUAGES</text>
    ${data.isSample ? sampleBadge(palette, width - 116, 22) : ''}
    ${gridSvg}
    ${legendSvg}
  `;

  const extraCss = `
    .lang-sq {
      animation: langPop 12s ease-out infinite both;
    }
    @keyframes langPop {
      0%, 68% { opacity: 1; transform: scale(1); }
      72% { opacity: 0.1; transform: scale(0.75); }
      78%, 100% { opacity: 1; transform: scale(1); }
    }
  `;

  return wrapSvg({
    width,
    height,
    title: 'Top Languages',
    palette,
    extraCss,
    body,
    usedText,
    font400Buf,
    font700Buf
  });
}

// ---------------------------------------------------------------------------
// 6. STREAK CARD (1280 x 290) — full year graph + longest streak highlight
// ---------------------------------------------------------------------------
async function renderStreak(data, palette, font400Buf, font700Buf) {
  const width = 1280;
  const height = 290;
  const weeks = data.calendar.weeks.slice(-53);
  const streaks = data.calendar.streaks;
  const longestStart = streaks.longest.start;
  const longestEnd = streaks.longest.end;

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4
  };

  const graphX = 44;
  const graphY = 78;
  const pitch = 16;
  const sq = 12.5;

  let graphSvg = `<g transform="translate(${graphX}, ${graphY})">`;
  let streakIdx = 0;

  weeks.forEach((week, wIdx) => {
    week.contributionDays.forEach((day, dIdx) => {
      const level = levelMap[day.contributionLevel] ?? 0;
      const inLongest =
        longestStart && longestEnd && day.date >= longestStart && day.date <= longestEnd && day.contributionCount > 0;
      const x = wIdx * pitch;
      const y = dIdx * pitch;
      const baseDelay = (wIdx * 0.018).toFixed(3);

      graphSvg += `<rect class="cal-sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${palette.squares[level]}" style="animation-delay:${baseDelay}s"/>`;
      if (inLongest) {
        const sDelay = (streakIdx * 0.045).toFixed(3);
        streakIdx += 1;
        graphSvg += `<rect class="streak-sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${palette.squares[4]}" stroke="${palette.text}" stroke-width="1" style="animation-delay:${sDelay}s"/>`;
      }
    });
  });
  graphSvg += '</g>';

  const totalStr = String(data.calendar.totalContributions);
  const curStr = `${streaks.current.count} days`;
  const curDates = `${formatDateShort(streaks.current.start)} – ${formatDateShort(streaks.current.end)}`;
  const longStr = `${streaks.longest.count} days`;
  const longDates = `${formatDateShort(streaks.longest.start)} – ${formatDateShort(streaks.longest.end)}`;

  const usedText = `CONTRIBUTION STREAKSample dataTotal Contributions${totalStr}Current Streak${curStr}${curDates}Longest Streak${longStr}${longDates}`;

  const panelX = 930;
  const statsSvg = `
    <g transform="translate(${panelX}, 74)">
      <rect x="0" y="0" width="306" height="56" rx="8" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <text x="16" y="23" font-size="12" font-weight="400" class="text-muted">Total Contributions</text>
      <text x="16" y="44" font-size="18" font-weight="700" class="text-main">${totalStr}</text>

      <rect x="0" y="68" width="306" height="56" rx="8" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <text x="16" y="91" font-size="12" font-weight="400" class="text-muted">Current Streak</text>
      <text x="16" y="112" font-size="18" font-weight="700" class="text-main">${curStr}</text>
      <text x="290" y="112" text-anchor="end" font-size="11" font-weight="400" class="text-muted">${escXml(curDates)}</text>

      <rect x="0" y="136" width="306" height="56" rx="8" fill="${palette.squares[0]}" stroke="${palette.squares[3]}" stroke-width="1.2"/>
      <text x="16" y="159" font-size="12" font-weight="400" class="text-muted">Longest Streak</text>
      <text x="16" y="180" font-size="18" font-weight="700" fill="${palette.squares[4]}">${longStr}</text>
      <text x="290" y="180" text-anchor="end" font-size="11" font-weight="400" class="text-muted">${escXml(longDates)}</text>
    </g>
  `;

  const body = `
    <text x="44" y="38" font-size="14" font-weight="700" class="text-muted">CONTRIBUTION STREAK</text>
    ${data.isSample ? sampleBadge(palette, width - 128, 22) : ''}
    ${graphSvg}
    ${statsSvg}
  `;

  const extraCss = `
    .cal-sq {
      animation: calPop 13s ease-out infinite both;
    }
    .streak-sq {
      animation: streakPop 13s ease-out infinite both;
    }
    @keyframes calPop {
      0%, 66% { opacity: 1; }
      71% { opacity: 0.15; }
      77%, 100% { opacity: 1; }
    }
    @keyframes streakPop {
      0%, 66% { opacity: 1; }
      71%, 76% { opacity: 0; }
      82%, 100% { opacity: 1; }
    }
  `;

  return wrapSvg({
    width,
    height,
    title: 'Contribution Streak',
    palette,
    extraCss,
    body,
    usedText,
    font400Buf,
    font700Buf
  });
}

// ---------------------------------------------------------------------------
// 7. PROJECTS HEADING (1280 x 64) & PROJECT CARDS (630 x 195)
// ---------------------------------------------------------------------------
async function renderProjectsHeader(palette, font400Buf, font700Buf) {
  const width = 1280;
  const height = 64;
  const usedText = 'FEATURED PROJECTS';
  let squares = '';
  for (let i = 0; i < 6; i++) {
    const delay = (i * 0.1).toFixed(2);
    squares += `<rect class="hdr-sq" x="${1140 + i * 16}" y="25" width="12" height="12" rx="2.5" fill="${palette.squares[Math.min(4, i % 5)]}" style="animation-delay:${delay}s"/>`;
  }
  const body = `
    <text x="44" y="37" font-size="14" font-weight="700" class="text-muted">FEATURED PROJECTS</text>
    ${squares}
  `;
  const extraCss = `
    .hdr-sq { animation: hdrPop 11s ease-out infinite both; }
    @keyframes hdrPop {
      0%, 70% { opacity: 1; }
      75% { opacity: 0.15; }
      81%, 100% { opacity: 1; }
    }
  `;
  return wrapSvg({
    width,
    height,
    title: 'Featured Projects',
    palette,
    extraCss,
    body,
    usedText,
    font400Buf,
    font700Buf
  });
}

function wrapText(text, maxChars) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxChars) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 2);
}

async function renderProjectCard(project, idx, palette, font400Buf, font700Buf) {
  const width = 630;
  const height = 195;
  const descLines = wrapText(project.description, 56);
  const tags = (project.tags || []).slice(0, 3);
  let usedText = project.name + project.description + project.language + tags.join('');

  let accentBar = '';
  for (let i = 0; i < 5; i++) {
    const delay = (idx * 0.15 + i * 0.06).toFixed(2);
    accentBar += `<rect class="proj-sq" x="${width - 36 - i * 14}" y="24" width="10" height="10" rx="2" fill="${palette.squares[4 - (i % 4)]}" style="animation-delay:${delay}s"/>`;
  }

  let tagsSvg = '';
  let tagX = 28;
  for (const tag of tags) {
    const tagW = tag.length * 8 + 20;
    tagsSvg += `
      <rect x="${tagX}" y="142" width="${tagW}" height="24" rx="5" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <text x="${tagX + tagW / 2}" y="158" text-anchor="middle" font-size="11" font-weight="700" class="text-muted">${escXml(tag)}</text>
    `;
    tagX += tagW + 8;
  }

  const body = `
    ${accentBar}
    <text x="28" y="38" font-size="18" font-weight="700" class="text-main">${escXml(project.name)}</text>
    <text x="28" y="72" font-size="13.5" font-weight="400" class="text-muted">${escXml(descLines[0] || '')}</text>
    ${descLines[1] ? `<text x="28" y="94" font-size="13.5" font-weight="400" class="text-muted">${escXml(descLines[1])}</text>` : ''}
    ${tagsSvg}
    <g transform="translate(${width - 28}, 158)">
      <rect x="-12" y="-10" width="10" height="10" rx="2.5" fill="${palette.squares[3]}"/>
      <text x="-18" y="0" text-anchor="end" font-size="12" font-weight="700" class="text-main">${escXml(project.language)}</text>
    </g>
  `;

  const extraCss = `
    .proj-sq { animation: projPop 12s ease-out infinite both; }
    @keyframes projPop {
      0%, 70% { opacity: 1; }
      75% { opacity: 0.15; }
      82%, 100% { opacity: 1; }
    }
  `;

  return wrapSvg({
    width,
    height,
    title: `${project.name} — ${project.description}`,
    palette,
    extraCss,
    body,
    usedText,
    font400Buf,
    font700Buf
  });
}

// ---------------------------------------------------------------------------
// 8. LINK BUTTON CARDS (305 x 76)
// ---------------------------------------------------------------------------
async function renderLinkCard(link, idx, palette, font400Buf, font700Buf) {
  const width = 305;
  const height = 76;
  const iconMarkup = getIconMarkup(link.icon, 24, palette.squares[3]);
  const usedText = link.label;
  const delay = (idx * 0.12).toFixed(2);

  const body = `
    <g transform="translate(24, 26)">${iconMarkup}</g>
    <text x="64" y="44" font-size="16" font-weight="700" class="text-main">${escXml(link.label)}</text>
    <rect class="link-sq" x="${width - 34}" y="32" width="12" height="12" rx="2.5" fill="${palette.squares[3]}" style="animation-delay:${delay}s"/>
  `;

  const extraCss = `
    .link-sq { animation: linkPulse 10s ease-out infinite both; }
    @keyframes linkPulse {
      0%, 70% { opacity: 1; transform: scale(1); }
      76% { opacity: 0.2; transform: scale(0.7); }
      82%, 100% { opacity: 1; transform: scale(1); }
    }
  `;

  return wrapSvg({
    width,
    height,
    title: link.label,
    palette,
    extraCss,
    body,
    usedText,
    font400Buf,
    font700Buf
  });
}

// ---------------------------------------------------------------------------
// 9. FOOTER CARD (1280 x 110)
// ---------------------------------------------------------------------------
async function renderFooter(palette, font400Buf, font700Buf) {
  const width = 1280;
  const height = 110;
  const usedText = '$ git push origin mainEverything up-to-date';
  const totalSquares = 36;
  let barSvg = '<g transform="translate(320, 48)">';
  for (let i = 0; i < totalSquares; i++) {
    const delay = (i * 0.045).toFixed(3);
    const shade = i < 12 ? 2 : i < 26 ? 3 : 4;
    barSvg += `<rect x="${i * 18}" y="0" width="14" height="14" rx="3" fill="${palette.squares[0]}"/>`;
    barSvg += `<rect class="push-sq" x="${i * 18}" y="0" width="14" height="14" rx="3" fill="${palette.squares[shade]}" style="animation-delay:${delay}s"/>`;
  }
  barSvg += '</g>';

  const body = `
    <text x="44" y="60" font-size="15" font-weight="700" class="text-main">$ git push origin main</text>
    ${barSvg}
    <text class="push-done" x="1236" y="60" text-anchor="end" font-size="15" font-weight="700" fill="${palette.squares[4]}">Everything up-to-date</text>
  `;

  const extraCss = `
    .push-sq { animation: pushFill 11s ease-out infinite both; }
    .push-done { animation: pushDone 11s ease-out infinite both; }
    @keyframes pushFill {
      0%, 66% { opacity: 1; }
      71% { opacity: 0; }
      77%, 100% { opacity: 1; }
    }
    @keyframes pushDone {
      0%, 66% { opacity: 1; }
      71%, 86% { opacity: 0; }
      92%, 100% { opacity: 1; }
    }
  `;

  return wrapSvg({
    width,
    height,
    title: 'git push origin main — Everything up-to-date',
    palette,
    extraCss,
    body,
    usedText,
    font400Buf,
    font700Buf
  });
}

// ---------------------------------------------------------------------------
// README GENERATOR
// ---------------------------------------------------------------------------
function pictureTag(name, widthAttr, alt) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg" /><img src="./profile/cards/${name}-light.svg" width="${widthAttr}" alt="${escXml(alt)}" /></picture>`;
}

function buildReadme(config) {
  const projectLinks = config.projects
    .slice(0, 4)
    .map((p, i) => `<a href="${escXml(p.url)}">${pictureTag(`project-${i + 1}`, '49%', `${p.name} — ${p.description}`)}</a>`);

  const linkButtons = config.links
    .slice(0, 4)
    .map((l, i) => `<a href="${escXml(l.url)}">${pictureTag(`link-${i + 1}`, '23%', l.label)}</a>`);

  return `<div align="center">

${pictureTag('header', '100%', `${config.headerName} — ${config.role}`)}

${pictureTag('about', '100%', 'About me as git log graph')}

${pictureTag('stack', '100%', 'Technology stack')}

${pictureTag('stats', '49%', 'GitHub statistics')}
${pictureTag('languages', '49%', 'Top programming languages')}

${pictureTag('streak', '100%', 'Contribution calendar and streak')}

${pictureTag('projects-header', '100%', 'Featured projects')}

${projectLinks[0]}
${projectLinks[1]}
${projectLinks[2]}
${projectLinks[3]}

<br/>

${linkButtons.join('\n')}

<br/>

${pictureTag('footer', '100%', 'git push origin main — Everything up-to-date')}

</div>
`;
}

// ---------------------------------------------------------------------------
// MAIN
// ---------------------------------------------------------------------------
async function main() {
  const config = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
  let data;
  if (existsSync(DATA_PATH)) {
    data = JSON.parse(await readFile(DATA_PATH, 'utf8'));
  } else {
    data = buildSampleData(config.username);
  }

  const [avatarGrid, font400Buf, font700Buf] = await Promise.all([
    loadAvatarGrid(config.avatar),
    readFile(FONT_400_PATH),
    readFile(FONT_700_PATH)
  ]);

  await mkdir(CARDS_DIR, { recursive: true });

  const jobs = [];
  for (const mode of ['light', 'dark']) {
    const palette = config.theme[mode];

    jobs.push(['header', mode, renderHeader(config, avatarGrid, mode, palette, font400Buf, font700Buf)]);
    jobs.push(['about', mode, renderAbout(config, palette, font400Buf, font700Buf)]);
    jobs.push(['stack', mode, renderStack(config, palette, font400Buf, font700Buf)]);
    jobs.push(['stats', mode, renderStats(data, palette, font400Buf, font700Buf)]);
    jobs.push(['languages', mode, renderLanguages(data, palette, font400Buf, font700Buf)]);
    jobs.push(['streak', mode, renderStreak(data, palette, font400Buf, font700Buf)]);
    jobs.push(['projects-header', mode, renderProjectsHeader(palette, font400Buf, font700Buf)]);

    config.projects.slice(0, 4).forEach((proj, i) => {
      jobs.push([`project-${i + 1}`, mode, renderProjectCard(proj, i, palette, font400Buf, font700Buf)]);
    });

    config.links.slice(0, 4).forEach((link, i) => {
      jobs.push([`link-${i + 1}`, mode, renderLinkCard(link, i, palette, font400Buf, font700Buf)]);
    });

    jobs.push(['footer', mode, renderFooter(palette, font400Buf, font700Buf)]);
  }

  const resolved = await Promise.all(jobs.map(async ([name, mode, p]) => [name, mode, await p]));
  await Promise.all(
    resolved.map(([name, mode, svg]) =>
      writeFile(path.join(CARDS_DIR, `${name}-${mode}.svg`), svg, 'utf8')
    )
  );

  await writeFile(README_PATH, buildReadme(config), 'utf8');
  console.log(`Rendered ${resolved.length} SVG cards to profile/cards/ and updated README.md (sample=${Boolean(data.isSample)}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
