// Compras de Meditation OS. La app manda la compra de Apple (firmada) o de Google (un código que se consulta a Google).
// Apple avisa además renovaciones y devoluciones; las de Google se consultan una vez por día con {"accion":"revisar"}.
// Sin la palabra de Apple o de Google no se cambia nada.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { leerDeApple } from './apple.ts';
import { confirmar, leerDeGoogle } from './google.ts';

const APP = 'com.fedeandino.kirti', PRODUCTO = 'com.fedeandino.kirti.monthly';
const base = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const ORIGENES = ['https://os.fedeandino.com', 'capacitor://localhost', 'https://localhost'];

async function anotar(p: Record<string, unknown>) {
  const { data, error } = await base.rpc('os_comprar', p);
  if (error) throw new Error(error.message);
  return data;
}
async function deGoogle(token: string, codigo: string | null) {
  const c = await leerDeGoogle(token);
  if (!c) return { ok: false, error: 'firma' };
  const r = await anotar({ p_codigo: codigo, p_original: c.original, p_producto: c.producto, p_vence: c.vence, p_firmada: new Date().toISOString(), p_anulada: c.anulada, p_entorno: c.entorno, p_tienda: 'google', p_enlazada: c.enlazada });
  if (r.ok && c.pendiente) await confirmar(token);
  return r;
}

Deno.serve(async (req) => {
  const origen = req.headers.get('origin') || '';
  const cab = { 'content-type': 'application/json', 'cache-control': 'no-store', 'vary': 'origin', 'access-control-allow-headers': 'content-type',
    ...(ORIGENES.includes(origen) && { 'access-control-allow-origin': origen }) };
  const decir = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: cab });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cab });
  if (req.method !== 'POST') return decir({ ok: false, error: 'metodo' }, 405);
  let b: Record<string, any>;
  try { const t = await req.text(); if (t.length > 60000) throw 0; b = JSON.parse(t) || {}; } catch { return decir({ ok: false, error: 'datos' }, 400); }
  const codigo = /^[0-9a-f]{64}$/.test(b.codigo || '') ? b.codigo : null;

  try {
    if (b.accion === 'revisar') {
      const { data, error } = await base.rpc('os_compras_google');
      if (error) throw new Error(error.message);
      let mal = 0;
      for (const token of data || []) try { await deGoogle(token, null); } catch (e) { mal++; console.error((e as Error).message); }
      return decir({ ok: !mal, revisadas: (data || []).length, mal });
    }
    if (typeof b.token === 'string') {
      if (!/^[\w.~-]{20,1500}$/.test(b.token)) return decir({ ok: false, error: 'firma' }, 400);
      const r = await deGoogle(b.token, codigo);
      return decir(r, r.error === 'firma' ? 400 : 200);
    }
    const deApple = typeof b.signedPayload === 'string';
    let t: Record<string, any>;
    try {
      if (deApple) {
        const aviso = await leerDeApple(b.signedPayload);
        if (!aviso.data?.signedTransactionInfo) return decir({ ok: true }); // avisos de prueba o sin compra
        t = await leerDeApple(aviso.data.signedTransactionInfo);
      } else t = await leerDeApple(String(b.jws || ''));
    } catch (e) { console.log('firma rechazada:', (e as Error).message); return decir({ ok: false, error: 'firma' }, 400); }
    if (t.bundleId !== APP || t.productId !== PRODUCTO || !t.originalTransactionId || !t.expiresDate) return decir({ ok: false, error: 'producto' }, 400);
    const r = await anotar({ p_codigo: deApple ? null : codigo, p_original: String(t.originalTransactionId), p_producto: t.productId,
      p_vence: new Date(t.expiresDate).toISOString(), p_firmada: new Date(t.signedDate).toISOString(), p_anulada: !!t.revocationDate, p_entorno: String(t.environment) });
    return decir(deApple ? { ok: true } : r);
  } catch (e) { console.error((e as Error).message); return decir({ ok: false, error: 'interno' }, 500); }
});
