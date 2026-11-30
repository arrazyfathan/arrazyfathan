#!/usr/bin/env node
/**
 * Generate 1708x420 Cutting Mat GitHub Profile Banners (light & dark GitHub-ready).
 * Zero npm dependencies — uses local Google Chrome / Chromium in headless mode.
 *
 * Usage:
 *   node scripts/generate-banner.mjs                                  # Classic Green (both light & dark PNG)
 *   node scripts/generate-banner.mjs --rotation                       # Generate 6-color daily rotation WebP set in media/banners/
 *   node scripts/generate-banner.mjs --mat=blue                       # Cobalt Blue (both light & dark)
 *   node scripts/generate-banner.mjs --light-mat=sand --dark-mat=green # Mix & match light/dark mats
 *   node scripts/generate-banner.mjs --preview-all --preview-dir=/tmp/previews
 *
 * Supported mat colors:
 *   green (default) | sand | black | blue | orange | espresso | maroon | gray | pink
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const ASSETS_DIR = join(__dirname, 'assets');

const BANNER_W = 1708;
const BANNER_H = 420;

const PALETTES = {
  green: {
    name: 'Classic Green',
    tagline: 'Signature OLFA emerald mat',
    swatch: '#095848',
    bgLight: '#0A5E4D',
    bgDark: '#07483B',
    ink: '#F2FFF9',
    ink2: '#CBEFE3',
    muted: '#A6DFCE',
    gridMinor: 'rgba(98, 255, 214, 0.125)',
    gridMajor: 'rgba(98, 255, 214, 0.34)',
    ruler: 'rgba(132, 255, 223, 0.72)',
    clearanceLight: 'rgba(8, 78, 63, 0.34)',
    clearanceDark: 'rgba(5, 56, 45, 0.40)',
    accent: '#5EFFD4',
    avatarRing: 'rgba(132, 255, 223, 0.44)',
    shadowDark: 'rgba(0, 14, 10, 0.64)',
    shadowLight: 'rgba(140, 255, 226, 0.22)',
    borderLight: 'rgba(5, 48, 39, 0.26)',
    borderDark: 'rgba(112, 255, 220, 0.28)',
    innerBevel: 'rgba(168, 255, 232, 0.24)',
    textShadow: '0 3px 12px rgba(0, 12, 8, 0.20)',
  },
  sand: {
    name: 'Kraft Sand',
    tagline: 'Architectural vellum drafting board',
    swatch: '#D8CCB6',
    bgLight: '#DDD2BD',
    bgDark: '#CFC2AA',
    ink: '#1D1710',
    ink2: '#2F261C',
    muted: '#4C3F30',
    gridMinor: 'rgba(28, 22, 14, 0.10)',
    gridMajor: 'rgba(28, 22, 14, 0.27)',
    ruler: 'rgba(28, 22, 14, 0.64)',
    clearanceLight: 'rgba(221, 210, 189, 0.42)',
    clearanceDark: 'rgba(207, 194, 170, 0.42)',
    accent: '#084CB3',
    avatarRing: 'rgba(29, 23, 16, 0.30)',
    shadowDark: 'rgba(62, 46, 24, 0.28)',
    shadowLight: 'rgba(255, 252, 244, 0.42)',
    borderLight: 'rgba(42, 32, 18, 0.18)',
    borderDark: 'rgba(255, 248, 235, 0.26)',
    innerBevel: 'rgba(255, 252, 244, 0.50)',
    textShadow: '0 1px 0 rgba(255, 252, 244, 0.45)',
  },
  black: {
    name: 'Obsidian Black',
    tagline: 'Stealth matte drafting surface',
    swatch: '#121315',
    bgLight: '#16181B',
    bgDark: '#121417',
    ink: '#F5F5F2',
    ink2: '#D4D4CE',
    muted: '#A6A6A0',
    gridMinor: 'rgba(255, 255, 255, 0.08)',
    gridMajor: 'rgba(255, 255, 255, 0.22)',
    ruler: 'rgba(255, 255, 255, 0.56)',
    clearanceLight: 'rgba(18, 20, 23, 0.42)',
    clearanceDark: 'rgba(14, 15, 17, 0.46)',
    accent: '#5CC2FF',
    avatarRing: 'rgba(255, 255, 255, 0.28)',
    shadowDark: 'rgba(0, 0, 0, 0.78)',
    shadowLight: 'rgba(255, 255, 255, 0.16)',
    borderLight: 'rgba(18, 20, 23, 0.22)',
    borderDark: 'rgba(255, 255, 255, 0.18)',
    innerBevel: 'rgba(255, 255, 255, 0.14)',
    textShadow: '0 3px 12px rgba(0, 0, 0, 0.35)',
  },
  blue: {
    name: 'Cobalt Blue',
    tagline: 'Engineering blueprint mat',
    swatch: '#002F9E',
    bgLight: '#0435AB',
    bgDark: '#00288A',
    ink: '#F5F9FF',
    ink2: '#D6E6FF',
    muted: '#B2CCFC',
    gridMinor: 'rgba(215, 232, 255, 0.135)',
    gridMajor: 'rgba(228, 240, 255, 0.34)',
    ruler: 'rgba(228, 240, 255, 0.72)',
    clearanceLight: 'rgba(4, 46, 150, 0.36)',
    clearanceDark: 'rgba(0, 32, 114, 0.40)',
    accent: '#7CE0FF',
    avatarRing: 'rgba(228, 240, 255, 0.40)',
    shadowDark: 'rgba(0, 10, 42, 0.66)',
    shadowLight: 'rgba(130, 190, 255, 0.24)',
    borderLight: 'rgba(0, 24, 92, 0.26)',
    borderDark: 'rgba(130, 204, 255, 0.28)',
    innerBevel: 'rgba(190, 224, 255, 0.24)',
    textShadow: '0 3px 12px rgba(0, 10, 42, 0.24)',
  },
  espresso: {
    name: 'Espresso',
    tagline: 'Roasted walnut studio desk mat',
    swatch: '#362117',
    bgLight: '#3C251A',
    bgDark: '#2E1B12',
    ink: '#FDF6EE',
    ink2: '#EFE0D1',
    muted: '#D6BEA8',
    gridMinor: 'rgba(255, 232, 208, 0.11)',
    gridMajor: 'rgba(255, 236, 214, 0.30)',
    ruler: 'rgba(255, 238, 218, 0.66)',
    clearanceLight: 'rgba(50, 30, 20, 0.36)',
    clearanceDark: 'rgba(36, 20, 13, 0.42)',
    accent: '#F6B97E',
    avatarRing: 'rgba(255, 236, 214, 0.36)',
    shadowDark: 'rgba(12, 4, 0, 0.70)',
    shadowLight: 'rgba(255, 204, 158, 0.20)',
    borderLight: 'rgba(34, 18, 10, 0.26)',
    borderDark: 'rgba(246, 185, 126, 0.26)',
    innerBevel: 'rgba(255, 224, 192, 0.20)',
    textShadow: '0 3px 12px rgba(12, 4, 0, 0.26)',
  },
  orange: {
    name: 'Signal Orange',
    tagline: 'High-contrast industrial mat',
    swatch: '#FF3F0A',
    bgLight: '#FF4512',
    bgDark: '#EB3807',
    ink: '#140904',
    ink2: '#221008',
    muted: '#33170A',
    gridMinor: 'rgba(18, 9, 4, 0.12)',
    gridMajor: 'rgba(18, 9, 4, 0.30)',
    ruler: 'rgba(18, 9, 4, 0.68)',
    clearanceLight: 'rgba(255, 69, 18, 0.34)',
    clearanceDark: 'rgba(235, 56, 7, 0.34)',
    accent: '#150A05',
    avatarRing: 'rgba(21, 10, 5, 0.36)',
    shadowDark: 'rgba(92, 10, 0, 0.48)',
    shadowLight: 'rgba(255, 206, 132, 0.28)',
    borderLight: 'rgba(120, 20, 0, 0.22)',
    borderDark: 'rgba(255, 168, 132, 0.32)',
    innerBevel: 'rgba(255, 220, 178, 0.34)',
    textShadow: '0 1px 0 rgba(255, 190, 150, 0.28)',
  },
  maroon: {
    name: 'Crimson Maroon',
    tagline: 'Deep oxblood craft mat',
    swatch: '#4A0404',
    bgLight: '#520808',
    bgDark: '#410404',
    ink: '#FFF4F4',
    ink2: '#F7D1D1',
    muted: '#E3A7A7',
    gridMinor: 'rgba(255, 198, 198, 0.125)',
    gridMajor: 'rgba(255, 206, 206, 0.32)',
    ruler: 'rgba(255, 216, 216, 0.68)',
    clearanceLight: 'rgba(66, 6, 6, 0.36)',
    clearanceDark: 'rgba(50, 2, 2, 0.42)',
    accent: '#FFB4AB',
    avatarRing: 'rgba(255, 216, 216, 0.38)',
    shadowDark: 'rgba(12, 0, 0, 0.70)',
    shadowLight: 'rgba(255, 118, 102, 0.24)',
    borderLight: 'rgba(52, 0, 0, 0.26)',
    borderDark: 'rgba(255, 180, 171, 0.26)',
    innerBevel: 'rgba(255, 204, 198, 0.22)',
    textShadow: '0 3px 12px rgba(12, 0, 0, 0.26)',
  },
  gray: {
    name: 'Graphite Gray',
    tagline: 'Neutral studio cutting mat',
    swatch: '#5A5A5A',
    bgLight: '#5E5E5E',
    bgDark: '#4A4B4E',
    ink: '#FFFFFF',
    ink2: '#ECECEC',
    muted: '#D8D8D8',
    gridMinor: 'rgba(255, 255, 255, 0.125)',
    gridMajor: 'rgba(255, 255, 255, 0.32)',
    ruler: 'rgba(255, 255, 255, 0.68)',
    clearanceLight: 'rgba(74, 74, 74, 0.36)',
    clearanceDark: 'rgba(58, 59, 62, 0.40)',
    accent: '#73C7FF',
    avatarRing: 'rgba(255, 255, 255, 0.38)',
    shadowDark: 'rgba(8, 8, 8, 0.58)',
    shadowLight: 'rgba(255, 255, 255, 0.24)',
    borderLight: 'rgba(32, 32, 32, 0.22)',
    borderDark: 'rgba(255, 255, 255, 0.24)',
    innerBevel: 'rgba(255, 255, 255, 0.24)',
    textShadow: '0 3px 12px rgba(0, 0, 0, 0.24)',
  },
  pink: {
    name: 'Rose Pink',
    tagline: 'Playful magenta craft mat',
    swatch: '#AD4679',
    bgLight: '#B44B7F',
    bgDark: '#963A68',
    ink: '#FFFFFF',
    ink2: '#FFF3F9',
    muted: '#FFE6F3',
    gridMinor: 'rgba(255, 240, 248, 0.14)',
    gridMajor: 'rgba(255, 240, 248, 0.34)',
    ruler: 'rgba(255, 240, 248, 0.72)',
    clearanceLight: 'rgba(168, 68, 118, 0.34)',
    clearanceDark: 'rgba(136, 48, 92, 0.38)',
    accent: '#FFE1F0',
    avatarRing: 'rgba(255, 240, 248, 0.42)',
    shadowDark: 'rgba(58, 8, 34, 0.56)',
    shadowLight: 'rgba(255, 212, 236, 0.28)',
    borderLight: 'rgba(92, 20, 56, 0.24)',
    borderDark: 'rgba(255, 212, 236, 0.28)',
    innerBevel: 'rgba(255, 232, 244, 0.28)',
    textShadow: '0 3px 12px rgba(58, 8, 34, 0.22)',
  },
};

const PROFILE = {
  eyebrow: 'Hi, I\u2019m',
  name: 'Ar Razy Fathan Rabbani',
  role: 'Mobile Engineer \u00b7 Android & iOS',
  url: 'arrazyfathan.com',
  icons: [
    'android.svg',
    'apple.svg',
    'kotlin.svg',
    'jetpack-compose.svg',
    'flutter.svg',
    'kmp.svg',
  ],
};

// 3x2 tilted die-cut sticker cluster positioned inside the right half of the 1700x412 card
const STICKER_SLOTS = [
  { left: 1126, top: 78, size: 108, rot: -7 },
  { left: 1270, top: 62, size: 112, rot: 5 },
  { left: 1418, top: 82, size: 104, rot: -4 },
  { left: 1152, top: 214, size: 108, rot: 6 },
  { left: 1296, top: 202, size: 106, rot: -5 },
  { left: 1438, top: 220, size: 104, rot: 7 },
];

const DAILY_ROTATION = ['green', 'blue', 'sand', 'espresso', 'maroon', 'black'];

function parseArgs(argv) {
  let lightMat = null;
  let darkMat = null;
  let sharedMat = 'green';
  let outDir = join(ROOT, 'media');
  let rotation = null;
  let previewAll = false;
  let previewDir = join(ROOT, 'previews');

  for (const arg of argv) {
    if (arg === '--rotation') {
      rotation = [...DAILY_ROTATION];
    } else if (arg.startsWith('--rotation=')) {
      rotation = arg
        .slice('--rotation='.length)
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
    } else if (arg.startsWith('--mat=')) {
      sharedMat = arg.slice('--mat='.length).toLowerCase();
    } else if (arg.startsWith('--light-mat=')) {
      lightMat = arg.slice('--light-mat='.length).toLowerCase();
    } else if (arg.startsWith('--dark-mat=')) {
      darkMat = arg.slice('--dark-mat='.length).toLowerCase();
    } else if (arg.startsWith('--out-dir=')) {
      outDir = resolve(ROOT, arg.slice('--out-dir='.length));
    } else if (arg === '--preview-all') {
      previewAll = true;
    } else if (arg.startsWith('--preview-dir=')) {
      previewDir = resolve(arg.slice('--preview-dir='.length));
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        `Usage: node scripts/generate-banner.mjs [--rotation] [--mat=${Object.keys(PALETTES).join('|')}] [--light-mat=...] [--dark-mat=...] [--preview-all]`
      );
      process.exit(0);
    }
  }

  lightMat = lightMat || sharedMat;
  darkMat = darkMat || sharedMat;

  const keysToValidate = rotation ? rotation : [lightMat, darkMat];
  for (const key of keysToValidate) {
    if (!PALETTES[key]) {
      console.error(`Unknown mat "${key}". Choose one of: ${Object.keys(PALETTES).join(', ')}`);
      process.exit(1);
    }
  }

  return { lightMat, darkMat, outDir, rotation, previewAll, previewDir };
}

function findCwebp() {
  const candidates = [
    process.env.CWEBP_PATH,
    '/opt/homebrew/bin/cwebp',
    '/usr/local/bin/cwebp',
    '/usr/bin/cwebp',
  ].filter(Boolean);
  for (const bin of candidates) {
    if (existsSync(bin)) return bin;
  }
  console.error('Could not find cwebp binary. Install webp (brew install webp) or set CWEBP_PATH.');
  process.exit(1);
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const bin of candidates) {
    if (existsSync(bin)) return bin;
  }
  console.error('Could not find Chrome/Chromium binary. Set CHROME_PATH env variable.');
  process.exit(1);
}

function toDataUri(fileName) {
  const buf = readFileSync(join(ASSETS_DIR, fileName));
  const mime = fileName.endsWith('.svg') ? 'image/svg+xml' : 'image/png';
  return `data:${mime};base64,${buf.toString('base64')}`;
}

function buildRulerSvg() {
  // Card is 1700x412.
  // Outer drafting frame: x = 50..1650 (width 1600 = 20 * 80px), y = 46..366 (height 320 = 4 * 80px)
  const fx = 50;
  const fy = 46;
  const fw = 1600;
  const fh = 320;

  const topTicks = [];
  const bottomTicks = [];
  const topNums = [];
  const bottomNums = [];

  for (let i = 0; i <= 40; i++) {
    const x = fx + i * 40;
    const isMajor = i % 2 === 0;
    const isNumbered = i % 4 === 0;
    if (isMajor) {
      topTicks.push(`M${x} ${fy - 10}v10`);
      bottomTicks.push(`M${x} ${fy + fh}v10`);
    } else {
      topTicks.push(`M${x} ${fy - 6}v6`);
      bottomTicks.push(`M${x} ${fy + fh}v6`);
    }
    if (isNumbered) {
      const label = 50 - (i / 4) * 5;
      topNums.push(`<text x="${x}" y="${fy - 16}">${label}</text>`);
      bottomNums.push(`<text x="${x}" y="${fy + fh + 24}">${label}</text>`);
    }
  }

  const leftTicks = [];
  const rightTicks = [];
  const leftNums = [];
  const rightNums = [];

  for (let i = 0; i <= 8; i++) {
    const y = fy + i * 40;
    const isMajor = i % 2 === 0;
    if (isMajor) {
      leftTicks.push(`M${fx - 10} ${y}h10`);
      rightTicks.push(`M${fx + fw} ${y}h10`);
      const label = 20 - (i / 2) * 5;
      leftNums.push(`<text x="${fx - 22}" y="${y + 4}">${label}</text>`);
      rightNums.push(`<text x="${fx + fw + 22}" y="${y + 4}">${label}</text>`);
    } else {
      leftTicks.push(`M${fx - 6} ${y}h6`);
      rightTicks.push(`M${fx + fw} ${y}h6`);
    }
  }

  // Bottom-right protractor quarter-arc centered at (1650, 366), radius 310
  const cx = fx + fw; // 1650
  const cy = fy + fh; // 366
  const r = 310;
  const angles = [15, 30, 45, 60, 75];
  const rays = angles.map((deg) => {
    const rad = (deg * Math.PI) / 180;
    const x2 = (cx - Math.sin(rad) * r).toFixed(1);
    const y2 = (cy - Math.cos(rad) * r).toFixed(1);
    return `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke-width="1" stroke-dasharray="5 5" />`;
  });

  const degLabels = [15, 30, 45, 60].map((deg) => {
    const rad = (deg * Math.PI) / 180;
    const lr = r * 0.63;
    const lx = (cx - Math.sin(rad) * lr).toFixed(1);
    const ly = (cy - Math.cos(rad) * lr).toFixed(1);
    return `<text x="${lx}" y="${ly}">${deg}°</text>`;
  });

  return `
    <svg class="drafting" viewBox="0 0 1700 412" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Outer cutting mat frame -->
      <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" stroke="currentColor" stroke-width="1.25" opacity="0.64" />
      <!-- Ruler tick marks -->
      <g stroke="currentColor" stroke-width="1.15" opacity="0.56">
        <path d="${topTicks.join('')}${bottomTicks.join('')}${leftTicks.join('')}${rightTicks.join('')}" />
      </g>
      <!-- Ruler numerals -->
      <g fill="currentColor" font-family="'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="500" opacity="0.68" text-anchor="middle">
        ${topNums.join('')}
        ${bottomNums.join('')}
        ${leftNums.join('')}
        ${rightNums.join('')}
      </g>
      <!-- Bottom-right protractor quarter-arc & dashed angle guides -->
      <g stroke="currentColor" opacity="0.46">
        <path d="M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx - r} ${cy}" stroke-width="1.15" />
        ${rays.join('')}
        <line x1="${fx}" y1="${fy}" x2="${fx + 270}" y2="${fy + 156}" stroke-width="1" stroke-dasharray="5 5" opacity="0.5" />
      </g>
      <g fill="currentColor" font-family="'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="500" opacity="0.66" text-anchor="middle">
        ${degLabels.join('')}
      </g>
    </svg>
  `;
}

function renderBannerHtml(palette, githubTheme, iconDataUris) {
  const isDark = githubTheme === 'dark';
  const bg = isDark ? palette.bgDark : palette.bgLight;
  const clearance = isDark ? palette.clearanceDark : palette.clearanceLight;
  const outerBorder = isDark ? palette.borderDark : palette.borderLight;
  const lightOpacity = isDark ? 0.62 : 0.50;
  const dappleOpacity = isDark ? 0.50 : 0.36;

  const stickersHtml = iconDataUris
    .map((src, i) => {
      const slot = STICKER_SLOTS[i];
      if (!slot) return '';
      return `<img class="sticker" src="${src}" alt="" style="left:${slot.left}px;top:${slot.top}px;width:${slot.size}px;height:${slot.size}px;transform:rotate(${slot.rot}deg);" />`;
    })
    .join('\n      ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${BANNER_W}px;
      height: ${BANNER_H}px;
      overflow: hidden;
      background: transparent;
      color: ${palette.ink};
      font-family: 'Geist', -apple-system, BlinkMacSystemFont, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .stage {
      position: relative;
      width: ${BANNER_W}px;
      height: ${BANNER_H}px;
      padding: 4px;
      background: transparent;
    }
    .card {
      position: relative;
      width: 1700px;
      height: 412px;
      border-radius: 24px;
      overflow: hidden;
      background: ${bg};
      box-shadow:
        0 0 0 1.5px ${outerBorder},
        inset 0 1.5px 0 ${palette.innerBevel};
    }
    .grid {
      position: absolute;
      left: 50px;
      top: 46px;
      width: 1600px;
      height: 320px;
      background-image:
        linear-gradient(to right, ${palette.gridMajor} 1px, transparent 1px),
        linear-gradient(to bottom, ${palette.gridMajor} 1px, transparent 1px),
        linear-gradient(to right, ${palette.gridMinor} 1px, transparent 1px),
        linear-gradient(to bottom, ${palette.gridMinor} 1px, transparent 1px);
      background-size: 80px 80px, 80px 80px, 20px 20px, 20px 20px;
      background-position: 0 0;
    }
    .clearance {
      position: absolute;
      left: 50px;
      top: 46px;
      width: 1600px;
      height: 320px;
      background: radial-gradient(
        ellipse 58% 82% at 32% 52%,
        ${clearance} 0%,
        transparent 78%
      );
    }
    .light {
      position: absolute;
      inset: -12%;
      background:
        radial-gradient(44% 46% at 10% 16%, ${palette.shadowDark} 0%, transparent 64%),
        radial-gradient(40% 56% at 92% 16%, ${palette.shadowDark} 0%, transparent 62%),
        radial-gradient(46% 52% at 80% 90%, ${palette.shadowDark} 0%, transparent 64%),
        radial-gradient(36% 42% at 44% 38%, ${palette.shadowLight} 0%, transparent 66%),
        linear-gradient(
          126deg,
          ${palette.shadowDark} 0%,
          transparent 24%,
          ${palette.shadowLight} 45%,
          transparent 60%,
          ${palette.shadowDark} 86%,
          transparent 100%
        );
      opacity: ${lightOpacity};
    }
    .light-dapple {
      position: absolute;
      inset: -6%;
      background:
        radial-gradient(32% 28% at 22% 76%, ${palette.shadowDark} 0%, transparent 64%),
        radial-gradient(28% 30% at 68% 28%, ${palette.shadowDark} 0%, transparent 62%),
        radial-gradient(32% 32% at 58% 58%, ${palette.shadowLight} 0%, transparent 68%),
        radial-gradient(ellipse 94% 94% at 50% 50%, transparent 64%, ${palette.shadowDark} 100%);
      opacity: ${dappleOpacity};
    }
    .grain {
      position: absolute;
      inset: 0;
      opacity: 0.055;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E");
      mix-blend-mode: overlay;
    }
    .drafting {
      position: absolute;
      inset: 0;
      width: 1700px;
      height: 412px;
      color: ${palette.ruler};
    }
    .content {
      position: relative;
      z-index: 2;
      display: flex;
      flex-direction: column;
      justify-content: center;
      height: 100%;
      padding: 46px 104px;
    }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      margin-bottom: 10px;
    }
    .eyebrow-text {
      font-size: 25px;
      font-weight: 500;
      letter-spacing: -0.015em;
      color: ${palette.ink2};
    }
    .headline {
      font-family: 'Gabarito', -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 74px;
      font-weight: 800;
      line-height: 1.0;
      letter-spacing: -0.03em;
      color: ${palette.ink};
      text-shadow: ${palette.textShadow};
      white-space: nowrap;
      margin-bottom: 16px;
    }
    .subtitle {
      font-size: 27px;
      font-weight: 500;
      letter-spacing: -0.012em;
      color: ${palette.ink2};
      margin-bottom: 22px;
    }
    .meta-row {
      display: inline-flex;
      align-items: center;
      gap: 11px;
      font-family: 'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 19px;
      font-weight: 500;
      letter-spacing: -0.01em;
      color: ${palette.ink};
    }
    .globe {
      width: 21px;
      height: 21px;
      color: ${palette.accent};
      flex-shrink: 0;
    }
    .stickers {
      position: absolute;
      inset: 0;
      z-index: 2;
      pointer-events: none;
    }
    .sticker {
      position: absolute;
      display: block;
      object-fit: contain;
      filter:
        drop-shadow(0 3px 5px rgba(0, 10, 7, 0.26))
        drop-shadow(0 12px 22px rgba(0, 14, 10, 0.34));
    }
  </style>
</head>
<body>
  <div class="stage">
    <div class="card">
      <div class="grid"></div>
      <div class="clearance"></div>
      ${buildRulerSvg()}
      <div class="light"></div>
      <div class="light-dapple"></div>
      <div class="grain"></div>
      <div class="stickers" aria-hidden="true">
        ${stickersHtml}
      </div>
      <main class="content">
        <div class="eyebrow">
          <span class="eyebrow-text">${PROFILE.eyebrow}</span>
        </div>
        <h1 class="headline">${PROFILE.name}</h1>
        <p class="subtitle">${PROFILE.role}</p>
        <div class="meta-row">
          <svg class="globe" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M2 12h20" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <span>${PROFILE.url}</span>
        </div>
      </main>
    </div>
  </div>
</body>
</html>`;
}

function screenshotHtml(chrome, htmlPath, outPath, width, height, transparent = true) {
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${width},${height}`,
    '--virtual-time-budget=3000',
  ];
  if (transparent) {
    args.push('--default-background-color=00000000');
  }
  args.push(`--screenshot=${outPath}`, `file://${htmlPath}`);
  execFileSync(chrome, args, { stdio: 'pipe' });
}

function renderGithubPreviewSheetHtml(lightBannerDataUri, darkBannerDataUri, lightLabel, darkLabel) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1400px;
      background: #E8ECEF;
      font-family: 'Geist', -apple-system, BlinkMacSystemFont, sans-serif;
      padding: 36px;
      display: flex;
      flex-direction: column;
      gap: 28px;
    }
    .panel {
      border-radius: 16px;
      padding: 26px 30px 30px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.08);
    }
    .panel--light {
      background: #FFFFFF;
      border: 1px solid #D0D7DE;
      color: #1F2328;
    }
    .panel--dark {
      background: #0D1117;
      border: 1px solid #30363D;
      color: #E6EDF3;
    }
    .panel-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      font-size: 13px;
      font-family: 'Geist Mono', monospace;
    }
    .badge {
      padding: 4px 10px;
      border-radius: 999px;
      font-weight: 500;
    }
    .panel--light .badge { background: #F6F8FA; border: 1px solid #D0D7DE; color: #57606A; }
    .panel--dark .badge { background: #161B22; border: 1px solid #30363D; color: #8B949E; }
    .banner {
      width: 100%;
      display: block;
      height: auto;
    }
    .readme-stub {
      margin-top: 18px;
      padding-top: 14px;
      border-top: 1px solid;
      font-size: 15px;
      font-weight: 600;
    }
    .panel--light .readme-stub { border-color: #D8DEE4; color: #1F2328; }
    .panel--dark .readme-stub { border-color: #21262D; color: #E6EDF3; }
  </style>
</head>
<body>
  <section class="panel panel--light">
    <div class="panel-head">
      <span>arrazyfathan / README.md</span>
      <span class="badge">GitHub Light Mode (#FFFFFF) &middot; ${lightLabel}</span>
    </div>
    <img class="banner" src="${lightBannerDataUri}" alt="Light banner" />
    <div class="readme-stub">Recent GitHub Activity</div>
  </section>
  <section class="panel panel--dark">
    <div class="panel-head">
      <span>arrazyfathan / README.md</span>
      <span class="badge">GitHub Dark Mode (#0D1117) &middot; ${darkLabel}</span>
    </div>
    <img class="banner" src="${darkBannerDataUri}" alt="Dark banner" />
    <div class="readme-stub">Recent GitHub Activity</div>
  </section>
</body>
</html>`;
}

function renderColorCatalogHtml(items) {
  const rows = items
    .map(
      (item) => `
    <div class="item">
      <div class="item-head">
        <span class="dot" style="background:${item.swatch}"></span>
        <span class="name">${item.name}</span>
        <span class="flag">--mat=${item.key}</span>
        <span class="tag">${item.tagline}</span>
      </div>
      <img class="thumb" src="${item.dataUri}" alt="${item.name}" />
    </div>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1440px;
      background: #F4F5F6;
      color: #1A1D21;
      font-family: 'Geist', -apple-system, BlinkMacSystemFont, sans-serif;
      padding: 36px;
    }
    h1 {
      font-family: 'Gabarito', sans-serif;
      font-size: 28px;
      font-weight: 800;
      margin-bottom: 6px;
    }
    .lead {
      font-size: 15px;
      color: #57606A;
      margin-bottom: 24px;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 22px;
    }
    .item {
      background: #FFFFFF;
      border: 1px solid #D8DEE4;
      border-radius: 14px;
      padding: 14px;
    }
    .item-head {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
      font-size: 13px;
    }
    .dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      border: 1px solid rgba(0,0,0,0.18);
      flex-shrink: 0;
    }
    .name { font-weight: 600; color: #1A1D21; }
    .flag {
      font-family: 'Geist Mono', monospace;
      font-size: 11.5px;
      background: #F3F4F6;
      padding: 2px 7px;
      border-radius: 6px;
      color: #374151;
    }
    .tag {
      color: #6B7280;
      margin-left: auto;
      font-size: 12px;
    }
    .thumb {
      width: 100%;
      height: auto;
      display: block;
    }
  </style>
</head>
<body>
  <h1>Cutting Mat Banner — Color Options</h1>
  <p class="lead">All palettes from arrazyfathan.com cutting mat theme. Each supports independent GitHub Light &amp; Dark calibration (or mix &amp; match, e.g. Kraft Sand Light + Classic Green Dark).</p>
  <div class="grid">
    ${rows}
  </div>
</body>
</html>`;
}

function main() {
  const { lightMat, darkMat, outDir, rotation, previewAll, previewDir } = parseArgs(
    process.argv.slice(2)
  );
  const chrome = findChrome();
  const workDir = mkdtempSync(join(tmpdir(), 'gh-banner-mat-'));
  const iconDataUris = PROFILE.icons.map(toDataUri);

  mkdirSync(outDir, { recursive: true });

  try {
    if (rotation) {
      const cwebp = findCwebp();
      const bannersDir = join(outDir, 'banners');
      mkdirSync(bannersDir, { recursive: true });
      console.log(`Generating ${rotation.length}-color daily rotation WebP set in ${bannersDir}...`);
      for (const mat of rotation) {
        const palette = PALETTES[mat];
        for (const theme of ['light', 'dark']) {
          const htmlPath = join(workDir, `banner-${mat}-${theme}.html`);
          const pngPath = join(workDir, `banner-${mat}-${theme}.png`);
          const webpPath = join(bannersDir, `banner-${mat}-${theme}.webp`);
          writeFileSync(
            htmlPath,
            renderBannerHtml(palette, theme, iconDataUris),
            'utf8'
          );
          screenshotHtml(chrome, htmlPath, pngPath, BANNER_W, BANNER_H, true);
          execFileSync(cwebp, ['-quiet', '-q', '92', '-m', '6', '-alpha_q', '100', pngPath, '-o', webpPath], {
            stdio: 'pipe',
          });
          console.log(`  ✓ banners/banner-${mat}-${theme}.webp (${BANNER_W}x${BANNER_H}, ${palette.name} / GitHub ${theme})`);
        }
      }
      return;
    }

    const targets = [
      { theme: 'light', mat: lightMat, file: 'banner-light.png' },
      { theme: 'dark', mat: darkMat, file: 'banner-dark.png' },
    ];

    for (const { theme, mat, file } of targets) {
      const palette = PALETTES[mat];
      const htmlPath = join(workDir, `banner-${theme}.html`);
      const outPath = join(outDir, file);
      writeFileSync(htmlPath, renderBannerHtml(palette, theme, iconDataUris), 'utf8');
      screenshotHtml(chrome, htmlPath, outPath, BANNER_W, BANNER_H, true);
      console.log(`  ✓ ${file} (${BANNER_W}x${BANNER_H}, ${palette.name} / GitHub ${theme})`);
    }

    if (previewAll) {
      mkdirSync(previewDir, { recursive: true });

      // 1. GitHub Light vs Dark preview mockup for the active generated banners
      const lightUri = `data:image/png;base64,${readFileSync(join(outDir, 'banner-light.png')).toString('base64')}`;
      const darkUri = `data:image/png;base64,${readFileSync(join(outDir, 'banner-dark.png')).toString('base64')}`;
      const ghPreviewHtml = join(workDir, 'github-preview.html');
      const ghPreviewOut = join(previewDir, 'github-light-dark-preview.png');
      writeFileSync(
        ghPreviewHtml,
        renderGithubPreviewSheetHtml(
          lightUri,
          darkUri,
          PALETTES[lightMat].name,
          PALETTES[darkMat].name
        ),
        'utf8'
      );
      screenshotHtml(chrome, ghPreviewHtml, ghPreviewOut, 1400, 1040, false);
      console.log(`  ✓ preview: ${ghPreviewOut}`);

      // 2. Color options sheet (8 curated palettes)
      const featuredKeys = ['green', 'sand', 'black', 'blue', 'espresso', 'orange', 'maroon', 'gray'];
      const items = [];
      for (const key of featuredKeys) {
        const pal = PALETTES[key];
        const htmlPath = join(workDir, `opt-${key}.html`);
        const pngPath = join(workDir, `opt-${key}.png`);
        writeFileSync(htmlPath, renderBannerHtml(pal, 'light', iconDataUris), 'utf8');
        screenshotHtml(chrome, htmlPath, pngPath, BANNER_W, BANNER_H, true);
        items.push({
          key,
          name: pal.name,
          tagline: pal.tagline,
          swatch: pal.swatch,
          dataUri: `data:image/png;base64,${readFileSync(pngPath).toString('base64')}`,
        });
      }
      const catalogHtml = join(workDir, 'color-options.html');
      const catalogOut = join(previewDir, 'color-options.png');
      writeFileSync(catalogHtml, renderColorCatalogHtml(items), 'utf8');
      screenshotHtml(chrome, catalogHtml, catalogOut, 1440, 1140, false);
      console.log(`  ✓ preview: ${catalogOut}`);
    }
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

main();
