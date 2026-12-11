export interface Client {
  id: string | number;
  run?: string;
  name: string;
  lastName: string;
  phone?: string;
  saldo: number;
  deuda: number;
  status?: number;
}