# Graph Report - lasmunecasderamon-app  (2026-11-28)

## Corpus Check
- 443 files · ~221,357 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2625 nodes · 7840 edges · 118 communities (70 shown, 48 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 17 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `58172dbf`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- App and Cashier Layouts
- Bar Products and Advances
- Administrative Screens
- Service Requests and Checkout
- Cashier Overview
- Sales and Service Creation
- Root App Navigation
- Bar Operations
- Waiter Entry Management
- Service Requests
- Dashboard Analytics Charts
- Services and Client Routes
- Service Editing
- Entry Listing and Status
- Notification Banner Timing
- Order Details and Payments
- Diagnostics
- Cashier Modals
- Staff Payments and Login
- Sale State Reducers
- New Service Amount Utilities
- API Response Types
- Sale Cart Types
- API Checkout and Offline Guard
- Connectivity and HTTP Errors
- Advance Summary Card
- Premium Liquidation and Files
- Staff Meals and Account Access
- Sales Filter Actions
- Themed View Components
- Event Selection Modal
- Bar Services and Sales
- Event Details Filters
- Checkout Payload Builder
- Event Status Labels
- Selection Controls
- Tip List Items
- Overtime Record Types
- Cover and Accompaniment Delivery
- Role Layouts
- Biometric Camera Stage
- Dashboard Metric Cards
- Waiter Product Settings
- Event Date Filters
- Login Form
- Service and Tip Cards
- Premium Profile View
- Payment and Status Constants
- Staff Call Overlay
- Attendance Calendar Filter
- Edit Service Modal
- Date Range Filter
- Service Detail Modal
- Password Reset Modal
- Analytics Cards and Variants
- Employee Summary Card
- Attendance Summary Card
- Administrative Event Types
- Offline Status Banners
- Not Found Screen
- Sales Filter Modal
- Premium Tab Bar
- Payment Receipt Card
- Loading Skeletons
- Client Form Modal
- Attendance Calendar
- Split Payment Controls
- Staff Directory and QR
- Movement Details Modal
- Product Category Modal
- Checkout Modal
- Transfer Card Actions
- Cashier Sections
- Payment Item Actions
- Client and Hostess Selection
- New Service Helpers
- Symbol Icon Component
- Payment Split Actions
- Hostess Selection Modal
- Event Details Modal
- Active Service Cards
- Container Return Panel
- Amount Change Modal
- Sale Action Sheet
- Bar Stock Inventory
- Product Category Modal Actions
- Attendance Detail Modal
- App Error Boundary
- Cashier and Waiter Entries
- Cashier Statistics
- Product Category Grid
- Meal Accompaniment Selector
- Sale Cancellation Modal
- Animated Number Display
- Sale Card Actions
- Attendance and Service Alerts
- Tab Accessibility Controls

## God Nodes (most connected - your core abstractions)
1. `AnimatedView()` - 61 edges
2. `AppModal()` - 50 edges
3. `Skeleton()` - 42 edges
4. `PremiumHeader()` - 39 edges
5. `PremiumAlert()` - 28 edges
6. `useNuevaVenta()` - 24 edges
7. `useEntregaCovers()` - 21 edges
8. `EmptyState()` - 20 edges
9. `EmployeeListError()` - 18 edges
10. `HomeScreen()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `AnalyticsScreen()` --calls--> `PremiumHeader()`  [EXTRACTED]
  screens/AnalyticsScreen.tsx → ui/PremiumHeader.tsx
- `BuildAccountPayloadParams` --references--> `PedidoItem`  [EXTRACTED]
  utils/solicitudesPayload.ts → types/solicitudesTypes.ts
- `BuildSalesPayloadParams` --references--> `PedidoItem`  [EXTRACTED]
  utils/solicitudesPayload.ts → types/solicitudesTypes.ts
- `normalizeRooms()` --calls--> `normalizeRoom()`  [EXTRACTED]
  useGarzonServiciosScreen.ts → utils/cartUtils.ts
- `useGarzonServiciosScreen()` --calls--> `deduplicate()`  [EXTRACTED]
  useGarzonServiciosScreen.ts → utils/cartUtils.ts

## Import Cycles
- None detected.

## Communities (118 total, 48 thin omitted)

### Community 2 - "Bar Products and Advances"
Cohesion: 0.06
Nodes (9): AnticipoAdmin, AnticiposAdminScreen(), ESTADO_LABEL, Filtro, FILTROS, nombreDe(), styles, ListItem (+1 more)

### Community 3 - "Administrative Screens"
Cohesion: 0.10
Nodes (6): styles, BatchComparison, EnvasesPendientesScreen(), parseData(), PendingContainer, styles

### Community 5 - "Cashier Overview"
Cohesion: 0.07
Nodes (7): styles, CajaSkeleton(), CajaSkeletonProps, SectionPlaceholder(), styles, PedidosSkeleton(), PedidosSkeletonProps

### Community 8 - "Bar Operations"
Cohesion: 0.05
Nodes (10): styles, TabId, AsistenciaHoy, AsistenciaLocalScreen(), horaCorta(), styles, ComprasScreen(), fechaCorta() (+2 more)

### Community 9 - "Waiter Entry Management"
Cohesion: 0.09
Nodes (7): fechaHoraLocal(), METODOS, pad(), styles, Client, useClientes(), useResponsiveMetrics()

### Community 10 - "Service Requests"
Cohesion: 0.11
Nodes (3): ServiciosScreen(), ServiciosSkeleton(), styles

### Community 12 - "Services and Client Routes"
Cohesion: 0.05
Nodes (4): styles, styles, styles, VENTA_SKELETON_ITEMS

### Community 13 - "Service Editing"
Cohesion: 0.07
Nodes (11): Anfitriona, EditServiceModalProps, RoomRaw, ServicioDetailRaw, ControlledBaucherPhoto, useBaucherPhoto(), Anfitriona, Client (+3 more)

### Community 14 - "Entry Listing and Status"
Cohesion: 0.11
Nodes (24): agruparEntradas(), bebidaServida(), EntradasListadoCard(), estadoDelGrupo(), estadoDeRegistro(), FilaRegistro(), FilaRegistroProps, GrupoEntrada (+16 more)

### Community 17 - "Diagnostics"
Cohesion: 0.16
Nodes (8): DiagnosticoContenido(), DiagnosticoScreen(), dos(), formatBytes(), formatEdad(), formatFecha(), leer(), styles

### Community 18 - "Cashier Modals"
Cohesion: 0.15
Nodes (7): CajaModales(), CajaModalesProps, styles, CajaSection(), StatRow(), StatRowProps, styles

### Community 20 - "Staff Payments and Login"
Cohesion: 0.09
Nodes (7): COMPONENTES, numero(), PagosTrabajadoresScreen(), styles, LoginScreen(), styles, DynamicSystemBars()

### Community 33 - "Sale State Reducers"
Cohesion: 0.06
Nodes (59): useGarzonOrderCheckout(), Client, useGarzonProductos(), filterSaleCategories(), useNuevaVenta(), useNuevoServicio(), useVentaSearch(), SaleTier (+51 more)

### Community 34 - "New Service Amount Utilities"
Cohesion: 0.05
Nodes (33): ApiList, BarMovement, BarStockItem, BarTransfer, unwrapList(), useBarScreen(), useDebouncedEventListener(), useDebouncedEventListeners() (+25 more)

### Community 35 - "API Response Types"
Cohesion: 0.12
Nodes (11): AdvancesMaxData, CashStatusData, DashboardData, initialStats, MeStatsData, PendingCountData, ServicioRaw, useDashboardData() (+3 more)

### Community 36 - "Sale Cart Types"
Cohesion: 0.09
Nodes (27): preciosCortoAnfitriona(), availableOrderMixers(), enabledForSaleAndCover(), hasNonAlcoholicCategory(), bottleMixerUnits(), clienteShortSinAcompanamiento(), hostessMixerMl(), normalizarAcompanamientoBotella() (+19 more)

### Community 37 - "API Checkout and Offline Guard"
Cohesion: 0.11
Nodes (28): ShowToast, useSolicitudesCheckout(), UseSolicitudesCheckoutParams, useSolicitudesServiceModal(), UseSolicitudesServiceModalParams, AlertConfig, AlertType, AnticipoItem (+20 more)

### Community 38 - "Connectivity and HTTP Errors"
Cohesion: 0.06
Nodes (17): CajaAction, cajaReducer(), CajaState, initialCajaState, showToast(), useCaja(), PantallaAsistencia, getConnectivitySnapshot() (+9 more)

### Community 39 - "Advance Summary Card"
Cohesion: 0.26
Nodes (8): AnticiposSummaryCard(), AnticiposSummaryCardProps, calcularTotales(), filtrarAnticipos(), FiltroAnticipos, formatCurrency(), normalizeEstado(), VistaAnticipos

### Community 40 - "Premium Liquidation and Files"
Cohesion: 0.22
Nodes (5): Event, PremiumLiquidationCard(), PremiumLiquidationCardProps, styles, User

### Community 43 - "Staff Meals and Account Access"
Cohesion: 0.13
Nodes (3): styles, styles, AlertConfig

### Community 46 - "Event Selection Modal"
Cohesion: 0.33
Nodes (5): getEventLabel(), SelectedEventsModal(), SelectedEventsModalProps, styles, TYPE_ICONS

### Community 47 - "Bar Services and Sales"
Cohesion: 0.05
Nodes (18): useAccentColor(), Anticipo, FiltroAnticipos, Asistencia, Gratificacion, AttendanceRegisterResponse, useCajaAbierta(), CartExitGuardOptions (+10 more)

### Community 56 - "Tip List Items"
Cohesion: 0.14
Nodes (6): styles, TipRowItemProps, AnalyticsScreen(), AnalyticsScreenProps, styles, styles

### Community 59 - "Cover and Accompaniment Delivery"
Cohesion: 0.09
Nodes (54): EntregaCoversAcompanamiento(), EntregaCoversAcompanamientoProps, EntregaCoversProducto(), EntregaCoversProductoProps, acompanamientoDe(), acompanamientosParaLinea(), bebidaDe(), calcularRecargoAcompanamientos() (+46 more)

### Community 60 - "Role Layouts"
Cohesion: 0.05
Nodes (40): ActiveServiceCard(), Insets, LoginLandscapeLayoutProps, styles, BarmanActionGrid(), BarmanActionGridProps, AccionCajero, CajeroActionGrid() (+32 more)

### Community 61 - "Biometric Camera Stage"
Cohesion: 0.07
Nodes (43): BiometricCameraStage(), BiometricCameraStageProps, BiometricInfoPanel(), BiometricInfoPanelProps, IconName, BiometricPermissionScreen(), BiometricSteps(), BiometricStepsProps (+35 more)

### Community 62 - "Dashboard Metric Cards"
Cohesion: 0.15
Nodes (15): HistorySummaryCards(), Props, TipMetricCards(), TipMetricCardsProps, VentasStats(), VentasStatsProps, PedidosResumen(), MetricBanner() (+7 more)

### Community 63 - "Waiter Product Settings"
Cohesion: 0.10
Nodes (17): GarzonProductConfigModal(), GarzonProductConfigModalProps, styles, HostessAssignmentSelector(), HostessAssignmentSelectorProps, OrderLineInfo(), BottleMixerRow(), MixerSelectorModal() (+9 more)

### Community 64 - "Event Date Filters"
Cohesion: 0.15
Nodes (9): filterEventsByDates(), getStatusLabel(), TYPE_LABELS, SelectedEventsBar(), SelectedEventsBarProps, styles, ResumenScreen(), ResumenScreenProps (+1 more)

### Community 65 - "Login Form"
Cohesion: 0.05
Nodes (52): Props, styles, AdministrativoSkeletonProps, Client, ClientSelectModalProps, styles, CategoryCardComponent(), CategoryCardProps (+44 more)

### Community 66 - "Service and Tip Cards"
Cohesion: 0.13
Nodes (27): ServiceCard(), TipRowItem(), SolicitudCard(), SolicitudBanners(), FinancialEventCard(), MisPedidosList(), PedidosCatalogScreen(), AnticipoDetailModal() (+19 more)

### Community 67 - "Premium Profile View"
Cohesion: 0.06
Nodes (28): PremiumProfileView(), PremiumProfileViewProps, styles, CivilStatusModal(), CivilStatusModalProps, ESTADO_CIVIL_OPTIONS, ProfileActions(), ProfileActionsProps (+20 more)

### Community 68 - "Payment and Status Constants"
Cohesion: 0.14
Nodes (18): payMethodIcons, statusLabels, AlertConfig, ComisionDetalle, initialVentasState, PropinaDetalle, TabType, Venta (+10 more)

### Community 69 - "Staff Call Overlay"
Cohesion: 0.15
Nodes (6): PendingNotificationsResponse, StaffCall, StaffCallCard(), StaffCallCardProps, StaffCallOverlay(), styles

### Community 71 - "Edit Service Modal"
Cohesion: 0.06
Nodes (30): EditServiceModal(), styles, EditServiceFooter(), EditServiceFooterProps, EditServiceInfoBox(), EditServiceInfoBoxProps, EditServiceSummary(), EditServiceSummaryProps (+22 more)

### Community 73 - "Service Detail Modal"
Cohesion: 0.16
Nodes (16): ServiceModal(), ServiceModalProps, styles, ServiceHostessList(), ServiceInfoList(), ServiceInfoListProps, ServiceModalActions(), ServiceModalActionsProps (+8 more)

### Community 74 - "Password Reset Modal"
Cohesion: 0.05
Nodes (38): Props, styles, EnvaseScannerModalProps, styles, CajaClosedBanner(), styles, LoadBalanceModal(), LoadBalanceModalProps (+30 more)

### Community 75 - "Analytics Cards and Variants"
Cohesion: 0.67
Nodes (3): bgVariantsFor(), BreakdownCard(), colorVariantsFor()

### Community 76 - "Employee Summary Card"
Cohesion: 0.16
Nodes (12): EmployeeStat, EmployeeSummaryCard(), EmployeeSummaryCardProps, getInitials(), styles, getInitials(), OvertimeCard, getInitials() (+4 more)

### Community 77 - "Attendance Summary Card"
Cohesion: 0.07
Nodes (19): AsistenciaCardProps, styles, SolicitudBannersProps, styles, FinancialEventCardProps, styles, SolicitarAnticipoModalProps, styles (+11 more)

### Community 79 - "Offline Status Banners"
Cohesion: 0.10
Nodes (18): BarmanOfflineBanner(), GarzonOfflineBanner(), PedidosCatalogScreenProps, styles, OfflineStatusBanner(), Action, CAPACIDADES, CapacidadesServicios (+10 more)

### Community 80 - "Not Found Screen"
Cohesion: 0.06
Nodes (26): styles, DetailedEventsModal, styles, EventItemCard(), styles, SelectionFloat(), styles, ClientCard (+18 more)

### Community 84 - "Sales Filter Modal"
Cohesion: 0.18
Nodes (11): PAYMENT_OPTIONS, SORT_OPTIONS, STATUS_OPTIONS, styles, VentasFiltersModal(), VentasPaymentFilter, VentasSortBy, VentasSortOrder (+3 more)

### Community 85 - "Premium Tab Bar"
Cohesion: 0.33
Nodes (5): PremiumTabBar(), PremiumTabBarProps, PremiumTabItem(), PremiumTabItemProps, styles

### Community 86 - "Payment Receipt Card"
Cohesion: 0.12
Nodes (16): BaucherCardProps, styles, VentaDetail, PersonaRow(), PersonaRowProps, styles, VentaDistribucionSection(), VentaDistribucionSectionProps (+8 more)

### Community 87 - "Loading Skeletons"
Cohesion: 0.08
Nodes (25): AdministrativoSkeleton(), NuevaVentaSkeleton(), Props, NuevoServicioSkeleton(), Props, Empleado, ParesDivisionScreen(), styles (+17 more)

### Community 88 - "Client Form Modal"
Cohesion: 0.13
Nodes (14): ClientFormModalProps, styles, ClientHistoryModal(), ClientHistoryModalProps, HistoryEmptyState(), Props, DetailLabel(), DetailVal() (+6 more)

### Community 90 - "Attendance Calendar"
Cohesion: 0.18
Nodes (9): AttendanceDate, buildAttendanceMap(), DAY_NAMES, MONTH_NAMES, styles, AttendanceDate, DAY_NAMES, MONTH_NAMES (+1 more)

### Community 91 - "Split Payment Controls"
Cohesion: 0.14
Nodes (16): addPagoMixto(), PagoMixto, removePagoMixto(), updatePagoMixto(), initialVentaState, ventaReducer(), VentaAction, VentaCartItem (+8 more)

### Community 92 - "Staff Directory and QR"
Cohesion: 0.12
Nodes (18): PersonalCard, PersonalQRModal(), PersonalQRModalProps, styles, PersonalQRNoCodeView(), PersonalQRNoCodeViewProps, styles, PersonalQRUserView() (+10 more)

### Community 93 - "Movement Details Modal"
Cohesion: 0.16
Nodes (11): Info(), MovementDetailModal(), MovementDetailModalProps, styles, estadoKey(), estadoLabel(), MovementCard(), MovementCardProps (+3 more)

### Community 94 - "Product Category Modal"
Cohesion: 0.10
Nodes (11): CategoryProductModal(), CategoryProductModalProps, ProductRow, ProductRowProps, thumbnailStyles, NuevaVentaModals(), NuevaVentaSearch(), NuevaVentaSearchProps (+3 more)

### Community 95 - "Checkout Modal"
Cohesion: 0.05
Nodes (46): CheckoutModal(), CheckoutModalProps, styles, statusColors, styles, styles, VentaCardRight(), VentaCardRightProps (+38 more)

### Community 98 - "Transfer Card Actions"
Cohesion: 0.23
Nodes (8): styles, TransferActions(), TransferCardProps, DetailRow(), InfoTile(), styles, TransferDetailModal(), TransferDetailModalProps

### Community 99 - "Cashier Sections"
Cohesion: 0.04
Nodes (37): CajaSectionProps, styles, Category, CategorySelector(), CategorySelectorProps, getCategoryIcon(), styles, styles (+29 more)

### Community 101 - "Client and Hostess Selection"
Cohesion: 0.07
Nodes (20): ClientSelectModal(), HostessSelectModal(), estadoHabitacion(), etiquetaEstado(), RoomSelectModal, Hostess, NuevaVentaHostessModal(), Props (+12 more)

### Community 102 - "New Service Helpers"
Cohesion: 0.05
Nodes (35): ServiceCard, ServiceCardContent(), ServiceCardProps, styles, ServiceCardActions(), ServiceCardMenuItem, ServiceCardDetails(), ServiceCardDetailsProps (+27 more)

### Community 108 - "Hostess Selection Modal"
Cohesion: 0.21
Nodes (10): Hostess, HostessSelectModalProps, styles, Room, RoomSelectModalProps, styles, SelectListItem, SelectListModal() (+2 more)

### Community 111 - "Event Details Modal"
Cohesion: 0.32
Nodes (7): EventDetailModal(), DetailRow(), DetailRowProps, EventDetailSection(), EventDetailSectionProps, getAccionLabel(), styles

### Community 112 - "Active Service Cards"
Cohesion: 0.05
Nodes (31): ActiveServiceCardProps, styles, ServiceCardProps, styles, ServiceDetailModal(), ServiceDetailModalProps, styles, ServiceCardActionsProps (+23 more)

### Community 113 - "Container Return Panel"
Cohesion: 0.20
Nodes (6): ContainerReturnPanel(), ContainerReturnPanelProps, fechaHora(), MOTIVOS_AVISO, nombreDe(), styles

### Community 119 - "Bar Stock Inventory"
Cohesion: 0.24
Nodes (6): BarStockCard, BarStockList(), BarStockListProps, StockRow, styles, CategoryCard

### Community 125 - "Attendance Detail Modal"
Cohesion: 0.31
Nodes (7): AsistenciaDetailModal(), AsistenciaDetailModalProps, AsistenciaItem, formatDate(), formatTime(), getEstadoLabel(), styles

### Community 127 - "Cashier and Waiter Entries"
Cohesion: 0.16
Nodes (12): CajeroEntradasRoute(), GarzonEntradasScreen(), AttendanceCodeDisplay(), styles, getRoleLabel(), getStatusColor(), getStatusLabel(), PremiumUserProfile() (+4 more)

### Community 131 - "Cashier Statistics"
Cohesion: 0.29
Nodes (6): CajeroStats(), CajeroStatsProps, StatCard(), StatCardProps, StatItem, styles

### Community 132 - "Product Category Grid"
Cohesion: 0.40
Nodes (5): CATEGORY_ICONS, CategoryGrid(), CategoryGridProps, CategoryItem, getCategoryIcon()

### Community 134 - "Meal Accompaniment Selector"
Cohesion: 0.09
Nodes (17): ColacionAcompanamientoSelector(), Props, styles, ColacionHistoryCard(), ColacionProductsCarousel(), productoFotoUrl(), Props, styles (+9 more)

### Community 141 - "Animated Number Display"
Cohesion: 0.47
Nodes (4): AnimatedNumber, AnimatedNumberProps, cancelFrame(), scheduleFrame()

### Community 150 - "Attendance and Service Alerts"
Cohesion: 0.11
Nodes (13): AsistenciaCard(), GlobalTimerAlert(), ServiciosModales(), DateRangeFilterModal(), AsistenciaScreen(), styles, styles, FilterTabItem (+5 more)

## Knowledge Gaps
- **48 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Props` connect `Props` to `ref_expo_vector_icons`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Should `(app)/_layout.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10952380952380952 - nodes in this community are weakly interconnected._
- **Why does `VentaActionSheetProps` connect `VentaActionSheetProps` to `ventas/index.ts`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Should `garzon/productos.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06417112299465241 - nodes in this community are weakly interconnected._
- **Should `administrativo.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10476190476190476 - nodes in this community are weakly interconnected._
- **Should `solicitudes.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `caja.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07007575757575757 - nodes in this community are weakly interconnected._