# Plan de reorganización de estructura por dominio

Fecha de inicio: 2026-12-10
Objetivo: migrar gradualmente la UI y lógica de dominio a `features/<dominio>/`, conservando las rutas Expo Router, los comportamientos existentes y la infraestructura compartida.

## Convenciones de clasificación

- `app/` conserva rutas, layouts, permisos y redirects. Una ruta puede delegar en una pantalla bajo `features/`, pero no se mueve ni se renombra.
- `features/<dominio>/` contiene pantallas, componentes, hooks, utilidades y tipos usados exclusivamente por ese dominio. Se crean solo las subcarpetas necesarias.
- Las variantes de UI por rol pueden seguir separadas dentro de un dominio; esta migración no las consolida ni altera sus flujos.
- `components/ui/` y `components/shared/` conservan elementos con consumidores reales en más de un dominio. Los componentes con un solo dominio se clasifican junto a su feature.
- `services/<dominio>.ts` sigue siendo el adaptador de datos. `services/mirror/`, `services/outbox/`, `api/`, `context/`, `store/` y `constants/` permanecen como infraestructura transversal.
- Los tipos compartidos (por ejemplo, `Timer` en `context/types.ts`), las utilidades transversales y las pruebas conservan su ubicación mientras tengan consumidores fuera del dominio migrado.
- Antes de mover o retirar un archivo se buscan todos sus consumidores; los paths de compatibilidad existentes pueden conservar un reexport fino cuando retirarlos amplíe el alcance, pero no se deben usar en nuevos imports.

## Estructura objetivo

```text
app/(app)/<rol>/                 # rutas y layouts Expo Router sin cambios
features/
  servicios/{screens,components,hooks,utils,types}/
  ventas/{screens,components,hooks,utils,types}/
  caja/{screens,components,hooks,utils,types}/
  ...                            # solo subcarpetas necesarias
components/ui/                   # primitivos visuales transversales
components/shared/               # UI compartida entre dominios
services/<dominio>.ts            # acceso a datos por dominio
services/mirror/                 # infraestructura de persistencia/espejo
services/outbox/                 # infraestructura de sincronización
api/ context/ store/ constants/  # plataforma compartida
```

## Estado de las fases

- [x] Inventario y convención: completado.
- [x] Servicios: piloto por dominio, completado.
- [x] Ventas y caja: completado.
- [x] Dominios restantes y auditoría de ubicaciones legacy: completado.
- [x] Gobernanza arquitectónica: reglas aplicadas, excepción resuelta y verificaciones completadas.

## Fase de gobernanza arquitectónica

Flujo de dependencias permitido:

```mermaid
graph LR
  R[app rutas] --> F[features por dominio]
  F --> S[services]
  F --> P[capas compartidas actuales]
  S --> A[api y persistencia]
```

Una feature puede usar adaptadores de `services/` y las capas transversales existentes (`components/shared/`, `components/ui/`, `hooks/`, `utils/`, `types/`, `api/`, `context/`, `store/` y `constants/`), pero no debe importar implementaciones desde otra `features/<dominio>/`. La UI y las features no deben usar directamente `@/api/client` ni `@/api/client-safe`; los hooks tampoco deben importar componentes. `app/` sigue siendo composición de rutas Expo Router y puede delegar en features.

### Auditoría previa a las reglas

Se revisaron imports, reexports e imports dinámicos de fuentes TypeScript bajo `features/` con el AST de TypeScript:

| Dependencia revisada | Hallazgo | Clasificación / resolución |
|---|---|---|
| `features/` → `@/api/client` o `@/api/client-safe` | No se encontraron imports directos. Los usos de `@/api/base-url` para construir URLs de recursos no son acceso al cliente HTTP y permanecen permitidos. | Sin excepción. Las llamadas de red siguen pasando por `services/`. |
| `features/*/hooks/` → `components/` | No se encontraron imports de componentes. Los hooks de feature pueden seguir usando hooks, tipos y utilidades compartidos. | Sin excepción. |
| Imports entre dominios | La auditoría inicial encontró `features/inicio/screens/HomeScreen.tsx` → `features/asistencia/components/RegistroAsistenciaModal.tsx`; tras resolverlo, la prueba AST no encuentra imports inter-feature, ni por alias `@/features/...` ni por imports relativos. | Implementación centralizada en `components/shared/RegistroAsistenciaModal.tsx`; consumidores actualizados y reexport de compatibilidad conservado en asistencia. |
| `components/shared/` y `components/ui/` | Consumidos por pantallas y componentes de varias features; ejemplos en administración, anticipos y asistencia. | UI transversal permitida en sus ubicaciones actuales. |
| Formularios compartidos en `components/cajero/forms/` | `PaymentMethodSelect`, `ClientSelectModal`, `RoomSelectModal` y `HostessSelectModal` tienen consumidores comprobados en ventas, servicios, pedidos, entradas y clientes. | Formularios compartidos existentes; no duplicar ni mover durante esta fase. |
| `hooks/`, `types/`, `utils/` y `services/` | Las features importan hooks/utilidades/tipos transversales y adaptadores de servicio, por ejemplo `@/hooks/types/administrativoTypes`, `@/types/caja` y `@/services/anticipos`. | Capas comunes permitidas; no se identificó un contrato que requiera traslado adicional en esta auditoría. |

La implementación del modal de asistencia se centralizó en `components/shared/RegistroAsistenciaModal.tsx`, con consumidores en `features/inicio/screens/HomeScreen.tsx`, `app/(app)/_layout.tsx`, `app/(app)/anfitriona/(tabs)/_layout.tsx` y `app/(app)/garzon/(tabs)/_layout.tsx`. El test `tests/unit/components/AnfitrionaTabsLayout.test.tsx` también apunta al módulo compartido. El archivo previo de asistencia conserva un reexport de compatibilidad que no se usa en consumidores internos; no se usa en imports nuevos. Las rutas, props y lógica del modal no cambiaron.

## Matriz de inventario y traslados

### Piloto: servicios

| Origen actual | Destino propuesto | Consumidores / clasificación | Estado |
|---|---|---|---|
| `components/screens/ServiciosScreen.tsx` | `features/servicios/screens/ServiciosScreen.tsx` | Delegado por las dos rutas de cajero; conserva variantes `cajero` y `admin`. | [x] Migrado |
| `app/(app)/cajero/servicios.tsx` y `app/(app)/cajero/(tabs)/servicios.tsx` | Permanecen como rutas; delegan a `features/servicios/screens/ServiciosScreen.tsx`. | Conservan ruta, selección de variante y `hideBack`. | [x] Verificado |
| `app/(app)/anfitriona/(tabs)/servicios.tsx` | Permanece como ruta; delega a `features/servicios/screens/AnfitrionaServiciosScreen.tsx`. | Implementación propia de anfitriona; se conserva separada de cajero. | [x] Verificado |
| `components/anfitriona/ServiceCard.tsx`, `components/anfitriona/ServiceDetailModal.tsx` | `features/servicios/components/anfitriona/` | Consumidos por la pantalla de servicios de anfitriona. | [x] Migrados |
| `components/cajero/servicios/*` | `features/servicios/components/cajero/` | Componentes de tarjeta, detalle y modales usados por `ServiciosScreen` y entre sí. | [x] Migrados |
| `hooks/useServicios.ts` | `features/servicios/hooks/useServicios.ts` | Consumido por la pantalla de anfitriona; la pantalla compartida usa el contexto de timers y `useServiciosFinalizados`. | [x] Migrado |
| `hooks/useServiciosFinalizados.ts` | `features/servicios/hooks/useServiciosFinalizados.ts` | Consumido por la pantalla compartida de cajero/admin. | [x] Migrado |
| `utils/servicioDetalle.ts`, `utils/serviciosLista.ts`, `utils/serviciosScreenState.ts` | `features/servicios/utils/` | Usados por `ServiciosScreen`; conservar las pruebas unitarias actuales. | [x] Migrados |
| `utils/servicioEstado.ts`, `utils/servicioTiempo.ts` | `features/servicios/utils/` | Usados por las tarjetas/modales del piloto. | [x] Migrados |
| `Servicio` en `packages/types/src/index.ts` | Permanece en `packages/types/`; `useServicios` importa el tipo desde el paquete y deja de reexportarlo desde el hook. | El adaptador `services/servicios.ts` también consume el contrato compartido; no duplicar el tipo dentro de la feature. | [x] Sin traslado |
| `services/servicios.ts` | Permanece en `services/servicios.ts`. | Adaptador de datos del dominio, fuera del alcance de movimiento. | [x] Sin traslado |
| `context/types.ts` (`Timer`), `utils/timeUtils.ts`, `utils/format.ts`, `components/shared/VirtualizedList.tsx`, `components/ui/*` | Permanecen en sus ubicaciones compartidas. | Tipos, utilidades o UI transversal; confirmar consumidores durante la migración. | [x] Sin traslado previsto |
| `utils/servicioReglas.ts` | `features/servicios/utils/servicioReglas.ts` | Consumido exclusivamente por la pantalla y el hook de solicitud de garzón, ya migrados a servicios. | [x] Migrado |
| `utils/servicioTotales.ts` | Se mantiene en `utils/servicioTotales.ts`. | Consumido por `services/servicios.ts` y por varios flujos de `features/servicios/`; moverlo a la feature haría que el adaptador de datos dependiera de la implementación de la feature. | [x] Compartido; se conserva |
| `app/(app)/barman/servicios.tsx` | Permanece sin cambios como redirect a `/barman/solicitar-servicio`. | No implementar una segunda pantalla de servicios en este punto de entrada. | [x] Sin traslado |
| `app/(app)/garzon/servicios.tsx`, `hooks/useGarzonServiciosScreen.ts`, `components/garzon/servicios/*` | Pantalla, hook, componentes y tipos bajo `features/servicios/{screens,hooks,components,types}/`; la ruta queda delegadora. | Flujo diferenciado de solicitud de servicio; sigue separado de las vistas de cajero/anfitriona. | [x] Migrado y verificado |
| `hooks/useNuevoServicio.ts`, componentes de alta/edición, `utils/nuevoServicioReducer.ts` y `types/nuevo-servicio.ts` | `features/servicios/{hooks,components,utils,types}/`; la ruta `app/(app)/cajero/nuevo-servicio.tsx` permanece como delegador. | El flujo de alta/edición se migró como dominio restante; los formularios y helpers con consumidores externos siguen compartidos. | [x] Migrado y verificado |
| `components/anfitriona/ActiveServiceCard.tsx` | `features/inicio/components/ActiveServiceCard.tsx` | Consumido por `HomeScreen`; migrado con el dominio de inicio. | [x] Migrado |
| Pruebas en `tests/unit/hooks/`, `tests/unit/utils/`, `tests/unit/components/` y `tests/unit/services/` relacionadas con servicios | Permanecen bajo `tests/`; imports apuntan a `features/servicios/` cuando corresponde. | Mantener expectativas y cobertura; `services/servicios.ts` y su prueba siguen en sus rutas actuales. | [x] Actualizadas y verificadas |

### Inventario inicial de ventas y caja

| Origen actual | Destino propuesto | Consumidores / clasificación | Estado |
|---|---|---|---|
| Implementación de `app/(app)/cajero/nueva-venta.tsx` | `features/ventas/screens/NuevaVentaScreen.tsx`; ruta original queda como delegador. | Conserva parámetros de ruta, pasos, modales y flujo de envío. | [x] Migrada y verificada |
| `hooks/useNuevaVenta.ts`, `hooks/useNuevaVentaScreen.ts`, `hooks/useVentaTiers.ts`, `hooks/useCartExitGuard.ts` | `features/ventas/hooks/` | Hooks usados únicamente por la pantalla de nueva venta; `useCartDraft` y `useVentaSearch` se quedan compartidos porque también los usa garzón. | [x] Migrados |
| `utils/nuevaVentaReducer.ts`, `types/nueva-venta.ts` | `features/ventas/{utils,types}/` | Contrato y reducer exclusivos de la venta; `types/payment.ts` y `utils/paymentSplit.ts` siguen compartidos. | [x] Migrados |
| `hooks/utils/salePayload.ts`, `hooks/utils/saleValidation.ts`, `hooks/utils/checkoutPayload.ts` | `features/ventas/utils/` | Helpers solo usados por el flujo de venta y sus pruebas. | [x] Migrados |
| `hooks/utils/recargoAcompanamiento.ts`, `productConfiguration.ts`, `saleChoice.ts`, `cartUtils.ts`, `apiData.ts`, `hostessShortPrices.ts` | Permanecen en `hooks/utils/`. | Tienen consumidores en `store/cartStore`, UI compartida, alta de servicio, garzón o barman. | [x] Compartidos; no mover |
| `components/cajero/nueva-venta/*` | `features/ventas/components/nueva-venta/`, excepto los dos reexports legacy sin consumidores y `BaucherCard`. | Componentes exclusivos migrados; se retiraron los reexports vacíos `types.ts`/`reducer.ts`. | [x] Migrados y legacy retirado |
| `components/cajero/forms/CartList.tsx` | `features/ventas/components/CartList.tsx` | Consumidor de aplicación actual: pantalla de nueva venta. | [x] Migrado |
| `components/cajero/nueva-venta/BaucherCard.tsx` | `components/shared/BaucherCard.tsx` | Compartido por nueva venta y `app/(app)/cajero/nuevo-servicio.tsx`. | [x] Movido a compartido |
| `components/cajero/forms/ClientSelectModal.tsx`, `RoomSelectModal.tsx`, `PaymentMethodSelect.tsx` | Permanecen en `components/cajero/forms/`. | Usados por más de un flujo, incluido `nuevo-servicio`; evitar duplicar formularios. | [x] Compartidos; no mover |
| `app/(app)/cajero/caja.tsx`, `app/(app)/cajero/(tabs)/caja.tsx` | Implementación en `features/caja/screens/CajaScreen.tsx`; ambas rutas permanecen. La principal delega y la ruta de tabs conserva `hideBack`. | Mantener ruta, URL y navegación actuales. | [x] Migradas y verificadas |
| `hooks/useCaja.ts`, `components/cajero/caja/*` | `features/caja/hooks/` y `features/caja/components/`. | Exclusivos de la pantalla de caja y componentes de su dominio. | [x] Migrados |
| `utils/cajaEntradas.ts`, `utils/cajaLayout.ts` | `features/caja/utils/` | Consumidos por `useCaja`, pantalla, `CajaSkeleton` y sus pruebas. | [x] Migrados |
| `utils/cajaFormat.ts` | Permanece en `utils/cajaFormat.ts`. | También se usa fuera de caja (inicio, anticipos y formularios); es utilería compartida. | [x] Compartido; no mover |
| `services/ventas.ts`, `services/caja.ts`, `types/caja.ts` y `types/payment.ts` | Permanecen en sus ubicaciones actuales. | Adaptadores y contratos compartidos, fuera del alcance de movimiento. | [x] Sin traslado |
| Pruebas focalizadas de venta y caja en `tests/unit/` | Permanecen bajo `tests/`; imports actualizados a `features/ventas/` o `features/caja/`. | Fixtures de venta usan IDs numéricos conformes al tipo de categoría; se mantienen las expectativas funcionales. | [x] Actualizadas y verificadas |

### Dominios restantes

| Área candidata | Origen por revisar | Destino inicial | Estado |
|---|---|---|---|
| Anticipos | `components/screens/AnticiposScreen.tsx`, `components/screens/AnticiposScreen.styles.ts`, `components/screens/anticipos/*`, `components/ui/AdvanceCard.tsx`, `hooks/useAnticipos.ts`, `utils/anticipos.ts` y `app/(app)/cajero/anticipos-admin.tsx`. | `features/anticipos/{screens,components,hooks,utils,types}/`; se preservan como variantes separadas la pantalla común por rol y la pantalla admin. Sus cuatro rutas y la ruta admin quedan como delegadores. | [x] Migrado y verificado |
| Asistencia | `components/screens/{AsistenciaScreen,ConfiguracionAsistenciaScreen,PantallaAsistenciaScreen,PersonalAsistenciaSummaryScreen}.tsx`, implementación `app/(app)/cajero/asistencia-local.tsx`, componentes de asistencia, `RegistroAsistenciaModal`, hooks `useAsistencia`/`useConfiguracionAsistencia` y `utils/asistenciaConfig.ts`. | `features/asistencia/{screens,components,hooks,utils,types}/`; rutas Expo y layouts conservados. `usePersonalScreen`, `components/cajero/personal/` y `store/asistenciaModalStore.ts` quedan compartidos. | [x] Migrado y verificado |
| Pedidos | `components/garzon/pedidos/*`, implementaciones de `app/(app)/garzon/{pedidos,productos,pedido-detalle}.tsx`, `app/(app)/barman/pedidos.tsx`, hooks `useMisPedidos`, `usePedidosScreen`, `useGarzonProductos`, `useGarzonOrderCheckout` y los componentes exclusivos de pedidos bajo `components/garzon/productos/`. | `features/pedidos/{screens,components,hooks,types}/`; rutas permanecen como delegadores. Mantener `ProductCard`, `GarzonProductConfigModal`, `HostessAssignmentSelector`, `OrderLineInfo`, `useVentaSearch` y `hooks/utils/orderMixers` compartidos por sus consumidores externos. | [x] Migrado y verificado |
| Colaciones | `components/screens/ColacionesScreen.tsx`, `components/colaciones/*`, `hooks/useColacionesScreen.ts` y ruta `app/(app)/barman/colaciones.tsx`. | `features/colaciones/{screens,components,hooks}/`; ruta mantiene la guardia del rol barman y el redirect de usuarios con otro rol. | [x] Migrado y verificado |
| Inicio | `components/screens/HomeScreen.tsx`, `components/screens/home/{AnfitrionaAnalyticsSection,GarzonHomeActions,HomeScreenSkeleton}.tsx`, `components/anfitriona/ActiveServiceCard.tsx`, `components/{cajero/CajeroActionGrid,barman/BarmanActionGrid}.tsx`, `components/screens/home/HomeScreen.styles.ts`. | `features/inicio/{screens,components}/`; las cuatro rutas de rol permanecen como delegadores. | [x] Migrado y verificado |
| Resumen | `components/screens/ResumenScreen.tsx`, `components/shared/{SelectedEventsBar,SelectedEventsModal}.tsx` y `utils/eventLabels.ts`. | `features/resumen/{screens,components,utils}/`; `BreakdownCard`, `EventDetailModal` y `PremiumLiquidationCard` se mantienen compartidos porque también los consume `administrativo.tsx`. | [x] Migrado y verificado |
| Analítica | `components/screens/AnalyticsScreen.tsx`, `hooks/useAnalyticsScreen.ts`, `utils/analytics.ts` y pruebas de la utilidad. | `features/analitica/{screens,hooks,utils}/`; las rutas de cajero y anfitriona permanecen. | [x] Migrado y verificado |
| Finanzas | `components/screens/FinancialEventsScreen.tsx`, `components/financial-events/FinancialEventCard.tsx`; hooks financieros con consumidores en resumen continúan compartidos. | `features/finanzas/{screens,components}/`; rutas de cajero, barman y anfitriona permanecen. | [x] Migrado y verificado |
| Horas extras | `components/screens/HorasExtrasScreen.tsx`, `app/(app)/cajero/horas-extras.tsx`, hooks/types de overtime y componentes del área. | `features/horas-extras/{screens,components,hooks,types}/`; se preservan rutas y vistas de empleado/admin. | [x] Migrado y verificado |
| Propinas | `components/screens/PropinasScreen.tsx`, `components/cajero/propinas/*`, `hooks/usePropinasScreen.ts` y su tipo. | `features/propinas/{screens,components,hooks,types}/`; las rutas actuales de roles permanecen. | [x] Migrado y verificado |
| Entradas y coberturas | `app/(app)/garzon/entradas.tsx`, `components/screens/CoversScreen.tsx`, `components/entradas/entrega-covers/*`, modal y `SolicitudCard`. | `features/entradas/{screens,components,hooks,utils,types}/`; `EntradasListadoCard` permanece compartida por dos pantallas; la ruta de cajero conserva su guardia. | [x] Migrado y verificado |
| Ventas (historial y pares) | Implementación directa `app/(app)/cajero/ventas.tsx`, `components/cajero/ventas/*`, `components/cajero/pares/ParesDivisionScreen.tsx`, hooks `useVentasScreen`/`useHistorialVentas`, `utils/ventasList.ts` y `hooks/utils/ventaDetailMirror.ts`. | `features/ventas/{screens,components,hooks,utils}/`; rutas delegadoras, `hideBack` preservado y tipos compartidos por `services/ventas.ts` conservados. | [x] Migrado y verificado |
| Compras y reposición | Implementaciones de `app/(app)/cajero/{compras,nueva-compra,reposicion}.tsx`, `components/cajero/nueva-compra/*`, `hooks/useNuevaCompra.ts` y `types/nueva-compra.ts`. | `features/compras/{screens,components,hooks,types}/`; rutas delegadoras, `services/compras.ts` y `utils/date.ts` permanecen compartidos. | [x] Migrado y verificado |
| Clientes | Implementación directa `app/(app)/cajero/clientes.tsx`, `hooks/useClientes.ts` y `components/cajero/clientes/*`. | `features/clientes/{screens,components,hooks,types}/`; la ruta queda delegadora; `ClientSelectModal` y `services/clientes.ts` siguen compartidos. | [x] Migrado y verificado |
| Administración | Implementación directa `app/(app)/cajero/administrativo.tsx` y `components/cajero/administrativo/*`. | `features/administracion/{screens,components}/`; `Event` y componentes financieros compartidos permanecen en sus ubicaciones actuales; la ruta queda delegadora. | [x] Migrado y verificado |
| Nómina | Implementación directa `app/(app)/cajero/pagos.tsx` y `services/payroll.ts`. | `features/nomina/screens/`; la ruta queda delegadora y el adaptador de nómina permanece en `services/`. | [x] Migrado y verificado |
| Solicitudes | Implementación directa `app/(app)/cajero/solicitudes.tsx`, hooks `useSolicitudes`/`useSolicitudesActions`, `hooks/solicitudes/*`, `hooks/types/solicitudesTypes.ts` y UI exclusiva. | `features/solicitudes/{screens,components,hooks,types}/`; `usePendingSolicitudesCount` queda compartido y `PedidoItem` se conserva en `types/solicitudes.ts` porque lo consume el payload compartido. | [x] Migrado y verificado |
| Nuevo servicio | Implementación directa `app/(app)/cajero/nuevo-servicio.tsx`, `hooks/useNuevoServicio.ts`, `components/cajero/nuevo-servicio/*`, `utils/nuevoServicioReducer.ts` y `types/nuevo-servicio.ts`. | `features/servicios/{screens,components,hooks,utils,types}/`; conservar componentes compartidos de formularios, `IncludedServiceProductSelector`, `BaucherCard` y `services/servicios.ts`. | [x] Migrado y verificado |
| Bar e inventario | Implementación directa `app/(app)/barman/bar.tsx`, `app/(app)/envases-pendientes.tsx`, hooks `useBarScreen`/`useEnvasesScreen` y `components/barman/bar/*`. | `features/bar/{screens,components,hooks,types}/`; mantener `BarmanOfflineBanner`, `useCajaAbierta`, adaptadores y utilidades de venta compartidos. | [x] Migrado y verificado |
| Diagnóstico | Implementación de `app/(app)/diagnostico.tsx`. | `features/diagnostico/screens/DiagnosticoScreen.tsx`; ruta permanece como delegador y servicios de diagnóstico quedan compartidos. | [x] Migrado y verificado |
| Resto de áreas | Se revisaron las rutas restantes, `components/{rol}/`, `components/shared/`, `hooks/` y `utils/`. | Se mantienen layouts/redirects/composiciones de UI compartida, componentes con consumidores fuera del dominio y hooks/utilidades transversales; sin nuevas implementaciones exclusivas pendientes. | [x] Inventario final completado |

## Auditoría de `graphify-out` anidados

| Ruta | Evidencia actual | Consumidores de aplicación | Decisión de seguimiento |
|---|---|---|---|
| `app/graphify-out/` | Contiene `graph.json`, `manifest.json`, índices/cache y `.graphify_root`, que apunta a una ruta histórica de `app/` en `E:\Proyects\lasmunecasderamon.com\lasmunecasderamon-app`. Los archivos son salidas/metadatos de Graphify. | La búsqueda de imports/referencias en fuentes de la app no encontró consumidores. | Snapshot generado y versionado; conservar sin modificar, sin borrar ni consolidar. Verificado en el cierre. |
| `hooks/graphify-out/` | Contiene la misma clase de artefactos; `.graphify_root` apunta a una ruta histórica de `hooks/` en `E:\Proyects\lasmunecasderamon.com\lasmunecasderamon-app`. | La búsqueda de imports/referencias en fuentes de la app no encontró consumidores. | Snapshot generado y versionado; conservar sin modificar, sin borrar ni consolidar. Verificado en el cierre. |

Los dos directorios están versionados. Aunque su estructura y metadatos indican que son resultados generados, este plan no los elimina ni los consolida: se preservan como artefactos históricos hasta una decisión explícita de cierre.

## Validación por fase

- `pnpm run typecheck` y `pnpm run lint` después de cada dominio migrado.
- Pruebas unitarias focalizadas del dominio y actualización de imports sin cambiar expectativas.
- `git diff --check` acotado a los archivos de la migración para detectar defectos introducidos; no atribuir al traslado errores preexistentes en el árbol de trabajo.
- Comparar las rutas antes/después: mismas rutas Expo, variantes, redirects y permisos.
- Buscar referencias restantes a ubicaciones antiguas antes de retirar archivos o compatibilidad temporal.
- No marcar una migración como terminada hasta completar sus verificaciones.
- Para gobernanza: `pnpm run lint`, `pnpm run typecheck`, la prueba `tests/unit/architecture/feature-dependencies.test.ts` y pruebas focalizadas del consumidor compartido.

## Registro de cambios y verificaciones

| Fecha | Cambios | Verificaciones |
|---|---|---|
| 2026-12-10 | Inventario inicial: convención, matriz de servicios/ventas/caja y revisión de `graphify-out` anidados. | Referencias de `useServicios` y `useServiciosFinalizados` contrastadas con fuentes y pruebas; `git diff --no-index --check -- /dev/null docs/PLAN_REORGANIZACION_ESTRUCTURA.md` sin hallazgos de whitespace. |
| 2026-12-10 | Servicios · línea base previa al traslado. | `pnpm exec vitest run` focalizado: 7 archivos / 33 tests OK. |
| 2026-12-10 | Servicios · pantallas, componentes, hooks y utilidades migrados a `features/servicios/`; rutas y redirect conservados; imports de pruebas actualizados. | `pnpm exec vitest run` focalizado: 8 archivos / 36 tests OK; `pnpm run typecheck` OK; `pnpm run lint` OK; búsqueda de imports legacy sin coincidencias; rutas verificadas; `git -c core.whitespace=cr-at-eol diff --check` sin hallazgos. |
| 2026-12-10 | Servicios · flujo propio de solicitud de garzón migrado al mismo dominio sin compartir comportamiento con las vistas de cajero/anfitriona. | `pnpm exec vitest run tests/unit/hooks/useGarzonServiciosScreen.test.ts`: 1 archivo / 5 tests OK; `pnpm run typecheck` OK; `pnpm run lint` OK. |
| 2026-12-10 | Ventas y caja · pantallas, componentes/hooks/utilidades exclusivas migrados; rutas delegan; helpers compartidos conservados. | `pnpm exec vitest run` focalizado: 11 archivos / 80 tests OK; `pnpm run typecheck` OK; `pnpm run lint` OK; búsqueda de imports antiguos sin coincidencias; `git -c core.whitespace=cr-at-eol diff --check` pendiente. |
| 2026-12-10 | Anticipos · pantalla común, variante admin, componentes, hook, utilidades y tipo trasladados; rutas conservadas; modal duplicado sin consumidores retirado. | `pnpm exec vitest run tests/unit/hooks/useAnticipos.test.ts tests/unit/screens/anticipos/anticiposUtils.test.ts`: 2 archivos / 20 tests OK; `pnpm run typecheck` OK; `pnpm run lint` OK; búsqueda de imports legacy sin coincidencias. |
| 2026-12-10 | Asistencia · pantallas de rol/admin/local, componentes, hooks, tipo y utilidad migrados; rutas y layouts conservados. | `pnpm exec vitest run` focalizado: 7 archivos / 42 tests OK; `pnpm run typecheck` OK; `pnpm run lint` OK; búsqueda de imports legacy sin coincidencias. |
| 2026-12-10 | Pedidos y colaciones · pantallas, componentes, hooks y tipos exclusivos migrados; rutas de pedidos y guardia de colaciones conservadas; dependencias compartidas permanecen en sus capas. | `pnpm exec vitest run` focalizado: suites de pedidos/colaciones/asistencia, 137 tests OK; `pnpm run typecheck` OK; `pnpm run lint` OK; imports legacy verificados. |
| 2026-12-10 | Entradas/coberturas · pantallas y componentes exclusivos migrados; tarjeta compartida y guardias de rutas preservadas. | `pnpm exec vitest run tests/unit/components/EntregaCovers.test.ts tests/unit/components/EntradasRuta.test.tsx`: 2 archivos / 40 tests OK; typecheck y lint OK tras la migración. |
| 2026-12-10 | Inicio, resumen, analítica, finanzas, propinas y horas extras · pantallas y componentes exclusivos organizados por dominio; rutas conservadas. | `pnpm exec vitest run` focalizado: 4 archivos / 40 tests OK; `pnpm run typecheck` OK; `pnpm run lint` OK; imports antiguos no encontrados. |
| 2026-12-10 | Ventas (historial) · screen, componentes, hooks y utilidades migrados; tipos compartidos del adaptador conservados; rutas delegan. | `pnpm exec vitest run` focalizado: 4 archivos / 27 tests OK; `pnpm run typecheck` OK; `pnpm run lint` OK. |
| 2026-12-10 | Compras y reposición · pantallas, componentes, hook y tipos migrados; rutas conservadas como delegadores. | `pnpm run typecheck` OK; `pnpm run lint` OK; no se encontraron pruebas unitarias específicas ni imports antiguos. |
| 2026-12-10 | Clientes · pantalla, hook, componentes y tipo migrados; selector de clientes compartido conservado; ruta delega. | `pnpm exec vitest run tests/unit/components/ClientesScreen.test.tsx tests/unit/hooks/useClientes.test.ts`: 2 archivos / 2 tests OK. |
| 2026-12-10 | Administración · pantalla y componentes trasladados; ruta conserva URL; imports legacy retirados. | `pnpm run typecheck` OK; `pnpm run lint` OK; `pnpm exec vitest run tests/unit/theme/contraste.test.ts`: 1 archivo / 108 tests OK. |
| 2026-12-10 | Solicitudes · pantalla, hooks, subhooks, tipos y UI exclusiva migrados; contador global y contrato `PedidoItem` compartidos preservados. | `pnpm exec vitest run tests/unit/hooks/advanceDelivery.test.ts tests/unit/hooks/solicitudesOffline.test.ts tests/unit/hooks/useSolicitudesCheckout.test.ts`: 3 archivos / 18 tests OK; imports legacy no encontrados. |
| 2026-12-10 | Nuevo servicio y bar/inventario · pantallas, hooks, componentes, tipos y recursos auxiliares organizados por dominio; formularios y helpers compartidos preservados. | `pnpm exec vitest run` focalizado: 10 archivos / 51 tests OK; `pnpm run typecheck` OK; `pnpm run lint` OK. |
| 2026-12-10 | Cierre de dominios: pares de ventas, envases pendientes, grillas del dashboard y pantalla de diagnóstico migrados; carpetas legacy vacías retiradas; snapshots Graphify revisados y preservados. | `pnpm exec vitest run`: 166 archivos / 1.282 tests OK; `pnpm run typecheck` OK; `pnpm run lint` OK; 26 rutas verificadas; imports antiguos sin coincidencias. `git diff --check` reporta whitespace en tres archivos no tocados por esta migración: `components/offline/OfflineStatusBanner.tsx`, `scripts/analyze-bundle.js` y `tests/unit/services/api-contract.test.ts`. |
| 2026-12-10 | Cierre de pendientes diferidos de servicios: alta/edición confirmada en `features/servicios/`; `servicioTotales` clasificada como utilidad compartida con el adaptador. | `pnpm exec vitest run tests/unit/utils/servicioTotales.test.ts`: 1 archivo / 14 tests OK; `pnpm run typecheck` OK; `pnpm run lint` OK; `git diff --check` OK; no quedan imports a las rutas legacy de alta de servicio. |
| 2026-12-10 | Gobernanza arquitectónica: restricciones ESLint extendidas a `features/`; prueba AST para imports relativos/alias entre dominios; modal de asistencia trasladado a `components/shared/` y consumidores actualizados. | `pnpm exec vitest run tests/unit/architecture/feature-dependencies.test.ts tests/unit/components/AnfitrionaTabsLayout.test.tsx`: 2 archivos / 7 tests OK; `pnpm run typecheck` OK; `pnpm run lint` OK; `git -c core.whitespace=cr-at-eol diff --check` OK; cero imports directos entre features detectados; rutas Expo sin cambios. |

## Bloqueos y notas

- El árbol de trabajo ya contenía numerosos cambios en curso antes de esta reorganización. Cada etapa debe limitar sus diffs a los archivos del lote y preservar esos cambios.
- El inventario es inicial; cada fase debe completar la matriz de consumidores justo antes de mover sus archivos.
- `components/cajero/CajeroStats.tsx` permanece fuera de una feature porque no tiene consumidores de aplicación; conserva su prueba unitaria. No se eliminó por no formar parte de los flujos migrados.
- `components/shared/SolicitarAnticipoModal.tsx` no tenía consumidores en fuentes ni pruebas y se retiró; la variante activa de solicitud se conserva en `features/anticipos/components/SolicitarAnticipoModal.tsx`.
- No se modifican ni retiran los snapshots versionados `app/graphify-out/` y `hooks/graphify-out/` en esta migración.