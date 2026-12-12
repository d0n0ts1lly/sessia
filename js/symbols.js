/* Собственные SVG-символы по предметам: эмаль с тёмным контуром. */
(function () {
  'use strict';

  const INK = '#0c1440';
  const RED = '#ff4d5a';
  const GOLD = '#ffc233';
  const CREAM = '#fff4dc';
  const MINT = '#4fd8b0';
  const BLUE = '#4aa8ff';
  const VIOLET = '#b477ff';
  const ORANGE = '#ff8a2a';

  /* Светлая линия с тёмной обводкой. */
  const chalk = (path, color = CREAM) =>
    `<path d="${path}" fill="none" stroke="${INK}" stroke-width="13"/>
      <path d="${path}" fill="none" stroke="${color}" stroke-width="6"/>`;
  const badge = (color, path) => `<circle cx="50" cy="50" r="42" fill="${color}"/>${chalk(path)}`;
  const tile = (color, path) => `<rect x="9" y="9" width="82" height="82" rx="18" fill="${color}"/>${chalk(path)}`;
  const line = (path, color = INK, width = 5) =>
    `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}"/>`;

  const art = {
    /* ---------- высшая математика ---------- */
    pi: badge(RED, 'M26 36q6-6 14-6h36M42 31q0 28-12 41M63 31q-2 30 3 37t11 1'),
    root: badge(ORANGE, 'M20 54l10-4 11 24 14-48h27'),
    infinity: badge(VIOLET, 'M50 50C38 30 20 32 20 50s18 20 30 0 30-18 30 0-18 20-30 0Z'),
    sigma: badge(BLUE, 'M70 34v-8H30l23 24-23 24h40v-8'),
    integral: badge(MINT, 'M66 22c-14-8-16 8-16 28s-2 36-16 28'),
    diploma: `<path d="M22 12h54a4 4 0 0 1 4 4v68a4 4 0 0 1-4 4H22Z" fill="${RED}"/>
      <path d="M22 12v76h-6a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4Z" fill="#c22f3d"/>
      <path d="m51 28 6 13 14 1-11 10 4 14-13-8-13 8 4-14-11-10 14-1Z" fill="${GOLD}"/>
      ${line('M36 76h30', GOLD, 5)}`,

    /* ---------- программирование ---------- */
    semi: tile(BLUE, 'M50 34h.1M52 62q2 9-9 17'),
    braces: tile(VIOLET, 'M40 26q-10 0-9 12t-9 12q10 0 9 12t9 12M60 26q10 0 9 12t9 12q-10 0-9 12t-9 12'),
    tag: tile(ORANGE, 'M34 34 18 50l16 16M66 34l16 16-16 16M56 28 44 72'),
    hash: tile(MINT, 'M42 24 34 76M66 24 58 76M24 40h54M22 62h54'),
    plusplus: tile(RED, 'M18 50h26M31 37v26M56 50h26M69 37v26'),
    bug: `${line('M30 40 14 30M28 56H10M30 70 16 84M70 40l16-10M72 56h18M70 70l14 14M40 24l-8-12M60 24l8-12')}
      <ellipse cx="50" cy="58" rx="24" ry="30" fill="${MINT}"/><circle cx="50" cy="30" r="14" fill="${INK}"/>
      ${line('M50 44v42', INK, 4)}<path d="M40 56h.1M60 56h.1M40 72h.1M60 72h.1" stroke="${INK}" stroke-width="8"/>`,
    release: `<path d="M38 70 34 92l16-10 16 10-4-22Z" fill="${ORANGE}"/>
      <path d="M50 6c18 14 22 36 16 66H34C28 42 32 20 50 6Z" fill="${CREAM}"/>
      <path d="M34 48 18 66v12l18-8ZM66 48l16 18v12l-18-8Z" fill="${RED}"/>
      <circle cx="50" cy="38" r="10" fill="${BLUE}"/>`,
    paste: `<rect x="18" y="18" width="64" height="72" rx="8" fill="${GOLD}"/>
      <rect x="27" y="28" width="46" height="54" rx="3" fill="${CREAM}"/>
      <rect x="36" y="10" width="28" height="16" rx="5" fill="${BLUE}"/>
      ${line('M36 44h28M36 56h28M36 68h18')}`,
    coffee: `${line('M38 8q-8 9 0 18M56 8q-8 9 0 18', CREAM, 6)}
      <path d="M70 44h8a13 13 0 0 1 0 26h-10" fill="none" stroke="${CREAM}" stroke-width="9"/>
      <path d="M18 34h56v30a24 24 0 0 1-24 24h-8a24 24 0 0 1-24-24Z" fill="${RED}"/>
      ${line('M28 46h36', CREAM, 5)}`,

    /* ---------- основы алгоритмизации: блок-схемы и структуры ---------- */
    terminator: `<rect x="8" y="29" width="84" height="42" rx="21" fill="${BLUE}"/>${line('M30 50h40', CREAM, 6)}`,
    process: `<rect x="10" y="24" width="80" height="52" rx="4" fill="${MINT}"/>${line('M26 42h48M26 58h32', CREAM, 6)}`,
    io: `<path d="M28 24h66L72 76H6Z" fill="${VIOLET}"/>${line('M32 50h34M56 40l12 10-12 10', CREAM, 6)}`,
    decision: `<path d="M50 8 94 50 50 92 6 50Z" fill="${GOLD}"/>
      ${chalk('M39 40q0-11 11-11t11 10q0 7-11 12v7M50 70h.1')}`,
    loop: `<path d="M28 18h44l22 32-22 32H28L6 50Z" fill="${ORANGE}"/>
      ${chalk('M66 44a18 18 0 1 0 1 14M68 30v15H53')}`,
    array: `<rect x="8" y="58" width="22" height="32" rx="3" fill="${BLUE}"/>
      <rect x="39" y="36" width="22" height="54" rx="3" fill="${MINT}"/>
      <rect x="70" y="12" width="22" height="78" rx="3" fill="${RED}"/>`,
    tree: `${line('M50 22 26 52M50 22l24 30M26 52 14 82M26 52l24 30M74 52l12 30', CREAM, 6)}
      <circle cx="50" cy="20" r="13" fill="${RED}"/><circle cx="26" cy="52" r="12" fill="${MINT}"/>
      <circle cx="74" cy="52" r="12" fill="${MINT}"/><circle cx="14" cy="82" r="10" fill="${GOLD}"/>
      <circle cx="50" cy="82" r="10" fill="${GOLD}"/><circle cx="86" cy="82" r="10" fill="${GOLD}"/>`,
    constant: `<path d="m50 4 13 11 17-1 3 17 14 10-8 15 4 17-16 6-8 15-16-6-16 6-8-15-16-6 4-17-8-15 14-10 3-17 17 1Z" fill="${RED}"/>
      <text x="50" y="61" text-anchor="middle" font-family="Unbounded, Arial Black, sans-serif" font-weight="800" font-size="29" fill="${CREAM}" stroke="none">O(1)</text>`,

    /* ---------- философия ---------- */
    question: badge(BLUE, 'M36 38q0-16 15-16t15 14q0 10-15 17v9M51 77h.1'),
    scroll: `<rect x="24" y="20" width="52" height="60" fill="${CREAM}"/>
      <rect x="14" y="10" width="72" height="16" rx="8" fill="${GOLD}"/>
      <rect x="14" y="74" width="72" height="16" rx="8" fill="${GOLD}"/>
      ${line('M34 40h32M34 52h32M34 64h20')}`,
    column: `<rect x="16" y="10" width="68" height="14" rx="3" fill="${CREAM}"/>
      <rect x="27" y="24" width="46" height="52" fill="${CREAM}"/>
      <rect x="14" y="76" width="72" height="14" rx="3" fill="${CREAM}"/>
      ${line('M39 30v40M50 30v40M61 30v40', INK, 4)}`,
    phi: badge(VIOLET, 'M50 18v64M50 34c-32 0-32 34 0 34s32-34 0-34Z'),
    lamp: `<path d="M50 8c-20 0-30 14-30 29 0 12 8 17 13 27h34c5-10 13-15 13-27C80 22 70 8 50 8Z" fill="${GOLD}"/>
      <rect x="35" y="64" width="30" height="24" rx="6" fill="${BLUE}"/>
      ${line('M37 74h26M42 40l8 10 8-10M50 50v14', INK, 4)}`,
    amphora: `<path d="M38 8h24v8l-4 4v10c14 6 22 16 22 28 0 16-12 24-20 30l2 6H38l2-6c-8-6-20-14-20-30 0-12 8-22 22-28V20l-4-4Z" fill="${ORANGE}"/>
      ${line('M40 24c-18-2-22 12-18 24M60 24c18-2 22 12 18 24')}
      ${line('M26 56h48M28 68h44', CREAM, 5)}`,
    owl: `<path d="M18 12l18 12h28l18-12v46c0 20-14 32-32 32S18 78 18 58Z" fill="${GOLD}"/>
      <circle cx="36" cy="44" r="15" fill="${CREAM}"/><circle cx="64" cy="44" r="15" fill="${CREAM}"/>
      <circle cx="37" cy="45" r="5" fill="${INK}"/><circle cx="63" cy="45" r="5" fill="${INK}"/>
      <path d="m50 56-7 7 7 9 7-9Z" fill="${RED}"/>${line('M34 74q4 5 9 1M57 75q5 4 9-1', INK, 4)}`,
  };

  window.symbolSvg = function (id) {
    return `<svg viewBox="0 0 100 100" aria-hidden="true" stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${art[id] || ''}</svg>`;
  };
})();
