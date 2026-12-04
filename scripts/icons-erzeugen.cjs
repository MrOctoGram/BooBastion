// Erzeugt die PNG-Icons für Home-Bildschirm und App aus public/icon.svg
// (die Gräfin im gesprungenen Spiegel). Entwürfe: docs/kunst/icon/.
// Aufruf: node scripts/icons-erzeugen.cjs  (braucht Playwright mit Chromium)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const svg = fs.readFileSync(path.join(root, 'public/icon.svg'), 'utf8');

// Maskierbare Icons werden vom System rund oder als Tropfen beschnitten.
// Deshalb das Motiv verkleinert auf denselben Nachthimmel setzen.
const page = (size, scale) => `
<style>
  html,body{margin:0;background:#0b090e}
  .bg{width:${size}px;height:${size}px;position:relative;overflow:hidden;
      background:radial-gradient(circle at 68% 28%,#4a3a58,#231a2c 45%,#0b090e)}
  .bg svg{position:absolute;left:50%;top:50%;width:${size * scale}px;height:${size * scale}px;
      transform:translate(-50%,-50%);display:block}
  .mask svg > rect{display:none}
  .mask{box-shadow:inset 0 0 ${size * 0.18}px rgba(0,0,0,.55)}
</style>
<div class="bg${scale < 1 ? ' mask' : ''}">${svg}</div>`;

(async () => {
  const browser = await chromium.launch();
  const p = await browser.newPage();
  const jobs = [
    ['apple-touch-icon.png', 180, 1.0],
    ['icon-192.png', 192, 1.0],
    ['icon-512.png', 512, 1.0],
    ['icon-maskable-512.png', 512, 0.8],
  ];
  for (const [name, size, scale] of jobs) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(page(size, scale));
    await p.screenshot({ path: path.join(root, 'public/icons', name) });
  }
  await browser.close();
})();
