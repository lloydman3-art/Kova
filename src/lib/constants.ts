import type { CategoryId } from '../types/kova';

export const STORAGE_KEY_V2 = 'kova_v2_state';
export const STORAGE_KEY_LEGACY_V1 = 'kova_porcelain_v7';
export const AUTH_STORAGE_KEY = 'kova_v2_auth';
export const LOCK_TIMEOUT_MS = 120_000; // 2 minutes

// Exact official KOVA logo vector path (viewBox 0 0 120 120)
export const BRACKET_PATH =
  'M 18 89 L 18 46 A 28 28 0 0 1 46 18 L 88 18 Q 94 18 89.8 22.2 L 76.8 35.2 Q 74 38 70 38 L 46 38 A 8 8 0 0 0 38 46 L 38 70 Q 38 74 35.2 76.8 L 22.2 89.8 Q 18 94 18 88 Z';

export interface NeonTheme {
  id: string;
  label: string;
  hex: string;
  rgb: string;
}

export const NEON_THEMES: NeonTheme[] = [
  { id: 'volt', label: 'Volt', hex: '#C6FF3D', rgb: '198, 255, 61' },
  { id: 'cyan', label: 'Cyber Cyan', hex: '#00F0FF', rgb: '0, 240, 255' },
  { id: 'cobalt', label: 'Cobalt', hex: '#3B82F6', rgb: '59, 130, 246' },
  { id: 'magenta', label: 'Plasma Magenta', hex: '#FF2A85', rgb: '255, 42, 133' },
  { id: 'violet', label: 'Electric Violet', hex: '#A855F7', rgb: '168, 85, 247' },
  { id: 'amber', label: 'Solar Amber', hex: '#FFB800', rgb: '255, 184, 0' },
  { id: 'coral', label: 'Laser Coral', hex: '#FF453A', rgb: '255, 69, 58' },
  { id: 'matrix', label: 'Matrix Green', hex: '#30D158', rgb: '48, 209, 88' },
];

export const LEGACY_ACCENT_MAP: Record<string, string> = {
  volt: '#C6FF3D',
  cyan: '#00F0FF',
  emerald: '#30D158',
  matrix: '#30D158',
  forest: '#30D158',
  cobalt: '#3B82F6',
  blue: '#3B82F6',
  indigo: '#3B82F6',
  magenta: '#FF2A85',
  pink: '#FF2A85',
  purple: '#A855F7',
  violet: '#A855F7',
  plum: '#A855F7',
  amber: '#FFB800',
  orange: '#FFB800',
  coral: '#FF453A',
  red: '#FF453A',
  titanium: '#00F0FF',
  obsidian: '#3B82F6',
  slate: '#3B82F6',
};

export interface CategoryMeta {
  id: CategoryId;
  short: string;
  color: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { id: 'Courses / Jour', short: 'Courses', color: '#C6FF3D' },
  { id: 'Resto / Bouffe', short: 'Resto', color: '#FFB800' },
  { id: 'Sorties', short: 'Sorties', color: '#FF2A85' },
  { id: 'Essence / Transport', short: 'Transport', color: '#00F0FF' },
  { id: 'Achats', short: 'Achats', color: '#A855F7' },
  { id: 'Autre', short: 'Autre', color: '#94A3B8' },
];

export const LEAK_CATEGORIES: CategoryId[] = ['Resto / Bouffe', 'Sorties'];

export const TAG_SUGGESTIONS: string[] = [
  '#cours',
  '#soirée',
  '#café',
  '#uber',
  '#weekend',
  '#promo',
  '#imprévu',
  '#cadeau',
];

export const FRENCH_MONTHS = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

export function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '198, 255, 61';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return '198, 255, 61';
  return `${r}, ${g}, ${b}`;
}

export function getContrastText(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#050607';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#050607' : '#FFFFFF';
}
