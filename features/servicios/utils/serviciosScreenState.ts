import type { Timer } from "@/context/types";

export type ServiciosScreenState = {
  refreshing: boolean;
  activeTab: "activos" | "finalizados";
  finalizados: Timer[];
  finalizadosPage: number;
  hasMoreFinalizados: boolean;
  busquedaFinalizados: string;
  loadingActivos: boolean;
  loadingFinalizados: boolean;
  loadingMoreFinalizados: boolean;
  editModalVisible: boolean;
  detailModalVisible: boolean;
  selectedTimer: Timer | null;
  detailTimer: Timer | null;
  selectedServiceDetail: any | null;
  alertConfig: {
    visible: boolean;
    title: string;
    message: string;
    type: "info" | "success" | "warning" | "danger";
    onConfirm?: () => void;
    onCancel?: () => void;
    showCancel?: boolean;
    confirmText?: string;
  };
};

export type ServiciosScreenAction =
  | { type: "SET_REFRESHING"; payload: boolean }
  | { type: "SET_ACTIVE_TAB"; payload: "activos" | "finalizados" }
  | {
      type: "SET_FINALIZADOS_PAGE";
      payload: { items: Timer[]; page: number; hasMore: boolean };
    }
  | { type: "SET_BUSQUEDA_FINALIZADOS"; payload: string }
  | { type: "SET_LOADING_ACTIVOS"; payload: boolean }
  | { type: "SET_LOADING_FINALIZADOS"; payload: boolean }
  | { type: "SET_LOADING_MORE_FINALIZADOS"; payload: boolean }
  | { type: "SET_EDIT_MODAL"; visible: boolean; timer?: Timer }
  | { type: "SET_DETAIL_MODAL"; visible: boolean; service?: any; timer?: Timer }
  | { type: "SET_ALERT"; payload: Partial<ServiciosScreenState["alertConfig"]> }
  | { type: "CLOSE_ALERT" };

export const initialServiciosScreenState: ServiciosScreenState = {
  refreshing: false,
  activeTab: "activos",
  finalizados: [],
  finalizadosPage: 0,
  hasMoreFinalizados: true,
  busquedaFinalizados: "",
  loadingActivos: false,
  loadingFinalizados: false,
  loadingMoreFinalizados: false,
  editModalVisible: false,
  detailModalVisible: false,
  selectedTimer: null,
  detailTimer: null,
  selectedServiceDetail: null,
  alertConfig: { visible: false, title: "", message: "", type: "info", showCancel: true },
};

export function serviciosScreenReducer(
  state: ServiciosScreenState,
  action: ServiciosScreenAction,
): ServiciosScreenState {
  switch (action.type) {
    case "SET_REFRESHING":
      return { ...state, refreshing: action.payload };
    case "SET_ACTIVE_TAB":
      return { ...state, activeTab: action.payload };
    case "SET_FINALIZADOS_PAGE": {
      const { items, page, hasMore } = action.payload;
      const base = page > 1 ? state.finalizados : [];
      const vistos = new Set(base.map((timer) => timer.id));
      const nuevos = items.filter((timer) => !vistos.has(timer.id));
      return {
        ...state,
        finalizados: [...base, ...nuevos],
        finalizadosPage: page,
        hasMoreFinalizados: hasMore,
      };
    }
    case "SET_BUSQUEDA_FINALIZADOS":
      return { ...state, busquedaFinalizados: action.payload };
    case "SET_LOADING_ACTIVOS":
      return { ...state, loadingActivos: action.payload };
    case "SET_LOADING_FINALIZADOS":
      return { ...state, loadingFinalizados: action.payload };
    case "SET_LOADING_MORE_FINALIZADOS":
      return { ...state, loadingMoreFinalizados: action.payload };
    case "SET_EDIT_MODAL":
      return {
        ...state,
        editModalVisible: action.visible,
        selectedTimer: action.timer || null,
      };
    case "SET_DETAIL_MODAL":
      return {
        ...state,
        detailModalVisible: action.visible,
        selectedServiceDetail: action.visible ? action.service || null : null,
        detailTimer: action.visible ? action.timer || null : null,
      };
    case "SET_ALERT":
      return { ...state, alertConfig: { ...state.alertConfig, ...action.payload } };
    case "CLOSE_ALERT":
      return { ...state, alertConfig: { ...state.alertConfig, visible: false } };
    default:
      return state;
  }
}