# Graph Report - lasmunecasderamon-app  (2026-12-11)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 5301 nodes · 17501 edges · 153 communities (103 shown, 50 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 38 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bd4d52f6`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ext_store_authstore_ts
- (app)/garzon/productos.tsx
- constants_fonts_fontfamily
- (app)/cajero/solicitudes.tsx
- (app)/cajero/caja.tsx
- (app)/cajero/nueva-venta.tsx
- _layout.tsx
- (app)/cajero/horas-extras.tsx
- (app)/garzon/entradas.tsx
- (app)/garzon/servicios.tsx
- useAnalyticsScreen.ts
- (app)/cajero/clientes.tsx
- components/ventas/index.ts
- useAccentColor
- ui/AppModal.tsx
- (app)/garzon/pedido-detalle.tsx
- (app)/diagnostico.tsx
- ui/MetricCards.tsx
- hooks/useAppFonts.ts
- (auth)/login.tsx
- useNuevaVenta.ts
- e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_store_authstore_useauthstore
- AnimatedView
- useGarzonProductos.ts
- useSolicitudesActions.ts
- useCaja.ts
- @expo/vector-icons
- package.json
- expo-router
- hooks/utils/cartUtils.ts
- react-native-safe-area-context
- VentasFiltersModalProps
- ui/themed-view.tsx
- components/shared/PremiumProfileView.tsx
- e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_utils_toast_lazy_showtoast
- components/entrega-covers/useEntregaCovers.ts
- services_index
- DetailedEventsModalProps
- utils/checkoutPayload.ts
- EventItemCardProps
- SelectionFloatProps
- hooks/useNuevoServicio.ts
- types/overtimeTypes.ts
- entradas/entrega-covers/useEntregaCovers.ts
- ext_hooks_useaccentcolor_ts
- shared/BiometricEnrollmentModal.tsx
- cajero/ServiceCard.tsx
- ext_constants_spacing_ts
- screens/ResumenScreen.tsx
- e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_constants_fonts_fontfamily
- screens/ServiciosScreen.tsx
- shared/PremiumProfileView.tsx
- components/shared/StaffCallOverlay.tsx
- constants_fonts
- CalendarFilterProps
- cajero/nuevo-servicio/ServiceSummaryCard.tsx
- DateRangeFilterModalProps
- cajero/ServiceModal.tsx
- e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_hooks_useaccentcolor_useaccentcolor
- NuevaCompraScreen.tsx
- e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_utils_format_formatcurrency
- react-native
- types/administrativoTypes.ts
- servicios/screens/ServiciosScreen.tsx
- BarScreen.tsx
- inicio/screens/HomeScreen.tsx
- overrides
- useResponsiveMetrics
- expo
- devDependencies
- PedidoDetalleScreen.tsx
- hooks/useDashboardData.ts
- PremiumHeader
- components/MisPedidosList.tsx
- hooks/useSolicitudesActions.ts
- nueva-venta/types.ts
- ui/LazyQRCode.tsx
- components/ui/Tabs.tsx
- bar/BarStockList.tsx
- cajero/CheckoutModal.tsx
- app/_layout.tsx
- HorasExtrasAdminScreen.tsx
- components/shared/BiometricEnrollmentModal.tsx
- CajaScreen.tsx
- hooks/useVentasScreen.ts
- react
- servicios/ServiceCard.tsx
- resumen/screens/ResumenScreen.tsx
- ui/icon-symbol.tsx
- components/offline/PendingOperationsScreen.tsx
- Props
- entradas/screens/CoversScreen.tsx
- hooks/useCaja.ts
- asistencia/screens/ConfiguracionAsistenciaScreen.tsx
- (app)/barman/bar.tsx
- hooks/useAnalyticsScreen.ts
- useColacionesData.ts
- bar/ContainerReturnPanel.tsx
- Props
- scripts
- (app)/cajero/nuevo-servicio.tsx
- cajero/EditServiceModal.tsx
- VentaActionSheetProps
- (app)/cajero/ventas.tsx
- AsistenciaLocalScreen.tsx
- app/(auth)/login.tsx
- Props
- ui/DonutChart.tsx
- expo-haptics
- metro.config.js
- Boundary
- DiagnosticoScreen.tsx
- paths
- shared/biometric/deteccionGiro.ts
- components/shared/biometric/deteccionGiro.ts
- components/DateRangeFilterModal.tsx
- utils/anticiposUtils.ts
- asistencia/screens/PantallaAsistenciaScreen.tsx
- screens/ColacionesScreen.tsx
- ventas/utils/salePayload.ts
- VentaAnulacionModalProps
- utils/recargoAcompanamiento.ts
- expo-linear-gradient
- hooks/use-color-scheme.ts
- Las Munecas de Ramon App
- components/shared/EventDetailSection.tsx
- Props
- ventas/utils/checkoutPayload.ts
- Q: analiza la app si esta refactorizado o que podriamos refactorizar , tambien elimina comentarios
- VentaCardProps
- @playwright/test
- expo-camera
- run-remove.sh
- FilterTabsProps
- TabsProps

## God Nodes (most connected - your core abstractions)
1. `react` - 568 edges
2. `react-native` - 532 edges
3. `useAccentColor()` - 426 edges
4. `@expo/vector-icons` - 362 edges
5. `expo-router` - 186 edges
6. `PremiumHeader()` - 86 edges
7. `react-native-safe-area-context` - 74 edges
8. `AnimatedView()` - 62 edges
9. `AnimatedView()` - 61 edges
10. `Skeleton()` - 58 edges

## Surprising Connections (you probably didn't know these)
- `ServiceCard()` --calls--> `AnimatedView()`  [EXTRACTED]
  anfitriona/ServiceCard.tsx → ui/AnimatedView.tsx
- `VerifyCodeScreen()` --calls--> `useAccentColor()`  [EXTRACTED]
  app/(auth)/verify-code.tsx → hooks/useAccentColor.ts
- `ThemedText()` --calls--> `useAccentColor()`  [EXTRACTED]
  components/ui/themed-text.tsx → hooks/useAccentColor.ts
- `GlobalTimerAlert()` --calls--> `PremiumAlert()`  [EXTRACTED]
  cajero/GlobalTimerAlert.tsx → ui/PremiumAlert.tsx
- `guardar()` --calls--> `showToast()`  [EXTRACTED]
  features/servicios/components/cajero/ServiceHostessesModal.tsx → hooks/utils/cuentaUtils.ts

## Import Cycles
- None detected.

## Communities (153 total, 50 thin omitted)

### Community 1 - "ext_store_authstore_ts"
Cohesion: 0.04
Nodes (17): BatchComparison, EnvasesPendientesScreen(), parseData(), PendingContainer, styles, styles, styles, styles (+9 more)

### Community 2 - "(app)/garzon/productos.tsx"
Cohesion: 0.06
Nodes (9): AnticipoAdmin, AnticiposAdminScreen(), ESTADO_LABEL, Filtro, FILTROS, nombreDe(), styles, ListItem (+1 more)

### Community 3 - "constants_fonts_fontfamily"
Cohesion: 0.03
Nodes (95): NuevaVentaRoute(), NuevoServicioRoute(), GarzonServiciosRoute(), CajaClosedBanner(), styles, Client, ClientSelectModal(), ClientSelectModalProps (+87 more)

### Community 7 - "_layout.tsx"
Cohesion: 0.06
Nodes (11): queryClient, getConnectivitySnapshot(), subscribeToConnectivity(), useConnectivity(), UseConnectivityReturn, getOutboxSnapshot(), SIN_INTENCIONES, SIN_INTENTOS (+3 more)

### Community 8 - "(app)/cajero/horas-extras.tsx"
Cohesion: 0.07
Nodes (9): AsistenciaHoy, AsistenciaLocalScreen(), horaCorta(), styles, styles, COMPONENTES, numero(), PagosTrabajadoresScreen() (+1 more)

### Community 9 - "(app)/garzon/entradas.tsx"
Cohesion: 0.11
Nodes (8): CajeroEntradasRoute(), fechaHoraLocal(), GarzonEntradasScreen(), METODOS, pad(), styles, ControlledBaucherPhoto, useBaucherPhoto()

### Community 10 - "(app)/garzon/servicios.tsx"
Cohesion: 0.11
Nodes (3): ServiciosScreen(), ServiciosSkeleton(), styles

### Community 13 - "components/ventas/index.ts"
Cohesion: 0.03
Nodes (73): BaucherFoto(), BaucherFotoProps, styles, ProductLineRow(), ActionSheet(), AnimatedNumber, AnimatedNumberProps, cancelFrame() (+65 more)

### Community 14 - "useAccentColor"
Cohesion: 0.04
Nodes (71): BarmanColacionesRoute(), AdministrativoRoute(), ChangePasswordScreen(), styles, NotFoundScreen(), styles, Category, CategorySelector() (+63 more)

### Community 15 - "ui/AppModal.tsx"
Cohesion: 0.04
Nodes (29): Props, styles, EnvaseScannerModalProps, styles, AsistenciaDetailModal(), AsistenciaDetailModalProps, AsistenciaItem, formatDate() (+21 more)

### Community 17 - "(app)/diagnostico.tsx"
Cohesion: 0.16
Nodes (8): DiagnosticoContenido(), DiagnosticoScreen(), dos(), formatBytes(), formatEdad(), formatFecha(), leer(), styles

### Community 18 - "ui/MetricCards.tsx"
Cohesion: 0.05
Nodes (34): CajaModales(), CajaModalesProps, styles, CajaSection(), CajaSectionProps, styles, CajaSkeleton(), CajaSkeletonProps (+26 more)

### Community 19 - "hooks/useAppFonts.ts"
Cohesion: 0.24
Nodes (7): useAppFonts(), expo-font@~58.0.12, @expo-google-fonts/inter@^0.4.2, @expo-google-fonts/playfair-display@^0.4.2, expo-font, @expo-google-fonts/inter, @expo-google-fonts/playfair-display

### Community 20 - "(auth)/login.tsx"
Cohesion: 0.14
Nodes (3): styles, expo-status-bar@~58.0.5, expo-status-bar

### Community 33 - "useNuevaVenta.ts"
Cohesion: 0.04
Nodes (60): useDebouncedEventListeners(), Anfitriona, Client, normalizeRooms(), Room, useGarzonServiciosScreen(), filterSaleCategories(), useNuevaVenta() (+52 more)

### Community 34 - "e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_store_authstore_useauthstore"
Cohesion: 0.04
Nodes (44): GlobalTimerAlert(), ApiList, BarMovement, BarStockItem, BarTransfer, unwrapList(), useBarScreen(), AdvancesMaxData (+36 more)

### Community 35 - "AnimatedView"
Cohesion: 0.05
Nodes (52): ComisionesScreen(), BarmanFinancierosScreen(), AnticiposAdminRoute(), CajeroFinancierosScreen(), EmployeeListError(), TipDetailModal(), AnimatedView(), animateSharedValue() (+44 more)

### Community 36 - "useGarzonProductos.ts"
Cohesion: 0.10
Nodes (22): useGarzonOrderCheckout(), Client, useGarzonProductos(), esCortoAnfitriona(), preciosCortoAnfitriona(), availableOrderMixers(), enabledForSaleAndCover(), hasNonAlcoholicCategory() (+14 more)

### Community 37 - "useSolicitudesActions.ts"
Cohesion: 0.10
Nodes (28): ShowToast, useSolicitudesCheckout(), UseSolicitudesCheckoutParams, useSolicitudesServiceModal(), UseSolicitudesServiceModalParams, AlertConfig, AlertType, AnticipoItem (+20 more)

### Community 38 - "useCaja.ts"
Cohesion: 0.09
Nodes (7): CajaAction, cajaReducer(), CajaState, initialCajaState, showToast(), useCaja(), PantallaAsistencia

### Community 39 - "@expo/vector-icons"
Cohesion: 0.04
Nodes (50): SelectedEventsBarProps, styles, CajeroStats(), CajeroStatsProps, StatCard(), StatCardProps, StatItem, styles (+42 more)

### Community 40 - "package.json"
Cohesion: 0.03
Nodes (80): dependencies, expo@~58.1.0, expo-build-properties@~58.0.12, expo-constants@~58.0.16, expo-device@~58.0.5, expo-file-system@~58.0.15, expo-haptics@~58.0.8, expo-image@~58.0.19 (+72 more)

### Community 41 - "expo-router"
Cohesion: 0.06
Nodes (5): AnfitrionaLayout(), BarmanLayout(), GarzonLayout(), CartExitGuardOptions, expo-router

### Community 42 - "hooks/utils/cartUtils.ts"
Cohesion: 0.06
Nodes (53): useGarzonProductos(), useNuevaVenta(), useSaleCart(), UseSaleCartOptions, SaleDestination, useSaleCheckout(), UseSaleCheckoutOptions, useVentaTiers() (+45 more)

### Community 43 - "react-native-safe-area-context"
Cohesion: 0.05
Nodes (32): styles, styles, VerifyCodeScreen(), Props, styles, ActionSheetItem, ActionSheetProps, styles (+24 more)

### Community 46 - "components/shared/PremiumProfileView.tsx"
Cohesion: 0.05
Nodes (39): PerfilScreen(), AnfitrionaTabsLayout(), BarmanPerfilScreen(), BarmanTabsLayout(), CajeroPerfilScreen(), CajeroTabsLayout(), GarzonPerfilScreen(), GarzonTabsLayout() (+31 more)

### Community 47 - "e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_utils_toast_lazy_showtoast"
Cohesion: 0.04
Nodes (22): styles, useAccentColor(), Anticipo, FiltroAnticipos, Asistencia, Gratificacion, AttendanceRegisterResponse, useCajaAbierta() (+14 more)

### Community 48 - "components/entrega-covers/useEntregaCovers.ts"
Cohesion: 0.08
Nodes (53): EntregaCoversAcompanamiento(), EntregaCoversAcompanamientoProps, EntregaCoversProducto(), EntregaCoversProductoProps, acompanamientoDe(), acompanamientosParaLinea(), bebidaDe(), calcularRecargoAcompanamientos() (+45 more)

### Community 50 - "services_index"
Cohesion: 0.08
Nodes (17): ApiList, unwrapList(), useBarScreen(), useClientes(), extractRows(), normalizePedido(), useMisPedidos(), UseServiciosFinalizadosOptions (+9 more)

### Community 56 - "hooks/useNuevoServicio.ts"
Cohesion: 0.06
Nodes (32): GarzonServiciosModalesProps, normalizeRooms(), useGarzonServiciosScreen(), toHabitacion(), useNuevoServicio(), Anfitriona, Client, Room (+24 more)

### Community 59 - "entradas/entrega-covers/useEntregaCovers.ts"
Cohesion: 0.09
Nodes (54): EntregaCoversAcompanamiento(), EntregaCoversAcompanamientoProps, EntregaCoversProducto(), EntregaCoversProductoProps, acompanamientoDe(), acompanamientosParaLinea(), bebidaDe(), calcularRecargoAcompanamientos() (+46 more)

### Community 60 - "ext_hooks_useaccentcolor_ts"
Cohesion: 0.04
Nodes (52): ActiveServiceCard(), AttendanceCodeDisplay(), styles, Props, styles, BarmanActionGrid(), BarmanActionGridProps, AccionCajero (+44 more)

### Community 61 - "shared/BiometricEnrollmentModal.tsx"
Cohesion: 0.13
Nodes (28): BiometricCameraStage(), BiometricCameraStageProps, BiometricInfoPanel(), BiometricInfoPanelProps, IconName, BiometricPermissionScreen(), BiometricPermissionScreenProps, BiometricSteps() (+20 more)

### Community 62 - "cajero/ServiceCard.tsx"
Cohesion: 0.06
Nodes (46): CardDetailsList(), CardFinance(), CardHeader(), TimerDisplay(), ServiceCard, ServiceCardContent(), ServiceCardProps, styles (+38 more)

### Community 63 - "ext_constants_spacing_ts"
Cohesion: 0.05
Nodes (47): Category, CategorySelector(), CategorySelectorProps, getCategoryIcon(), styles, PersonalCard, PersonalQRModal(), PersonalQRModalProps (+39 more)

### Community 64 - "screens/ResumenScreen.tsx"
Cohesion: 0.05
Nodes (39): filterEventsByDates(), getEventLabel(), getStatusLabel(), TYPE_LABELS, SelectedEventsBar(), SelectedEventsModal(), SelectedEventsModalProps, styles (+31 more)

### Community 65 - "e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_constants_fonts_fontfamily"
Cohesion: 0.03
Nodes (88): styles, ActiveServiceCardProps, styles, DetailedEventsModal, styles, EventItemCard(), styles, SelectionFloat() (+80 more)

### Community 66 - "screens/ServiciosScreen.tsx"
Cohesion: 0.03
Nodes (116): AsistenciaCard(), AsistenciaCardProps, styles, BarmanOfflineBanner(), AdministrativoSkeleton(), AdministrativoSkeletonProps, Empleado, ParesDivisionScreen() (+108 more)

### Community 67 - "shared/PremiumProfileView.tsx"
Cohesion: 0.06
Nodes (28): PremiumProfileView(), PremiumProfileViewProps, styles, CivilStatusModal(), CivilStatusModalProps, ESTADO_CIVIL_OPTIONS, ProfileActions(), ProfileActionsProps (+20 more)

### Community 68 - "components/shared/StaffCallOverlay.tsx"
Cohesion: 0.06
Nodes (20): CajeroEntradasRoute(), CajeroLayout(), GarzonEntradasRoute(), AppLayout(), GlobalTimerAlert(), PendingNotificationsResponse, StaffCall, StaffCallCard() (+12 more)

### Community 69 - "constants_fonts"
Cohesion: 0.06
Nodes (41): styles, TipDetailModalProps, DetailSheet(), DetailSheetAction, DetailSheetProps, DetailSheetSection, styles, styles (+33 more)

### Community 71 - "cajero/nuevo-servicio/ServiceSummaryCard.tsx"
Cohesion: 0.08
Nodes (23): ActionCardProps, actionRow, cardNoteBox, cardNoteText, cardNoteTitle, CollapsibleCard(), CollapsibleCardProps, dividerStyle (+15 more)

### Community 73 - "cajero/ServiceModal.tsx"
Cohesion: 0.11
Nodes (17): ServiceModal(), ServiceModalProps, styles, ServiceHostessList(), ServiceHostessListProps, ServiceInfoList(), ServiceInfoListProps, ServiceModalActions() (+9 more)

### Community 74 - "e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_hooks_useaccentcolor_useaccentcolor"
Cohesion: 0.05
Nodes (43): CajaClosedBanner(), styles, ClientFormModalProps, styles, ClientHistoryModal(), ClientHistoryModalProps, HistoryEmptyState(), Props (+35 more)

### Community 75 - "NuevaCompraScreen.tsx"
Cohesion: 0.09
Nodes (33): NuevaCompraRoute(), ReposicionRoute(), DatePickerModal(), LoadingButton(), Stepper(), Campo(), CampoProps, FechaField() (+25 more)

### Community 76 - "e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_utils_format_formatcurrency"
Cohesion: 0.10
Nodes (19): CajeroStats(), CajeroStatsProps, StatCard(), StatCardProps, StatItem, styles, EmployeeStat, EmployeeSummaryCard() (+11 more)

### Community 77 - "react-native"
Cohesion: 0.03
Nodes (90): Props, styles, PersonalCardProps, styles, PersonalQRModalProps, styles, PersonalQRNoCodeViewProps, styles (+82 more)

### Community 79 - "servicios/screens/ServiciosScreen.tsx"
Cohesion: 0.07
Nodes (38): BarmanBarRoute(), CajeroServiciosScreen(), CajeroServiciosTab(), CajeroVentasRoute(), BarmanOfflineBanner(), OfflineStatusBanner(), OfflineStatusBannerProps, styles (+30 more)

### Community 80 - "BarScreen.tsx"
Cohesion: 0.07
Nodes (40): BloqueoPorCajaProps, CAJA_REQUERIDA_MENSAJE, OPACIDAD_BLOQUEADA, styles, CategoryCard, BarStockCard, BarStockList(), BarStockListProps (+32 more)

### Community 81 - "inicio/screens/HomeScreen.tsx"
Cohesion: 0.09
Nodes (37): AnfitrionaHome(), BarmanHome(), CajeroHome(), GarzonHome(), BloqueoPorCaja(), DashboardActionCard(), DashboardCardVariant, getRoleLabel() (+29 more)

### Community 82 - "overrides"
Cohesion: 0.04
Nodes (45): allowBuilds, esbuild, @sentry/cli, unrs-resolver, skills, minimumReleaseAgeExclude, nodeLinker, overrides (+37 more)

### Community 83 - "useResponsiveMetrics"
Cohesion: 0.08
Nodes (23): BarmanPedidosScreen(), ClientesRoute(), PedidosScreen(), GarzonOfflineBanner(), EmptyState(), EmptyStateProps, styles, SearchBar() (+15 more)

### Community 84 - "expo"
Cohesion: 0.05
Nodes (43): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, intentFilters, package, permissions (+35 more)

### Community 85 - "devDependencies"
Cohesion: 0.05
Nodes (41): { defineConfig }, expoConfig, devDependencies, @babel/traverse--for-generate-function-map@npm:@babel/traverse@7.29.7, eslint@^9.25.0, eslint-config-expo@~58.0.4, @expo/dom-webview@~58.0.2, @expo/ngrok@^4.1.3 (+33 more)

### Community 86 - "PedidoDetalleScreen.tsx"
Cohesion: 0.05
Nodes (60): PedidoDetalleRoute(), GarzonProductConfigModal(), GarzonProductConfigModalProps, styles, HostessAssignmentSelector(), HostessAssignmentSelectorProps, OrderLineInfo(), BottleMixerRow() (+52 more)

### Community 87 - "hooks/useDashboardData.ts"
Cohesion: 0.07
Nodes (25): ContainerReturnPanel(), ContainerReturnPanelProps, fechaHora(), MOTIVOS_AVISO, nombreDe(), styles, EnvaseScannerModalProps, horaAhora() (+17 more)

### Community 88 - "PremiumHeader"
Cohesion: 0.08
Nodes (26): ComprasRoute(), PagosRoute(), SolicitudesRoute(), PremiumHeader(), PremiumHeaderProps, PremiumHeaderTab, styles, ScreenSkeleton() (+18 more)

### Community 89 - "components/MisPedidosList.tsx"
Cohesion: 0.08
Nodes (24): GarzonProductosModalesProps, MisPedidosListProps, SORT_OPTIONS, SortBy, StatusFilter, styles, PedidoCard(), PedidoCardProps (+16 more)

### Community 90 - "hooks/useSolicitudesActions.ts"
Cohesion: 0.09
Nodes (24): SolicitudCardProps, ShowToast, useSolicitudesCheckout(), UseSolicitudesCheckoutParams, useSolicitudesServiceModal(), UseSolicitudesServiceModalParams, useSolicitudesActions(), UseSolicitudesActionsParams (+16 more)

### Community 91 - "nueva-venta/types.ts"
Cohesion: 0.15
Nodes (16): addPagoMixto(), PagoMixto, removePagoMixto(), updatePagoMixto(), initialVentaState, ventaReducer(), VentaAction, VentaCartItem (+8 more)

### Community 92 - "ui/LazyQRCode.tsx"
Cohesion: 0.17
Nodes (12): LazyQRCode(), LazyQRCodeProps, QRCode, QRCodeProps, QRPlaceholder(), LazyQRCode(), LazyQRCodeProps, QRCode (+4 more)

### Community 93 - "components/ui/Tabs.tsx"
Cohesion: 0.07
Nodes (25): styles, TipCheckbox(), TipCheckboxProps, DashboardActionCardProps, styles, CheckoutBarShell(), CheckoutBarShellProps, CheckoutSubmit (+17 more)

### Community 94 - "bar/BarStockList.tsx"
Cohesion: 0.04
Nodes (41): BarStockCard, BarStockList(), BarStockListProps, StockRow, styles, Info(), MovementDetailModal(), MovementDetailModalProps (+33 more)

### Community 95 - "cajero/CheckoutModal.tsx"
Cohesion: 0.03
Nodes (88): CheckoutModal(), CheckoutModalProps, styles, DetailLabel(), DetailVal(), HistoryItemCard, miniBoxBlue, miniBoxOrange (+80 more)

### Community 96 - "app/_layout.tsx"
Cohesion: 0.07
Nodes (19): LoginScreen(), queryClient, RootLayout(), RuntimeConfigurationSync(), DynamicSystemBars(), AppErrorBoundary(), Boundary, DynamicSystemBars() (+11 more)

### Community 97 - "HorasExtrasAdminScreen.tsx"
Cohesion: 0.11
Nodes (24): FilterGroup, OvertimeCardProps, getInitials(), OvertimeCard, OvertimeCardProps, OvertimeDetailModal(), ORDER_OPTIONS, OvertimeFilters() (+16 more)

### Community 98 - "components/shared/BiometricEnrollmentModal.tsx"
Cohesion: 0.13
Nodes (28): BiometricCameraStage(), BiometricCameraStageProps, BiometricInfoPanel(), BiometricInfoPanelProps, IconName, BiometricPermissionScreen(), BiometricPermissionScreenProps, BiometricSteps() (+20 more)

### Community 99 - "CajaScreen.tsx"
Cohesion: 0.11
Nodes (17): CajaRoute(), OfflineBlockedNotice(), MetricCard(), MetricCardProps, MetricCards(), CajaModales(), CajaSection(), CajaSkeleton() (+9 more)

### Community 100 - "hooks/useVentasScreen.ts"
Cohesion: 0.12
Nodes (12): extractClosedCajas(), HISTORIAL_VENTAS_PAGE_SIZE, mergeUniqueVentas(), useHistorialVentas(), UseHistorialVentasOptions, initialVentasLoadedRef, useVentasScreen(), fetchVentaDetailWithMirror() (+4 more)

### Community 101 - "react"
Cohesion: 0.03
Nodes (59): Client, ClientSelectModal(), ClientSelectModalProps, styles, Hostess, HostessSelectModal(), HostessSelectModalProps, styles (+51 more)

### Community 102 - "servicios/ServiceCard.tsx"
Cohesion: 0.03
Nodes (71): ComprasScreen(), fechaCorta(), styles, ServiceCard(), ServiceCardProps, styles, ServiceDetailModal(), ServiceDetailModalProps (+63 more)

### Community 103 - "resumen/screens/ResumenScreen.tsx"
Cohesion: 0.11
Nodes (20): AnfitrionaResumen(), BarmanResumen(), CajeroAsistenciaLocalRoute(), CajeroResumen(), GarzonResumen(), PremiumLiquidationCard(), PremiumCalendar(), AsistenciaLocalScreen() (+12 more)

### Community 104 - "ui/icon-symbol.tsx"
Cohesion: 0.14
Nodes (6): IconSymbolName, MAPPING, IconSymbolName, MAPPING, expo-symbols@~58.0.5, expo-symbols

### Community 105 - "components/offline/PendingOperationsScreen.tsx"
Cohesion: 0.10
Nodes (18): PendientesScreen(), CajeroPendientesScreen(), PendientesScreen(), ESTADO_UI, formatFecha(), ICONO_POR_TIPO, PendingOperationsScreen(), PendingOperationsScreenProps (+10 more)

### Community 107 - "entradas/screens/CoversScreen.tsx"
Cohesion: 0.13
Nodes (24): agruparEntradas(), bebidaServida(), EntradasListadoCard(), estadoDelGrupo(), estadoDeRegistro(), FilaRegistro(), FilaRegistroProps, GrupoEntrada (+16 more)

### Community 108 - "hooks/useCaja.ts"
Cohesion: 0.11
Nodes (13): CajaModalesProps, cajaReducer(), CajaState, initialCajaState, showToast(), useCaja(), CajaAction, resumenEntradasDelTurno() (+5 more)

### Community 109 - "asistencia/screens/ConfiguracionAsistenciaScreen.tsx"
Cohesion: 0.17
Nodes (15): useConfiguracionAsistencia(), AccesoRestringido(), ConfiguracionAsistenciaScreen(), PanelConfiguracionAsistencia(), styles, PantallaAsistencia, aMinutos(), duracionVentana() (+7 more)

### Community 111 - "hooks/useAnalyticsScreen.ts"
Cohesion: 0.17
Nodes (18): AnfitrionaAnalyticsScreen(), CajeroAnalyticsScreen(), EMPTY_TOTALS, useAnalyticsScreen(), AnalyticsScreen(), ANALYTICS_COLORS, AnalyticsBar, AnalyticsPoint (+10 more)

### Community 112 - "useColacionesData.ts"
Cohesion: 0.17
Nodes (9): LimpioTrabajador, parseTrabajador(), useColacionesData(), ColacionesScreenResult, useColacionesScreen(), useColacionesSelection(), UseColacionesSelectionProps, useRegisterColacion() (+1 more)

### Community 113 - "bar/ContainerReturnPanel.tsx"
Cohesion: 0.22
Nodes (6): ContainerReturnPanel(), ContainerReturnPanelProps, fechaHora(), MOTIVOS_AVISO, nombreDe(), styles

### Community 115 - "scripts"
Cohesion: 0.09
Nodes (23): scripts, android, android:dev, android:preview, build:web, doctor, ios, lint (+15 more)

### Community 117 - "cajero/EditServiceModal.tsx"
Cohesion: 0.18
Nodes (14): Anfitriona, EditServiceModal(), EditServiceModalProps, RoomRaw, ServicioDetailRaw, styles, EditServiceFooter(), EditServiceFooterProps (+6 more)

### Community 120 - "AsistenciaLocalScreen.tsx"
Cohesion: 0.12
Nodes (14): CalendarEvent, PremiumCalendarProps, styles, WEEKDAYS, AsistenciaDetailModal(), AsistenciaDetailModalProps, AsistenciaMarcaDia, formatDate() (+6 more)

### Community 121 - "app/(auth)/login.tsx"
Cohesion: 0.17
Nodes (11): LoginScreen(), styles, LoginForm(), LoginLandscapeLayout(), ResetPasswordModal(), QRScannerModal(), AnimatedScreen(), AnimatedScreenProps (+3 more)

### Community 123 - "ui/DonutChart.tsx"
Cohesion: 0.16
Nodes (14): DonutChart(), DonutChartLegendItem, DonutChartProps, DonutChartComponent, DonutFallback(), LazyDonutChart(), DonutChart(), DonutChartLegendItem (+6 more)

### Community 124 - "expo-haptics"
Cohesion: 0.16
Nodes (6): Asistencia, Gratificacion, Propina, SaleDetail, FinancialEvent, expo-haptics

### Community 125 - "metro.config.js"
Cohesion: 0.12
Nodes (12): assetRegistryShim, config, expoSqlitePolyfill, forcedTslibPath, { getSentryExpoConfig }, http, https, path (+4 more)

### Community 127 - "DiagnosticoScreen.tsx"
Cohesion: 0.19
Nodes (9): DiagnosticoRoute(), DiagnosticoContenido(), DiagnosticoScreen(), dos(), formatBytes(), formatEdad(), formatFecha(), leer() (+1 more)

### Community 128 - "paths"
Cohesion: 0.12
Nodes (16): compilerOptions, baseUrl, ignoreDeprecations, paths, strict, @/api/*, @/components/*, @/constants/* (+8 more)

### Community 129 - "shared/biometric/deteccionGiro.ts"
Cohesion: 0.18
Nodes (10): cargarDetector(), DetectorFacial, detectorFacialDisponible(), detectorListo(), LADOS, MedicionGiro, medirGiroDesdeFoto(), OPCIONES_DETECTOR (+2 more)

### Community 130 - "components/shared/biometric/deteccionGiro.ts"
Cohesion: 0.18
Nodes (10): cargarDetector(), DetectorFacial, detectorFacialDisponible(), detectorListo(), LADOS, MedicionGiro, medirGiroDesdeFoto(), OPCIONES_DETECTOR (+2 more)

### Community 131 - "components/DateRangeFilterModal.tsx"
Cohesion: 0.15
Nodes (11): AttendanceDate, buildAttendanceMap(), CalendarFilterProps, DAY_NAMES, MONTH_NAMES, styles, AttendanceDate, DateRangeFilterModalProps (+3 more)

### Community 132 - "utils/anticiposUtils.ts"
Cohesion: 0.21
Nodes (10): AdvanceCardProps, AnticipoDetailModalProps, AnticiposSummaryCardProps, Anticipo, FiltroAnticipos, normalizeEstado(), calcularTotales(), filtrarAnticipos() (+2 more)

### Community 133 - "asistencia/screens/PantallaAsistenciaScreen.tsx"
Cohesion: 0.29
Nodes (8): PersonalCard, PersonalQRModal(), PersonalQRNoCodeView(), PersonalQRUserView(), columnasParaAncho(), PantallaAsistenciaScreen(), styles, usePersonalScreen()

### Community 134 - "screens/ColacionesScreen.tsx"
Cohesion: 0.09
Nodes (17): ColacionAcompanamientoSelector(), Props, styles, ColacionHistoryCard(), ColacionProductsCarousel(), productoFotoUrl(), Props, styles (+9 more)

### Community 135 - "ventas/utils/salePayload.ts"
Cohesion: 0.26
Nodes (9): buildSalePayload(), idDe(), SaleCreatePayload, SalePayloadInput, normalizarAcompanamientoBotella(), excesoPorUnidad(), recargoAcompanamientoDeProducto(), RecargoAcompanamientoInput (+1 more)

### Community 137 - "utils/recargoAcompanamiento.ts"
Cohesion: 0.26
Nodes (9): normalizarAcompanamientoBotella(), excesoPorUnidad(), recargoAcompanamientoDeProducto(), RecargoAcompanamientoInput, recargoAcompanamientoPorUnidad(), buildSalePayload(), idDe(), SaleCreatePayload (+1 more)

### Community 138 - "expo-linear-gradient"
Cohesion: 0.18
Nodes (8): Insets, LoginLandscapeLayoutProps, styles, Insets, LoginLandscapeLayoutProps, styles, expo-linear-gradient@~58.0.4, expo-linear-gradient

### Community 139 - "hooks/use-color-scheme.ts"
Cohesion: 0.39
Nodes (5): ThemedView(), ThemedViewProps, useColorScheme(), useThemeColor(), useThemeTransition()

### Community 140 - "Las Munecas de Ramon App"
Cohesion: 0.25
Nodes (7): Build y release, Calidad, Desarrollo movil, Flujo recomendado de verificacion, Inicio rapido, Las Munecas de Ramon App, Ramas y merges

### Community 141 - "components/shared/EventDetailSection.tsx"
Cohesion: 0.38
Nodes (6): DetailRow(), DetailRowProps, EventDetailSection(), EventDetailSectionProps, getAccionLabel(), styles

### Community 144 - "Q: analiza la app si esta refactorizado o que podriamos refactorizar , tambien elimina comentarios"
Cohesion: 0.40
Nodes (4): Answer, Outcome, Q: analiza la app si esta refactorizado o que podriamos refactorizar , tambien elimina comentarios, Source Nodes

### Community 146 - "@playwright/test"
Cohesion: 0.50
Nodes (3): @playwright/test@^1.60.0, usesExternalWebServer, @playwright/test

## Knowledge Gaps
- **1 isolated node(s):** `expo/tsconfig.base`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 2210 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **50 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `(app)/anfitriona/(tabs)/_layout.tsx`, `ext_store_authstore_ts`, `(app)/garzon/productos.tsx`, `constants_fonts_fontfamily`, `(app)/cajero/solicitudes.tsx`, `(app)/cajero/caja.tsx`, `(app)/cajero/nueva-venta.tsx`, `_layout.tsx`, `(app)/cajero/horas-extras.tsx`, `(app)/garzon/entradas.tsx`, `useAnalyticsScreen.ts`, `(app)/cajero/clientes.tsx`, `components/ventas/index.ts`, `useAccentColor`, `ui/AppModal.tsx`, `(app)/garzon/pedido-detalle.tsx`, `(app)/diagnostico.tsx`, `ui/MetricCards.tsx`, `(auth)/login.tsx`, `useNuevaVenta.ts`, `e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_store_authstore_useauthstore`, `AnimatedView`, `useGarzonProductos.ts`, `useSolicitudesActions.ts`, `useCaja.ts`, `@expo/vector-icons`, `package.json`, `expo-router`, `hooks/utils/cartUtils.ts`, `react-native-safe-area-context`, `components/shared/PremiumProfileView.tsx`, `e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_utils_toast_lazy_showtoast`, `components/entrega-covers/useEntregaCovers.ts`, `(app)/barman/pedidos.tsx`, `services_index`, `useServerNowTick.ts`, `hooks/useNuevoServicio.ts`, `entradas/entrega-covers/useEntregaCovers.ts`, `ext_hooks_useaccentcolor_ts`, `shared/BiometricEnrollmentModal.tsx`, `cajero/ServiceCard.tsx`, `ext_constants_spacing_ts`, `screens/ResumenScreen.tsx`, `e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_constants_fonts_fontfamily`, `screens/ServiciosScreen.tsx`, `shared/PremiumProfileView.tsx`, `components/shared/StaffCallOverlay.tsx`, `constants_fonts`, `cajero/nuevo-servicio/ServiceSummaryCard.tsx`, `cajero/ServiceModal.tsx`, `e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_hooks_useaccentcolor_useaccentcolor`, `NuevaCompraScreen.tsx`, `e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_utils_format_formatcurrency`, `react-native`, `servicios/screens/ServiciosScreen.tsx`, `BarScreen.tsx`, `inicio/screens/HomeScreen.tsx`, `useResponsiveMetrics`, `PedidoDetalleScreen.tsx`, `hooks/useDashboardData.ts`, `PremiumHeader`, `components/MisPedidosList.tsx`, `hooks/useSolicitudesActions.ts`, `ui/LazyQRCode.tsx`, `components/ui/Tabs.tsx`, `bar/BarStockList.tsx`, `cajero/CheckoutModal.tsx`, `app/_layout.tsx`, `HorasExtrasAdminScreen.tsx`, `components/shared/BiometricEnrollmentModal.tsx`, `CajaScreen.tsx`, `hooks/useVentasScreen.ts`, `servicios/ServiceCard.tsx`, `resumen/screens/ResumenScreen.tsx`, `components/offline/PendingOperationsScreen.tsx`, `entradas/screens/CoversScreen.tsx`, `hooks/useCaja.ts`, `asistencia/screens/ConfiguracionAsistenciaScreen.tsx`, `(app)/barman/bar.tsx`, `hooks/useAnalyticsScreen.ts`, `useColacionesData.ts`, `(app)/cajero/nuevo-servicio.tsx`, `cajero/EditServiceModal.tsx`, `(app)/cajero/ventas.tsx`, `AsistenciaLocalScreen.tsx`, `app/(auth)/login.tsx`, `ui/DonutChart.tsx`, `expo-haptics`, `DiagnosticoScreen.tsx`, `components/DateRangeFilterModal.tsx`, `asistencia/screens/PantallaAsistenciaScreen.tsx`, `screens/ColacionesScreen.tsx`, `expo-linear-gradient`, `hooks/use-color-scheme.ts`?**
  _High betweenness centrality (0.369) - this node is a cross-community bridge._
- **What connects `expo/tsconfig.base` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `ext_store_authstore_ts` be split into smaller, more focused modules?**
  _Cohesion score 0.04432383536861149 - nodes in this community are weakly interconnected._
- **Why does `react-native` connect `react-native` to `(app)/anfitriona/(tabs)/_layout.tsx`, `ext_store_authstore_ts`, `(app)/garzon/productos.tsx`, `constants_fonts_fontfamily`, `(app)/cajero/solicitudes.tsx`, `(app)/cajero/caja.tsx`, `(app)/cajero/nueva-venta.tsx`, `_layout.tsx`, `(app)/cajero/horas-extras.tsx`, `(app)/garzon/entradas.tsx`, `(app)/garzon/servicios.tsx`, `(app)/cajero/clientes.tsx`, `components/ventas/index.ts`, `useAccentColor`, `ui/AppModal.tsx`, `(app)/garzon/pedido-detalle.tsx`, `(app)/diagnostico.tsx`, `ui/MetricCards.tsx`, `(auth)/login.tsx`, `AnimatedView`, `useSolicitudesActions.ts`, `@expo/vector-icons`, `package.json`, `react-native-safe-area-context`, `ui/themed-view.tsx`, `components/shared/PremiumProfileView.tsx`, `e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_utils_toast_lazy_showtoast`, `components/entrega-covers/useEntregaCovers.ts`, `entradas/entrega-covers/useEntregaCovers.ts`, `ext_hooks_useaccentcolor_ts`, `shared/BiometricEnrollmentModal.tsx`, `cajero/ServiceCard.tsx`, `ext_constants_spacing_ts`, `screens/ResumenScreen.tsx`, `e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_constants_fonts_fontfamily`, `screens/ServiciosScreen.tsx`, `shared/PremiumProfileView.tsx`, `components/shared/StaffCallOverlay.tsx`, `constants_fonts`, `cajero/nuevo-servicio/ServiceSummaryCard.tsx`, `cajero/ServiceModal.tsx`, `e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_hooks_useaccentcolor_useaccentcolor`, `NuevaCompraScreen.tsx`, `e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_utils_format_formatcurrency`, `servicios/screens/ServiciosScreen.tsx`, `BarScreen.tsx`, `inicio/screens/HomeScreen.tsx`, `useResponsiveMetrics`, `PedidoDetalleScreen.tsx`, `hooks/useDashboardData.ts`, `PremiumHeader`, `components/MisPedidosList.tsx`, `hooks/useSolicitudesActions.ts`, `ui/LazyQRCode.tsx`, `components/ui/Tabs.tsx`, `bar/BarStockList.tsx`, `cajero/CheckoutModal.tsx`, `app/_layout.tsx`, `HorasExtrasAdminScreen.tsx`, `components/shared/BiometricEnrollmentModal.tsx`, `CajaScreen.tsx`, `react`, `servicios/ServiceCard.tsx`, `resumen/screens/ResumenScreen.tsx`, `ui/icon-symbol.tsx`, `components/offline/PendingOperationsScreen.tsx`, `entradas/screens/CoversScreen.tsx`, `asistencia/screens/ConfiguracionAsistenciaScreen.tsx`, `(app)/barman/bar.tsx`, `bar/ContainerReturnPanel.tsx`, `(app)/cajero/nuevo-servicio.tsx`, `cajero/EditServiceModal.tsx`, `(app)/cajero/ventas.tsx`, `AsistenciaLocalScreen.tsx`, `app/(auth)/login.tsx`, `ui/DonutChart.tsx`, `DiagnosticoScreen.tsx`, `components/DateRangeFilterModal.tsx`, `asistencia/screens/PantallaAsistenciaScreen.tsx`, `screens/ColacionesScreen.tsx`, `expo-linear-gradient`, `hooks/use-color-scheme.ts`, `components/shared/EventDetailSection.tsx`?**
  _High betweenness centrality (0.206) - this node is a cross-community bridge._
- **Should `(app)/garzon/productos.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06386554621848739 - nodes in this community are weakly interconnected._
- **Why does `@expo/vector-icons` connect `@expo/vector-icons` to `(app)/anfitriona/(tabs)/_layout.tsx`, `ext_store_authstore_ts`, `(app)/garzon/productos.tsx`, `constants_fonts_fontfamily`, `(app)/cajero/solicitudes.tsx`, `(app)/cajero/caja.tsx`, `(app)/cajero/nueva-venta.tsx`, `screens/ColacionesScreen.tsx`, `(app)/cajero/horas-extras.tsx`, `(app)/garzon/entradas.tsx`, `(app)/garzon/servicios.tsx`, `components/DateRangeFilterModal.tsx`, `(app)/cajero/clientes.tsx`, `components/ventas/index.ts`, `useAccentColor`, `ui/AppModal.tsx`, `(app)/garzon/pedido-detalle.tsx`, `(app)/diagnostico.tsx`, `ui/MetricCards.tsx`, `(auth)/login.tsx`, `asistencia/screens/PantallaAsistenciaScreen.tsx`, `AnimatedView`, `package.json`, `react-native-safe-area-context`, `components/shared/PremiumProfileView.tsx`, `components/entrega-covers/useEntregaCovers.ts`, `entradas/entrega-covers/useEntregaCovers.ts`, `ext_hooks_useaccentcolor_ts`, `shared/BiometricEnrollmentModal.tsx`, `cajero/ServiceCard.tsx`, `ext_constants_spacing_ts`, `screens/ResumenScreen.tsx`, `e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_constants_fonts_fontfamily`, `screens/ServiciosScreen.tsx`, `shared/PremiumProfileView.tsx`, `components/shared/StaffCallOverlay.tsx`, `constants_fonts`, `cajero/nuevo-servicio/ServiceSummaryCard.tsx`, `cajero/ServiceModal.tsx`, `e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_hooks_useaccentcolor_useaccentcolor`, `NuevaCompraScreen.tsx`, `e_proyects_lasmunecasderamon_com_lasmunecasderamon_app_utils_format_formatcurrency`, `react-native`, `servicios/screens/ServiciosScreen.tsx`, `BarScreen.tsx`, `inicio/screens/HomeScreen.tsx`, `useResponsiveMetrics`, `PedidoDetalleScreen.tsx`, `hooks/useDashboardData.ts`, `PremiumHeader`, `components/MisPedidosList.tsx`, `components/ui/Tabs.tsx`, `bar/BarStockList.tsx`, `cajero/CheckoutModal.tsx`, `HorasExtrasAdminScreen.tsx`, `components/shared/BiometricEnrollmentModal.tsx`, `CajaScreen.tsx`, `react`, `servicios/ServiceCard.tsx`, `ui/icon-symbol.tsx`, `components/offline/PendingOperationsScreen.tsx`, `entradas/screens/CoversScreen.tsx`, `asistencia/screens/ConfiguracionAsistenciaScreen.tsx`, `(app)/barman/bar.tsx`, `bar/ContainerReturnPanel.tsx`, `(app)/cajero/nuevo-servicio.tsx`, `cajero/EditServiceModal.tsx`, `(app)/cajero/ventas.tsx`, `AsistenciaLocalScreen.tsx`, `app/(auth)/login.tsx`, `DiagnosticoScreen.tsx`?**
  _High betweenness centrality (0.081) - this node is a cross-community bridge._
- **Should `constants_fonts_fontfamily` be split into smaller, more focused modules?**
  _Cohesion score 0.030530709600477043 - nodes in this community are weakly interconnected._