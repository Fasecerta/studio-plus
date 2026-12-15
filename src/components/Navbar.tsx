import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { StudioConfig } from '../types';

interface NavbarProps {
  config: StudioConfig;
  view: 'storefront' | 'admin';
  onChangeView: (next: 'storefront' | 'admin') => void;
  onJumpToSection: (sectionId: string) => void;
  selectedCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  config,
  view,
  onChangeView,
  onJumpToSection,
  selectedCount,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (sectionId: string) => {
    setMobileOpen(false);
    if (view !== 'storefront') {
      onChangeView('storefront');
      setTimeout(() => onJumpToSection(sectionId), 80);
    } else {
      onJumpToSection(sectionId);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--studio-border)] bg-[var(--studio-bg)]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark / Logo */}
        <button
          type="button"
          onClick={() => {
            onChangeView('storefront');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-primary)] rounded-md"
        >
          {config.logoUrl ? (
            <img
              src={config.logoUrl}
              alt={config.studioName}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full object-cover border border-[var(--studio-border)] shrink-0"
            />
          ) : null}
          <span className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[var(--studio-ink)] whitespace-nowrap shrink-0">
            {config.studioName}
          </span>
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Navegação principal"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[var(--studio-muted)]"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('servicos')}
            className="hover:text-[var(--studio-ink)] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[var(--studio-primary)]"
          >
            Serviços
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('agenda')}
            className="hover:text-[var(--studio-ink)] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[var(--studio-primary)]"
          >
            Agenda
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('resultados')}
            className="hover:text-[var(--studio-ink)] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[var(--studio-primary)]"
          >
            Resultados
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('sorteios')}
            className="hover:text-[var(--studio-ink)] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[var(--studio-primary)]"
          >
            Sorteios
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onChangeView(view === 'admin' ? 'storefront' : 'admin');
            }}
            className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b ${
              view === 'admin'
                ? 'text-[var(--studio-primary)] border-[var(--studio-primary)] font-semibold'
                : 'border-transparent hover:text-[var(--studio-ink)] hover:border-[var(--studio-primary)]'
            }`}
          >
            {view === 'admin' ? 'Voltar à Vitrine' : 'Área do Estúdio'}
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('agenda')}
            className="px-4 py-2 rounded-lg text-xs sm:text-sm font-medium text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] transition-colors whitespace-nowrap shrink-0"
          >
            {selectedCount > 0 ? `Agendar (${selectedCount})` : 'Agendar Horário'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            className="lg:hidden p-2 rounded-lg border border-[var(--studio-border)] text-[var(--studio-ink)] min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--studio-border)] bg-[var(--studio-bg)] px-4 py-3 flex flex-col gap-1">
          {[
            { id: 'servicos', label: 'Serviços e Modalidades' },
            { id: 'agenda', label: 'Agenda Disponível' },
            { id: 'resultados', label: 'Serviços Realizados' },
            { id: 'sorteios', label: 'Promoções e Sorteios' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLinkClick(item.id)}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[var(--studio-ink)] hover:bg-[var(--studio-surface)]"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onChangeView(view === 'admin' ? 'storefront' : 'admin');
            }}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-[var(--studio-primary)] hover:bg-[var(--studio-surface)]"
          >
            {view === 'admin' ? 'Voltar à Vitrine' : 'Área do Estúdio (Admin)'}
          </button>
        </div>
      )}
    </header>
  );
};
