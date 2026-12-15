import { useCallback, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { AlertTriangle, Calendar, Copy, Instagram, MessageCircle, Sparkles, X } from 'lucide-react';
import {
  Appointment,
  CarouselItem,
  ClientProfile,
  FinancialEntry,
  Giveaway,
  PortfolioItem,
  PublicSlot,
  ServiceCategory,
  ServiceItem,
  StaffUser,
  StudioConfig,
} from './types';
import { auth, db } from './lib/firebase';
import {
  AuthIssue,
  consumeBookingServiceIds,
  consumeGoogleRedirectResult,
  consumePendingView,
  signInWithGoogleResilient,
} from './lib/authHelpers';
import {
  DEFAULT_CAROUSEL,
  DEFAULT_CATEGORIES,
  DEFAULT_GIVEAWAYS,
  DEFAULT_PORTFOLIO,
  DEFAULT_SERVICES,
  DEFAULT_STUDIO_CONFIG,
} from './lib/seedDefaults';
import { AdminPortal } from './components/AdminPortal';
import { BookingSection } from './components/BookingSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GiveawaysSection } from './components/GiveawaysSection';
import { Navbar } from './components/Navbar';
import { PortfolioSection } from './components/PortfolioSection';
import { PromoCarousel } from './components/PromoCarousel';
import { StudioImage } from './components/StudioImage';

function isHexDark(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

function StudioApp() {
  const [view, setView] = useState<'storefront' | 'admin'>(() => consumePendingView() || 'storefront');
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isCloudAdmin, setIsCloudAdmin] = useState(false);
  const [unlockedStaff, setUnlockedStaff] = useState<StaffUser | null>(null);
  const [authIssue, setAuthIssue] = useState<AuthIssue | null>(null);

  // Public Storefront State
  const [config, setConfig] = useState<StudioConfig>(DEFAULT_STUDIO_CONFIG);
  const [categories, setCategories] = useState<ServiceCategory[]>(DEFAULT_CATEGORIES);
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [carouselItems, setCarouselItems] = useState<CarouselItem[]>(DEFAULT_CAROUSEL);
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>(DEFAULT_PORTFOLIO);
  const [giveaways, setGiveaways] = useState<Giveaway[]>(DEFAULT_GIVEAWAYS);
  const [publicSlots, setPublicSlots] = useState<PublicSlot[]>([]);

  // Booking & Authenticated User State
  const [selectedServices, setSelectedServices] = useState<ServiceItem[]>([]);
  const [myAppointments, setMyAppointments] = useState<Appointment[]>([]);

  // Admin Data State
  const [adminAppointments, setAdminAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [financialEntries, setFinancialEntries] = useState<FinancialEntry[]>([]);
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);

  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 4500);
  }, []);

  // Apply dynamic Studio theme variables
  useEffect(() => {
    const root = document.documentElement;
    const darkBg = isHexDark(config.bgColor || '#FDFBFA');
    root.style.setProperty('--studio-bg', config.bgColor || '#FDFBFA');
    root.style.setProperty('--studio-surface', config.surfaceColor || '#F7F1EE');
    root.style.setProperty('--studio-surface-alt', darkBg ? '#2E2626' : '#EFE5E1');
    root.style.setProperty('--studio-ink', darkBg ? '#F7F1EE' : '#2A211F');
    root.style.setProperty('--studio-muted', darkBg ? '#C8B8B3' : '#6E5C58');
    root.style.setProperty('--studio-primary', config.primaryColor || '#B57363');
    root.style.setProperty('--studio-primary-hover', config.accentColor || '#9E5E4F');
    root.style.setProperty('--studio-accent', config.accentColor || '#D9889B');
    root.style.setProperty(
      '--studio-border',
      darkBg ? 'rgba(247, 241, 238, 0.14)' : 'rgba(110, 92, 88, 0.14)'
    );
    document.title = `${config.studioName} — Estética, Agendamento e Gestão`;
  }, [config]);

  const loadPublicStorefront = useCallback(async () => {
    try {
      const now = new Date();
      const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate()
      ).padStart(2, '0')}`;
      const [cfgSnap, catSnap, srvSnap, carSnap, portSnap, givSnap, slotSnap] = await Promise.all([
        getDoc(doc(db, 'studio_config', 'main')),
        getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(40))),
        getDocs(query(collection(db, 'services'), limit(100))),
        getDocs(query(collection(db, 'carousel_items'), orderBy('sortOrder', 'asc'), limit(30))),
        getDocs(query(collection(db, 'portfolio_items'), orderBy('createdAt', 'desc'), limit(40))),
        getDocs(query(collection(db, 'giveaways'), orderBy('createdAt', 'desc'), limit(20))),
        getDocs(query(collection(db, 'public_slots'), where('date', '>=', todayIso), limit(300))),
      ]);

      if (cfgSnap.exists()) {
        setConfig({ ...DEFAULT_STUDIO_CONFIG, ...(cfgSnap.data() as StudioConfig) });
      }
      if (!catSnap.empty) {
        setCategories(catSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceCategory, 'id'>) })));
      }
      if (!srvSnap.empty) {
        const loadedServices = srvSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ServiceItem, 'id'>),
        }));
        setServices(loadedServices);
        const draftServiceIds = consumeBookingServiceIds();
        if (draftServiceIds.length > 0) {
          const restored = loadedServices.filter((s) => draftServiceIds.includes(s.id));
          if (restored.length > 0) {
            setSelectedServices(restored);
          }
        }
      }
      if (!carSnap.empty) {
        setCarouselItems(carSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CarouselItem, 'id'>) })));
      }
      if (!portSnap.empty) {
        setPortfolioItems(portSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PortfolioItem, 'id'>) })));
      }
      if (!givSnap.empty) {
        setGiveaways(givSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Giveaway, 'id'>) })));
      }
      setPublicSlots(slotSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PublicSlot, 'id'>) })));
    } catch (err) {
      console.error('Erro ao carregar vitrine pública:', err);
    }
  }, []);

  const loadClientBookings = useCallback(async (uid: string) => {
    try {
      const snap = await getDocs(
        query(
          collection(db, 'appointments'),
          where('clientUid', '==', uid),
          limit(30)
        )
      );
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Appointment, 'id'>) }));
      list.sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
      setMyAppointments(list);
    } catch (err) {
      console.error('Erro ao carregar agendamentos do cliente:', err);
    }
  }, []);

  const loadAdminData = useCallback(async (user: User | null) => {
    if (!user) {
      setIsCloudAdmin(false);
      return;
    }
    try {
      const isOwnerEmail = user.email === 'wp.pm0705@gmail.com' && user.emailVerified;
      let hasGrant = isOwnerEmail;
      if (!hasGrant) {
        const grantSnap = await getDoc(doc(db, 'admins', user.uid));
        hasGrant = grantSnap.exists();
      }
      setIsCloudAdmin(hasGrant);
      if (!hasGrant) return;

      const [aptSnap, cliSnap, finSnap, staffSnap] = await Promise.all([
        getDocs(query(collection(db, 'appointments'), orderBy('date', 'desc'), limit(200))),
        getDocs(query(collection(db, 'clients'), orderBy('name', 'asc'), limit(200))),
        getDocs(query(collection(db, 'financial_entries'), orderBy('date', 'desc'), limit(250))),
        getDocs(query(collection(db, 'staff_users'), limit(50))),
      ]);

      setAdminAppointments(aptSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Appointment, 'id'>) })));
      setClients(cliSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClientProfile, 'id'>) })));
      setFinancialEntries(finSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FinancialEntry, 'id'>) })));
      setStaffUsers(staffSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StaffUser, 'id'>) })));
    } catch (err) {
      console.error('Erro ao carregar painel administrativo:', err);
    }
  }, []);

  useEffect(() => {
    void loadPublicStorefront();

    void consumeGoogleRedirectResult().then((outcome) => {
      if (!outcome) return;
      if (outcome.user) {
        setFirebaseUser(outcome.user);
        setAuthIssue(null);
        showToast('Conta Google conectada com sucesso!');
      } else if (outcome.issue) {
        setAuthIssue(outcome.issue);
        showToast(outcome.issue.message, 'error');
      }
    });

    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setAuthIssue(null);
        void loadClientBookings(user.uid);
        void loadAdminData(user);
      } else {
        setMyAppointments([]);
        setIsCloudAdmin(false);
        setUnlockedStaff(null);
      }
    });
    return unsub;
  }, [loadPublicStorefront, loadClientBookings, loadAdminData, showToast]);

  const handleGoogleSignIn = useCallback(
    async (targetView?: 'storefront' | 'admin'): Promise<User | null> => {
      setAuthIssue(null);
      const outcome = await signInWithGoogleResilient(targetView || view);
      if (outcome.user) {
        setFirebaseUser(outcome.user);
        setAuthIssue(null);
        return outcome.user;
      }
      if (outcome.redirected) {
        showToast('Redirecionando para concluir o login com o Google...');
        return null;
      }
      if (outcome.issue) {
        setAuthIssue(outcome.issue);
        showToast(outcome.issue.message, 'error');
      }
      return null;
    },
    [showToast, view]
  );

  const handleRefreshAll = useCallback(async () => {
    await loadPublicStorefront();
    const activeUser = auth.currentUser;
    if (activeUser) {
      await loadClientBookings(activeUser.uid);
      await loadAdminData(activeUser);
    }
  }, [loadPublicStorefront, loadClientBookings, loadAdminData]);

  const jumpToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const toggleSelectedService = (srv: ServiceItem) => {
    setSelectedServices((prev) =>
      prev.some((s) => s.id === srv.id)
        ? prev.filter((s) => s.id !== srv.id)
        : [...prev, srv]
    );
  };

  const whatsappDirectUrl = `https://wa.me/${
    (config.whatsappNumber || '5511999999999').replace(/\D/g, '')
  }?text=${encodeURIComponent(`Olá, ${config.studioName}! Gostaria de tirar uma dúvida sobre horários.`)}`;

  return (
    <div
      className="min-h-screen bg-[var(--studio-bg)] text-[var(--studio-ink)] flex flex-col"
      style={
        config.backgroundImageUrl
          ? {
              backgroundImage: `linear-gradient(to bottom, rgba(253,251,250,0.92), rgba(253,251,250,0.95)), url(${config.backgroundImageUrl})`,
              backgroundSize: 'cover',
              backgroundAttachment: 'fixed',
            }
          : undefined
      }
    >
      <Navbar
        config={config}
        view={view}
        onChangeView={setView}
        onJumpToSection={jumpToSection}
        selectedCount={selectedServices.length}
      />

      {view === 'storefront' && authIssue?.code === 'auth/unauthorized-domain' && authIssue.domain && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-950 px-4 py-3">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Domínio da Vercel ainda não autorizado no Firebase:</strong> adicione{' '}
                <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono-nums font-semibold">
                  {authIssue.domain}
                </code>{' '}
                em <em>Firebase Console → Authentication → Settings → Authorized domains</em> para liberar o login Google aqui.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(authIssue.domain || '');
                    showToast('Domínio copiado!');
                  } catch {
                    showToast(`Copie manualmente: ${authIssue.domain}`);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-900 text-white font-medium hover:bg-amber-800"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar domínio</span>
              </button>
              <button
                type="button"
                onClick={() => setAuthIssue(null)}
                aria-label="Fechar aviso"
                className="p-1.5 rounded-lg hover:bg-amber-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {view === 'admin' ? (
        <div className="flex-1">
          <AdminPortal
            config={config}
            categories={categories}
            services={services}
            appointments={adminAppointments}
            clients={clients}
            financialEntries={financialEntries}
            portfolioItems={portfolioItems}
            carouselItems={carouselItems}
            giveaways={giveaways}
            staffUsers={staffUsers}
            firebaseUser={firebaseUser}
            isCloudAdmin={isCloudAdmin}
            unlockedStaff={unlockedStaff}
            authIssue={authIssue}
            onClearAuthIssue={() => setAuthIssue(null)}
            onUnlockStaff={(staff) => setUnlockedStaff(staff)}
            onLogoutStaff={() => {
              setUnlockedStaff(null);
              void signOut(auth);
            }}
            onGoogleSignIn={() => handleGoogleSignIn('admin')}
            onRefreshAll={handleRefreshAll}
            onNotify={showToast}
          />
        </div>
      ) : (
        <main className="flex-1">
          {/* Editorial Storefront Hero */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center py-4 lg:py-8">
                <p className="text-xs font-medium text-[var(--studio-primary)] tracking-wide mb-3">
                  {config.tagline} · {config.address || 'Atendimento com hora marcada'}
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--studio-ink)] leading-[1.12] text-balance">
                  {config.heroTitle}
                </h1>
                <p className="mt-4 text-base text-[var(--studio-muted)] leading-relaxed max-w-xl">
                  {config.heroSubtitle}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => jumpToSection('servicos')}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Ver Serviços e Horários</span>
                  </button>

                  <a
                    href={config.instagramUrl || 'https://instagram.com'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-ink)] hover:border-[var(--studio-primary)] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Instagram className="w-4 h-4 text-[var(--studio-primary)]" />
                    <span>{config.instagramHandle || 'Instagram'}</span>
                  </a>

                  <a
                    href={whatsappDirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium border border-[var(--studio-border)] bg-[var(--studio-bg)] text-[var(--studio-ink)] hover:border-emerald-500 transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-600" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-2xl overflow-hidden border border-[var(--studio-border)] bg-[var(--studio-surface)] h-full min-h-[320px] lg:min-h-[420px]">
                  <StudioImage
                    src={config.heroImageUrl}
                    alt={config.studioName}
                    fallbackTitle={config.studioName}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* 4-column studio summary strip placed cleanly below hero split */}
            <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6 border-t border-[var(--studio-border)]">
              <div>
                <p className="text-xs text-[var(--studio-muted)]">Modalidades</p>
                <p className="font-mono-nums text-lg font-semibold text-[var(--studio-ink)] mt-0.5">
                  {categories.filter((c) => c.active).length} especialidades
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--studio-muted)]">Procedimentos</p>
                <p className="font-mono-nums text-lg font-semibold text-[var(--studio-ink)] mt-0.5">
                  {services.filter((s) => s.active).length} opções no catálogo
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--studio-muted)]">Atendimento</p>
                <p className="font-mono-nums text-lg font-semibold text-[var(--studio-ink)] mt-0.5">
                  {config.openHour} às {config.closeHour}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--studio-muted)]">Pré-agendamento</p>
                <p className="text-lg font-semibold text-[var(--studio-ink)] mt-0.5">
                  Multi-serviço + WhatsApp
                </p>
              </div>
            </div>
          </section>

          {/* Partnerships & Promotions Carousel */}
          <PromoCarousel items={carouselItems} onJumpToSection={jumpToSection} />

          {/* Multi-Service Selection & Real-Time Availability Schedule */}
          {authReady && (
            <BookingSection
              config={config}
              categories={categories}
              services={services}
              publicSlots={publicSlots}
              selectedServices={selectedServices}
              onToggleService={toggleSelectedService}
              onClearSelected={() => setSelectedServices([])}
              firebaseUser={firebaseUser}
              onRequireGoogleSignIn={handleGoogleSignIn}
              myAppointments={myAppointments}
              onNotify={showToast}
              onRefreshBookings={handleRefreshAll}
            />
          )}

          {/* Completed Procedures Portfolio with Photos & Comments */}
          <PortfolioSection items={portfolioItems} />

          {/* Instagram Giveaways & Requirements */}
          <GiveawaysSection
            giveaways={giveaways}
            config={config}
            firebaseUser={firebaseUser}
            onRequireGoogleSignIn={handleGoogleSignIn}
            onNotify={showToast}
          />
        </main>
      )}

      {/* Clean Editorial Footer */}
      <footer className="border-t border-[var(--studio-border)] bg-[var(--studio-surface)] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--studio-muted)]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--studio-primary)]" />
            <span className="font-semibold text-[var(--studio-ink)]">{config.studioName}</span>
            <span aria-hidden="true">·</span>
            <span>{config.tagline}</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href={config.instagramUrl || 'https://instagram.com'}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--studio-ink)] transition-colors"
            >
              Instagram ({config.instagramHandle})
            </a>
            <a
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--studio-ink)] transition-colors"
            >
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setView(view === 'admin' ? 'storefront' : 'admin')}
              className="font-medium text-[var(--studio-primary)] hover:underline"
            >
              {view === 'admin' ? 'Ver Vitrine' : 'Área Administrativa'}
            </button>
          </div>
        </div>
      </footer>

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl border text-xs font-medium shadow-lg ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-[var(--studio-ink)] border-[var(--studio-border)] text-[var(--studio-bg)]'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioApp />
    </ErrorBoundary>
  );
}
