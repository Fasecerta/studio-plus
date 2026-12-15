import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Calendar,
  DollarSign,
  Gift,
  Image as ImageIcon,
  Layers,
  LogOut,
  Megaphone,
  Scissors,
  Settings,
  Users,
  UserCog,
} from 'lucide-react';
import {
  Appointment,
  CarouselItem,
  ClientProfile,
  FinancialEntry,
  Giveaway,
  PortfolioItem,
  ServiceCategory,
  ServiceItem,
  StaffUser,
  StudioConfig,
} from '../types';
import { AuthIssue } from '../lib/authHelpers';
import { AdminAgendaTab } from './admin/AdminAgendaTab';
import { AdminCarouselTab } from './admin/AdminCarouselTab';
import { AdminClientsTab } from './admin/AdminClientsTab';
import { AdminFinanceTab } from './admin/AdminFinanceTab';
import { AdminGiveawaysTab } from './admin/AdminGiveawaysTab';
import { AdminLoginGate } from './admin/AdminLoginGate';
import { AdminPortfolioTab } from './admin/AdminPortfolioTab';
import { AdminServicesTab } from './admin/AdminServicesTab';
import { AdminSettingsAndUsersTab } from './admin/AdminSettingsAndUsersTab';

type AdminTabId =
  | 'agenda'
  | 'services'
  | 'finance'
  | 'clients'
  | 'portfolio'
  | 'carousel'
  | 'giveaways'
  | 'users'
  | 'settings';

interface AdminPortalProps {
  config: StudioConfig;
  categories: ServiceCategory[];
  services: ServiceItem[];
  appointments: Appointment[];
  clients: ClientProfile[];
  financialEntries: FinancialEntry[];
  portfolioItems: PortfolioItem[];
  carouselItems: CarouselItem[];
  giveaways: Giveaway[];
  staffUsers: StaffUser[];
  firebaseUser: User | null;
  isCloudAdmin: boolean;
  unlockedStaff: StaffUser | null;
  authIssue: AuthIssue | null;
  onClearAuthIssue: () => void;
  onUnlockStaff: (staff: StaffUser) => void;
  onLogoutStaff: () => void;
  onGoogleSignIn: () => Promise<User | null>;
  onRefreshAll: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const NAV_ITEMS: { id: AdminTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'agenda', label: 'Agenda', icon: Calendar },
  { id: 'services', label: 'Modalidades & Serviços', icon: Scissors },
  { id: 'finance', label: 'Financeiro', icon: DollarSign },
  { id: 'clients', label: 'Clientes', icon: Users },
  { id: 'portfolio', label: 'Resultados (Fotos)', icon: ImageIcon },
  { id: 'carousel', label: 'Carrossel & Parceiros', icon: Megaphone },
  { id: 'giveaways', label: 'Sorteios Instagram', icon: Gift },
  { id: 'users', label: 'Usuários & Senhas', icon: UserCog },
  { id: 'settings', label: 'Layout & Configurações', icon: Settings },
];

export const AdminPortal: React.FC<AdminPortalProps> = ({
  config,
  categories,
  services,
  appointments,
  clients,
  financialEntries,
  portfolioItems,
  carouselItems,
  giveaways,
  staffUsers,
  firebaseUser,
  isCloudAdmin,
  unlockedStaff,
  authIssue,
  onClearAuthIssue,
  onUnlockStaff,
  onLogoutStaff,
  onGoogleSignIn,
  onRefreshAll,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTabId>('agenda');

  if (!unlockedStaff || !firebaseUser || !isCloudAdmin) {
    return (
      <AdminLoginGate
        config={config}
        firebaseUser={firebaseUser}
        staffUsers={staffUsers}
        isCloudAdmin={isCloudAdmin}
        authIssue={authIssue}
        onClearAuthIssue={onClearAuthIssue}
        onGoogleSignIn={onGoogleSignIn}
        onUnlockStaff={onUnlockStaff}
        onRefreshAdminData={onRefreshAll}
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Navigation (256px equivalent) */}
        <aside className="lg:col-span-3 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4 lg:sticky lg:top-20">
          <div className="px-3 pb-4 mb-3 border-b border-[var(--studio-border)] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[var(--studio-primary)] flex items-center gap-1">
                <Layers className="w-3 h-3" />
                <span>Painel Gestor</span>
              </p>
              <p className="text-sm font-semibold text-[var(--studio-ink)] truncate">
                {unlockedStaff.displayName}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogoutStaff}
              title="Bloquear painel"
              aria-label="Sair do painel administrativo"
              className="p-2 rounded-lg border border-[var(--studio-border)] text-[var(--studio-muted)] hover:text-red-600 shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 text-left ${
                    active
                      ? 'bg-[var(--studio-primary)] text-white'
                      : 'text-[var(--studio-ink)] hover:bg-[var(--studio-bg)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9 min-w-0">
          {activeTab === 'agenda' && (
            <AdminAgendaTab
              config={config}
              appointments={appointments}
              services={services}
              adminUid={firebaseUser.uid}
              onNotify={onNotify}
              onRefresh={onRefreshAll}
            />
          )}

          {activeTab === 'services' && (
            <AdminServicesTab
              categories={categories}
              services={services}
              onNotify={onNotify}
              onRefresh={onRefreshAll}
            />
          )}

          {activeTab === 'finance' && (
            <AdminFinanceTab
              config={config}
              entries={financialEntries}
              onNotify={onNotify}
              onRefresh={onRefreshAll}
            />
          )}

          {activeTab === 'clients' && (
            <AdminClientsTab
              clients={clients}
              appointments={appointments}
              onNotify={onNotify}
              onRefresh={onRefreshAll}
            />
          )}

          {activeTab === 'portfolio' && (
            <AdminPortfolioTab
              items={portfolioItems}
              categories={categories}
              onNotify={onNotify}
              onRefresh={onRefreshAll}
            />
          )}

          {activeTab === 'carousel' && (
            <AdminCarouselTab
              items={carouselItems}
              onNotify={onNotify}
              onRefresh={onRefreshAll}
            />
          )}

          {activeTab === 'giveaways' && (
            <AdminGiveawaysTab
              giveaways={giveaways}
              adminUid={firebaseUser.uid}
              onNotify={onNotify}
              onRefresh={onRefreshAll}
            />
          )}

          {activeTab === 'users' && (
            <AdminSettingsAndUsersTab
              mode="users"
              config={config}
              staffUsers={staffUsers}
              currentStaff={unlockedStaff}
              onNotify={onNotify}
              onRefresh={onRefreshAll}
            />
          )}

          {activeTab === 'settings' && (
            <AdminSettingsAndUsersTab
              mode="settings"
              config={config}
              staffUsers={staffUsers}
              currentStaff={unlockedStaff}
              onNotify={onNotify}
              onRefresh={onRefreshAll}
            />
          )}
        </main>
      </div>
    </div>
  );
};
