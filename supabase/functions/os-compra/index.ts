// Compras de Meditation OS. La app manda la compra firmada por Apple y Apple avisa renovaciones y devoluciones.
// No hay otra forma de entrar: sin una firma válida de Apple no se cambia nada.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { leerDeApple } from './apple.ts';

const APP = 'com.fedeandino.kirti', PRODUCTO = 'com.fedeandino.kirti.monthly';
const base = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const ORIGENES = ['https://os.fedeandino.com', 'capacitor://localhost', 'https://localhost'];

Deno.serve(async (req) => {
  const origen = req.headers.get('origin') || '';
  const cab = { 'content-type': 'application/json', 'cache-control': 'no-store', 'vary': 'origin', 'access-control-allow-headers': 'content-type',
    ...(ORIGENES.includes(origen) && { 'access-control-allow-origin': origen }) };
  const decir = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: cab });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cab });
  if (req.method !== 'POST') return decir({ ok: false, error: 'metodo' }, 405);
  let b: Record<string, any>;
  try { const t = await req.text(); if (t.length > 60000) throw 0; b = JSON.parse(t); } catch { return decir({ ok: false, error: 'datos' }, 400); }

  const deApple = typeof b?.signedPayload === 'string';
  let t: Record<string, any>;
  try {
    if (deApple) {
      const aviso = await leerDeApple(b.signedPayload);
      if (!aviso.data?.signedTransactionInfo) return decir({ ok: true }); // avisos de prueba o sin compra
      t = await leerDeApple(aviso.data.signedTransactionInfo);
    } else t = await leerDeApple(String(b?.jws || ''));
  } catch (e) { console.log('firma rechazada:', (e as Error).message); return decir({ ok: false, error: 'firma' }, 400); }
  if (t.bundleId !== APP || t.productId !== PRODUCTO || !t.originalTransactionId || !t.expiresDate) return decir({ ok: false, error: 'producto' }, 400);

  const { data, error } = await base.rpc('os_comprar', {
    p_codigo: !deApple && /^[0-9a-f]{64}$/.test(b.codigo || '') ? b.codigo : null, p_original: String(t.originalTransactionId), p_producto: t.productId,
    p_vence: new Date(t.expiresDate).toISOString(), p_firmada: new Date(t.signedDate).toISOString(), p_anulada: !!t.revocationDate, p_entorno: String(t.environment),
  });
  if (error) { console.error(error.message); return decir({ ok: false, error: 'interno' }, 500); }
  return deApple ? decir({ ok: true }) : decir(data);
});
