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
  // La suscripción existe solo en Apple por ahora: en Android la app muestra que se compra más adelante.
  const PLAN = 'com.fedeandino.kirti.monthly', Tienda = capacitorExports.registerPlugin('NativePurchases');
  const compras = capacitorExports.Capacitor.getPlatform() !== 'ios' ? null : {
    producto: () => Tienda.getProducts({ productIdentifiers: [PLAN], productType: 'subs' }).then((r) => r.products[0], () => null),
    // Devuelve la compra firmada por Apple, o null si la persona cerró la ventana o falta que alguien la apruebe.
    comprar: () => Tienda.purchaseProduct({ productIdentifier: PLAN, productType: 'subs' }).then((t) => t.jwsRepresentation, (e) => {
      if (/cancel|pending/i.test(e.message)) return null;
      throw e;
    }),
    restaurar: () => Tienda.restorePurchases(),
    vigente: async () => (await Tienda.getPurchases({ productType: 'subs', onlyCurrentEntitlements: true })).purchases.find((t) => t.productIdentifier === PLAN)?.jwsRepresentation,
    administrar: () => Tienda.manageSubscriptions(),
  };
  self.NATIVA = { lista: listo, copiar, copiarTexto: (texto) => Portapapeles.write({ string: texto }), compras };
  App.addListener('backButton', () => { if (!self.atras?.()) App.minimizeApp(); });
}
