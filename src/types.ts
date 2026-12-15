export type ThemePreset = 'rose-gold' | 'classic-ivory' | 'noir-gold' | 'custom';

export interface StudioConfig {
  studioName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  logoUrl: string;
  backgroundImageUrl: string;
  heroImageUrl: string;
  themePreset: ThemePreset;
  bgColor: string;
  surfaceColor: string;
  primaryColor: string;
  accentColor: string;
  whatsappNumber: string;
  instagramHandle: string;
  instagramUrl: string;
  address: string;
  openHour: string;
  closeHour: string;
  slotIntervalMinutes: number;
  workingDays: number[];
  seeded?: boolean;
  updatedAt?: unknown;
}

export interface ServiceCategory {
  id: string;
  name: string;
  description?: string;
  sortOrder: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceItem {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  description?: string;
  price: number;
  durationMinutes: number;
  imageUrl?: string;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SelectedServiceSnapshot {
  id: string;
  name: string;
  price: number;
  durationMinutes: number;
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface PublicSlot {
  id: string;
  date: string;
  time: string;
  durationMinutes: number;
  status: 'pending' | 'confirmed' | 'completed' | 'blocked';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Appointment {
  id: string;
  clientUid: string;
  clientId?: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  date: string;
  time: string;
  services: SelectedServiceSnapshot[];
  totalPrice: number;
  totalDurationMinutes: number;
  notes?: string;
  status: AppointmentStatus;
  isRecordedInFinance: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClientProfile {
  id: string;
  name: string;
  phone: string;
  email?: string;
  instagram?: string;
  birthDate?: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type FinancialType = 'income' | 'expense';
export type FinancialScope = 'business' | 'personal';
export type PaymentMethod = 'pix' | 'cartao' | 'dinheiro' | 'transferencia';

export interface FinancialEntry {
  id: string;
  type: FinancialType;
  scope: FinancialScope;
  category: string;
  description: string;
  amount: number;
  date: string;
  appointmentId?: string;
  paymentMethod?: PaymentMethod;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PortfolioItem {
  id: string;
  title: string;
  categoryName: string;
  clientName: string;
  comment: string;
  imageUrl: string;
  rating: number;
  procedureDate?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CarouselItem {
  id: string;
  kind: 'promo' | 'partner';
  partnerName?: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  ctaLabel?: string;
  ctaUrl?: string;
  sortOrder: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Giveaway {
  id: string;
  title: string;
  prize: string;
  description?: string;
  instagramPostUrl?: string;
  pagesToFollow: string[];
  requirements: string[];
  drawDate?: string;
  status: 'active' | 'drawn' | 'closed';
  winnerHandle?: string;
  winnerName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GiveawayEntry {
  id: string;
  giveawayId: string;
  participantUid: string;
  instagramHandle: string;
  name: string;
  phone?: string;
  commentPreview?: string;
  confirmedRequirements: boolean;
  createdAt?: unknown;
}

export type StaffRole = 'admin' | 'profissional' | 'recepcao';

export interface StaffUser {
  id: string;
  username: string;
  displayName: string;
  role: StaffRole;
  passwordHash: string;
  passwordSalt: string;
  linkedGoogleEmail?: string;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const BLUEPRINT_LIMITS = {
  ID_MAX: 128,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  USERNAME_REGEX: /^[a-zA-Z0-9_.-]+$/,
  HEX_COLOR_REGEX: /^#[0-9a-fA-F]{6}$/,
  DATE_REGEX: /^\d{4}-\d{2}-\d{2}$/,
  TIME_REGEX: /^([01]\d|2[0-3]):[0-5]\d$/,
  STUDIO_NAME_MAX: 80,
  TAGLINE_MAX: 140,
  SHORT_TEXT_MAX: 60,
  TITLE_MAX: 100,
  DESC_MAX: 240,
  LONG_TEXT_MAX: 400,
  IMAGE_URL_MAX: 250000,
};

export const THEME_PRESETS: Record<Exclude<ThemePreset, 'custom'>, {
  label: string;
  bgColor: string;
  surfaceColor: string;
  primaryColor: string;
  accentColor: string;
}> = {
  'rose-gold': {
    label: 'Rosé Gold & Rosa Suave',
    bgColor: '#FDFBFA',
    surfaceColor: '#F7F1EE',
    primaryColor: '#B57363',
    accentColor: '#D9889B',
  },
  'classic-ivory': {
    label: 'Branco Pérola & Dourado',
    bgColor: '#FFFFFF',
    surfaceColor: '#F6F4F0',
    primaryColor: '#9A7B4F',
    accentColor: '#C5A880',
  },
  'noir-gold': {
    label: 'Sofisticado Escuro & Dourado',
    bgColor: '#181414',
    surfaceColor: '#241E1E',
    primaryColor: '#D4A373',
    accentColor: '#E5989B',
  },
};

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatDuration(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}min`;
}

export function formatDateBR(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}
