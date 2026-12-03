// Erzeugt die PNG-Icons für Home-Bildschirm und App aus einer SVG-Vorlage.
// Aufruf: node scripts/icons-erzeugen.cjs  (braucht Playwright mit Chromium)
const { chromium } = require('playwright');
const ghost = (scale) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs><radialGradient id="g" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#2a1a24"/><stop offset="1" stop-color="#0b090e"/></radialGradient></defs>
  <rect width="64" height="64" fill="url(#g)"/>
  <g transform="translate(32 33) scale(${scale}) translate(-32 -32)">
    <path d="M32 10c-11 0-18 8-18 19v25l6-5 6 5 6-5 6 5 6-5 6 5V29c0-11-7-19-18-19z" fill="#e8e2d6" stroke="#000" stroke-width="1.5"/>
    <circle cx="25" cy="29" r="4" fill="#0b090e"/><circle cx="39" cy="29" r="4" fill="#0b090e"/>
    <ellipse cx="32" cy="40" rx="4" ry="5" fill="#b3122b"/>
  </g>
</svg>`;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const jobs = [
    ['apple-touch-icon.png', 180, 1.0],
    ['icon-192.png', 192, 1.0],
    ['icon-512.png', 512, 1.0],
    ['icon-maskable-512.png', 512, 0.78],
  ];
  for (const [name, size, scale] of jobs) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${ghost(scale)}`,
    );
    await page.screenshot({ path: `public/icons/${name}`, omitBackground: false });
  }
  await browser.close();
})();
