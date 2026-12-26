# Cómo publicar la app

Todo se hace desde GitHub, con el navegador. No hace falta una Mac. Las dos apps llevan adentro la misma página que está en `app/`.

- Id en iPhone: `com.fedeandino.kirti` (la ficha se creó con un nombre anterior; nadie lo ve). Id en Android: `com.fedeandino.meditationos`. **No se pueden cambiar después del primer envío.**
- La versión está en `apps/app/package.json`; el número de build sube solo.
- Los textos de la página están en `app/textos.js` y los de las tiendas en `store/textos.json`.

## Probar en Android sin la tienda

**Compilar**, en Actions, arma las dos apps sin claves. Al pie de la ejecución queda `prueba-android`, un `.apk` que se instala directo en el teléfono.

Para mandárselo a alguien, correr después **Link de Android de prueba**: deja el archivo en https://github.com/Dingirfecho/business-os/releases/download/prueba-android/meditation-os.apk . Cada build de prueba lleva otra firma: para pasar a uno nuevo hay que desinstalar el anterior, guardando antes la clave de la cuenta (Yo, Tu cuenta).

## Probar en iPhone (TestFlight)

1. Cargar en [Settings, Secrets and variables, Actions](https://github.com/Dingirfecho/business-os/settings/secrets/actions) los secrets `APPLE_APP_STORE`, `APPLE_KEY_ID`, `APPLE_ISSUER_ID` y `APPLE_TEAM_ID`. Son los mismos que en las otras apps, pero GitHub los guarda por repositorio. Nunca van en un chat ni en el repo.
2. Correr **Cargar ficha de Apple**: registra el id y termina en error avisando que falta crear la app.
3. La app ya está creada en App Store Connect como `Meditation OS`, en inglés (EE. UU.).
4. Correr **Publicar apps** con `iphone`, y después otra vez **Cargar ficha de Apple** sin capturas.

## Google Play

1. Cargar en [Settings, Secrets and variables, Actions](https://github.com/Dingirfecho/business-os/settings/secrets/actions) el secret `ANDROID_KEYSTORE_PASSWORD` (20 caracteres o más) y `GOOGLE_PLAY_STORE` (el mismo JSON que en las otras apps).
2. Correr **Crear clave de Android**, bajar `clave-android` y pegar el contenido de `ANDROID_KEYSTORE.txt` en el secret `ANDROID_KEYSTORE`. Guardar una copia de la clave.
3. Crear la app en Play Console: `Meditation OS`, inglés (EE. UU.), aplicación, gratis. Darle permiso sobre esta app a la cuenta de servicio.
4. Correr **Publicar apps** con `android` y sin *Subir a Google Play*. Bajar `android-aab` y subir el `.aab` a mano en *Prueba interna*.
5. Correr **Crear suscripción de Google Play** (US$ 1,99 por mes). Necesita el perfil de pagos de Play Console.
6. Cargar el mismo JSON con el nombre `GOOGLE_PLAY_STORE` en los [secrets de Supabase](https://supabase.com/dashboard/project/ybjquedtwkalgtrhovml/functions/secrets): con él, el servidor comprueba cada compra.
7. Correr **Cargar ficha de Google Play**: textos, imágenes y versión de producción en borrador.

## Antes de mandar a revisión

- Las respuestas de los formularios están en `store/formularios.md` y las notas para Apple en `store/notas-revision.txt`.
- El video de un iPhone real se adjunta en App Store Connect, en App Review Information, junto con el contacto.
- **Enviar a revisión de Apple** sin marcar nada muestra qué falta. Con *enviar* marcado, envía: solo con el sí de Federico.
