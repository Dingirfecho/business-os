const URL_API = 'https://fedeandino.app.n8n.cloud/webhook/asistente-profes';
const URL_COMPRA = 'https://ybjquedtwkalgtrhovml.supabase.co/functions/v1/os-compra';
const TERMINOS = self.NATIVA?.compras.google ? 'https://play.google.com/about/play-terms/' : 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
// En Android los textos de la compra nombran a Google en vez de a Apple.
if (self.NATIVA?.compras.google) for (const t of Object.values(TXT)) for (const k of ['comprando', 'sinCompra', 'renueva'])
  t[k] = t[k].replace(/del App Store/g, 'de Google Play').replace(/al App Store/g, 'a Google Play').replace(/da App Store/g, 'do Google Play').replace(/\ba App Store/g, 'o Google Play').replace(/de l’App Store/g, 'de Google Play').replace(/\bthe App Store/g, 'Google Play').replace(/App Store/g, 'Google Play').replace(/Apple/g, 'Google');
const BOT = 'meditationosbot'; // usuario del bot de Telegram, sin @. Vacío: no se muestra el botón.
const PRIVACIDAD = 'https://os.fedeandino.com/app/privacidad.html';
const CONTACTO = { wa: '5491128575753', mail: 'fedeandino@ai-q.fit' };
const FASES = ['Setup 1-2', 'Warm outreach 3-10', 'Enrollment 11-24', 'Launch 25-30'];
const CURSOS = ['Foundations of Practice', 'Working with the Difficult', 'Deepening'];
const ETAPAS = ['curioso', 'conversando', 'anotado', 'activo', 'exalumno', 'silencio'];
const RANGOS = [0, 50, 150, 350, 600];
const MAX_AUDIO = 180; // segundos

const $ = id => document.getElementById(id);
const guardado = {
  leer(k){ try { return localStorage.getItem(k) } catch { return null } },
  poner(k, v){ try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch {} self.NATIVA?.copiar() }
};
const pon = (t, a, b) => t.replace('%s', () => a).replace('%r', () => b);
let codigo = '', lengua = guardado.leer('os_idioma') || (navigator.language || 'en').slice(0, 2), L = TXT[lengua] || (lengua = 'en', TXT.en);
let panel = null, historial = [], ocupado = false, programa = null, misClases = null, pila = [], borradorClase = {};

// ---------- Piezas ----------
function el(tag, texto, clase, ...hijos){ const e = document.createElement(tag); if (texto != null) e.textContent = texto; if (clase) e.className = clase; e.append(...hijos.filter(Boolean)); return e }
function boton(texto, fn, clase){ const b = el('button', texto, clase); b.type = 'button'; b.onclick = fn; return b }
function enlace(texto, href, clase){ const a = el('a', texto, clase); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a }
const botones = (...b) => el('div', null, 'botones', ...b);
const tarjeta = (...h) => el('section', null, 'tarjeta', ...h);
function svg(html, clase, caja = '0 0 24 24'){ const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', caja); s.setAttribute('aria-hidden', 'true'); if (clase) s.setAttribute('class', clase); s.innerHTML = html; return s }
const DIBUJOS = {
  hoy:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
  programa:'<path d="M5 4.5h11a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3z"/><path d="M5 16.5a3 3 0 0 1 3-3h11M9 8.5h6"/>',
  chat:'<path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4 19.5l1.4-4.6A7.5 7.5 0 1 1 20 11.5z"/>',
  gente:'<circle cx="9" cy="8.5" r="3.5"/><path d="M2.8 19.5c.6-3.3 3-5 6.2-5s5.600 1.700 6.200 5M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.900c1.800.700 2.900 2.300 3.200 4.600"/>',
  yo:'<circle cx="12" cy="8" r="4"/><path d="M4.500 20c.800-4 3.700-6 7.500-6s6.700 2 7.500 6"/>',
  volver:'<path d="M15 5l-7 7 7 7"/>', ir:'<path d="M9 5l7 7-7 7"/>', si:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  candado:'<rect x="5" y="10.500" width="14" height="9.500" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
  enviar:'<path d="M12 19V5M6 11l6-6 6 6"/>', no:'<path d="M6 6l12 12M18 6L6 18"/>',
  mensaje:'<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="M4 7.500l8 6 8-6"/>',
  clase:'<circle cx="12" cy="6.500" r="2.500"/><path d="M12 10.500c-2 0-3 1.500-3.300 3.500L5 17.500c2 1.500 4.500 2 7 2s5-.500 7-2L15.300 14c-.300-2-1.300-3.500-3.300-3.500z"/>',
  guia:'<circle cx="12" cy="12" r="8.500"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>',
  precio:'<rect x="5" y="3.500" width="14" height="17" rx="2.500"/><path d="M8.500 7.500h7M8.500 12h.010M12 12h.010M15.500 12h.010M8.500 16h.010M12 16h.010M15.500 16h.010"/>',
  curso:'<rect x="4" y="5.500" width="16" height="14.500" rx="2.500"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>',
  lugar:'<path d="M12 21c4.500-4.500 6.500-7.700 6.500-10.500a6.500 6.500 0 0 0-13 0C5.500 13.300 7.500 16.500 12 21z"/><circle cx="12" cy="10.500" r="2.300"/>',
  crear:'<path d="M4.500 19.500l1-4L16 5a2.100 2.100 0 0 1 3 3L8.500 18.500zM14 7l3 3"/>',
  contacto:'<path d="M4.500 13v-1.500a7.500 7.500 0 0 1 15 0V13"/><rect x="3" y="13" width="4.500" height="6" rx="2"/><rect x="16.500" y="13" width="4.500" height="6" rx="2"/>',
  mas:'<path d="M12 5v14M5 12h14"/>', estrella:'<path d="M12 4l2.400 5 5.500.700-4 3.800 1 5.500-4.900-2.700L7.100 19l1-5.500-4-3.800L9.600 9z"/>'
};
const icono = n => svg(DIBUJOS[n], 'ic');

// La insignia crece con el rango: semilla, brote, pimpollo, flor y loto. El aro muestra cuánto falta para el próximo.
function insignia(rango, avance, lado){
  const O = '#C9A96E', B = '#E3C893', V = '#8FA67A', C = '#F0DDB6';
  const petalo = (g, largo, ancho, color, y = 50) => `<path transform="rotate(${g} 50 ${y})" d="M50 ${y}C${50 - ancho} ${y - largo * .35} ${50 - ancho * .8} ${y - largo * .8} 50 ${y - largo}C${50 + ancho * .8} ${y - largo * .8} ${50 + ancho} ${y - largo * .35} 50 ${y}Z" fill="${color}" stroke="#1C1C1E" stroke-width="1"/>`;
  const tallo = '<path d="M50 74V52" stroke="' + V + '" stroke-width="3.500" stroke-linecap="round" fill="none"/>', tierra = '<path d="M33 75q17-7 34 0" stroke="' + O + '" stroke-width="3" stroke-linecap="round" fill="none"/>';
  const hojas = petalo(-62, 20, 7, V, 66) + petalo(62, 20, 7, V, 66);
  const dibujo = [
    '<path d="M50 34c11 10 12 28 0 34-12-6-11-24 0-34z" fill="' + O + '"/><path d="M50 41c4 7 4 15 0 21" stroke="#1C1C1E" stroke-width="1.500" fill="none" opacity=".5"/>' + tierra,
    tallo + petalo(-42, 27, 9, V, 54) + petalo(42, 27, 9, V, 54) + tierra,
    tallo + hojas + petalo(-17, 30, 9, O, 56) + petalo(17, 30, 9, O, 56) + petalo(0, 33, 9, B, 56),
    [0, 60, 120, 180, 240, 300].map(g => petalo(g, 27, 11, g % 120 ? O : B)).join('') + '<circle cx="50" cy="50" r="6.500" fill="' + C + '" stroke="#1C1C1E"/>',
    [-78, 78, -52, 52, -26, 26, 0].map(g => petalo(g, 35, 10, O, 65)).join('') + [-46, 46, -20, 20].map(g => petalo(g, 27, 9, B, 66)).join('') + petalo(0, 25, 9, C, 67) + '<path d="M28 72q22 8 44 0" stroke="' + V + '" stroke-width="3" stroke-linecap="round" fill="none"/>'
  ][rango - 1];
  const s = svg(`<circle cx="50" cy="50" r="42" fill="#1C1C1E" stroke="rgba(244,241,234,.16)" stroke-width="5"/><circle cx="50" cy="50" r="42" fill="none" stroke="${B}" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="${avance > 0 ? Math.max(2, avance * 100) : 0} 200" transform="rotate(-90 50 50)"/>${dibujo}`, '', '0 0 100 100');
  if (lado) { s.setAttribute('width', lado); s.setAttribute('height', lado) }
  return s;
}
function avance(){ const p = panel.puntaje; return p.rango >= 5 ? 1 : (p.puntos - RANGOS[p.rango - 1]) / (RANGOS[p.rango] - RANGOS[p.rango - 1]) }

let relojAviso;
function aviso(t){ $('aviso').textContent = t; $('aviso').classList.add('ver'); clearTimeout(relojAviso); relojAviso = setTimeout(() => $('aviso').classList.remove('ver'), 2600) }
async function copiar(texto){ try { await (self.NATIVA ? NATIVA.copiarTexto(texto) : navigator.clipboard.writeText(texto)); return true } catch { return false } }
function fecha(f){ const d = new Date(f + 'T12:00:00'); return isNaN(d) ? f : d.toLocaleDateString({ es:'es-AR', en:'en-GB', pt:'pt-BR' }[lengua] || lengua, { day:'numeric', month:'short' }) }
const numero = n => Number(n).toLocaleString(lengua === 'es' ? 'es-AR' : lengua, { maximumFractionDigits: 0 });
function campo(texto, control){ const l = el('label', texto); l.append(control); return el('div', null, 'campo', l) }
function entrada(valor, tipo = 'text', max = 160, lugar = ''){ const i = el(tipo === 'area' ? 'textarea' : 'input'); if (tipo !== 'area') i.type = tipo; if (tipo === 'number') { i.min = 0; i.inputMode = 'numeric' } else if (tipo !== 'date') i.maxLength = max; i.value = valor ?? ''; i.placeholder = lugar; return i }
function opciones(titulo, lista, actual, alElegir){
  const caja = el('div', null, 'opciones'); let valor = actual; caja.setAttribute('role', 'group'); caja.setAttribute('aria-label', titulo);
  lista.forEach(([k, t]) => { const b = boton(t, () => { valor = k; [...caja.children].forEach(x => x.setAttribute('aria-pressed', x === b)); alElegir?.(k) }, 'op'); b.setAttribute('aria-pressed', k === actual); caja.append(b) });
  const d = el('div', null, 'campo', el('label', titulo), caja); d.valor = () => valor; return d;
}
function idiomas(fn){ const s = el('select'); s.setAttribute('aria-label', L.idioma); for (const k in TXT) s.append(new Option(TXT[k].lengua, k, k === lengua, k === lengua)); s.onchange = () => fn(s.value, s); return s }

// ---------- Servidor ----------
async function llamar(accion, texto = '', extra){
  const r = await fetch(URL_API, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ codigo, accion, texto: typeof texto === 'string' ? texto : JSON.stringify(texto), ...extra }), signal: AbortSignal.timeout(130000) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
function ponerPanel(p){
  const antes = panel?.puntaje; panel = p;
  if (antes && p.puntaje.rango > antes.rango) aviso(`${L.rangoT}: ${L.rangos[p.puntaje.rango - 1]}`);
  else if (antes && p.puntaje.puntos > antes.puntos) aviso('+' + pon(L.puntos, p.puntaje.puntos - antes.puntos));
  pintarFicha();
}
// Guarda algo y actualiza la pantalla. Devuelve si salió bien.
async function guardar(accion, datos, b){
  if (b) b.disabled = true;
  try {
    const r = await llamar(accion, datos);
    if (r.ok) { if (r.panel) ponerPanel(r.panel); return true }
    if (r.error === 'plan') { ir('plan'); return false }
  } catch {}
  if (b) b.disabled = false; aviso(L.errorG); return false;
}
async function traerPrograma(){ if (programa) return programa; const r = await llamar('programa'); if (!r.ok) throw 0; return programa = r.datos }

// ---------- Moverse ----------
const TABS = ['hoy', 'programa', 'chat', 'gente', 'yo'];
const actual = () => pila[pila.length - 1];
function ir(vista, arg){ if (actual()) actual().y = $('vista').scrollTop; if (TABS.includes(vista)) pila = [{ v: vista, arg }]; else pila.push({ v: vista, arg }); pintar() }
function volver(){ if (grabacion) return soltarAudio(false), true; if (pila.length < 2) { if (actual()?.v === 'hoy' || !actual()) return false; ir('hoy'); return true } pila.pop(); pintar(); $('vista').scrollTop = actual().y || 0; return true }
self.atras = () => !$('puerta').hidden ? false : volver();
function pintarFicha(){ const p = panel.puntaje; $('ficha').replaceChildren(insignia(p.rango, avance(), 34), String(p.puntos)); $('ficha').setAttribute('aria-label', `${L.rangoT}: ${L.rangos[p.rango - 1]}, ${pon(L.puntos, p.puntos)}`) }
function pintar(){
  const { v, arg } = actual(), chat = v === 'chat', V = $('vista');
  $('chat').hidden = !chat; V.hidden = chat;
  $('volver').hidden = pila.length < 2; $('volver').setAttribute('aria-label', L.atras);
  $('ficha').hidden = v === 'rango'; $('titulo').textContent = L.titulo;
  document.querySelectorAll('nav button').forEach((b, i) => TABS[i] === pila[0].v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (chat) return bajar();
  V.replaceChildren(); V.scrollTop = 0;
  const t = VISTAS[v](V, arg); if (t) $('titulo').textContent = t;
}
// Pantallas que necesitan datos del servidor: muestran que carga y, si falla, dejan probar de nuevo.
function conDatos(V, pedir, mostrar){
  const e = el('p', L.cargando + '…', 'dim'), aca = actual(); V.append(e);
  pedir().then(d => { if (actual() !== aca) return; e.remove(); mostrar(d); if (aca.y) V.scrollTop = aca.y }, () => { if (actual() === aca) V.replaceChildren(el('p', L.redT, 'dim'), boton(L.otra, pintar)) });
}
function fila(izq, titulo, sub, fn, der = 'ir'){ const b = boton(null, fn, 'fila'), d = el('div', titulo); if (sub) d.append(el('small', sub)); b.append(...[izq, d, der && icono(der)].filter(Boolean)); return b }
function textoLargo(t){
  const d = el('div', null, 'texto');
  t.split('\n').filter(x => x.trim()).forEach(l => { const titulo = /^.{3,70}\(\d+[^()]*\)$/.test(l), m = !titulo && l.match(/^([^:.?!¿"“«]{2,60}?)\s?[::]\s+(.+)$/s), p = el('p'); if (m && !/^\d+[.)]/.test(l)) p.append(el('b', m[1] + ': '), m[2]); else if (titulo) p.append(el('b', l)); else p.textContent = l; d.append(p) });
  return d;
}
const puntos = lista => el('ul', null, 'puntos', ...lista.map(t => el('li', null, '', icono('si'), el('span', t))));
const sinSemana = t => t.replace(/^.*?\d+\s*[::.—–-]+\s*/, '');
const abierto = i => i.texto != null;

const VISTAS = {
  hoy(V){
    const p = panel.puntaje, h = boton(null, () => ir('rango'), 'heroe'), d = el('div');
    d.append(el('b', L.rangos[p.rango - 1]), el('span', pon(L.puntos, p.puntos)), el('span', p.rango >= 5 ? L.maximo : pon(L.faltan, RANGOS[p.rango] - p.puntos, L.rangos[p.rango]), 'dim'));
    h.append(insignia(p.rango, avance(), 104), d); V.append(h);
    const barra = el('div', null, 'barra', el('i')); barra.firstChild.style.width = p.dias / 30 * 100 + '%';
    const cifras = el('div', null, 'cifras'); [p.dias, p.gente, p.charlas, p.alumnos].forEach((n, i) => cifras.append(el('div', null, '', el('b', n), el('span', L.resumen[i]))));
    V.append(tarjeta(el('h3', pon(L.diaDe, panel.dia)), barra, cifras));
    if (p.dias >= 30) V.append(tarjeta(el('h2', L.plan30)));
    else V.append(tarjeta(el('p', (panel.hecho_hoy ? L.proxima : L.tareaHoy) + ' · ' + panel.tarea.tiempo, 'dim chico'), el('h2', panel.tarea.titulo), botones(boton(L.verTarea, () => ir('item', `dia-${String(panel.dia).padStart(2, '0')}`), 'oro'), boton(L.conAsis, () => mandar(pon(L.pedir, panel.tarea.titulo))))));
    const toca = panel.contactos.filter(c => c.toca);
    if (toca.length) V.append(el('h2', L.toca), el('div', null, 'lista', ...toca.map(c => fila(null, c.nombre, [L.etapas[c.etapa], c.paso].filter(Boolean).join(' · '), () => ir('persona', c.id)))));
    V.append(el('h2', L.accesos));
    const a = el('div', null, 'accesos');
    [['crear', L.crearClase, 'crear'], ['programa', L.seg.dia, 'programa', 'dia'], ['clase', L.seg.clase, 'programa', 'clase'], ['mensaje', L.seg.mensaje, 'programa', 'mensaje'], ['estrella', L.misClases, 'clases'], ['precio', L.calc, 'calc'], ['curso', L.curso, 'curso'], ['guia', L.seg.guia, 'programa', 'guia'], ['lugar', L.dir, 'dir'], ['contacto', L.contacto, 'contacto']]
      .forEach(([i, t, v, arg]) => { const b = boton(null, () => ir(v, arg)); b.append(icono(i), el('span', t)); a.append(b) });
    V.append(a); return pon(L.hola, panel.nombre);
  },

  rango(V){
    const p = panel.puntaje, c = el('div', null, 'rangos');
    L.rangos.forEach((r, i) => c.append(el('div', null, i < p.rango ? 'si' : '', insignia(i + 1, i + 1 < p.rango ? 1 : i + 1 === p.rango ? avance() : 0), el('span', r), el('br'), el('span', RANGOS[i], 'dim'))));
    const g = insignia(p.rango, avance(), 168); g.style.margin = '8px auto 0'; g.style.maxWidth = '100%';
    const t = el('div', null, '', el('b', L.rangos[p.rango - 1]), el('p', pon(L.puntos, p.puntos)), el('p', p.rango >= 5 ? L.maximo : pon(L.faltan, RANGOS[p.rango] - p.puntos, L.rangos[p.rango]), 'dim'));
    t.style.textAlign = 'center'; t.firstChild.className = 'precio';
    V.append(g, t, tarjeta(c), tarjeta(el('h2', L.suma), puntos(L.sumaL))); return L.rangoT;
  },

  programa(V, seg = 'dia'){
    const s = el('div', null, 'pasar');
    for (const k in L.seg) { const b = boton(L.seg[k], () => { actual().arg = k; actual().y = 0; pintar() }, 'op'); if (k === seg) b.setAttribute('aria-current', 'true'); s.append(b) }
    V.append(s);
    if (seg === 'clase') { const b = boton(null, () => ir('crear'), 'heroe'), d = el('div', null, '', el('b', L.crearClase), el('span', L.crearClaseP, 'dim')); d.firstChild.style.fontSize = '21px'; b.append(d, icono('ir')); V.append(b, el('div', null, 'lista', fila(null, L.misClases, null, () => ir('clases')))) }
    conDatos(V, traerPrograma, todo => {
      const items = todo.filter(i => i.tipo === seg).sort((a, b) => a.orden - b.orden), lista = (titulo, g, f) => { if (titulo) V.append(el('h2', titulo)); V.append(el('div', null, 'lista', ...g.map(f))) };
      const abrir = i => () => abierto(i) ? ir('item', i.clave) : ir('plan');
      if (seg === 'dia') FASES.forEach((f, n) => lista(L.fases[n], items.filter(i => i.meta.phase === f), i => {
        const si = panel.hechos.includes(i.orden), c = el('span', si ? null : i.orden, 'num' + (si ? ' si' : i.orden === panel.dia ? ' hoy' : '')); if (si) c.append(icono('si'));
        return fila(c, i.titulo, si ? L.hecha : i.meta.time, abrir(i), abierto(i) ? 'ir' : 'candado') }));
      else if (seg === 'clase') CURSOS.forEach((c, n) => lista(L.cursos[n], items.filter(i => i.meta.course === c), i => fila(el('span', i.meta.week, 'num'), sinSemana(i.titulo), pon(L.semana, i.meta.week), abrir(i), abierto(i) ? 'ir' : 'candado')));
      else if (seg === 'mensaje') Object.keys(L.usos).forEach(u => lista(L.usos[u], items.filter(i => i.meta.use === u), i => fila(null, i.titulo.replace(/^.*?(?:\s[—–-]\s|:\s)/, ''), null, abrir(i), abierto(i) ? 'ir' : 'candado')));
      else lista(null, items, i => fila(null, i.titulo, null, abrir(i)));
    });
    return L.tabs[1];
  },

  item(V, clave){
    conDatos(V, traerPrograma, todo => {
      const i = todo.find(x => x.clave === clave), h = el('h2', i.tipo === 'clase' ? sinSemana(i.titulo) : i.titulo); h.style.fontSize = '27px';
      if (!abierto(i)) { pila.pop(); return ir('plan') }
      if (i.tipo === 'dia') {
        const si = panel.hechos.includes(i.orden), b = boton(si ? L.desmarcar : L.marcar, async () => { if (await guardar('dia', { dia: i.orden, si: !si }, b)) pintar() }, si ? '' : 'oro');
        V.append(el('p', `${pon(L.diaDe, i.orden)} · ${i.meta.time}`, 'dim'), h, textoLargo(i.texto), botones(boton(L.conAsis, () => mandar(pon(L.pedir, i.titulo))), b));
      } else if (i.tipo === 'clase') {
        const otra = () => { borradorClase = { base: i }; ir('crear') };
        V.append(el('p', `${L.cursos[CURSOS.indexOf(i.meta.course)]} · ${pon(L.semana, i.meta.week)}`, 'dim'), h, botones(boton(L.enMia, otra, 'oro')), textoLargo(i.texto), botones(boton(L.enMia, otra, 'oro')));
      } else if (i.tipo === 'mensaje') {
        const l = i.texto.split('\n'), tono = l.length > 1 && /[::]/.test(l[0].slice(0, 20)) ? l.shift() : '', cuerpo = l.join('\n').trim();
        V.append(h, tono ? textoLargo(tono) : '', paraMandar(cuerpo), boton(L.personal, () => mandar(pon(L.pidePers, '\n' + cuerpo)), 'oro'));
      } else V.append(h, textoLargo(i.texto), i.clave === 'guia-02' ? boton(L.calc, () => ir('calc'), 'oro') : '');
    });
    return L.seg[{ dia:'dia', cla:'clase', msg:'mensaje', gui:'guia' }[clave.slice(0, 3)]];
  },

  crear(V){
    const p = panel.perfil || {}, b = borradorClase, base = b.base;
    const tema = entrada(b.tema, 'text', 200), trad = entrada(b.trad ?? (p.tradicion || p.ensena), 'text', 200, L.ensenaPh), pub = entrada(b.pub ?? p.publico, 'text', 200), extra = entrada(b.extra, 'area', 600);
    const previa = parseInt(p.duracion), dur = opciones(L.duracion, [15, 30, 45, 60, 90].map(n => [n, pon(L.min, n)]), b.dur || ([15, 30, 45, 60, 90].includes(previa) ? previa : 30));
    const enviar = boton(L.escribirClase, () => {
      const datos = [[L.tema, tema.value], [L.tradicion, trad.value], [L.publico, pub.value], [L.duracion, pon(L.min, dur.valor())], [L.extra, extra.value]].filter(x => x[1].trim()).map(x => `${x[0]}: ${x[1].trim()}`);
      const perfil = { duracion: String(dur.valor()) }; if (trad.value.trim()) perfil.tradicion = trad.value.trim(); if (pub.value.trim()) perfil.publico = pub.value.trim();
      llamar('guardar', { perfil }).then(r => r.ok && ponerPanel(r.panel), () => {}); borradorClase = {};
      mandar([L.pideClase, ...datos, base && `${L.base}: ${base.titulo}\n${base.texto}`].filter(Boolean).join('\n').slice(0, 3950));
    }, 'oro');
    V.append(el('p', L.crearClaseP, 'dim'), base ? tarjeta(el('p', L.base, 'dim chico'), el('h3', base.titulo)) : '',
      el('div', null, '', base ? null : campo(L.tema, tema), campo(L.tradicion, trad), campo(L.publico, pub), dur, campo(`${L.extra} (${L.opcional})`, extra)), botones(enviar));
    return L.crearClase;
  },

  clases(V){
    conDatos(V, async () => misClases || (misClases = (await llamar('clases')).datos), d => {
      if (!d.length) V.append(el('p', L.sinClases, 'dim')); else V.append(el('div', null, 'lista', ...d.map(c => fila(null, c.titulo, null, () => ir('miclase', c)))));
      V.append(boton(L.crearClase, () => { borradorClase = {}; ir('crear') }, 'oro'));
    });
    return L.misClases;
  },
  miclase(V, c){
    const h = el('h2', c.titulo), b = boton(L.copiar, async () => { if (await copiar(c.texto)) aviso(L.copiado) }, 'oro');
    const q = boton(L.quitarClase, () => confirmar(q, async si => { if (await guardar('clase', { borrar: c.id }, si)) { misClases = null; volver() } }), 'peligro');
    V.append(h, botones(b), textoLargo(c.texto.startsWith(c.titulo + '\n') ? c.texto.slice(c.titulo.length) : c.texto), botones(q)); return L.misClases;
  },

  gente(V, filtro){
    V.append(boton(L.agregar, () => ir('persona'), 'oro'));
    if (!panel.contactos.length) { V.append(tarjeta(el('p', L.nadie, 'dim'))); return L.tabs[3] }
    const s = el('div', null, 'pasar'), usar = ETAPAS.filter(e => panel.contactos.some(c => c.etapa === e)); if (!usar.includes(filtro)) filtro = undefined;
    [undefined, ...usar].forEach(k => { const b = boton(k ? `${L.etapas[k]} · ${panel.contactos.filter(c => c.etapa === k).length}` : `${L.todas} · ${panel.contactos.length}`, () => { actual().arg = k; pintar() }, 'op'); if (k === filtro) b.setAttribute('aria-current', 'true'); s.append(b) });
    V.append(s, el('div', null, 'lista', ...panel.contactos.filter(c => !filtro || c.etapa === filtro).map(c => fila(el('span', [...c.nombre][0].toUpperCase(), 'num' + (c.toca ? ' hoy' : '')), c.nombre, [L.etapas[c.etapa], c.paso, c.fecha && fecha(c.fecha)].filter(Boolean).join(' · '), () => ir('persona', c.id)))));
    return L.tabs[3];
  },
  persona(V, id){
    const c = panel.contactos.find(x => x.id === id), nombre = entrada(c?.nombre, 'text', 80), et = opciones(L.etapa, ETAPAS.map(e => [e, L.etapas[e]]), c?.etapa || 'curioso'), paso = entrada(c?.paso), cuando = entrada(c?.fecha, 'date'), nota = entrada(c?.nota, 'area', 400);
    const g = boton(L.guardar, async () => {
      const n = (c?.nombre || nombre.value).trim(); if (!n) return nombre.focus();
      if (!c && panel.contactos.some(x => x.nombre.toLowerCase() === n.toLowerCase())) return aviso(L.yaEsta);
      if (await guardar('guardar', { contactos: [{ nombre: n, etapa: et.valor(), proximo_paso: paso.value.trim() || null, proxima_fecha: cuando.value || null, nota: nota.value.trim() }] }, g)) { if (!$('aviso').classList.contains('ver')) aviso(L.guardado); volver() }
    }, 'oro');
    if (c) V.append(boton(pon(L.escribir, c.nombre), () => mandar(pon(L.escribir, c.nombre)))); 
    V.append(el('div', null, '', c ? null : campo(L.pNombre, nombre), et, campo(L.paso, paso), campo(L.cuando, cuando), campo(`${L.notaL}. ${L.sinSalud}`, nota)), botones(g));
    if (c) { const q = boton(L.quitar, () => confirmar(q, async si => { if (await guardar('guardar', { contactos: [{ nombre: c.nombre, borrar: true }] }, si)) volver() }), 'peligro'); V.append(botones(q)) }
    return c ? c.nombre : L.nuevaP;
  },

  curso(V){
    const c = panel.curso || {}, n = entrada(c.nombre, 'text', 100), p = entrada(c.precio, 'number'), m = entrada(c.moneda, 'text', 12, 'USD'), l = entrada(c.lugares, 'number'), i = entrada(c.inicio, 'date');
    const g = boton(L.guardar, async () => { if (await guardar('guardar', { curso: { nombre: n.value.trim() || null, precio: +p.value || null, moneda: m.value.trim() || null, lugares: +l.value || null, inicio: i.value || null } }, g)) { aviso(L.guardado); volver() } }, 'oro');
    V.append(campo(L.cNombre, n), el('div', null, 'dos', campo(L.precioL, p), campo(L.moneda, m), campo(L.lugaresL, l), campo(L.inicio, i)), botones(g, boton(L.calc, () => ir('calc')))); return L.curso;
  },
  calc(V){
    const c = panel.curso || {}, meta = entrada('', 'number'), per = opciones(L.meta, [['mes', L.porMes], ['curso', L.porCurso]], 'mes', () => sacar()), costos = entrada('', 'number'), lug = entrada(c.lugares || 8, 'number'), min = entrada('', 'number');
    const res = el('p', '–', 'precio'), baja = el('p', L.bajo, 'dim'), usar = boton(L.usar, async () => { if (await guardar('guardar', { curso: { precio: valor, lugares: +lug.value } }, usar)) { aviso(L.guardado); pila.pop(); ir('curso') } }, 'oro'); let valor = 0;
    // Un curso de seis semanas se cobra una vez: una meta mensual se multiplica por 1,4.
    function sacar(){ valor = +lug.value > 0 && +meta.value > 0 ? Math.ceil((+meta.value * (per.valor() === 'mes' ? 1.4 : 1) + +costos.value) / +lug.value) : 0; res.textContent = valor ? `${c.moneda || ''} ${numero(valor)}`.trim() : '–'; usar.disabled = !valor; baja.hidden = !(valor && valor < +min.value) }
    [meta, costos, lug, min].forEach(i => i.oninput = sacar); meta.setAttribute('aria-label', L.meta); per.append(meta); meta.style.marginTop = '10px'; per.querySelector('label').after(meta);
    V.append(el('p', L.calcP, 'dim'), per, el('div', null, 'dos', campo(L.lugaresL, lug), campo(L.costos, costos), campo(L.minimo, min)), tarjeta(el('p', L.resultado, 'dim'), res, baja, botones(usar))); sacar(); return L.calc;
  },

  dir(V){
    conDatos(V, async () => { const r = await llamar('lugares'); if (!r.ok) throw 0; return r.datos }, d => {
      const ficha = l => { const web = l.web && (/^https?:/i.test(l.web) ? l.web : 'https://' + l.web); return tarjeta(el('p', [L.tipos[l.tipo], l.ciudad, l.pais].filter(Boolean).join(' · '), 'dim chico'), el('h2', l.nombre), l.descripcion && el('p', l.descripcion), web && enlace(web.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''), web)) };
      V.append(el('p', L.dirP, 'dim'), boton(panel.lugar ? L.miLugar : L.sumar, () => ir('lugar'), 'oro'));
      if (d.pendientes?.length) { V.append(el('h2', L.revisar)); d.pendientes.forEach(l => { const f = ficha(l), v = si => async e => { if (await guardar('revisar', { id: l.id, si }, e.currentTarget)) pintar() }; f.append(botones(boton(L.aprobar, v(true), 'oro'), boton(L.rechazar, v(false)))); V.append(f) }) }
      if (!d.lista.length) V.append(tarjeta(el('p', L.dirVacio, 'dim'))); else d.lista.forEach(l => V.append(ficha(l)));
    });
    return L.dir;
  },
  lugar(V){
    const l = panel.lugar || {}, n = entrada(l.nombre, 'text', 80), t = opciones(L.tipo, Object.entries(L.tipos), l.tipo || 'centro'), ci = entrada(l.ciudad, 'text', 60), pa = entrada(l.pais, 'text', 60), w = entrada(l.web, 'url', 200), d = entrada(l.descripcion, 'area', 300);
    const g = boton(L.guardar, async () => { if (!n.value.trim()) return n.focus(); if (await guardar('lugar', { nombre: n.value, tipo: t.valor(), ciudad: ci.value, pais: pa.value, web: w.value.trim(), descripcion: d.value }, g)) { aviso(L.lEstado.pendiente); volver() } }, 'oro');
    if (l.estado) V.append(tarjeta(el('p', L.lEstado[l.estado])));
    V.append(el('p', L.lAviso, 'dim'), campo(L.lNombre, n), t, el('div', null, 'dos', campo(L.ciudad, ci), campo(L.pais, pa)), campo(`${L.web} (${L.opcional})`, w), campo(L.desc, d), botones(g));
    if (l.estado) { const q = boton(L.lQuitar, () => confirmar(q, async si => { if (await guardar('lugar', { borrar: true }, si)) volver() }), 'peligro'); V.append(botones(q)) }
    return L.miLugar;
  },

  plan(V){
    const m = panel.mensajes, pago = panel.plan === 'pago' && panel.completo, C = self.NATIVA?.compras, aca = actual(),
      vender = !panel.completo || (panel.plan === 'equipo' && C); // el equipo también ve la compra, para poder probarla
    V.append(el('div', null, 'tarjeta', el('p', L.planT, 'dim chico'), el('h2', L.planes[panel.completo ? panel.plan : 'gratis']), el('p', pon(L.usados, m.usados, m.tope), 'dim'), pago && C && botones(boton(L.administrar, () => C.administrar()))));
    const full = tarjeta(el('h2', L.fullT), vender ? el('p', L.precio, 'precio') : null, puntos(L.fullL)); V.append(full);
    if (vender) {
      if (!C) full.append(el('p', L.pronto, 'dim'));
      else C.producto().then(p => {
        if (actual() !== aca) return;
        if (!p) return full.append(el('p', L.pronto, 'dim'));
        full.querySelector('.precio').textContent = p.priceString;
        const b = boton(L.comprar, async () => {
          b.disabled = true; b.textContent = L.comprando;
          try { const t = await C.comprar(); if (t) await registrar(t, true) } catch { aviso(L.compraE); full.append(el('p', L.compraE, 'dim')) }
          b.disabled = false; b.textContent = L.comprar;
        }, 'oro');
        full.append(botones(b), el('p', pon(L.renueva, p.priceString), 'dim chico'));
      });
      if (C) { const r = boton(L.restaurar, () => restaurar(r), 'leve'); V.append(r) }
    }
    V.append(tarjeta(el('h2', L.gratisT), puntos(L.gratisL)), el('p', null, 'chico', enlace(L.terminos, TERMINOS), ' · ', enlace(L.priv, `${PRIVACIDAD}#${lengua}`))); return L.planT;
  },
  contacto(V){
    V.append(tarjeta(el('p', L.contactoP), botones(enlace('WhatsApp', `https://wa.me/${CONTACTO.wa}?text=${encodeURIComponent('Meditation OS: ')}`, 'boton oro'), enlace(L.mail, `mailto:${CONTACTO.mail}?subject=Meditation%20OS`, 'boton'))), el('p', CONTACTO.mail, 'dim')); return L.contacto;
  },
  perfil(V){
    const p = panel.perfil || {}, ks = [['ensena', L.ensena], ['tradicion', L.tradicion], ['publico', L.publico], ['lugar', L.donde]].map(([k, t]) => [k, t, entrada(p[k], 'text', 200)]);
    const g = boton(L.guardar, async () => { if (await guardar('guardar', { perfil: Object.fromEntries(ks.map(([k, , i]) => [k, i.value.trim() || null])) }, g)) { aviso(L.guardado); volver() } }, 'oro');
    V.append(el('p', L.comoP, 'dim'), ...ks.map(([, t, i]) => campo(t, i)), botones(g)); return L.comoEnseno;
  },
  yo(V){
    const p = panel.puntaje, h = boton(null, () => ir('rango'), 'heroe'), d = el('div', null, '', el('b', panel.nombre), el('span', `${L.rangos[p.rango - 1]} · ${pon(L.puntos, p.puntos)}`)); h.append(insignia(p.rango, avance(), 76), d);
    V.append(h, el('div', null, 'lista', fila(icono('clase'), L.comoEnseno, panel.perfil?.tradicion || panel.perfil?.ensena, () => ir('perfil')), fila(icono('curso'), L.curso, panel.curso?.nombre, () => ir('curso')), fila(icono('estrella'), L.misClases, null, () => ir('clases')), fila(icono('precio'), L.calc, null, () => ir('calc'))),
      el('div', null, 'lista', fila(icono('programa'), L.planT, L.planes[panel.completo ? panel.plan : 'gratis'], () => ir('plan')), fila(icono('lugar'), L.dir, panel.pendientes ? `${L.revisar}: ${panel.pendientes}` : panel.lugar ? `${panel.lugar.nombre} · ${L.lEstado[panel.lugar.estado]}` : null, () => ir('dir')), fila(icono('contacto'), L.contacto, null, () => ir('contacto')), BOT && fila(icono('enviar'), panel.telegram ? 'Telegram' : L.tg, panel.telegram ? L.tgOk : null, () => window.open(`https://t.me/${BOT}${panel.telegram ? '' : '?start=' + codigo}`, '_blank', 'noopener'))),
      campo(L.idioma, idiomas(cambiarIdioma)), el('div', null, 'lista', fila(icono('yo'), L.cuenta, null, () => ir('cuenta')))); return L.tabs[4];
  },
  cuenta(V){
    const copiarla = () => boton(L.copiarClave, async () => { if (await copiar(codigo)) aviso(L.copiado) });
    const s = boton(L.salir, () => { const c = el('div', null, 'tarjeta', el('p', L.salirP), botones(copiarla(), boton(L.salir, () => salir(), 'peligro'), boton(L.no, pintar))); s.replaceWith(c) });
    const b = boton(L.borrar, () => { const p = el('p', L.borrarP), si = boton(L.borrarSi, async () => { si.disabled = true; try { if ((await llamar('borrar')).ok) return salir(L.borrado) } catch {} si.disabled = false; p.textContent = L.errorG }, 'peligro'), c = el('div', null, 'tarjeta', p, botones(si, boton(L.no, pintar))); b.replaceWith(c); c.scrollIntoView({ block: 'nearest' }) }, 'peligro');
    V.append(tarjeta(botones(copiarla()), el('p', L.claveNota, 'dim')), el('p', null, '', enlace(L.priv, `${PRIVACIDAD}#${lengua}`)), botones(s), botones(b)); return L.cuenta;
  }
};
function confirmar(b, fn){ const si = boton(b.textContent, () => fn(si), 'peligro'), caja = b.parentNode, no = boton(L.no, () => caja.replaceChildren(b)); caja.replaceChildren(si, no) ; no.focus() }

// ---------- Compra ----------
// Manda la compra al servidor, que la comprueba con Apple o con Google. Una compra es de una sola cuenta.
async function registrar(prueba, avisar){
  const r = await (await fetch(URL_COMPRA, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ codigo, ...prueba }), signal: AbortSignal.timeout(30000) })).json();
  if (!r.ok) throw new Error(r.error);
  if (!codigo) { codigo = r.codigo; return abrir() }
  if (r.codigo !== codigo) {
    if (avisar) { ir('plan'); $('vista').prepend(tarjeta(el('p', L.otraCuenta), botones(boton(L.irOtra, () => { codigo = r.codigo; abrir() }, 'oro')))) }
    return;
  }
  const antes = panel.completo; ponerPanel(r.panel); if (panel.completo !== antes) programa = null;
  if (avisar) { aviso(L.gracias); pintar() }
}
async function restaurar(b){
  b.disabled = true;
  try { await NATIVA.compras.restaurar(); const t = await NATIVA.compras.vigente(); if (t) await registrar(t, true); else aviso(L.sinCompra) } catch { aviso(L.compraE) }
  b.disabled = false;
}
// Al abrir, sin molestar: así una renovación o una compra que quedó a medias se anota sola.
async function revisarCompra(){ try { if (!['gratis', 'pago'].includes(panel.plan)) return; const t = await self.NATIVA?.compras?.vigente(); if (t && panel) await registrar(t) } catch {} }

// ---------- Chat ----------
function paraMandar(texto){
  const c = el('div', null, 'copiar'), d = el('div'); c.append(el('p', texto));
  const b = boton(L.copiar, async () => {
    if (await copiar(texto)) { b.textContent = L.copiado; setTimeout(() => b.textContent = L.copiar, 1800) }
    else { const r = document.createRange(); r.selectNodeContents(c.firstChild); const s = getSelection(); s.removeAllRanges(); s.addRange(r) }
  }, 'oro');
  d.append(b, boton(L.wa, () => window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank', 'noopener'))); c.append(d); return c;
}
function burbuja(){ const g = el('div', null, 'glo'), cara = el('img', null, 'cara'); cara.src = 'icon.png'; cara.alt = ''; return el('div', null, 'm', cara, g) }
function mensaje(rol, texto){
  let m;
  if (rol === 'profe') { const p = el('p', texto); if (texto.length > 320) { p.className = 'corto'; p.onclick = () => p.classList.toggle('corto') } m = el('div', null, 'm profe', p) }
  else {
    m = burbuja(); const g = m.lastChild;
    // Los mensajes para mandar vienen entre dos líneas "---". Si falta la segunda, se muestra como texto común.
    const partes = texto.split(/^\s*-{3,}\s*$/m), pares = partes.length % 2 === 1;
    partes.forEach((p, i) => { p = p.trim(); if (p) g.append(pares && i % 2 === 1 ? paraMandar(p) : el('p', p)) });
    if (rol === 'asistente') {
      const pie = el('div', null, 'pie');
      if (texto.length > 1100) { const gc = boton(L.guardarClase, async () => { const limpio = texto.replace(/^\s*-{3,}\s*$/gm, '').trim(); if (await guardar('clase', { titulo: tituloDe(limpio), texto: limpio }, gc)) { gc.textContent = L.guardado; misClases = null } }, 'leve'); gc.style.color = 'var(--gold-bright)'; pie.append(gc) }
      const b = boton(L.reportar, async () => { b.disabled = true; try { if ((await llamar('reportar', texto.slice(0, 4900))).ok) b.textContent = L.reportado; else b.disabled = false } catch { b.disabled = false } }, 'leve');
      pie.append(b); g.append(pie);
    }
  }
  $('lista').append(m); return m;
}
// El título de una clase guardada: la primera línea corta que no sea una frase de saludo.
function tituloDe(t){ const l = t.split('\n').map(x => x.trim()).filter(Boolean); return (l.slice(0, 4).find(x => x.length < 90 && !/[.!:?;…]$/.test(x)) || l[0]).slice(0, 90) }
function bajar(nodo){ if (nodo && nodo.offsetHeight > $('lista').clientHeight * .8) nodo.scrollIntoView({ block:'start' }); else $('lista').scrollTop = 1e9 }
function pintarHistorial(){
  $('lista').replaceChildren();
  if (!historial.length) { const m = mensaje('saludo', pon(L.saludo, panel.nombre)), i = el('div', null, 'ideas'); L.ideas.forEach((t, n) => i.append(boton(t, () => n === 1 ? ir('crear') : mandar(t)))); m.lastChild.append(i) }
  historial.forEach(x => mensaje(x.rol, x.texto)); bajar();
}
async function mandar(texto){
  texto = texto.trim(); if (!texto) return;
  if (actual().v !== 'chat') ir('chat');
  if (ocupado) { if (!$('t')?.value && $('t')) { $('t').value = texto; alto() } return }
  ocupado = true; pintarCaja();
  document.querySelectorAll('.ideas,[data-error]').forEach(e => e.remove());
  const mio = mensaje('profe', texto), espera = burbuja(), pt = el('div', null, 'puntitos', el('i'), el('i'), el('i')); pt.setAttribute('role', 'img'); pt.setAttribute('aria-label', L.pensando); espera.lastChild.append(pt); $('lista').append(espera); bajar();
  let quedo = '';
  try {
    const r = await llamar('mensaje', texto); espera.remove();
    if (!r.ok || !r.respuesta) throw new Error(r.error);
    if (r.tope) { mensaje('saludo', r.respuesta).lastChild.append(boton(L.verPlan, () => ir('plan'), 'oro')); bajar() }
    else { historial.push({ rol:'profe', texto }, { rol:'asistente', texto:r.respuesta }); bajar(mensaje('asistente', r.respuesta)) }
    if (r.panel) { ponerPanel(r.panel); if (actual().v !== 'chat' && TABS.includes(actual().v)) pintar() }
  } catch { quedo = texto; espera.remove(); mio.remove(); mensaje('error', L.error).dataset.error = 1; bajar() }
  ocupado = false; pintarCaja(quedo);
  if (matchMedia('(pointer:fine)').matches && actual()?.v === 'chat') $('t').focus();
}
function alto(){ const t = $('t'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 160) + 'px' }
function redondo(ic, nombre, fn, clase = ''){ const b = boton(null, fn, 'redondo ' + clase); b.append(icono(ic)); b.setAttribute('aria-label', nombre); return b }
// La caja de abajo: escribir, grabar o esperar. El botón es un micrófono hasta que hay texto.
function pintarCaja(texto){
  const C = $('caja');
  if (grabacion) {
    const hora = el('b', '0:00'), g = el('div', null, '', el('i'), hora, el('span', L.grabando, 'dim')); g.id = 'graba'; grabacion.hora = hora;
    return C.replaceChildren(redondo('no', L.no, () => soltarAudio(false)), g, redondo('enviar', L.enviar, () => soltarAudio(true), 'oro'));
  }
  const antes = texto || $('t')?.value || '', t = el('textarea'); t.id = 't'; t.rows = 1; t.maxLength = 4000; t.placeholder = L.ph; t.setAttribute('aria-label', L.ph); t.value = antes;
  const e = redondo('enviar', L.enviar, () => { const v = t.value; if (!v.trim() || ocupado) return; t.value = ''; mandar(v) }, 'oro'), m = redondo('mic', L.grabar, grabar, 'oro'); e.disabled = m.disabled = ocupado;
  const cual = () => { const hay = !!t.value.trim() || !puedeGrabar; e.hidden = !hay; m.hidden = hay };
  t.oninput = () => { alto(); cual() };
  t.onkeydown = k => { if (k.key === 'Enter' && !k.shiftKey && !k.isComposing && matchMedia('(pointer:fine)').matches) { k.preventDefault(); e.click() } };
  t.onfocus = () => { if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('teclado') }; t.onblur = () => document.body.classList.remove('teclado');
  // Tocar los botones no saca el foco del texto, para que la pantalla no salte.
  [e, m].forEach(b => b.onpointerdown = x => x.preventDefault());
  C.replaceChildren(t, m, e); cual(); alto();
}

// ---------- Audio ----------
const FORMATOS = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
const puedeGrabar = !!(navigator.mediaDevices?.getUserMedia && self.MediaRecorder);
let grabacion = null, pidiendo = false;
async function grabar(){
  if (grabacion || ocupado || pidiendo) return; pidiendo = true;
  let pista; try { pista = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } }) } catch { return aviso(L.micNo) } finally { pidiendo = false }
  const mimeType = FORMATOS.find(f => MediaRecorder.isTypeSupported(f)), r = new MediaRecorder(pista, { mimeType, audioBitsPerSecond: 32000 }), trozos = [], g = grabacion = { r, pista, mandar: false, desde: Date.now() };
  r.ondataavailable = e => { if (e.data.size) trozos.push(e.data) };
  r.onstop = () => { pista.getTracks().forEach(t => t.stop()); clearInterval(g.reloj); grabacion = null; const largo = Date.now() - g.desde; if (g.mandar && largo > 700) pasarATexto(new Blob(trozos, { type: r.mimeType || mimeType })); else pintarCaja() };
  g.reloj = setInterval(() => { const s = Math.floor((Date.now() - g.desde) / 1000); g.hora.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= MAX_AUDIO) soltarAudio(true) }, 250);
  r.start(1000); pintarCaja();
}
function soltarAudio(si){ if (!grabacion) return; grabacion.mandar = si; if (grabacion.r.state !== 'inactive') grabacion.r.stop() }
async function pasarATexto(blob){
  ocupado = true; pintarCaja(); document.querySelectorAll('[data-error]').forEach(e => e.remove());
  const e = el('p', L.escuchando + '…', 'dim chico'); e.style.textAlign = 'right'; $('lista').append(e); bajar();
  let texto = '', fallo = '';
  try {
    const b64 = await new Promise((si, no) => { const f = new FileReader(); f.onload = () => si(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(blob) });
    const r = await llamar('audio', '', { audio: b64, idioma: lengua, tipo: blob.type.split(';')[0].replace('video/', 'audio/') });
    if (r.ok && r.datos?.trim()) texto = r.datos.trim(); else fallo = L.audioE;
  } catch { fallo = L.redT }
  e.remove(); ocupado = false; pintarCaja();
  if (texto) { if (actual()?.v === 'chat') mandar(texto); else if (panel) { $('t').value = texto; pintarCaja() } } else { mensaje('error', fallo).dataset.error = 1; bajar() }
}

// ---------- Entrar y salir ----------
function sacarCodigo(t){ return (t.trim().match(/(?:^|[#=\s])([0-9a-f]{64})$/i)?.[1] || '').toLowerCase() }
function puerta(cual, nota){
  document.querySelector('header').hidden = document.querySelector('main').hidden = document.querySelector('nav').hidden = true;
  $('puerta').hidden = false; document.documentElement.lang = lengua;
  const C = $('pc'); C.replaceChildren();
  if (cual === 'cargando') return C.append(el('p', L.cargando + '…'));
  const logo = el('img'); logo.src = 'icon.png'; logo.alt = ''; C.append(logo);
  const priv = enlace(L.priv, `${PRIVACIDAD}#${lengua}`);
  if (cual === 'red') return C.append(el('h1', L.redT), el('p', L.redP), boton(L.otra, abrir, 'oro'));
  if (cual === 'ok') return C.append(el('h1', L.okT), ...L.okP.map(t => el('p', t)), boton(L.okB, () => { guardado.poner('os_acepto', '1'); entrar() }, 'oro'), priv);
  const n = nota ? el('p', nota) : null; if (n) n.style.color = 'var(--gold-bright)';
  if (cual === 'clave') {
    const i = entrada('', 'text', 400); i.autocomplete = 'off'; i.autocapitalize = 'off'; i.spellcheck = false;
    const va = () => { if (!i.value.trim()) return i.focus(); codigo = sacarCodigo(i.value); codigo ? abrir() : puerta('clave', L.claveMal) }; i.onkeydown = e => { if (e.key === 'Enter') va() };
    return C.append(el('h1', L.tengo), ...[n].filter(Boolean), el('p', L.claveP), campo(L.clave, i), boton(L.entrar, va, 'oro'), boton(L.atras, () => puerta('bien')));
  }
  const nombre = entrada(puerta.nombre, 'text', 60), que = entrada(puerta.que, 'text', 200, L.ensenaPh); nombre.autocomplete = 'given-name';
  const guardarLo = () => { puerta.nombre = nombre.value; puerta.que = que.value };
  const b = boton(L.crear, async () => {
    if (!nombre.value.trim()) return nombre.focus(); guardarLo(); b.disabled = true;
    try { codigo = ''; const r = await llamar('crear', { nombre: nombre.value.trim(), idioma: lengua, ensena: que.value.trim() }); if (!r.ok || !r.codigo) throw 0; codigo = r.codigo; guardado.poner('os_codigo', codigo); panel = r.panel; historial = []; puerta('ok') }
    catch { b.disabled = false; if (!C.querySelector('[role=alert]')) { const e = el('p', L.crearE); e.setAttribute('role', 'alert'); b.before(e) } }
  }, 'oro');
  C.append(...[n].filter(Boolean), el('h1', L.bienT), el('p', L.bienP), campo(L.nombre, nombre), campo(L.ensena, que), b, campo(L.idioma, idiomas(v => { guardarLo(); lengua = v; L = TXT[v]; guardado.poner('os_idioma', v); puerta('bien') })), ...(self.NATIVA?.compras ? [(() => { const r = boton(L.yaCompre, () => { codigo = ''; restaurar(r) }, 'leve'); return r })()] : []), boton(L.tengo, () => { guardarLo(); puerta('clave') }, 'leve'), priv);
}
function ponerIdioma(){
  lengua = TXT[panel.idioma] ? panel.idioma : 'en'; L = TXT[lengua]; document.documentElement.lang = lengua; guardado.poner('os_idioma', lengua);
  $('nota').textContent = L.nota; $('volver').replaceChildren(icono('volver'));
  const N = document.querySelector('nav'); N.replaceChildren(...TABS.map((t, i) => { const b = boton(null, () => ir(t)); b.append(icono(t), el('span', L.tabs[i])); return b }));
  pintarFicha(); pintarHistorial(); pintarCaja();
}
function salir(nota){
  soltarAudio(false); guardado.poner('os_codigo', null); guardado.poner('os_acepto', null); codigo = ''; panel = programa = misClases = null; historial = []; pila = []; borradorClase = {}; puerta.nombre = puerta.que = ''; $('lista').replaceChildren(); $('caja').replaceChildren(); $('vista').replaceChildren();
  history.replaceState(null, '', location.pathname + location.search); puerta('bien', nota);
}
async function abrir(){
  puerta('cargando');
  try {
    const r = await llamar('estado');
    if (!r.ok) { if (r.error !== 'codigo') return puerta('red'); guardado.poner('os_codigo', null); return puerta('clave', L.claveMal) }
    guardado.poner('os_codigo', codigo); panel = r.panel; historial = r.historial || []; programa = misClases = null;
    lengua = TXT[panel.idioma] ? panel.idioma : 'en'; L = TXT[lengua];
    guardado.leer('os_acepto') ? entrar() : puerta('ok');
  } catch { puerta('red') }
}
function entrar(){
  $('puerta').hidden = true; document.querySelector('header').hidden = document.querySelector('main').hidden = document.querySelector('nav').hidden = false;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  ponerIdioma(); ir('hoy'); traerPrograma().catch(() => {}); revisarCompra();
}
async function cambiarIdioma(v, sel){
  if (ocupado) { sel.value = lengua; return } sel.disabled = true;
  try { const r = await llamar('idioma', v); if (r.ok) { panel = r.panel; programa = null; ponerIdioma(); traerPrograma().catch(() => {}); return pintar() } } catch {}
  aviso(L.errorG); pintar();
}
function empezar(){
  // Los accesos viejos, con el código en la dirección, siguen sirviendo.
  const h = location.hash.slice(1); codigo = /^[0-9a-f]{64}$/.test(h) ? h : guardado.leer('os_codigo') || '';
  codigo ? abrir() : puerta('bien');
}
$('volver').onclick = volver; $('ficha').onclick = () => ir('rango'); $('f').onsubmit = e => e.preventDefault();
addEventListener('hashchange', () => { if (location.hash.length > 1) empezar() });
// El teclado del teléfono achica solo la parte visible: la página se ajusta a ella para que el cuadro de texto no quede tapado.
if (window.visualViewport) { const v = visualViewport; v.addEventListener('resize', () => { if (v.scale > 1.01) return; const l = $('lista'), abajo = l.scrollHeight - l.scrollTop - l.clientHeight < 60; document.body.style.height = v.height + 'px'; scrollTo(0, 0); if (abajo) l.scrollTop = 1e9 }) }
self.NATIVA ? NATIVA.lista.then(empezar) : empezar();
