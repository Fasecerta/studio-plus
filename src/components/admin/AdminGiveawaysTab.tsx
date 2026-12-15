import React, { useEffect, useRef, useState } from 'react';
import { Award, Dices, Plus, Trash2, UserPlus } from 'lucide-react';
import { Giveaway, GiveawayEntry, formatDateBR } from '../../types';
import {
  createGiveawayEntry,
  deleteGiveaway,
  deleteGiveawayEntry,
  loadGiveawayEntries,
  saveGiveaway,
} from '../../lib/studioService';

interface AdminGiveawaysTabProps {
  giveaways: Giveaway[];
  adminUid: string;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onRefresh: () => Promise<void>;
}

export const AdminGiveawaysTab: React.FC<AdminGiveawaysTabProps> = ({
  giveaways,
  adminUid,
  onNotify,
  onRefresh,
}) => {
  const [title, setTitle] = useState('');
  const [prize, setPrize] = useState('');
  const [description, setDescription] = useState('');
  const [postUrl, setPostUrl] = useState('https://instagram.com');
  const [pagesText, setPagesText] = useState('@deboraaraujostudio, @parceirooficial');
  const [rulesText, setRulesText] = useState(
    'Seguir as páginas listadas acima\nCurtir a foto oficial\nComentar marcando 2 amigas no post'
  );
  const [drawDate, setDrawDate] = useState('');
  const [saving, setSaving] = useState(false);

  const [selectedGiveawayId, setSelectedGiveawayId] = useState<string>(giveaways[0]?.id || '');
  const [entries, setEntries] = useState<GiveawayEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [batchHandles, setBatchHandles] = useState('');
  const [drawing, setDrawing] = useState(false);
  const [rollingHandle, setRollingHandle] = useState('');
  const drawTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (drawTimerRef.current !== null) {
        window.clearInterval(drawTimerRef.current);
      }
    };
  }, []);

  const activeGiveaway =
    giveaways.find((g) => g.id === selectedGiveawayId) || giveaways[0] || null;

  const refreshEntries = async (giveawayId: string) => {
    if (!giveawayId) return;
    setLoadingEntries(true);
    try {
      const list = await loadGiveawayEntries(giveawayId);
      setEntries(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingEntries(false);
    }
  };

  useEffect(() => {
    if (activeGiveaway?.id) {
      void refreshEntries(activeGiveaway.id);
    }
  }, [activeGiveaway?.id]);

  const handleCreateGiveaway = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !prize.trim()) return;
    setSaving(true);
    try {
      const pagesToFollow = pagesText
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10);
      const requirements = rulesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10);

      const newId = await saveGiveaway({
        title: title.trim(),
        prize: prize.trim(),
        description: description.trim(),
        instagramPostUrl: postUrl.trim(),
        pagesToFollow,
        requirements,
        drawDate,
        status: 'active',
        winnerHandle: '',
        winnerName: '',
      });
      setTitle('');
      setPrize('');
      setDescription('');
      setSelectedGiveawayId(newId);
      await onRefresh();
      onNotify('Campanha de sorteio criada!');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao criar sorteio.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleBatchAddParticipants = async () => {
    if (!activeGiveaway) return;
    const handles = batchHandles
      .split(/[\n,;]/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
    if (handles.length === 0) {
      onNotify('Cole os @perfis dos comentários do Instagram (um por linha ou separados por vírgula).', 'error');
      return;
    }
    setSaving(true);
    try {
      for (const h of handles.slice(0, 50)) {
        await createGiveawayEntry({
          giveawayId: activeGiveaway.id,
          participantUid: adminUid,
          instagramHandle: h,
          name: h.replace(/^@/, ''),
          commentPreview: 'Importado dos comentários do Instagram',
        });
      }
      setBatchHandles('');
      await refreshEntries(activeGiveaway.id);
      onNotify(`${Math.min(handles.length, 50)} participante(s) adicionados ao sorteador!`);
    } catch (err) {
      console.error(err);
      onNotify('Erro ao importar participantes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRunDraw = async () => {
    if (!activeGiveaway) return;
    if (entries.length === 0) {
      onNotify('Adicione ou aguarde participantes antes de realizar o sorteio.', 'error');
      return;
    }
    if (drawTimerRef.current !== null) {
      window.clearInterval(drawTimerRef.current);
    }
    setDrawing(true);
    let ticks = 0;
    drawTimerRef.current = window.setInterval(async () => {
      const randomPreview = entries[Math.floor(Math.random() * entries.length)];
      setRollingHandle(randomPreview.instagramHandle);
      ticks += 1;
      if (ticks >= 18) {
        if (drawTimerRef.current !== null) {
          window.clearInterval(drawTimerRef.current);
          drawTimerRef.current = null;
        }
        const winner = entries[Math.floor(Math.random() * entries.length)];
        setRollingHandle(winner.instagramHandle);
        try {
          await saveGiveaway(
            {
              title: activeGiveaway.title,
              prize: activeGiveaway.prize,
              description: activeGiveaway.description || '',
              instagramPostUrl: activeGiveaway.instagramPostUrl || '',
              pagesToFollow: activeGiveaway.pagesToFollow,
              requirements: activeGiveaway.requirements,
              drawDate: activeGiveaway.drawDate || '',
              status: 'drawn',
              winnerHandle: winner.instagramHandle,
              winnerName: winner.name,
            },
            activeGiveaway.id
          );
          await onRefresh();
          onNotify(`Ganhadora sorteada: ${winner.instagramHandle}!`);
        } catch (err) {
          console.error(err);
          onNotify('Erro ao gravar ganhadora do sorteio.', 'error');
        } finally {
          setDrawing(false);
        }
      }
    }, 90);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[var(--studio-ink)]">
          Promoções, Requisitos e Sorteador do Instagram
        </h2>
        <p className="text-xs text-[var(--studio-muted)] mt-1">
          Configure páginas obrigatórias para seguir, regras de comentário, importe @arrobas dos comentários e sorteie automaticamente.
        </p>
      </div>

      {/* Create Giveaway Form */}
      <form
        onSubmit={handleCreateGiveaway}
        className="p-6 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] space-y-4"
      >
        <h3 className="text-sm font-semibold text-[var(--studio-ink)]">Novo Sorteio</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título da campanha"
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <input
            type="text"
            required
            maxLength={160}
            value={prize}
            onChange={(e) => setPrize(e.target.value)}
            placeholder="Prêmio (ex.: Combo Unhas + Sobrancelhas)"
            className="sm:col-span-2 px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <input
            type="date"
            value={drawDate}
            onChange={(e) => setDrawDate(e.target.value)}
            title="Data prevista do sorteio"
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-[var(--studio-muted)] mb-1">
              Páginas obrigatórias para seguir (separadas por vírgula)
            </label>
            <input
              type="text"
              value={pagesText}
              onChange={(e) => setPagesText(e.target.value)}
              placeholder="@deboraaraujostudio, @parceiro"
              className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[var(--studio-muted)] mb-1">
              Link do post oficial no Instagram
            </label>
            <input
              type="url"
              maxLength={240}
              value={postUrl}
              onChange={(e) => setPostUrl(e.target.value)}
              placeholder="https://instagram.com/p/..."
              className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-[var(--studio-muted)] mb-1">
              Regras / Requisitos (um por linha)
            </label>
            <textarea
              rows={3}
              value={rulesText}
              onChange={(e) => setRulesText(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[var(--studio-muted)] mb-1">
              Descrição / Observações
            </label>
            <textarea
              rows={3}
              maxLength={400}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalhes do sorteio e entrega do prêmio..."
              className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Publicar Sorteio</span>
        </button>
      </form>

      {/* Active Giveaway Runner */}
      {giveaways.length > 0 && activeGiveaway && (
        <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--studio-border)]">
            <div className="flex flex-wrap items-center gap-2">
              {giveaways.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGiveawayId(g.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border ${
                    activeGiveaway.id === g.id
                      ? 'bg-[var(--studio-primary)] text-white border-[var(--studio-primary)]'
                      : 'bg-[var(--studio-surface)] text-[var(--studio-ink)] border-[var(--studio-border)]'
                  }`}
                >
                  {g.title}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={async () => {
                await deleteGiveaway(activeGiveaway.id);
                await onRefresh();
                onNotify('Sorteio excluído.');
              }}
              className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Excluir campanha</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Import Participants & Draw */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-4 rounded-xl bg-[var(--studio-surface)] border border-[var(--studio-border)] space-y-3">
                <p className="text-xs font-semibold text-[var(--studio-ink)] flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-[var(--studio-primary)]" />
                  <span>Importar participantes dos comentários</span>
                </p>
                <textarea
                  rows={3}
                  value={batchHandles}
                  onChange={(e) => setBatchHandles(e.target.value)}
                  placeholder="Cole os @arrobas (um por linha ou separados por vírgula)&#10;@maria.silva&#10;@ana.oliveira"
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--studio-bg)] border border-[var(--studio-border)]"
                />
                <button
                  type="button"
                  onClick={handleBatchAddParticipants}
                  disabled={saving}
                  className="w-full py-2 rounded-lg text-xs font-semibold bg-[var(--studio-bg)] border border-[var(--studio-border)] hover:border-[var(--studio-primary)]"
                >
                  Adicionar à lista do sorteio
                </button>
              </div>

              <div className="p-5 rounded-xl bg-[var(--studio-surface)] border border-[var(--studio-border)] text-center space-y-3">
                <p className="text-xs text-[var(--studio-muted)]">
                  Total de inscritos: <strong className="font-mono-nums">{entries.length}</strong>
                  {activeGiveaway.drawDate ? ` · Previsto: ${formatDateBR(activeGiveaway.drawDate)}` : ''}
                </p>

                {(rollingHandle || activeGiveaway.winnerHandle) && (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950">
                    <Award className="w-6 h-6 text-emerald-700 mx-auto mb-1" />
                    <p className="text-[11px] uppercase tracking-wide font-semibold text-emerald-700">
                      {drawing ? 'Sorteando...' : 'Ganhador(a) Oficial'}
                    </p>
                    <p className="text-lg font-bold mt-0.5">
                      {rollingHandle || activeGiveaway.winnerHandle}
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleRunDraw}
                  disabled={drawing || entries.length === 0}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] disabled:opacity-50"
                >
                  <Dices className="w-4 h-4" />
                  <span>{drawing ? 'Sorteando...' : 'Sortear Ganhador Agora'}</span>
                </button>
              </div>
            </div>

            {/* Participants List */}
            <div className="lg:col-span-7">
              <h4 className="text-sm font-semibold text-[var(--studio-ink)] mb-3">
                Participantes Inscritos ({entries.length})
              </h4>
              {loadingEntries ? (
                <p className="text-xs text-[var(--studio-muted)]">Carregando lista...</p>
              ) : entries.length === 0 ? (
                <div className="p-8 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] text-center">
                  <p className="text-xs text-[var(--studio-muted)]">
                    Nenhum participante inscrito ainda nesta campanha.
                  </p>
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto divide-y divide-[var(--studio-border)] rounded-xl border border-[var(--studio-border)]">
                  {entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs bg-[var(--studio-bg)]"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[var(--studio-ink)]">
                          {entry.instagramHandle}{' '}
                          <span className="font-normal text-[var(--studio-muted)]">({entry.name})</span>
                        </p>
                        {entry.commentPreview ? (
                          <p className="text-[11px] text-[var(--studio-muted)] truncate">
                            {entry.commentPreview}
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteGiveawayEntry(entry.id);
                          await refreshEntries(activeGiveaway.id);
                        }}
                        aria-label="Remover participante"
                        className="p-1 text-[var(--studio-muted)] hover:text-red-600 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
