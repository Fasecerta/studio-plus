import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { CarouselItem } from '../types';
import { StudioImage } from './StudioImage';

interface PromoCarouselProps {
  items: CarouselItem[];
  onJumpToSection: (sectionId: string) => void;
}

export const PromoCarousel: React.FC<PromoCarouselProps> = ({ items, onJumpToSection }) => {
  const activeItems = items
    .filter((i) => i.active)
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = activeItems.length > 0 ? activeIndex % activeItems.length : 0;

  useEffect(() => {
    if (paused || activeItems.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % activeItems.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, activeItems.length]);

  if (activeItems.length === 0) return null;

  const current = activeItems[safeIndex];

  const ctaUrl = (current.ctaUrl || '').trim();
  const isExternalCta = ctaUrl.startsWith('http://') || ctaUrl.startsWith('https://');

  const handleInternalCta = () => {
    if (!ctaUrl) {
      onJumpToSection('agenda');
      return;
    }
    if (ctaUrl.startsWith('#')) {
      onJumpToSection(ctaUrl.slice(1));
    }
  };

  return (
    <section
      aria-label="Destaques, Parcerias e Promoções"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-xs font-medium text-[var(--studio-primary)] tracking-wide">
            Destaques & Parcerias
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--studio-ink)] mt-1">
            Promoções e marcas parceiras
          </h2>
        </div>

        {activeItems.length > 1 && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev - 1 + activeItems.length) % activeItems.length)
              }
              aria-label="Banner anterior"
              className="p-2.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] text-[var(--studio-ink)] hover:bg-[var(--studio-surface)] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % activeItems.length)}
              aria-label="Próximo banner"
              className="p-2.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] text-[var(--studio-ink)] hover:bg-[var(--studio-surface)] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[340px] lg:min-h-[380px]">
          <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-[var(--studio-muted)] mb-3">
                <span className="font-semibold text-[var(--studio-primary)]">
                  {current.kind === 'partner' ? 'Parceria Oficial' : 'Promoção do Estúdio'}
                </span>
                {current.partnerName ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{current.partnerName}</span>
                  </>
                ) : null}
              </div>

              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--studio-ink)] leading-snug text-balance">
                {current.title}
              </h3>

              <p className="mt-3 text-sm sm:text-base text-[var(--studio-muted)] leading-relaxed max-w-xl">
                {current.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[var(--studio-border)]">
              {isExternalCta ? (
                <a
                  href={ctaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{current.ctaLabel || 'Aproveitar agora'}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleInternalCta}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{current.ctaLabel || 'Aproveitar agora'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {activeItems.length > 1 && (
                <div className="flex items-center gap-2" role="tablist" aria-label="Slides do carrossel">
                  {activeItems.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === safeIndex}
                      aria-label={`Slide ${idx + 1}: ${item.title}`}
                      onClick={() => setActiveIndex(idx)}
                      className={`h-2 rounded-full transition-all ${
                        idx === safeIndex
                          ? 'w-7 bg-[var(--studio-primary)]'
                          : 'w-2 bg-[var(--studio-border)] hover:bg-[var(--studio-muted)]'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[240px] lg:min-h-full bg-[var(--studio-surface-alt)]">
            <StudioImage
              src={current.imageUrl}
              alt={current.title}
              fallbackTitle={current.title}
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
