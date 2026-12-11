export interface Room {
  id: string | number;
  id_habitacion?: string | number;
  nombre: string;
  precio: number;
  tiempo: number;
  estado: number;
  comision_anfitriona?: number;
}

export interface Anfitriona {
  id: number;
  id_usuario?: number;
  nick: string;
  name: string;
  nombre?: string;
  foto: string;
  estado_servicio?: number;
}

export interface Client {
  id: number;
  id_cliente?: number;
  name: string;
  nombre?: string;
  lastName: string;
  apellido?: string;
  saldo?: number;
}