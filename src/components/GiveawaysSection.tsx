import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Award, CheckSquare, ExternalLink, Gift, Instagram, Square } from 'lucide-react';
import { Giveaway, StudioConfig, formatDateBR } from '../types';
import { createGiveawayEntry } from '../lib/studioService';
import { consumeGiveawayDraft, saveGiveawayDraft } from '../lib/authHelpers';

interface GiveawaysSectionProps {
  giveaways: Giveaway[];
  config: StudioConfig;
  firebaseUser: User | null;
  onRequireGoogleSignIn: () => Promise<User | null>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const GiveawaysSection: React.FC<GiveawaysSectionProps> = ({
  giveaways,
  config,
  firebaseUser,
  onRequireGoogleSignIn,
  onNotify,
}) => {
  const visibleGiveaways = giveaways.filter((g) => g.status !== 'closed');
  const [initialDraft] = useState(() => consumeGiveawayDraft());
  const [activeGiveawayId, setActiveGiveawayId] = useState<string>(initialDraft?.giveawayId || '');
  const [checkedRules, setCheckedRules] = useState<Record<number, boolean>>(
    initialDraft?.checkedRules || {}
  );
  const [instagramHandle, setInstagramHandle] = useState(initialDraft?.instagramHandle || '');
  const [name, setName] = useState(initialDraft?.name || firebaseUser?.displayName || '');
  const [phone, setPhone] = useState(initialDraft?.phone || '');
  const [commentPreview, setCommentPreview] = useState(initialDraft?.commentPreview || '');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (firebaseUser?.displayName && !name.trim()) {
      setName(firebaseUser.displayName);
    }
  }, [firebaseUser?.displayName, name]);

  if (visibleGiveaways.length === 0) return null;

  const current =
    visibleGiveaways.find((g) => g.id === activeGiveawayId) || visibleGiveaways[0];

  const totalChecklistCount = current.pagesToFollow.length + current.requirements.length;
  const allChecked =
    totalChecklistCount === 0 ||
    Array.from({ length: totalChecklistCount }).every((_, i) => Boolean(checkedRules[i]));

  const toggleRule = (idx: number) => {
    setCheckedRules((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleParticipate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allChecked) {
      onNotify('Confirme todos os requisitos do sorteio antes de enviar sua inscrição.', 'error');
      return;
    }
    if (instagramHandle.trim().length < 2 || name.trim().length < 2) {
      onNotify('Informe seu @ do Instagram e seu nome completo.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      let currentUser = firebaseUser;
      if (!currentUser) {
        saveGiveawayDraft({
          giveawayId: current.id,
          checkedRules,
          instagramHandle: instagramHandle.trim(),
          name: name.trim(),
          phone: phone.trim(),
          commentPreview: commentPreview.trim(),
        });
        currentUser = await onRequireGoogleSignIn();
        if (!currentUser) {
          setSubmitting(false);
          return;
        }
      }

      await createGiveawayEntry({
        giveawayId: current.id,
        participantUid: currentUser.uid,
        instagramHandle: instagramHandle.trim(),
        name: name.trim(),
        phone: phone.trim(),
        commentPreview: commentPreview.trim(),
      });

      setInstagramHandle('');
      setCommentPreview('');
      setCheckedRules({});
      onNotify('Sua participação no sorteio foi registrada! Boa sorte.');
    } catch (err) {
      console.error(err);
      onNotify('Não foi possível registrar sua inscrição no momento.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="sorteios" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[var(--studio-border)]">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-xs font-medium text-[var(--studio-primary)] tracking-wide">
            Promoções & Sorteios Oficiais
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--studio-ink)] mt-1">
            Sorteios do Instagram
          </h2>
          <p className="text-sm text-[var(--studio-muted)] mt-2 max-w-2xl">
            Acompanhe as campanhas abertas, cumpra os requisitos nas páginas participantes e inscreva seu perfil para concorrer.
          </p>
        </div>

        <a
          href={config.instagramUrl || 'https://instagram.com'}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] text-sm font-medium text-[var(--studio-ink)] hover:border-[var(--studio-primary)] transition-colors whitespace-nowrap shrink-0"
        >
          <Instagram className="w-4 h-4 text-[var(--studio-primary)]" />
          <span>{config.instagramHandle || '@deboraaraujostudio'}</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-60" />
        </a>
      </div>

      {visibleGiveaways.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {visibleGiveaways.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setActiveGiveawayId(g.id);
                setCheckedRules({});
              }}
              className={`px-4 py-2 rounded-lg text-xs font-medium border transition-colors ${
                current.id === g.id
                  ? 'bg-[var(--studio-primary)] text-white border-[var(--studio-primary)]'
                  : 'bg-[var(--studio-surface)] text-[var(--studio-ink)] border-[var(--studio-border)]'
              }`}
            >
              {g.title}
            </button>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Rules & Requirements */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[var(--studio-muted)] mb-2">
              <span className="font-semibold text-[var(--studio-primary)]">
                {current.status === 'drawn' ? 'Sorteio Realizado' : 'Inscrições Abertas'}
              </span>
              {current.drawDate ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-nums">Data do sorteio: {formatDateBR(current.drawDate)}</span>
                </>
              ) : null}
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--studio-ink)]">
              {current.title}
            </h3>
            <div className="mt-3 p-4 rounded-xl bg-[var(--studio-bg)] border border-[var(--studio-border)] flex items-start gap-3">
              <Gift className="w-5 h-5 text-[var(--studio-primary)] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-[var(--studio-muted)]">Prêmio</p>
                <p className="text-sm font-semibold text-[var(--studio-ink)]">{current.prize}</p>
              </div>
            </div>
            {current.description ? (
              <p className="mt-3 text-sm text-[var(--studio-muted)] leading-relaxed">
                {current.description}
              </p>
            ) : null}
          </div>

          {current.status === 'drawn' && current.winnerHandle ? (
            <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-center gap-4">
              <Award className="w-8 h-8 text-emerald-700 shrink-0" />
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">
                  Perfil Ganhador Oficial
                </p>
                <p className="text-lg font-semibold mt-0.5">{current.winnerHandle}</p>
                {current.winnerName ? (
                  <p className="text-xs opacity-80">{current.winnerName}</p>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs font-semibold text-[var(--studio-ink)]">
                Marque os requisitos concluídos para liberar sua inscrição:
              </p>

              <div className="space-y-2">
                {current.pagesToFollow.map((page, idx) => {
                  const checked = Boolean(checkedRules[idx]);
                  return (
                    <button
                      key={`page-${idx}`}
                      type="button"
                      onClick={() => toggleRule(idx)}
                      className="w-full text-left flex items-center gap-3 p-3 rounded-xl bg-[var(--studio-bg)] border border-[var(--studio-border)] hover:border-[var(--studio-primary)] transition-colors text-sm"
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-[var(--studio-primary)] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[var(--studio-muted)] shrink-0" />
                      )}
                      <span className="text-[var(--studio-ink)]">
                        Seguir a página <strong>{page}</strong> no Instagram
                      </span>
                    </button>
                  );
                })}

                {current.requirements.map((req, rIdx) => {
                  const idx = current.pagesToFollow.length + rIdx;
                  const checked = Boolean(checkedRules[idx]);
                  return (
                    <button
                      key={`req-${rIdx}`}
                      type="button"
                      onClick={() => toggleRule(idx)}
                      className="w-full text-left flex items-center gap-3 p-3 rounded-xl bg-[var(--studio-bg)] border border-[var(--studio-border)] hover:border-[var(--studio-primary)] transition-colors text-sm"
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-[var(--studio-primary)] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[var(--studio-muted)] shrink-0" />
                      )}
                      <span className="text-[var(--studio-ink)]">{req}</span>
                    </button>
                  );
                })}
              </div>

              {current.instagramPostUrl && (
                <a
                  href={current.instagramPostUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--studio-primary)] hover:underline pt-1"
                >
                  <Instagram className="w-4 h-4" />
                  <span>Ir para a publicação oficial do sorteio no Instagram</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Right: Participant Form */}
        <div className="lg:col-span-5 rounded-xl bg-[var(--studio-bg)] border border-[var(--studio-border)] p-6">
          {current.status === 'drawn' ? (
            <div className="py-6 text-center space-y-2">
              <p className="font-display text-xl font-semibold text-[var(--studio-ink)]">
                Sorteio encerrado
              </p>
              <p className="text-xs text-[var(--studio-muted)]">
                Fique de olho no nosso Instagram para as próximas campanhas e promoções!
              </p>
            </div>
          ) : (
            <form onSubmit={handleParticipate} className="space-y-3.5">
              <h4 className="font-display text-xl font-semibold text-[var(--studio-ink)]">
                Confirmar participação
              </h4>
              <p className="text-xs text-[var(--studio-muted)]">
                Após comentar e seguir as páginas no Instagram, registre seu perfil abaixo para entrar no sorteador.
              </p>

              <div>
                <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
                  Seu @ do Instagram
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={instagramHandle}
                  onChange={(e) => setInstagramHandle(e.target.value)}
                  placeholder="@seu.perfil"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-surface)] border border-[var(--studio-border)] text-[var(--studio-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
                  Nome completo
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-surface)] border border-[var(--studio-border)] text-[var(--studio-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
                  WhatsApp (para aviso caso ganhe)
                </label>
                <input
                  type="tel"
                  maxLength={25}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-surface)] border border-[var(--studio-border)] text-[var(--studio-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
                  Amigas marcadas / comentário (opcional)
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={commentPreview}
                  onChange={(e) => setCommentPreview(e.target.value)}
                  placeholder="Ex.: @amiga1 @amiga2"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-surface)] border border-[var(--studio-border)] text-[var(--studio-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-primary)]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Registrando...' : 'Participar do Sorteio'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
