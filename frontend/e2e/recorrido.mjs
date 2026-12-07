/**
 * Recorrido de punta a punta de la interfaz con Chrome (puppeteer-core).
 *
 * Opera la aplicación compilada para producción como lo haría una persona:
 * el reportante registra una falla con evidencia, el administrador la asigna,
 * el técnico documenta la reparación y el reportante consulta el estado Solucionado.
 * También prueba los catálogos, los informes con exportación y la vista móvil.
 * Guarda capturas en docs/capturas/ y falla si hay errores de consola.
 *
 * Requisitos: API en http://localhost:8080 (php spark serve) con la base recién sembrada
 * y la compilación de producción (ng build) en backend/public/app.
 *
 * Uso: node e2e/recorrido.mjs [URL de la app] [ruta de Chrome]
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const APP = process.argv[2] ?? 'http://localhost:8080/app/index.html';
const CHROME =
  process.argv[3] ??
  ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find((p) =>
    fs.existsSync(p),
  );

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CAPTURAS = path.join(raiz, 'docs', 'capturas');
const DESCARGAS = fs.mkdtempSync(path.join(os.tmpdir(), 'reportes-descargas-'));
fs.mkdirSync(CAPTURAS, { recursive: true });

const errores = [];
let pasos = 0;
const ok = (texto) => console.log(`  [OK] ${++pasos}. ${texto}`);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function vigilar(page, quien) {
  page.on('console', (m) => {
    if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) errores.push(`[${quien}] consola: ${m.text()}`);
  });
  page.on('pageerror', (e) => errores.push(`[${quien}] excepción: ${e.message}`));
  page.on('response', (r) => {
    if (r.status() >= 500) errores.push(`[${quien}] HTTP ${r.status()} ${r.url()}`);
  });
}

async function captura(page, nombre, completa = false) {
  // Espera a que desaparezcan los avisos (toasts) para que no tapen el contenido.
  await page.waitForSelector('.swal2-toast', { hidden: true, timeout: 6000 }).catch(() => undefined);
  await esperar(350);
  const archivo = path.join(CAPTURAS, `${nombre}.png`);
  if (!completa) {
    await page.screenshot({ path: archivo });
    return;
  }
  // Página completa: se agranda la ventana para que la barra superior fija no se repita.
  const vista = page.viewport();
  const alto = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewport({ ...vista, height: Math.max(vista.height, alto) });
  await esperar(400);
  await page.screenshot({ path: archivo });
  await page.setViewport(vista);
}

async function ir(page, ruta) {
  await page.goto(`${APP}#${ruta}`, { waitUntil: 'networkidle0' });
  await esperar(300);
}

async function seleccionarPorTexto(page, selector, texto) {
  await page.waitForFunction(
    (s, t) => [...(document.querySelector(s)?.options ?? [])].some((o) => o.textContent.trim().startsWith(t)),
    { timeout: 10000 },
    selector,
    texto,
  );
  const valor = await page.$eval(selector, (el, t) => [...el.options].find((o) => o.textContent.trim().startsWith(t)).value, texto);
  await page.select(selector, valor);
}

async function confirmarSwal(page) {
  await page.waitForSelector('.swal2-confirm', { visible: true });
  await page.click('.swal2-confirm');
  await page.waitForSelector('.swal2-container', { hidden: true }).catch(() => undefined);
}

async function iniciarSesion(browser, email, password, quien) {
  const contexto = await browser.createBrowserContext();
  const page = await contexto.newPage();
  await page.setViewport({ width: 1366, height: 820 });
  vigilar(page, quien);
  await page.goto(APP, { waitUntil: 'networkidle0' });
  await page.waitForSelector('#email');
  await page.type('#email', email);
  await page.type('#password', password);
  await Promise.all([page.waitForFunction(() => !location.hash.includes('login'), { timeout: 15000 }), page.click('button[type=submit]')]);
  await page.waitForNetworkIdle();
  return page;
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--lang=es-MX', '--no-first-run'] });

try {
  // -------------------------------------------------- Inicio de sesión
  console.log('\n== Inicio de sesión');
  {
    const ctx = await browser.createBrowserContext();
    const p = await ctx.newPage();
    await p.setViewport({ width: 1366, height: 820 });
    vigilar(p, 'invitado');
    await p.goto(APP, { waitUntil: 'networkidle0' });
    await p.waitForSelector('#email');
    await captura(p, '01-login');
    ok('Pantalla de inicio de sesión');
    await p.type('#email', 'alumno@demo.local');
    await p.type('#password', 'incorrecta');
    await p.click('button[type=submit]');
    await p.waitForSelector('.swal2-popup', { visible: true });
    const texto = await p.$eval('.swal2-html-container', (e) => e.textContent);
    if (!texto.includes('incorrectos')) throw new Error('No se mostró el error de credenciales');
    ok('Credenciales incorrectas muestran un mensaje con SweetAlert2');
    await ctx.close();
  }

  // -------------------------------------------------- 1. Reportante
  console.log('\n== 1. El reportante registra una falla con evidencia');
  const alumno = await iniciarSesion(browser, 'alumno@demo.local', 'Usuario2026!', 'alumno');
  await alumno.waitForSelector('app-tarjeta-dato');
  await captura(alumno, '02-inicio-reportante');
  ok('Inicio del reportante con su resumen');

  const menu = await alumno.$$eval('.app-sidebar .nav-link', (as) => as.map((a) => a.textContent.trim()));
  if (menu.join('|') !== 'Inicio|Nuevo reporte|Mis reportes') throw new Error('Menú inesperado del reportante: ' + menu.join(', '));
  ok('Menú del reportante: Inicio, Nuevo reporte, Mis reportes');

  await ir(alumno, '/reportes/nuevo');
  await alumno.waitForSelector('#titulo');
  await alumno.type('#titulo', 'La computadora 12 no enciende');
  await seleccionarPorTexto(alumno, '#edificio', 'Edificio B');
  await alumno.waitForFunction(() => document.querySelectorAll('#area option').length > 1);
  ok('Al elegir el edificio se cargan sus áreas');
  await seleccionarPorTexto(alumno, '#area', 'Laboratorio de Cómputo 1');
  await seleccionarPorTexto(alumno, '#categoria', 'Equipo de cómputo');
  await alumno.$$eval('.btn-group label', (ls) => ls.find((l) => l.textContent.trim() === 'Alta').click());
  await alumno.type('#descripcion', 'Al presionar el botón de encendido no ocurre nada. El equipo está en la segunda fila, junto a la ventana.');
  const evidencia = path.join(DESCARGAS, 'equipo12.png');
  await alumno.screenshot({ path: evidencia, clip: { x: 0, y: 0, width: 480, height: 320 } });
  const entrada = await alumno.$('input[type=file]');
  await entrada.uploadFile(evidencia);
  await alumno.waitForFunction(() => document.body.textContent.includes('equipo12.png'));
  await captura(alumno, '03-nuevo-reporte', true);
  ok('Formulario con título, edificio, área, categoría, prioridad, descripción y evidencia');

  await alumno.click('button[type=submit]');
  await alumno.waitForSelector('.swal2-popup', { visible: true });
  const folio = await alumno.$eval('.swal2-html-container strong', (e) => e.textContent.trim());
  if (!/^REP-\d{4}-\d{5}$/.test(folio)) throw new Error('Folio inválido: ' + folio);
  await captura(alumno, '04-folio-generado');
  ok(`Reporte guardado con folio ${folio} y estado Pendiente`);
  await confirmarSwal(alumno);
  await alumno.waitForFunction(() => /#\/reportes\/\d+$/.test(location.hash));
  const idReporte = await alumno.evaluate(() => location.hash.split('/').pop());
  await alumno.waitForSelector('.evidencia img');
  await captura(alumno, '05-detalle-pendiente', true);
  ok('Detalle del reporte con evidencia e historial');

  // Restricción de rutas por perfil (la API también lo impide)
  await ir(alumno, '/admin/usuarios');
  if (!(await alumno.evaluate(() => location.hash.endsWith('/inicio')))) throw new Error('El reportante pudo abrir una ruta de administración');
  ok('El reportante es redirigido si intenta abrir una pantalla de administración');

  // -------------------------------------------------- 2. Administrador
  console.log('\n== 2. El administrador asigna el reporte');
  const admin = await iniciarSesion(browser, 'admin@demo.local', 'Admin2026!', 'admin');
  await admin.waitForSelector('app-grafica canvas');
  await esperar(900);
  await captura(admin, '06-dashboard', true);
  ok('Dashboard con conteos y gráficas (Chart.js)');
  const menuAdmin = await admin.$$eval('.app-sidebar .nav-link', (as) => as.map((a) => a.textContent.trim()));
  if (menuAdmin.join('|') !== 'Dashboard|Todos los reportes|Usuarios|Roles y permisos|Catálogos|Informes') throw new Error('Menú admin: ' + menuAdmin.join(', '));
  ok('Menú del administrador completo');

  await ir(admin, '/admin/reportes');
  await admin.waitForSelector('table.dataTable tbody tr');
  await admin.type('.dt-search input', folio);
  await esperar(400);
  await captura(admin, '07-todos-los-reportes');
  ok('Listado administrativo con DataTables y búsqueda');
  await admin.click(`button[data-accion="asignar"][data-id="${idReporte}"]`);
  await admin.waitForSelector('#responsable', { visible: true });
  await seleccionarPorTexto(admin, '#responsable', 'Carlos Méndez Ruiz');
  await admin.type('#notas', 'Revisar la fuente de poder.');
  await captura(admin, '08-asignar-responsable');
  await admin.click('.modal.show button[type=submit]');
  await admin.waitForSelector('.modal.show', { hidden: true });
  await admin.waitForFunction((id) => document.querySelector(`button[data-accion="asignar"][data-id="${id}"]`)?.closest('tr')?.textContent.includes('Carlos'), {}, idReporte);
  ok('Responsable asignado desde la ventana modal; el estado pasa a Asignado');

  // -------------------------------------------------- 3. Técnico
  console.log('\n== 3. El técnico documenta la reparación');
  const tecnico = await iniciarSesion(browser, 'tecnico@demo.local', 'Tecnico2026!', 'tecnico');
  await tecnico.waitForSelector('app-tarjeta-dato');
  await captura(tecnico, '09-inicio-atencion');
  ok('Inicio del personal de atención');
  await ir(tecnico, '/atencion/reportes');
  await tecnico.waitForSelector(`button[data-accion="ver"][data-id="${idReporte}"]`);
  await captura(tecnico, '10-reportes-asignados');
  ok('Reportes asignados con filtros');
  await tecnico.click(`button[data-accion="ver"][data-id="${idReporte}"]`);
  await tecnico.waitForSelector('#accion');
  await tecnico.waitForSelector('.evidencia img');
  ok('El técnico consulta la evidencia del reportante');
  await tecnico.type('#accion', 'Se revisó el equipo: la fuente de poder no entrega voltaje.');
  await tecnico.type('#minutos', '20');
  await seleccionarPorTexto(tecnico, '#estadoSeg', 'En proceso');
  await tecnico.$$eval('form', (fs) => fs.find((f) => f.querySelector('#accion')).requestSubmit());
  await tecnico.waitForFunction(() => document.body.textContent.includes('la fuente de poder no entrega voltaje'));
  ok('Seguimiento registrado y estado En proceso');

  const pdf = path.join(DESCARGAS, 'orden_de_servicio.pdf');
  fs.writeFileSync(pdf, '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 0/Kids[]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
  await tecnico.waitForFunction(() => !document.querySelector('#accion').value);
  await tecnico.type('#accion', 'Se reemplazó la fuente de poder. El equipo enciende y funciona correctamente.');
  await tecnico.type('#minutos', '35');
  await seleccionarPorTexto(tecnico, '#estadoSeg', 'Solucionado');
  // El campo del formulario de seguimiento (SweetAlert2 también inserta un input file oculto).
  const entradaSeguimiento = await tecnico.$('form:has(#accion) input[type=file]');
  await entradaSeguimiento.uploadFile(pdf);
  await tecnico.waitForFunction(() => document.querySelector('form:has(#accion)').textContent.includes('orden_de_servicio.pdf'));
  await captura(tecnico, '11-registrar-reparacion', true);
  await tecnico.$$eval('form', (fs) => fs.find((f) => f.querySelector('#accion')).requestSubmit());
  await confirmarSwal(tecnico); // confirmación de estado final
  await tecnico.waitForFunction(() => document.body.textContent.includes('Reporte solucionado'));
  await tecnico.waitForFunction(() => document.body.textContent.includes('Evidencias (2)'));
  ok('Reparación documentada con evidencia PDF y estado Solucionado');
  await ir(tecnico, '/atencion/seguimiento');
  await tecnico.waitForSelector('table.dataTable tbody tr');
  await captura(tecnico, '12-seguimiento');
  ok('Bitácora de seguimiento');

  // -------------------------------------------------- 4. Reportante consulta
  console.log('\n== 4. El reportante consulta el estado Solucionado');
  await ir(alumno, `/reportes/${idReporte}`);
  await alumno.waitForFunction(() => document.body.textContent.includes('Reporte solucionado'));
  const historial = await alumno.$$eval('.linea-tiempo li', (ls) => ls.length);
  if (historial !== 4) throw new Error('Historial esperado de 4 pasos, hay ' + historial);
  await alumno.type('#comentario', 'Gracias, ya funciona.');
  await alumno.$$eval('form', (fs) => fs.find((f) => f.querySelector('#comentario')).requestSubmit());
  await alumno.waitForFunction(() => document.body.textContent.includes('Gracias, ya funciona.'));
  await captura(alumno, '13-detalle-solucionado', true);
  ok('El reportante ve Solucionado, el historial completo y agrega un comentario');
  await ir(alumno, '/mis-reportes');
  await alumno.waitForSelector('table tbody tr');
  await captura(alumno, '14-mis-reportes');
  ok('Mis reportes');

  // -------------------------------------------------- Administración
  console.log('\n== Administración: usuarios, roles, catálogos e informes');
  await ir(admin, '/admin/usuarios');
  await admin.waitForSelector('table.dataTable tbody tr');
  await captura(admin, '15-usuarios');
  ok('Usuarios');
  await ir(admin, '/admin/roles');
  await admin.waitForSelector('.form-check-input');
  await captura(admin, '16-roles-permisos', true);
  ok('Roles y permisos');

  await ir(admin, '/admin/catalogos');
  await admin.$$eval('.nav-tabs button', (bs) => bs.find((b) => b.textContent.includes('Categorías')).click());
  await admin.waitForFunction(() => document.body.textContent.includes('Jardinería'));
  await captura(admin, '17-catalogos');
  const fila = await admin.$$eval('tbody tr', (trs) => trs.findIndex((tr) => tr.textContent.includes('Equipo de cómputo')));
  await (await admin.$$('tbody tr'))[fila].$eval('.btn-outline-danger', (b) => b.click());
  await admin.waitForSelector('.swal2-popup', { visible: true });
  if (!(await admin.$eval('.swal2-popup', (e) => e.textContent.includes('vinculados')))) throw new Error('No se protegió la categoría vinculada');
  await admin.click('.swal2-cancel');
  ok('Una categoría con reportes no se elimina (se ofrece desactivarla)');
  const filaJ = await admin.$$eval('tbody tr', (trs) => trs.findIndex((tr) => tr.textContent.includes('Jardinería')));
  await (await admin.$$('tbody tr'))[filaJ].$eval('.btn-outline-danger', (b) => b.click());
  await admin.waitForSelector('.swal2-confirm', { visible: true });
  await captura(admin, '18-eliminar-categoria');
  await confirmarSwal(admin);
  await admin.waitForFunction(() => !document.body.textContent.includes('Jardinería'));
  ok('Categoría sin reportes («Jardinería») eliminada');

  await ir(admin, '/admin/informes');
  await admin.waitForSelector('table.dataTable tbody tr');
  await seleccionarPorTexto(admin, '#f-estado', 'Solucionado');
  await admin.click('app-filtros-reportes button[type=submit]');
  await admin.waitForFunction(() => document.body.textContent.includes('Estado: Solucionado'));
  await esperar(900);
  await captura(admin, '19-informes', true);
  ok('Informe filtrado por estado Solucionado');
  const cdp = await admin.createCDPSession();
  await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: DESCARGAS });
  await admin.click('.buttons-excel');
  await admin.click('.buttons-pdf');
  const inicio = Date.now();
  let archivos = [];
  while (Date.now() - inicio < 20000) {
    archivos = fs.readdirSync(DESCARGAS).filter((f) => /^Informe.*\.(xlsx|pdf)$/.test(f));
    if (archivos.length === 2) break;
    await esperar(500);
  }
  if (archivos.length !== 2) throw new Error('No se generaron las exportaciones: ' + fs.readdirSync(DESCARGAS).join(', '));
  for (const a of archivos) fs.copyFileSync(path.join(DESCARGAS, a), path.join(CAPTURAS, a.replace(/_\d{4}-\d{2}-\d{2}/, '_ejemplo')));
  ok(`Exportación a Excel y PDF con los filtros aplicados (${archivos.join(', ')})`);

  // -------------------------------------------------- Vista móvil
  console.log('\n== Diseño responsivo');
  await alumno.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await ir(alumno, '/inicio');
  await alumno.waitForSelector('app-tarjeta-dato');
  await captura(alumno, '20-movil-inicio');
  await alumno.click('[data-bs-target="#menuLateral"]');
  await alumno.waitForSelector('#menuLateral.show');
  await captura(alumno, '21-movil-menu');
  ok('Vista móvil con menú lateral desplegable');

  // -------------------------------------------------- Cierre de sesión
  await alumno.setViewport({ width: 1366, height: 820 });
  await ir(alumno, '/inicio');
  await alumno.click('.app-topbar .dropdown-toggle');
  await alumno.click('.dropdown-menu .text-danger');
  await confirmarSwal(alumno);
  await alumno.waitForFunction(() => location.hash.includes('login'));
  ok('Cierre de sesión');
} catch (e) {
  errores.push('Paso fallido: ' + e.message);
} finally {
  await browser.close();
}

console.log('\n' + '='.repeat(60));
if (errores.length) {
  console.log(`Errores (${errores.length}):\n - ` + errores.join('\n - '));
  process.exit(1);
}
console.log(`Recorrido completo: ${pasos} pasos sin errores. Capturas en ${CAPTURAS}`);
