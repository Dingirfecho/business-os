// Crea en Google Play la suscripción mensual de US$ 1,99, con el precio equivalente en cada país, y la deja activa.
// Se puede correr otra vez: no cambia una que ya existe. Necesita que la app ya tenga un .aab subido y el perfil de pagos listo.
// Lo corre el workflow "Crear suscripción de Google Play", con la cuenta de servicio del repositorio.
import { sign } from 'node:crypto';

const { PLAY, APP_ID } = process.env, PRODUCTO = 'com.fedeandino.meditationos.monthly', PLAN = 'monthly';
const account = JSON.parse(PLAY.trim().startsWith('{') ? PLAY : Buffer.from(PLAY, 'base64').toString());
const TEXTOS = {
  'en-US': ['Full plan', 'The 30 days, all classes and messages, and 300 assistant messages a month.'],
  'es-419': ['Plan completo', 'Los 30 días, todas las clases y mensajes, y 300 mensajes por mes.'],
  'pt-BR': ['Plano completo', 'Os 30 dias, todas as aulas e mensagens, e 300 mensagens por mês.'],
  'fr-FR': ['Offre complète', 'Les 30 jours, tous les cours et 300 messages par mois.'],
  'el-GR': ['Πλήρες πλάνο', 'Οι 30 ημέρες, όλα τα μαθήματα και 300 μηνύματα τον μήνα.'],
  'hi-IN': ['पूरा प्लान', 'पूरे 30 दिन, सभी कक्षाएँ और महीने में 300 संदेश।'],
};

const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const claim = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: account.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
const { access_token } = await (await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${claim}.${sign('sha256', Buffer.from(claim), account.private_key).toString('base64url')}` }),
})).json();
if (!access_token) throw new Error('Google no aceptó la cuenta de servicio (GOOGLE_PLAY_STORE).');

async function api(method, path, body, type = 'application/json') {
  const r = await fetch(`https://androidpublisher.googleapis.com${path}`, {
    method, headers: { authorization: `Bearer ${access_token}`, 'content-type': type },
    body: Buffer.isBuffer(body) ? body : body && JSON.stringify(body),
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${path.split('/').slice(-2).join('/')}: ${r.status} ${out.error?.message || ''}`);
  return out;
}
const app = `/androidpublisher/v3/applications/${APP_ID}`;
let sus = await api('GET', `${app}/subscriptions/${PRODUCTO}`).catch((e) => { if (!/: 404 /.test(e.message)) throw e; });
if (!sus) {
  const p = await api('POST', `${app}/pricing:convertRegionPrices`, { price: { currencyCode: 'USD', units: '1', nanos: 990000000 } });
  sus = await api('POST', `${app}/subscriptions?productId=${PRODUCTO}&regionsVersion.version=${encodeURIComponent(p.regionVersion.version)}`, {
    packageName: APP_ID, productId: PRODUCTO,
    listings: Object.entries(TEXTOS).map(([languageCode, [title, description]]) => ({ languageCode, title, description })),
    basePlans: [{
      basePlanId: PLAN, autoRenewingBasePlanType: { billingPeriodDuration: 'P1M' },
      regionalConfigs: Object.values(p.convertedRegionPrices).map(({ regionCode, price }) => ({ regionCode, price, newSubscriberAvailability: true })),
      otherRegionsConfig: { ...p.convertedOtherRegionsPrice, newSubscriberAvailability: true },
    }],
  });
  console.log('Suscripción creada');
}
let plan = sus.basePlans.find((b) => b.basePlanId === PLAN);
if (plan.state !== 'ACTIVE') plan = (await api('POST', `${app}/subscriptions/${PRODUCTO}/basePlans/${PLAN}:activate`, {})).basePlans.find((b) => b.basePlanId === PLAN);
const us = plan.regionalConfigs.find((r) => r.regionCode === 'US')?.price;
console.log(`Plan ${PLAN}: ${plan.state}. Países: ${plan.regionalConfigs.length}. Estados Unidos: ${us?.units}.${String(us?.nanos || 0).slice(0, 2)} ${us?.currencyCode}`);
