# Las Munecas de Ramon App

Aplicacion `Expo Router` para operacion interna, con soporte `android` e `ios`.

El proyecto usa **Expo SDK 58** y React Native 0.88.1. Para abrirlo en Expo Go,
instala la [version compatible con SDK 58](https://expo.dev/go?sdkVersion=58&platform=android&device=true).
Expo Go para SDK 57 no puede abrir este proyecto.

Para desarrollo en dispositivo fisico o emulador, usa `expo-dev-client` en vez de Expo Go.

## Inicio rapido

```bash
corepack pnpm install
corepack pnpm start
```

Comandos utiles:

```bash
corepack pnpm start:go
corepack pnpm start:tunnel
corepack pnpm android:dev
corepack pnpm android:preview
corepack pnpm android
corepack pnpm ios
corepack pnpm lint
corepack pnpm typecheck
```

## Desarrollo movil

- No hace falta poner la IP de la PC en ningun archivo. En desarrollo la app
  toma el host del dev server de Metro (`api/base-url.ts`) y solo usa el puerto
  de `EXPO_PUBLIC_API_BASE_URL` (`http://localhost:3000` por defecto). Si la PC
  cambia de WiFi o de IP, el QR de Metro y la API se actualizan solos.
- Instala una vez el APK del perfil `development` (`pnpm android:dev`). Luego
  ejecuta `pnpm start` (o `pnpm start:remote`), conecta el telefono a la misma
  red que la computadora y abre el proyecto desde el QR de Expo. Fast Refresh
  actualiza pantallas, estilos y logica al guardar.
- `pnpm start:remote --tunnel` permite conectar Metro desde otra red. El tunel
  solo expone Metro, no la API local.
- Para probar cambios del backend local, levanta el dashboard en la PC y usa
  `pnpm start`; la app lo encuentra en la IP actual de esa PC.
- Si cambia una dependencia nativa, genera e instala otro APK de desarrollo.
  Los APK de `preview`, `preview_apk` y `production` no se conectan a Metro:
  `preview` apunta al dominio fijo, `preview_apk` conserva una IP de LAN (y
  necesita recompilarse al cambiar de red), y `production` tambien apunta al
  dominio fijo. Para pruebas locales usa el dev client.
- El enrolamiento facial detecta el giro de la cabeza con ML Kit
  (`@infinitered/react-native-mlkit-face-detection`), un modulo nativo: entra en
  el APK al recompilar. En un build viejo el enrolamiento sigue funcionando con
  captura temporizada, sin deteccion.
- `corepack pnpm start` arranca Metro en modo `dev-client`.
- `corepack pnpm start:tunnel` ayuda si el telefono no ve la red local.
- Instala un build de desarrollo en tu dispositivo con `corepack pnpm android:dev`.
- Para compartir una version de prueba fuera de tu red, usa el perfil `preview`:
  `corepack pnpm android:preview`. Cuando termine EAS Build, comparte el enlace
  de instalacion que muestra EAS; el APK se instala desde cualquier ubicacion y
  usa la API de produccion. Para actualizar la app con cambios de JavaScript o
  estilos, un push a `master` que pasa **App Quality** publica actualizaciones
  OTA en `production` y `preview-testers`. Para probar sin publicar a producción,
  usa manualmente **Publish Preview OTA** sobre la rama validada. Quienes ya instalaron el
  APK reciben la actualizacion al volver a abrir la app. Cambios nativos
  requieren un nuevo build y compartir el enlace otra vez. Los workflows de
  build y OTA requieren el secreto de GitHub `EXPO_TOKEN`.
- El canal `preview-testers` es solo para testers: no publicar cambios ahi que no
  quieras distribuir. El APK `preview_apk` usa el canal `preview-lan` para pruebas
  en la red local y no recibe las actualizaciones OTA de testers.
- Si quieres seguir usando Expo Go, usa `corepack pnpm start:go` con Expo Go para SDK 58.
- Las actualizaciones OTA usan `runtimeVersion.policy: fingerprint`: un cambio de SDK
  requiere un nuevo APK de desarrollo o distribucion antes de publicar actualizaciones
  compatibles con ese runtime.

## Calidad

- `lint`: revisa hooks, imports, codigo muerto y errores de integracion.
- `typecheck`: valida tipos antes de publicar builds o updates OTA.
- `corepack pnpm start:web` inicia la app Expo para navegador con Metro en
  `http://127.0.0.1:4173`. `corepack pnpm exec playwright test` inicia ese
  servidor automáticamente; define `PLAYWRIGHT_BASE_URL` para usar un host web
  externo. En navegador, el fallback de SQLite es solo en memoria; la persistencia
  y la cola offline se validan en la app nativa. Metro reenvía `/api` a producción
  por defecto; `EXPO_PUBLIC_API_BASE_URL` permite seleccionar otro backend, como
  el local (`http://localhost:3000`). Reinicia Metro después de cambiar esa
  variable. Hay
  flujos Android iniciales con Maestro; requisitos y límites en `maestro/README.md`.
  La suite web también se ejecuta como gate en el workflow de calidad.
- Antes de publicar una update, correr ambos comandos y probar el login mas una ruta principal por rol.

## Ramas y merges

Solo se mantiene `master`. Cada cambio vive en una rama corta que sale de
`master` y se borra al mergear el PR; no se dejan ramas abiertas despues del
merge. El despliegue OTA solo corre desde `master`, asi que una rama de trabajo
no publica nada.

El borrado automatico de la rama de cabeza esta activo en GitHub
(`delete_branch_on_merge`), por lo que un PR mergeado desde la web o la API
borra su rama solo. En merges locales, pide el borrado de forma explicita:

```bash
gh pr merge <numero> --delete-branch
# si ya mergeaste a mano:
git push origin --delete <rama>
git branch -d <rama>
```

Verificacion:

```bash
git fetch --prune
git ls-remote --heads origin   # debe listar solo refs/heads/master
git branch                     # solo master
```

El ajuste no borra ramas de forks ni actua sobre PRs ya mergeados; si queda
alguna rama vieja, usa los comandos de arriba.

## Build y release

- `eas.json` define los perfiles de compilacion.
- `.github/workflows/deploy.yml` publica updates OTA desde `master`.
- Si `App CI/CD` falla con `The bearer token is invalid`, sigue la guia de
  [rotacion de EXPO_TOKEN](docs/ROTACION_EXPO_TOKEN.md).
- `app.json` concentra iconos, deep links, permisos y configuracion de Expo.

## Flujo recomendado de verificacion

1. Confirmar bootstrap de auth y splash screen.
2. Revisar navegacion principal por rol.
3. Validar exportacion PDF y componentes premium.
4. Probar layout y assets en dispositivo Android e iOS.
