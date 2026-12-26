// Comprueba que un texto firmado (JWS) sea de verdad de Apple y devuelve lo que dice.
import 'npm:reflect-metadata@0.2.2';
import * as x509 from 'npm:@peculiar/x509@1.14.0';

// Apple Root CA - G3, publicada en https://support.apple.com/en-ae/149945
const RAIZ = '63343abfb89a6a03ebb57e9b3f5fa7be7c4f5c756f3017b3a8c488c3653e9179';
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

export async function leerDeApple(jws: string, raiz = RAIZ): Promise<Record<string, any>> {
  const [cabeza, cuerpo, firma, sobra] = jws.split('.');
  if (!firma || sobra !== undefined) throw new Error('formato');
  const { alg, x5c } = JSON.parse(new TextDecoder().decode(bytes(cabeza)));
  if (alg !== 'ES256' || !Array.isArray(x5c) || x5c.length !== 3) throw new Error('cabecera');
  const [hoja, media, base] = x5c.map((c: string) => new x509.X509Certificate(bytes(c)));
  if (hex(await base.getThumbprint('SHA-256')) !== raiz) throw new Error('raiz');
  const datos = JSON.parse(new TextDecoder().decode(bytes(cuerpo)));
  const date = new Date(datos.signedDate);
  if (isNaN(+date) || +date > Date.now() + 300_000) throw new Error('fecha');
  if (!await base.verify({ publicKey: base, date }) || !await media.verify({ publicKey: base, date }) || !await hoja.verify({ publicKey: media, date })) throw new Error('cadena');
  // Las dos marcas que Apple pone solo en los certificados de sus tiendas.
  if (!hoja.getExtension('1.2.840.113635.100.6.11.1') || !media.getExtension('1.2.840.113635.100.6.2.1')) throw new Error('uso');
  const clave = await hoja.publicKey.export({ name: 'ECDSA', namedCurve: 'P-256' }, ['verify']);
  if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, clave, bytes(firma), new TextEncoder().encode(`${cabeza}.${cuerpo}`))) throw new Error('firma');
  return datos;
}
