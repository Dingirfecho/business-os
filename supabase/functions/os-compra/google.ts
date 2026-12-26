// Pregunta a Google Play si una compra es real y hasta cuándo vale.
const APP = 'com.fedeandino.meditationos', PRODUCTO = 'com.fedeandino.meditationos.monthly';
const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${APP}/purchases`;
const b64 = (x: Uint8Array | string) => btoa(typeof x === 'string' ? x : String.fromCharCode(...x)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
let permiso = { token: '', hasta: 0 };

async function entrar(pedir: typeof fetch) {
  if (permiso.hasta > Date.now()) return permiso.token;
  const crudo = Deno.env.get('GOOGLE_PLAY_STORE');
  if (!crudo) throw new Error('falta GOOGLE_PLAY_STORE');
  const c = JSON.parse(crudo.trim().startsWith('{') ? crudo : atob(crudo)), ahora = Math.floor(Date.now() / 1000);
  const der = Uint8Array.from(atob(c.private_key.replace(/-----[^-]+-----|\s/g, '')), (x: string) => x.charCodeAt(0));
  const clave = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const texto = `${b64('{"alg":"RS256","typ":"JWT"}')}.${b64(JSON.stringify({ iss: c.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: ahora, exp: ahora + 3600 }))}`;
  const firma = b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', clave, new TextEncoder().encode(texto))));
  const r = await (await pedir('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${texto}.${firma}` }) })).json();
  if (!r.access_token) throw new Error('Google no aceptó la cuenta de servicio');
  permiso = { token: r.access_token, hasta: Date.now() + 3000_000 };
  return permiso.token;
}

export type Compra = { pendiente?: boolean; original: string; enlazada: string | null; producto: string; vence: string; anulada: boolean; entorno: string };

// null: Google no conoce esa compra. Un error de red o de permisos sale como excepción, para no quitarle el plan a nadie por eso.
export async function leerDeGoogle(token: string, pedir: typeof fetch = fetch): Promise<Compra | null> {
  const headers = { authorization: `Bearer ${await entrar(pedir)}` };
  const r = await pedir(`${API}/subscriptionsv2/tokens/${encodeURIComponent(token)}`, { headers });
  if ([400, 404, 410].includes(r.status)) { await r.body?.cancel(); return null; }
  if (!r.ok) throw new Error(`Google ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const s = await r.json(), linea = s.lineItems?.find((l: any) => l.productId === PRODUCTO);
  if (!linea?.expiryTime) return null;
  // Cancelada vale hasta que vence. En gracia, Google sigue cobrando. Pendiente, en pausa o retenida no da el plan.
  const vale = ['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_CANCELED', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD'].includes(s.subscriptionState);
  return { original: token, enlazada: s.linkedPurchaseToken || null, producto: PRODUCTO, vence: linea.expiryTime, anulada: !vale, entorno: s.testPurchase ? 'Sandbox' : 'Production',
    ...(vale && s.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING' && { pendiente: true }) };
}

// Google devuelve la plata a los 3 días si nadie confirma la compra. Se confirma después de dar el plan.
export async function confirmar(token: string, pedir: typeof fetch = fetch) {
  const r = await pedir(`${API}/subscriptions/${PRODUCTO}/tokens/${encodeURIComponent(token)}:acknowledge`, { method: 'POST', headers: { authorization: `Bearer ${await entrar(pedir)}`, 'content-type': 'application/json' }, body: '{}' });
  await r.body?.cancel();
  if (!r.ok) throw new Error(`Google no confirmó la compra: ${r.status}`);
}
