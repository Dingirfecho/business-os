// Carga las declaraciones de App Store Connect y envía la versión y la suscripción a revisión. Se publica sola al aprobarse.
// Sin ENVIAR=true solo muestra qué falta. Con ENVIAR=true, únicamente con el sí de Federico.
// La privacidad de la app no se puede cargar por aquí: se publica en la web de App Store Connect.
import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const notes = readFileSync(new URL('notas-revision.txt', import.meta.url), 'utf8').trim();
const { P8, KEY_ID, ISSUER_ID, APP_ID } = process.env, ENVIAR = process.env.ENVIAR === 'true';
const pem = P8.includes('BEGIN PRIVATE KEY') ? P8 : Buffer.from(P8, 'base64').toString();
const key = createPrivateKey(pem.trim());
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'ES256', kid: KEY_ID.trim(), typ: 'JWT' })}.${b64({ iss: ISSUER_ID.trim(), iat: now, exp: now + 600, aud: 'appstoreconnect-v1' })}`;
  return `${body}.${sign('sha256', Buffer.from(body), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
async function api(method, path, data, included) {
  const r = await fetch(`https://api.appstoreconnect.apple.com${path}`, {
    method,
    headers: { authorization: `Bearer ${token()}`, 'content-type': 'application/json' },
    body: data && JSON.stringify({ data, included }),
  });
  const out = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${path.split('?')[0]}: ${r.status} ${[...(out.errors || []), ...(out.errors || []).flatMap((e) => Object.values(e.meta?.associatedErrors || {}).flat())].map((e) => `${e.code}: ${e.detail}`).join(' | ')}`);
  return out.data;
}
const link = (type, id) => ({ data: { type, id } });

const [app] = await api('GET', `/v1/apps?filter[bundleId]=${APP_ID}`);
if (!app) throw new Error(`No hay ninguna app con el identificador ${APP_ID} en App Store Connect.`);
console.log(`App: ${app.attributes.name}`);

const si = (path) => api('GET', path).catch(() => null);
const [current] = await api('GET', `/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=1`);
if (!current) throw new Error('La app no tiene ninguna versión de iOS.');
const [grupo] = await api('GET', `/v1/apps/${app.id}/subscriptionGroups?limit=1`);
const [sus] = grupo ? await api('GET', `/v1/subscriptionGroups/${grupo.id}/subscriptions?limit=1`) : [];
const versiones = sus ? await si(`/v1/subscriptions/${sus.id}/versions`) || [] : [];
const deGrupo = grupo ? await si(`/v1/subscriptionGroups/${grupo.id}/versions`) || [] : [];
const build = await si(`/v1/appStoreVersions/${current.id}/build`);
let review = await si(`/v1/appStoreVersions/${current.id}/appStoreReviewDetail`);
const adjuntos = review ? await si(`/v1/appStoreReviewDetails/${review.id}/appStoreReviewAttachments`) || [] : [];
const estados = (l) => l.map((v) => `${v.attributes.version} ${v.attributes.state}`).join(', ') || 'ninguna';
console.log(`Versión: ${current.attributes.versionString} ${current.attributes.appStoreState}. Build: ${build?.attributes.version || 'ninguno'}`);
console.log(`Suscripción: ${sus?.attributes.state}. Versiones: ${estados(versiones)}. Grupo: ${estados(deGrupo)}`);
if (sus) {
  const foto = await si(`/v1/subscriptions/${sus.id}/appStoreReviewScreenshot`), estado = (l) => (l || []).map((x) => `${x.attributes.locale} ${x.attributes.state || ''}`).join(', ');
  console.log(`Captura de la compra: ${foto?.attributes.assetDeliveryState?.state || 'falta'}. Textos: ${estado(await si(`/v1/subscriptions/${sus.id}/subscriptionLocalizations`))}. Del grupo: ${estado(await si(`/v1/subscriptionGroups/${grupo.id}/subscriptionGroupLocalizations`))}`);
  console.log(`Datos: ${JSON.stringify(sus.attributes)}. Planes: ${JSON.stringify((await si(`/v1/subscriptions/${sus.id}/planAvailabilities`))?.map((x) => x.attributes))}`);
}
console.log(`Adjuntos para la revisión: ${adjuntos.length}`);
const enFila = (await si(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&filter[state]=WAITING_FOR_REVIEW,IN_REVIEW,UNRESOLVED_ISSUES`) || [])[0];
if (enFila) {
  const partes = await api('GET', `/v1/reviewSubmissions/${enFila.id}/items?include=appStoreVersion,subscriptionVersion,subscriptionGroupVersion`);
  console.log(`Envío: ${enFila.attributes.state}, ${enFila.attributes.submittedDate}. Incluye: ${partes.map((x) => Object.keys(x.relationships || {}).filter((k) => x.relationships[k].data).join('+') || '?').join(', ')}`);
}
if (!ENVIAR) process.exit();

// Saca de la fila un envío que salió incompleto, para mandarlo de nuevo entero.
if (process.env.RETIRAR === 'true' && enFila) {
  if (enFila.attributes.state !== 'WAITING_FOR_REVIEW') throw new Error('Apple ya empezó a revisarla: no se retira.');
  await api('PATCH', `/v1/reviewSubmissions/${enFila.id}`, { type: 'reviewSubmissions', id: enFila.id, attributes: { canceled: true } });
  for (let i = 0; i < 24 && current.attributes.appStoreState === 'WAITING_FOR_REVIEW'; i++) {
    await new Promise((ok) => setTimeout(ok, 5000));
    current.attributes = (await api('GET', `/v1/appStoreVersions/${current.id}`)).attributes;
  }
  console.log(`Retirada: ${current.attributes.appStoreState}`);
}

const LISTA = ['PREPARE_FOR_SUBMISSION', 'READY_FOR_REVIEW', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'];
if (!LISTA.includes(current.attributes.appStoreState)) throw new Error('La versión no se puede enviar en este estado.');
if (!build) throw new Error('Falta el build.');
if (!adjuntos.length) throw new Error('Falta adjuntar el video en App Review Information, en la web.');

// READY_FOR_REVIEW: un intento anterior ya cargó las declaraciones y Apple no deja tocarlas.
if (current.attributes.appStoreState !== 'READY_FOR_REVIEW') {
  // Tipografías y bibliotecas con licencia libre: contenido de terceros, con derecho a usarlo.
  await api('PATCH', `/v1/apps/${app.id}`, { type: 'apps', id: app.id, attributes: { contentRightsDeclaration: 'USES_THIRD_PARTY_CONTENT' } });
  await api('PATCH', `/v1/appStoreVersions/${current.id}`, { type: 'appStoreVersions', id: current.id, attributes: { copyright: '2026 Federico Andino', releaseType: 'AFTER_APPROVAL' } });

  // Edad: habla de bienestar (meditación) y el directorio muestra fichas que cargan las personas, revisadas antes.
  const infos = await api('GET', `/v1/apps/${app.id}/appInfos`);
  const info = infos.find((i) => i.attributes.appStoreState !== 'READY_FOR_SALE') || infos[0];
  const age = await api('GET', `/v1/appInfos/${info.id}/ageRatingDeclaration`);
  const SI = ['healthOrWellnessTopics', 'userGeneratedContent'];
  const NO = ['advertising', 'ageAssurance', 'gambling', 'datingAndRelationships', 'sharedLocation', 'socialMedia', 'socialMediaAgeRestricted', 'lootBox', 'messagingAndChat', 'parentalControls', 'unrestrictedWebAccess'];
  const answers = Object.keys(age.attributes).filter((k) => !/kidsAgeBand|gracRating|override|Url|seventeenPlus/i.test(k));
  await api('PATCH', `/v1/ageRatingDeclarations/${age.id}`, { type: 'ageRatingDeclarations', id: age.id, attributes: Object.fromEntries(answers.map((k) => [k, SI.includes(k) ? true : NO.includes(k) ? false : 'NONE'])) });

  // El contacto se carga en la web, junto con el video. No se muestra: este registro es público.
  const falta = ['contactFirstName', 'contactLastName', 'contactPhone', 'contactEmail'].filter((k) => !review.attributes[k]);
  if (falta.length) throw new Error(`Falta en App Review Information: ${falta.join(', ')}`);
  await api('PATCH', `/v1/appStoreReviewDetails/${review.id}`, { type: 'appStoreReviewDetails', id: review.id, attributes: { demoAccountRequired: false, notes } });
}

const abiertos = await api('GET', `/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW`);
const envio = abiertos[0] || await api('POST', '/v1/reviewSubmissions', { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: link('apps', app.id) } });
// Un intento anterior pudo dejar el envío a medias: se suma solo lo que falta.
const puestas = (await api('GET', `/v1/reviewSubmissions/${envio.id}/items?include=appStoreVersion,subscriptionVersion,subscriptionGroupVersion`)).flatMap((x) => Object.keys(x.relationships || {}).filter((k) => x.relationships[k].data));
const sumar = async (nombre, type, id) => { if (!puestas.includes(nombre)) await api('POST', '/v1/reviewSubmissionItems', { type: 'reviewSubmissionItems', relationships: { reviewSubmission: link('reviewSubmissions', envio.id), [nombre]: link(type, id) } }); };
await sumar('appStoreVersion', 'appStoreVersions', current.id);
// La primera suscripción tiene que ir junto con la versión de la app.
const lista = (l) => l.find((v) => /PREPARE|READY|REJECTED/.test(v.attributes.state));
const g = lista(deGrupo), v = lista(versiones);
if (!v) throw new Error('La suscripción no está lista para ir en el envío.');
if (g) await sumar('subscriptionGroupVersion', 'subscriptionGroupVersions', g.id);
await sumar('subscriptionVersion', 'subscriptionVersions', v.id);
const sent = await api('PATCH', `/v1/reviewSubmissions/${envio.id}`, { type: 'reviewSubmissions', id: envio.id, attributes: { submitted: true } });
console.log(`Enviada: ${sent.attributes.state}`);
