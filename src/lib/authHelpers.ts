import { AuthError, getRedirectResult, signInWithPopup, signInWithRedirect, User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';

const KEYS = {
  PENDING_VIEW: 'da_studio_pending_view',
  PENDING_ADMIN_USER: 'da_studio_pending_admin_user',
  BOOKING_FORM_DRAFT: 'da_studio_booking_form_draft',
  BOOKING_SERVICES_DRAFT: 'da_studio_booking_services_draft',
  GIVEAWAY_DRAFT: 'da_studio_giveaway_draft',
  REDIRECT_ORIGIN: 'da_studio_redirect_origin',
} as const;

export interface AuthIssue {
  code?: string;
  domain?: string;
  message: string;
}

export interface GoogleAuthOutcome {
  user: User | null;
  redirected?: boolean;
  issue?: AuthIssue;
}

export interface BookingFormDraft {
  selectedDate: string;
  selectedTime: string;
  clientName: string;
  clientPhone: string;
  notes: string;
}

export interface BookingDraft extends BookingFormDraft {
  selectedServiceIds: string[];
}

export interface GiveawayDraft {
  giveawayId: string;
  checkedRules: Record<number, boolean>;
  instagramHandle: string;
  name: string;
  phone: string;
  commentPreview: string;
}

export function isInAppOrRestrictedBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Instagram|FBAN|FBAV|WhatsApp|TikTok|BytedanceWebview|Line\/|Twitter|LinkedInApp/i.test(ua);
}

export function classifyFirebaseAuthError(error: unknown): AuthIssue {
  const err = error as Partial<AuthError> | undefined;
  const code = err?.code || '';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

  if (code === 'auth/unauthorized-domain') {
    return {
      code,
      domain: hostname,
      message: `O domínio "${hostname}" ainda não está autorizado no Firebase Authentication. Adicione-o em Authentication > Settings > Authorized domains.`,
    };
  }
  if (code === 'auth/popup-closed-by-user') {
    return {
      code,
      message: 'A janela do Google foi fechada antes de concluir a entrada. Tente novamente.',
    };
  }
  if (
    code === 'auth/popup-blocked' ||
    code === 'auth/cancelled-popup-request' ||
    code === 'auth/operation-not-supported-in-this-environment'
  ) {
    return {
      code,
      message: 'O navegador bloqueou a janela pop-up. Redirecionando para o login seguro do Google...',
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      code,
      message: 'Sem conexão estável com a internet para autenticar no Google. Verifique sua rede.',
    };
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return {
      code,
      message: 'Esta conta já está vinculada a outro método de acesso.',
    };
  }
  return {
    code,
    message: 'Não foi possível concluir o login com o Google. Tente novamente.',
  };
}

export function savePendingView(view: 'storefront' | 'admin', adminUsername?: string): void {
  try {
    sessionStorage.setItem(KEYS.PENDING_VIEW, view);
    if (adminUsername !== undefined) {
      sessionStorage.setItem(KEYS.PENDING_ADMIN_USER, adminUsername);
    }
  } catch {
    // Ignore storage quota / private mode issues
  }
}

export function consumePendingView(): 'storefront' | 'admin' | null {
  try {
    const val = sessionStorage.getItem(KEYS.PENDING_VIEW);
    sessionStorage.removeItem(KEYS.PENDING_VIEW);
    return val === 'admin' || val === 'storefront' ? val : null;
  } catch {
    return null;
  }
}

export function consumePendingAdminUser(): string {
  try {
    const val = sessionStorage.getItem(KEYS.PENDING_ADMIN_USER) || '';
    sessionStorage.removeItem(KEYS.PENDING_ADMIN_USER);
    return val;
  } catch {
    return '';
  }
}

export function saveBookingDraft(draft: BookingDraft): void {
  try {
    const { selectedServiceIds, ...formDraft } = draft;
    sessionStorage.setItem(KEYS.BOOKING_SERVICES_DRAFT, JSON.stringify(selectedServiceIds));
    sessionStorage.setItem(KEYS.BOOKING_FORM_DRAFT, JSON.stringify(formDraft));
  } catch {
    // Ignore storage issues
  }
}

export function consumeBookingServiceIds(): string[] {
  try {
    const raw = sessionStorage.getItem(KEYS.BOOKING_SERVICES_DRAFT);
    if (!raw) return [];
    sessionStorage.removeItem(KEYS.BOOKING_SERVICES_DRAFT);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function consumeBookingFormDraft(): BookingFormDraft | null {
  try {
    const raw = sessionStorage.getItem(KEYS.BOOKING_FORM_DRAFT);
    if (!raw) return null;
    sessionStorage.removeItem(KEYS.BOOKING_FORM_DRAFT);
    return JSON.parse(raw) as BookingFormDraft;
  } catch {
    return null;
  }
}

export function clearBookingDraft(): void {
  try {
    sessionStorage.removeItem(KEYS.BOOKING_SERVICES_DRAFT);
    sessionStorage.removeItem(KEYS.BOOKING_FORM_DRAFT);
  } catch {
    // Ignore
  }
}

export function saveGiveawayDraft(draft: GiveawayDraft): void {
  try {
    sessionStorage.setItem(KEYS.GIVEAWAY_DRAFT, JSON.stringify(draft));
  } catch {
    // Ignore
  }
}

export function consumeGiveawayDraft(): GiveawayDraft | null {
  try {
    const raw = sessionStorage.getItem(KEYS.GIVEAWAY_DRAFT);
    if (!raw) return null;
    sessionStorage.removeItem(KEYS.GIVEAWAY_DRAFT);
    return JSON.parse(raw) as GiveawayDraft;
  } catch {
    return null;
  }
}

export async function signInWithGoogleResilient(
  targetView: 'storefront' | 'admin' = 'storefront'
): Promise<GoogleAuthOutcome> {
  savePendingView(targetView);

  if (isInAppOrRestrictedBrowser()) {
    try {
      sessionStorage.setItem(KEYS.REDIRECT_ORIGIN, targetView);
      await signInWithRedirect(auth, googleProvider);
      return { user: null, redirected: true };
    } catch (redirectErr) {
      return { user: null, issue: classifyFirebaseAuthError(redirectErr) };
    }
  }

  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return { user: cred.user };
  } catch (popupErr) {
    const issue = classifyFirebaseAuthError(popupErr);
    if (
      issue.code === 'auth/popup-blocked' ||
      issue.code === 'auth/cancelled-popup-request' ||
      issue.code === 'auth/operation-not-supported-in-this-environment'
    ) {
      try {
        sessionStorage.setItem(KEYS.REDIRECT_ORIGIN, targetView);
        await signInWithRedirect(auth, googleProvider);
        return { user: null, redirected: true };
      } catch (redirectErr) {
        return { user: null, issue: classifyFirebaseAuthError(redirectErr) };
      }
    }
    return { user: null, issue };
  }
}

export async function consumeGoogleRedirectResult(): Promise<GoogleAuthOutcome | null> {
  try {
    const result = await getRedirectResult(auth);
    sessionStorage.removeItem(KEYS.REDIRECT_ORIGIN);
    if (result?.user) {
      return { user: result.user };
    }
    return null;
  } catch (err) {
    sessionStorage.removeItem(KEYS.REDIRECT_ORIGIN);
    return { user: null, issue: classifyFirebaseAuthError(err) };
  }
}
