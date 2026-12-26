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

Faltan los secrets `GOOGLE_PLAY_STORE`, `ANDROID_KEYSTORE` y `ANDROID_KEYSTORE_PASSWORD`. La clave se crea con **Crear clave de Android**. El primer `.aab` se sube a mano.

## Antes de mandar a revisión

- Apple y Google necesitan un link de prueba para entrar, porque la app es con invitación. Se crea un profe con `prueba = true` en `os_profes`.
- La privacidad se declara así: nombre, contenido que escribe la persona e identificador de usuario, para que la app funcione, sin seguimiento.
- Faltan las capturas y el video en un iPhone.
