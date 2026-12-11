import { DEFAULT_PROFILE_ACCENT } from '@/constants/colorTokens';

export interface ThemeOption {
  name: string;

  color: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  { name: 'Rojo (Default)', color: DEFAULT_PROFILE_ACCENT },
  { name: 'Violeta', color: '#C13BFF' },
  { name: 'Azul', color: '#0095FF' },
  { name: 'Índigo', color: '#6C4DFF' },
  { name: 'Esmeralda', color: '#00FFA6' },
  { name: 'Naranja', color: '#FF8A00' },
  { name: 'Rosa', color: '#FF2E9A' },
  { name: 'Cian', color: '#00F5FF' },
  { name: 'Ámbar', color: '#FFC400' },
  { name: 'Plata', color: '#DCE9F7' },
  { name: 'Negro', color: '#171717' },
];

export const BLACK_ACCENT = '#171717';
