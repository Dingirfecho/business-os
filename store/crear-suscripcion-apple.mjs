// Crea en App Store Connect la suscripción mensual de US$ 1,99: grupo, producto, textos, países y precios.
// Se puede correr otra vez: completa lo que falte y no cambia un precio ya puesto. No envía nada a revisión.
// Lo corre el workflow "Crear suscripción de Apple", con las claves del repositorio.
import { createHash, createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const { P8, KEY_ID, ISSUER_ID, APP_ID } = process.env;
const PRODUCTO = 'com.fedeandino.kirti.monthly', PRECIO = 1.99;
// Nombre: hasta 30 letras. Descripción: hasta 45.
const TEXTOS = {
  'en-US': ['Full plan', '30 days, classes and 300 messages a month'],
  'es-MX': ['Plan completo', '30 días, clases y 300 mensajes por mes'],
  'es-ES': ['Plan completo', '30 días, clases y 300 mensajes por mes'],
  'pt-BR': ['Plano completo', '30 dias, aulas e 300 mensagens por mês'],
  'fr-FR': ['Offre complète', '30 jours, cours et 300 messages par mois'],
  el: ['Πλήρες πλάνο', '30 ημέρες, μαθήματα και 300 μηνύματα/μήνα'],
  hi: ['पूरा प्लान', '30 दिन, कक्षाएँ और महीने में 300 संदेश'],
};
const key = createPrivateKey((P8.includes('BEGIN PRIVATE KEY') ? P8 : Buffer.from(P8, 'base64').toString()).trim());
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'ES256', kid: KEY_ID.trim(), typ: 'JWT' })}.${b64({ iss: ISSUER_ID.trim(), iat: now, exp: now + 600, aud: 'appstoreconnect-v1' })}`;
  return `${body}.${sign('sha256', Buffer.from(body), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
async function api(method, path, data, intento = 1) {
  const r = await fetch(path.startsWith('http') ? path : `https://api.appstoreconnect.apple.com${path}`, {
    method, headers: { authorization: `Bearer ${token()}`, 'content-type': 'application/json' }, body: data && JSON.stringify({ data }),
  });
  if ((r.status === 429 || r.status >= 500) && intento < 5) { await new Promise((ok) => setTimeout(ok, intento * 3000)); return api(method, path, data, intento + 1); }
  const out = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${path.split('?')[0]}: ${r.status} ${(out.errors || []).map((e) => `${e.code}: ${e.detail}`).join(' | ')}`);
  return out;
}
async function todo(path) { const filas = []; for (let p = path; p;) { const o = await api('GET', p); filas.push(...o.data); p = o.links?.next; } return filas; }
const link = (type, id) => ({ data: { type, id } });

const [app] = await todo(`/v1/apps?filter[bundleId]=${APP_ID}`);
if (!app) throw new Error(`No hay una app con el identificador ${APP_ID}`);

let grupo = (await todo(`/v1/apps/${app.id}/subscriptionGroups?limit=50`)).find((g) => g.attributes.referenceName === 'Meditation OS');
grupo ||= (await api('POST', '/v1/subscriptionGroups', { type: 'subscriptionGroups', attributes: { referenceName: 'Meditation OS' }, relationships: { app: link('apps', app.id) } })).data;
let sus = (await todo(`/v1/subscriptionGroups/${grupo.id}/subscriptions?limit=50`)).find((s) => s.attributes.productId === PRODUCTO);
sus ||= (await api('POST', '/v1/subscriptions', {
  type: 'subscriptions', relationships: { group: link('subscriptionGroups', grupo.id) },
  attributes: { name: 'Meditation OS Monthly', productId: PRODUCTO, subscriptionPeriod: 'ONE_MONTH', familySharable: false, groupLevel: 1,
    reviewNote: 'Opens the whole 30-day program, all classes and messages, and 300 assistant messages a month. Buy it in Me > Your plan.' },
})).data;
// Apple avisa a esta dirección las renovaciones, bajas y devoluciones (compras reales y de prueba).
const AVISOS = 'https://ybjquedtwkalgtrhovml.supabase.co/functions/v1/os-compra';
const conAvisos = (await api('PATCH', `/v1/apps/${app.id}`, { type: 'apps', id: app.id, attributes: { subscriptionStatusUrl: AVISOS, subscriptionStatusUrlVersion: 'V2', subscriptionStatusUrlForSandbox: AVISOS, subscriptionStatusUrlVersionForSandbox: 'V2' } })).data.attributes;
console.log(`Avisos: ${conAvisos.subscriptionStatusUrl} ${conAvisos.subscriptionStatusUrlVersion}`);
console.log(`Grupo ${grupo.id}, suscripción ${sus.id}`);

const deGrupo = await todo(`/v1/subscriptionGroups/${grupo.id}/subscriptionGroupLocalizations?limit=50`);
const deSus = await todo(`/v1/subscriptions/${sus.id}/subscriptionLocalizations?limit=50`);
for (const [locale, [name, description]] of Object.entries(TEXTOS)) {
  if (!deGrupo.some((x) => x.attributes.locale === locale)) await api('POST', '/v1/subscriptionGroupLocalizations', { type: 'subscriptionGroupLocalizations', attributes: { name: 'Meditation OS', locale }, relationships: { subscriptionGroup: link('subscriptionGroups', grupo.id) } });
  if (!deSus.some((x) => x.attributes.locale === locale)) await api('POST', '/v1/subscriptionLocalizations', { type: 'subscriptionLocalizations', attributes: { name, description, locale }, relationships: { subscription: link('subscriptions', sus.id) } });
}
console.log('Textos listos');

const paises = (await todo('/v1/territories?limit=200')).map((t) => t.id).filter((t) => t !== 'CHN');
const planes = await todo(`/v1/subscriptions/${sus.id}/planAvailabilities?limit=10`).catch((e) => { console.log(`::warning::${e.message}`); return []; });
if (!planes.length) await api('POST', '/v1/subscriptionPlanAvailabilities', {
  type: 'subscriptionPlanAvailabilities', attributes: { availableInNewTerritories: true, planType: process.env.PLAN || 'UPFRONT' },
  relationships: { subscription: link('subscriptions', sus.id), availableTerritories: { data: paises.map((id) => ({ type: 'territories', id })) } },
});
const venta = planes.length ? (await todo(`/v1/subscriptionPlanAvailabilities/${planes[0].id}/availableTerritories?limit=200`).catch((e) => { console.log(`::warning::${e.message}`); return []; })).map((t) => t.id) : paises;
console.log(`Países: ${venta.length}. China: ${venta.includes('CHN') ? 'sí' : 'no'}`);

// Se pone el precio en dólares y Apple calcula el equivalente de cada país. Apple pide precio también en China para aceptar
// el envío, aunque la suscripción no se ofrezca ahí.
const pais = (p) => p.relationships?.territory?.data?.id;
const puestos = new Set((await todo(`/v1/subscriptions/${sus.id}/prices?include=territory&limit=200`)).map(pais));
const base = (await todo(`/v1/subscriptions/${sus.id}/pricePoints?filter[territory]=USA&include=territory&limit=200`)).find((p) => Number(p.attributes.customerPrice) === PRECIO);
if (!base) throw new Error(`Apple no tiene el precio ${PRECIO}`);
const puntos = [base, ...await todo(`/v1/subscriptionPricePoints/${base.id}/equalizations?include=territory&limit=200`)].filter((p) => !puestos.has(pais(p)));
let mal = 0;
const poner = async (p) => { try { await api('POST', '/v1/subscriptionPrices', { type: 'subscriptionPrices', attributes: { startDate: null }, relationships: { subscription: link('subscriptions', sus.id), subscriptionPricePoint: link('subscriptionPricePoints', p.id), territory: link('territories', pais(p)) } }); } catch (e) { mal++; console.log(`::error::${pais(p)}: ${e.message}`); } };
if (puntos[0] === base) await poner(puntos.shift());
while (puntos.length) await Promise.all(puntos.splice(0, 4).map(poner));
// Captura de la pantalla de compra, solo para quien revisa en Apple.
if (!(await api('GET', `/v1/subscriptions/${sus.id}/appStoreReviewScreenshot`).catch(() => ({}))).data) {
  const file = readFileSync(new URL('suscripcion.jpg', import.meta.url));
  const shot = (await api('POST', '/v1/subscriptionAppStoreReviewScreenshots', { type: 'subscriptionAppStoreReviewScreenshots', attributes: { fileName: 'suscripcion.jpg', fileSize: file.length }, relationships: { subscription: link('subscriptions', sus.id) } })).data;
  for (const o of shot.attributes.uploadOperations) {
    const r = await fetch(o.url, { method: o.method, headers: Object.fromEntries(o.requestHeaders.map((h) => [h.name, h.value])), body: file.subarray(o.offset, o.offset + o.length) });
    if (!r.ok) throw new Error(`No se pudo subir la captura: ${r.status}`);
  }
  await api('PATCH', `/v1/subscriptionAppStoreReviewScreenshots/${shot.id}`, { type: 'subscriptionAppStoreReviewScreenshots', id: shot.id, attributes: { uploaded: true, sourceFileChecksum: createHash('md5').update(file).digest('hex') } });
  console.log('Captura de la compra: subida');
  await new Promise((ok) => setTimeout(ok, 15000));
}
const estado = (await api('GET', `/v1/subscriptions/${sus.id}`)).data.attributes.state;
console.log(`Precios: ${(await todo(`/v1/subscriptions/${sus.id}/prices?limit=200`)).length}. Estado: ${estado}`);
if (mal) process.exit(1);
