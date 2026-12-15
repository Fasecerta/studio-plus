import React, { useState } from 'react';
import { Plus, Star, Trash2, Upload } from 'lucide-react';
import { PortfolioItem, ServiceCategory } from '../../types';
import { compressImageFileToDataUrl } from '../../lib/crypto';
import { deletePortfolioItem, savePortfolioItem } from '../../lib/studioService';
import { STUDIO_MEDIA } from '../../lib/seedDefaults';
import { StudioImage } from '../StudioImage';

interface AdminPortfolioTabProps {
  items: PortfolioItem[];
  categories: ServiceCategory[];
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onRefresh: () => Promise<void>;
}

export const AdminPortfolioTab: React.FC<AdminPortfolioTabProps> = ({
  items,
  categories,
  onNotify,
  onRefresh,
}) => {
  const [title, setTitle] = useState('');
  const [categoryName, setCategoryName] = useState(categories[0]?.name || 'Unhas & Manicure');
  const [clientName, setClientName] = useState('');
  const [comment, setComment] = useState('');
  const [imageUrl, setImageUrl] = useState(STUDIO_MEDIA.nails);
  const [rating, setRating] = useState('5');
  const [procedureDate, setProcedureDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 840, 0.78);
      setImageUrl(compressed);
      onNotify('Foto carregada e otimizada!');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao processar foto.', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !clientName.trim() || !comment.trim() || !imageUrl.trim()) {
      onNotify('Preencha título, cliente, comentário e foto.', 'error');
      return;
    }
    setSaving(true);
    try {
      await savePortfolioItem({
        title: title.trim(),
        categoryName,
        clientName: clientName.trim(),
        comment: comment.trim(),
        imageUrl: imageUrl.trim(),
        rating: Number(rating) || 5,
        procedureDate,
      });
      setTitle('');
      setClientName('');
      setComment('');
      await onRefresh();
      onNotify('Resultado publicado na vitrine do estúdio!');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao publicar resultado.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[var(--studio-ink)]">
          Serviços Realizados (Fotos & Comentários)
        </h2>
        <p className="text-xs text-[var(--studio-muted)] mt-1">
          Publique fotos dos seus procedimentos realizados junto com o depoimento da cliente na vitrine pública.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-6 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            maxLength={80}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título (ex.: Esmaltação em Gel)"
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <select
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            maxLength={60}
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Nome da cliente"
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <div className="flex items-center gap-2">
            <select
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="flex-1 px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            >
              <option value="5">5 estrelas</option>
              <option value="4">4 estrelas</option>
              <option value="3">3 estrelas</option>
            </select>
            <input
              type="date"
              value={procedureDate}
              onChange={(e) => setProcedureDate(e.target.value)}
              className="px-2.5 py-2 rounded-lg text-xs bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
        </div>

        <textarea
          rows={2}
          required
          maxLength={400}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Comentário / depoimento da cliente sobre o atendimento..."
          className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
        />

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            required
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="URL da foto ou envie do aparelho"
            className="flex-1 min-w-[220px] px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-[var(--studio-border)] bg-[var(--studio-bg)] cursor-pointer hover:border-[var(--studio-primary)]">
            <Upload className="w-3.5 h-3.5" />
            <span>Enviar Foto</span>
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{saving ? 'Publicando...' : 'Publicar Resultado'}</span>
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] overflow-hidden flex flex-col justify-between"
          >
            <div className="aspect-[4/3] bg-[var(--studio-surface)]">
              <StudioImage src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
            </div>
            <div className="p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--studio-muted)]">
                <span>{item.categoryName}</span>
                <span className="inline-flex items-center gap-0.5 text-[var(--studio-primary)]">
                  <Star className="w-3 h-3 fill-current" />
                  {item.rating}
                </span>
              </div>
              <h4 className="font-semibold text-sm text-[var(--studio-ink)]">{item.title}</h4>
              <p className="text-xs text-[var(--studio-muted)] line-clamp-2">“{item.comment}”</p>
              <div className="pt-2 border-t border-[var(--studio-border)] flex items-center justify-between text-xs">
                <span className="font-medium">{item.clientName}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await deletePortfolioItem(item.id);
                    await onRefresh();
                    onNotify('Item removido do portfólio.');
                  }}
                  aria-label="Excluir item"
                  className="p-1 text-[var(--studio-muted)] hover:text-red-600"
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
