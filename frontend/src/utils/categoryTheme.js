const norm = (s = '') =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const normHex = (c, fallback = '#e11d48') => {
  if (typeof c !== 'string') return fallback;
  let h = c.trim().replace('#', '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map((x) => x + x).join('');
  return /^[0-9a-f]{6}$/i.test(h) ? `#${h.toLowerCase()}` : fallback;
};

const PRESETS = [
  { keys: ['parfum', 'fragrance'], color: '#a855f7', pattern: 'circles', emoji: '🌸' },
  { keys: ['tenue', 'robe', 'vetement', 'habit'], color: '#e11d48', pattern: 'diamonds', emoji: '👗' },
  { keys: ['montre', 'horlog'], color: '#0f766e', pattern: 'rings', emoji: '⌚' },
  { keys: ['sac', 'maroquin'], color: '#b45309', pattern: 'stripes', emoji: '👜' },
  { keys: ['accessoire', 'bijou'], color: '#d97706', pattern: 'dots', emoji: '💍' },
  { keys: ['chaussure', 'sneaker', 'sandale', 'basket', 'soulier'], color: '#2563eb', pattern: 'waves', emoji: '👟' },
];

const PATTERNS = ['dots', 'stripes', 'diamonds', 'circles', 'waves', 'rings'];
const EMOJIS = ['✨', '🛍️', '💎', '🎀', '🕶️', '🧴'];

const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export function shade(hex, amt) {
  const n = parseInt(normHex(hex).replace('#', ''), 16);
  const f = (v) => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function getCategoryTheme(category) {
  const key = norm(`${category.slug || ''} ${category.name || ''}`);
  const preset = PRESETS.find((p) => p.keys.some((k) => key.includes(k)));
  const h = hash(key);
  const color = normHex(category.themeColor, preset?.color || '#e11d48');
  return {
    color,
    from: shade(color, -0.25),
    to: shade(color, 0.15),
    pattern: preset?.pattern || PATTERNS[h % PATTERNS.length],
    emoji: preset?.emoji || EMOJIS[h % EMOJIS.length],
  };
}

export function patternUrl(type, stroke = '#ffffff') {
  const o = 0.18;
  const shapes = {
    dots: `<circle cx='10' cy='10' r='2.5' fill='${stroke}' fill-opacity='${o}'/>`,
    stripes: `<path d='M0 20L20 0' stroke='${stroke}' stroke-opacity='${o}' stroke-width='3'/>`,
    diamonds: `<path d='M20 4L36 20L20 36L4 20Z' fill='none' stroke='${stroke}' stroke-opacity='${o}' stroke-width='1.5'/>`,
    circles: `<circle cx='20' cy='20' r='14' fill='none' stroke='${stroke}' stroke-opacity='${o}' stroke-width='1.5'/><circle cx='20' cy='20' r='6' fill='${stroke}' fill-opacity='${o / 2}'/>`,
    waves: `<path d='M0 20Q10 8 20 20T40 20' fill='none' stroke='${stroke}' stroke-opacity='${o}' stroke-width='2'/>`,
    rings: `<circle cx='20' cy='20' r='16' fill='none' stroke='${stroke}' stroke-opacity='${o}' stroke-width='1'/><circle cx='20' cy='20' r='10' fill='none' stroke='${stroke}' stroke-opacity='${o}' stroke-width='1'/><circle cx='20' cy='20' r='4' fill='none' stroke='${stroke}' stroke-opacity='${o}' stroke-width='1'/>`,
  };
  const size = type === 'dots' || type === 'stripes' ? 20 : 40;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'>${shapes[type]}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}