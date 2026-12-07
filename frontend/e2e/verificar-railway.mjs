/**
 * Prueba rápida de la interfaz publicada (rutas sin #) con Chrome.
 * Uso: node e2e/verificar-railway.mjs https://dominio [folio] [id del reporte]
 */
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const BASE = (process.argv[2] ?? '').replace(/\/$/, '');
const FOLIO = process.argv[3] ?? '';
const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
].find((p) => existsSync(p));

let fallas = 0;
const ok = (nombre, cond, det = '') => {
  console.log(`${cond ? '  [OK]   ' : '  [FALLA]'} ${nombre}${det ? ` (${det})` : ''}`);
  if (!cond) fallas++;
};

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--lang=es-MX'] });
const page = await browser.newPage();
const errores = [];
page.on('console', (m) => m.type() === 'error' && !/status of 4\d\d/.test(m.text()) && errores.push(m.text()));
page.on('pageerror', (e) => errores.push(e.message));
await page.setViewport({ width: 1366, height: 900 });

// 1. Sin sesión, cualquier ruta lleva al inicio de sesión
await page.goto(`${BASE}/mis-reportes`, { waitUntil: 'networkidle0' });
await page.waitForSelector('#email', { timeout: 15000 });
ok('Una ruta protegida redirige a /login', new URL(page.url()).pathname === '/login', page.url());

// 2. Login con la cuenta de demostración del reportante
await page.type('#email', 'alumno@demo.local');
await page.type('#password', 'Usuario2026!');
await Promise.all([
  page.waitForFunction(() => location.pathname !== '/login', { timeout: 20000 }),
  page.click('button[type=submit]'),
]);
ok('Inicio de sesión desde la interfaz', new URL(page.url()).pathname === '/inicio', page.url());

// 3. Mis reportes, recargando la página directamente en la ruta
await page.goto(`${BASE}/mis-reportes`, { waitUntil: 'networkidle0' });
await page.waitForSelector('table tbody tr', { timeout: 20000 });
const texto = await page.$eval('main', (el) => el.innerText);
ok('Recargar /mis-reportes mantiene la sesión y lista los reportes', new URL(page.url()).pathname === '/mis-reportes');
if (FOLIO) ok(`El reporte ${FOLIO} aparece en la tabla`, texto.includes(FOLIO));

// 4. Abrir directamente la URL del detalle (como al recargar o compartir el enlace)
const ID = process.argv[4];
if (ID) {
  await page.goto(`${BASE}/reportes/${ID}`, { waitUntil: 'networkidle0' });
  const cargo = await page
    .waitForFunction((f) => /historial/i.test(document.body.innerText) && document.body.innerText.includes(f), { timeout: 20000 }, FOLIO)
    .then(() => true, () => false);
  ok(`Abrir /reportes/${ID} directamente muestra el detalle con su historial`, cargo, page.url());
  const evidencia = await page.evaluate(() => /evidencia-prueba\.png/.test(document.body.innerText));
  ok('El detalle muestra la evidencia adjunta', evidencia);
}

ok('Sin errores en la consola', errores.length === 0, errores.slice(0, 2).join(' | '));
await browser.close();
console.log(fallas === 0 ? '\nInterfaz verificada.' : `\n${fallas} comprobación(es) fallaron.`);
process.exit(fallas === 0 ? 0 : 1);
