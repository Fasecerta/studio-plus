import React, { useState } from 'react';
import { Edit2, Plus, Trash2, Upload } from 'lucide-react';
import { CarouselItem } from '../../types';
import { compressImageFileToDataUrl } from '../../lib/crypto';
import { deleteCarouselItem, saveCarouselItem } from '../../lib/studioService';
import { STUDIO_MEDIA } from '../../lib/seedDefaults';
import { StudioImage } from '../StudioImage';

interface AdminCarouselTabProps {
  items: CarouselItem[];
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onRefresh: () => Promise<void>;
}

export const AdminCarouselTab: React.FC<AdminCarouselTabProps> = ({
  items,
  onNotify,
  onRefresh,
}) => {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [kind, setKind] = useState<'promo' | 'partner'>('partner');
  const [partnerName, setPartnerName] = useState('');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [imageUrl, setImageUrl] = useState(STUDIO_MEDIA.partnerBanner);
  const [ctaLabel, setCtaLabel] = useState('Saiba mais');
  const [ctaUrl, setCtaUrl] = useState('#agenda');
  const [sortOrder, setSortOrder] = useState('1');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 960, 0.78);
      setImageUrl(compressed);
      onNotify('Banner carregado!');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao carregar imagem do banner.', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) {
      onNotify('Informe título e imagem do banner.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveCarouselItem(
        {
          kind,
          partnerName: partnerName.trim(),
          title: title.trim(),
          subtitle: subtitle.trim(),
          imageUrl: imageUrl.trim(),
          ctaLabel: ctaLabel.trim(),
          ctaUrl: ctaUrl.trim(),
          sortOrder: Number(sortOrder) || 1,
          active,
        },
        editingId
      );
      setEditingId(undefined);
      setPartnerName('');
      setTitle('');
      setSubtitle('');
      await onRefresh();
      onNotify('Banner salvo no carrossel principal!');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao salvar slide.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[var(--studio-ink)]">
          Carrossel Principal — Parcerias e Promoções
        </h2>
        <p className="text-xs text-[var(--studio-muted)] mt-1">
          Divulgue lojas parceiras, descontos exclusivos e campanhas promocionais em destaque na página inicial.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-6 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] space-y-4"
      >
        <h3 className="text-sm font-semibold text-[var(--studio-ink)]">
          {editingId ? 'Editar Slide do Carrossel' : 'Novo Slide de Parceria ou Promoção'}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as 'promo' | 'partner')}
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          >
            <option value="promo">Promoção do Estúdio</option>
            <option value="partner">Divulgação de Parceria</option>
          </select>

          <input
            type="text"
            maxLength={80}
            value={partnerName}
            onChange={(e) => setPartnerName(e.target.value)}
            placeholder="Nome do parceiro / selo"
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />

          <input
            type="text"
            required
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título principal do banner"
            className="sm:col-span-2 px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
        </div>

        <textarea
          rows={2}
          maxLength={240}
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder="Texto explicando o benefício, desconto ou condições da parceria..."
          className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            maxLength={40}
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            placeholder="Texto do botão"
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <input
            type="text"
            maxLength={240}
            value={ctaUrl}
            onChange={(e) => setCtaUrl(e.target.value)}
            placeholder="Link (ex.: #agenda ou https://...)"
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <input
            type="number"
            min="1"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            placeholder="Ordem"
            className="px-3 py-2 rounded-lg text-sm font-mono-nums bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <label className="flex items-center gap-2 text-xs font-medium text-[var(--studio-ink)] px-3">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="rounded"
            />
            <span>Banner ativo na página inicial</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            required
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="URL da imagem ou envie um arquivo"
            className="flex-1 min-w-[220px] px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-[var(--studio-border)] bg-[var(--studio-bg)] cursor-pointer hover:border-[var(--studio-primary)]">
            <Upload className="w-3.5 h-3.5" />
            <span>Enviar Banner</span>
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{editingId ? 'Salvar Alterações' : 'Adicionar ao Carrossel'}</span>
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(undefined);
                setTitle('');
                setSubtitle('');
                setPartnerName('');
              }}
              className="text-xs text-[var(--studio-muted)] hover:underline"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items
          .slice()
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] overflow-hidden flex flex-col sm:flex-row"
            >
              <div className="sm:w-44 h-36 sm:h-auto bg-[var(--studio-surface)] shrink-0">
                <StudioImage src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-[11px] text-[var(--studio-muted)]">
                    <span className="font-semibold text-[var(--studio-primary)]">
                      {item.kind === 'partner' ? 'Parceria' : 'Promoção'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.active ? 'Ativo' : 'Oculto'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-nums">Ordem {item.sortOrder}</span>
                  </div>
                  <h4 className="font-semibold text-sm text-[var(--studio-ink)] mt-1">{item.title}</h4>
                  <p className="text-xs text-[var(--studio-muted)] line-clamp-2 mt-0.5">{item.subtitle}</p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--studio-border)]">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(item.id);
                      setKind(item.kind);
                      setPartnerName(item.partnerName || '');
                      setTitle(item.title);
                      setSubtitle(item.subtitle);
                      setImageUrl(item.imageUrl);
                      setCtaLabel(item.ctaLabel || '');
                      setCtaUrl(item.ctaUrl || '');
                      setSortOrder(String(item.sortOrder));
                      setActive(item.active);
                    }}
                    aria-label="Editar slide"
                    className="p-1.5 text-[var(--studio-muted)] hover:text-[var(--studio-ink)]"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteCarouselItem(item.id);
                      await onRefresh();
                      onNotify('Banner removido do carrossel.');
                    }}
                    aria-label="Excluir slide"
                    className="p-1.5 text-[var(--studio-muted)] hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
};
