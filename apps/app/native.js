// Lo que solo puede hacer el teléfono. La página busca self.NATIVA y funciona igual sin esto.
if (capacitorExports.Capacitor.isNativePlatform()) {
  const App = capacitorExports.registerPlugin('App'), Ajustes = capacitorExports.registerPlugin('Preferences'), Portapapeles = capacitorExports.registerPlugin('Clipboard');
  const CLAVES = ['os_codigo', 'os_acepto', 'os_idioma'];
  let lista = false;
  const copiar = () => {
    if (!lista) return;
    Ajustes.set({ key: 'os', value: JSON.stringify(Object.fromEntries(CLAVES.map((k) => [k, localStorage.getItem(k)]).filter(([, v]) => v))) }).catch(() => {});
  };
  // El sistema puede borrar lo que guarda una página, así que el acceso tiene una copia en los ajustes de la app.
  const listo = (async () => {
    try {
      const { value } = await Ajustes.get({ key: 'os' });
      if (value && !localStorage.getItem('os_codigo')) for (const [k, v] of Object.entries(JSON.parse(value))) localStorage.setItem(k, v);
    } catch {}
    lista = true; copiar();
  })();
  // La misma suscripción en las dos tiendas. Cada compra se comprueba en el servidor: Apple la firma, Google da un código para consultarla.
  const google = capacitorExports.Capacitor.getPlatform() === 'android', Tienda = capacitorExports.registerPlugin('NativePurchases');
  const PLAN = google ? 'com.fedeandino.meditationos.monthly' : 'com.fedeandino.kirti.monthly';
  const prueba = (t) => (google ? t?.purchaseToken && { token: t.purchaseToken } : t?.jwsRepresentation && { jws: t.jwsRepresentation }) || null;
  const compras = {
    google,
    producto: () => Tienda.getProducts({ productIdentifiers: [PLAN], productType: 'subs' }).then((r) => r.products[0], () => null),
    // Devuelve la prueba de la compra, o null si la persona cerró la ventana o falta que alguien la apruebe.
    // En Google la confirma el servidor, después de dar el plan: si algo falla, a la persona se le devuelve la plata.
    comprar: () => Tienda.purchaseProduct({ productIdentifier: PLAN, productType: 'subs', ...(google && { planIdentifier: 'monthly', autoAcknowledgePurchases: false }) }).then(prueba, (e) => {
      if (/cancel|pending|not purchased/i.test(e.message)) return null;
      throw e;
    }),
    restaurar: () => Tienda.restorePurchases(),
    vigente: async () => prueba((await Tienda.getPurchases({ productType: 'subs', onlyCurrentEntitlements: true })).purchases.find((t) => t.productIdentifier === PLAN)),
    administrar: () => Tienda.manageSubscriptions(),
  };
  self.NATIVA = { lista: listo, copiar, copiarTexto: (texto) => Portapapeles.write({ string: texto }), compras };
  App.addListener('backButton', () => { if (!self.atras?.()) App.minimizeApp(); });
}
