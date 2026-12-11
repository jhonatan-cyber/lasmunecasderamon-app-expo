export interface PantallaAsistencia {
  id: string;
  nombre: string;
  ultimo_uso: string;
  expira_en: string;
  revocado_en: string | null;
  activo: boolean;
}