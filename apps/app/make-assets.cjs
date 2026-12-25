// Dibuja los íconos y las pantallas de inicio de las dos apps, y el ícono de Google Play.
// Necesita Playwright:  npx -p playwright node make-assets.cjs   (solo cuando cambia el dibujo)
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');
const { dirname, join } = require('node:path');

const raiz = join(__dirname, '..'), res = join(raiz, 'android/app/src/main/res'), xc = join(raiz, 'ios/App/App/Assets.xcassets'), store = join(raiz, '../store');
const FONDO = '#1C1C1E', ORO = '#E3C893';

// La flor: seis círculos que pasan por el centro, dentro de uno grande. `k` es cuánto ocupa.
const flor = (k) => `<g transform="translate(32 32) scale(${k})" fill="none" stroke="${ORO}" stroke-width="1.3"><circle r="20" stroke-width="1.7"/>${
  [0, 60, 120, 180, 240, 300].map((g) => `<circle r="10" cx="${10 * Math.cos(g * Math.PI / 180 + Math.PI / 2)}" cy="${10 * Math.sin(g * Math.PI / 180 + Math.PI / 2)}"/>`).join('')}<circle r="2.8" fill="${ORO}" stroke="none"/></g>`;
const svg = (dentro) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" style="position:fixed;inset:0;width:100%;height:100%">${dentro}</svg>`;
const DIBUJO = {
  icon: `<body style="margin:0;background:${FONDO}">${svg(flor(1.12))}`,
  round: `<body style="margin:0;background:none"><div style="position:fixed;inset:0;border-radius:50%;overflow:hidden;background:${FONDO}">${svg(flor(1.05))}</div>`,
  // Los íconos adaptables de Android se dibujan en 108 × 108 y muestran los 72 del medio.
  bg: `<body style="margin:0;background:${FONDO}">`,
  fg: `<body style="margin:0;background:none">${svg(flor(0.76))}`,
  splash: `<body style="margin:0;background:${FONDO}">${svg(flor(0.4))}`,
};

(async () => {
  const browser = await chromium.launch(), page = await browser.newPage();
  const guardar = async (path, que, width, height = width) => {
    mkdirSync(dirname(path), { recursive: true });
    await page.setViewportSize({ width, height }); await page.setContent(`<!DOCTYPE html>${DIBUJO[que]}`);
    // Las tiendas no aceptan transparencia en el ícono ni en el banner.
    await page.screenshot({ path, omitBackground: que === 'round' || que === 'fg' });
  };
  await guardar(join(store, 'play-icon-512.png'), 'icon', 512);
  await guardar(join(xc, 'AppIcon.appiconset/AppIcon-512@2x.png'), 'icon', 1024);
  for (const s of [1, 2, 3]) for (const d of ['', '-dark']) await guardar(join(xc, `Splash.imageset/Default@${s}x~universal~anyany${d}.png`), 'splash', 2732);
  for (const [d, k] of Object.entries({ ldpi: 0.75, mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
    const dir = join(res, `mipmap-${d}`);
    await guardar(join(dir, 'ic_launcher.png'), 'icon', 48 * k); await guardar(join(dir, 'ic_launcher_round.png'), 'round', 48 * k);
    await guardar(join(dir, 'ic_launcher_background.png'), 'bg', 108 * k); await guardar(join(dir, 'ic_launcher_foreground.png'), 'fg', 108 * k);
  }
  await guardar(join(res, 'drawable/splash.png'), 'splash', 320, 480);
  for (const [d, [a, b]] of Object.entries({ ldpi: [240, 320], mdpi: [320, 480], hdpi: [480, 800], xhdpi: [720, 1280], xxhdpi: [960, 1600], xxxhdpi: [1280, 1920] })) {
    await guardar(join(res, `drawable-port-${d}/splash.png`), 'splash', a, b); await guardar(join(res, `drawable-land-${d}/splash.png`), 'splash', b, a);
  }

  await guardar(join(raiz, '../app/icon.png'), 'icon', 180);
  await browser.close();
})();
