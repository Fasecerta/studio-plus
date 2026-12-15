import React, { useMemo, useState } from 'react';
import { Star } from 'lucide-react';
import { PortfolioItem, formatDateBR } from '../types';
import { StudioImage } from './StudioImage';

interface PortfolioSectionProps {
  items: PortfolioItem[];
}

export const PortfolioSection: React.FC<PortfolioSectionProps> = ({ items }) => {
  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => {
      if (i.categoryName) set.add(i.categoryName);
    });
    return Array.from(set);
  }, [items]);

  const [filter, setFilter] = useState<string>('all');

  const visible = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((i) => i.categoryName === filter);
  }, [items, filter]);

  return (
    <section id="resultados" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[var(--studio-border)]">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
        <div>
          <p className="text-xs font-medium text-[var(--studio-primary)] tracking-wide">
            Portfólio de Resultados
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--studio-ink)] mt-1">
            Serviços realizados e avaliações
          </h2>
          <p className="text-sm text-[var(--studio-muted)] mt-2 max-w-xl">
            Confira fotos reais de procedimentos realizados no estúdio e os comentários de quem já viveu essa experiência.
          </p>
        </div>

        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[var(--studio-surface)] border border-[var(--studio-border)]">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === 'all'
                  ? 'bg-[var(--studio-primary)] text-white'
                  : 'text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
              }`}
            >
              Todos
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filter === cat
                    ? 'bg-[var(--studio-primary)] text-white'
                    : 'text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] text-center">
          <p className="text-sm text-[var(--studio-muted)]">
            Nenhum resultado publicado ainda nesta categoria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {visible.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] overflow-hidden flex flex-col justify-between"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--studio-surface)]">
                <StudioImage
                  src={item.imageUrl}
                  alt={`${item.title} - ${item.clientName}`}
                  fallbackTitle={item.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[var(--studio-muted)] mb-2">
                    <span>{item.categoryName}</span>
                    {item.procedureDate ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-nums">{formatDateBR(item.procedureDate)}</span>
                      </>
                    ) : null}
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[var(--studio-ink)] leading-snug">
                    {item.title}
                  </h3>
                  <blockquote className="mt-3 text-sm text-[var(--studio-muted)] leading-relaxed">
                    “{item.comment}”
                  </blockquote>
                </div>

                <div className="pt-3 border-t border-[var(--studio-border)] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--studio-ink)]">{item.clientName}</span>
                  <div className="flex items-center gap-0.5 text-[var(--studio-primary)]" aria-label={`Nota ${item.rating} de 5`}>
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 ${
                          idx < item.rating ? 'fill-current' : 'opacity-25'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
