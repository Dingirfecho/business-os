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
  self.NATIVA = { lista: listo, copiar, copiarTexto: (texto) => Portapapeles.write({ string: texto }) };
  App.addListener('backButton', () => { if (!self.atras?.()) App.minimizeApp(); });
}
