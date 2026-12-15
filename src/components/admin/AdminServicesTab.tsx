import React, { useState } from 'react';
import { Edit2, Plus, Trash2, Upload } from 'lucide-react';
import { ServiceCategory, ServiceItem, formatBRL, formatDuration } from '../../types';
import { compressImageFileToDataUrl } from '../../lib/crypto';
import {
  deleteCategory,
  deleteService,
  saveCategory,
  saveService,
} from '../../lib/studioService';
import { STUDIO_MEDIA } from '../../lib/seedDefaults';

interface AdminServicesTabProps {
  categories: ServiceCategory[];
  services: ServiceItem[];
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onRefresh: () => Promise<void>;
}

export const AdminServicesTab: React.FC<AdminServicesTabProps> = ({
  categories,
  services,
  onNotify,
  onRefresh,
}) => {
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | undefined>(undefined);

  const [srvCatId, setSrvCatId] = useState(categories[0]?.id || '');
  const [srvName, setSrvName] = useState('');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvPrice, setSrvPrice] = useState('80');
  const [srvDuration, setSrvDuration] = useState('60');
  const [srvImage, setSrvImage] = useState(STUDIO_MEDIA.nails);
  const [editingSrvId, setEditingSrvId] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setSaving(true);
    try {
      await saveCategory(
        {
          name: catName.trim(),
          description: catDesc.trim(),
          sortOrder: categories.length + 1,
          active: true,
        },
        editingCatId
      );
      setCatName('');
      setCatDesc('');
      setEditingCatId(undefined);
      await onRefresh();
      onNotify('Modalidade salva com sucesso!');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao salvar modalidade.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenCat = categories.find((c) => c.id === srvCatId) || categories[0];
    if (!chosenCat) {
      onNotify('Cadastre uma modalidade antes de adicionar serviços.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveService(
        {
          categoryId: chosenCat.id,
          categoryName: chosenCat.name,
          name: srvName.trim(),
          description: srvDesc.trim(),
          price: Number(srvPrice) || 0,
          durationMinutes: Number(srvDuration) || 30,
          imageUrl: srvImage.trim(),
          active: true,
        },
        editingSrvId
      );
      setSrvName('');
      setSrvDesc('');
      setSrvPrice('80');
      setSrvDuration('60');
      setEditingSrvId(undefined);
      await onRefresh();
      onNotify('Serviço salvo com sucesso!');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao salvar serviço.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 720, 0.75);
      setSrvImage(compressed);
      onNotify('Imagem carregada!');
    } catch (err) {
      console.error(err);
      onNotify('Não foi possível processar a imagem.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[var(--studio-ink)]">
          Modalidades e Precificação de Serviços
        </h2>
        <p className="text-xs text-[var(--studio-muted)] mt-1">
          Crie modalidades (Unhas, Cabelo, Sobrancelhas, Depilação, etc.) e cadastre seus serviços com preço e duração.
        </p>
      </div>

      {/* Modalities Form + List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSaveCategory}
          className="lg:col-span-5 p-5 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] space-y-3"
        >
          <h3 className="text-sm font-semibold text-[var(--studio-ink)]">
            {editingCatId ? 'Editar Modalidade' : 'Nova Modalidade'}
          </h3>
          <input
            type="text"
            required
            maxLength={60}
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="Ex.: Extensão de Cílios"
            className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <input
            type="text"
            maxLength={180}
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
            placeholder="Breve descrição da modalidade"
            className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingCatId ? 'Atualizar' : 'Adicionar Modalidade'}</span>
            </button>
            {editingCatId && (
              <button
                type="button"
                onClick={() => {
                  setEditingCatId(undefined);
                  setCatName('');
                  setCatDesc('');
                }}
                className="text-xs text-[var(--studio-muted)] hover:underline"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="p-4 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--studio-ink)]">{cat.name}</p>
                {cat.description ? (
                  <p className="text-xs text-[var(--studio-muted)] mt-0.5">{cat.description}</p>
                ) : null}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(cat.id);
                    setCatName(cat.name);
                    setCatDesc(cat.description || '');
                  }}
                  aria-label="Editar modalidade"
                  className="p-1.5 text-[var(--studio-muted)] hover:text-[var(--studio-ink)]"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteCategory(cat.id);
                    await onRefresh();
                    onNotify('Modalidade removida.');
                  }}
                  aria-label="Remover modalidade"
                  className="p-1.5 text-[var(--studio-muted)] hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Services Form + Table */}
      <div className="pt-6 border-t border-[var(--studio-border)] space-y-5">
        <form
          onSubmit={handleSaveService}
          className="p-6 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] space-y-4"
        >
          <h3 className="text-sm font-semibold text-[var(--studio-ink)]">
            {editingSrvId ? 'Editar Serviço' : 'Adicionar Serviço Prestado'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[var(--studio-muted)] mb-1">
                Modalidade
              </label>
              <select
                value={
                  categories.some((c) => c.id === srvCatId)
                    ? srvCatId
                    : categories[0]?.id || ''
                }
                onChange={(e) => setSrvCatId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--studio-muted)] mb-1">
                Nome do serviço
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={srvName}
                onChange={(e) => setSrvName(e.target.value)}
                placeholder="Ex.: Pé e Mão"
                className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--studio-muted)] mb-1">
                Preço (R$)
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={srvPrice}
                onChange={(e) => setSrvPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono-nums bg-[var(--studio-bg)] border border-[var(--studio-border)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--studio-muted)] mb-1">
                Duração (min)
              </label>
              <input
                type="number"
                required
                min="5"
                step="5"
                value={srvDuration}
                onChange={(e) => setSrvDuration(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono-nums bg-[var(--studio-bg)] border border-[var(--studio-border)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              maxLength={240}
              value={srvDesc}
              onChange={(e) => setSrvDesc(e.target.value)}
              placeholder="Descrição do procedimento para o cliente"
              className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={srvImage}
                onChange={(e) => setSrvImage(e.target.value)}
                placeholder="URL da foto ou envie uma imagem"
                className="flex-1 px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-[var(--studio-border)] bg-[var(--studio-bg)] cursor-pointer hover:border-[var(--studio-primary)] shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>Foto</span>
                <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
              </label>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingSrvId ? 'Salvar Alterações' : 'Cadastrar Serviço'}</span>
            </button>
            {editingSrvId && (
              <button
                type="button"
                onClick={() => {
                  setEditingSrvId(undefined);
                  setSrvName('');
                  setSrvDesc('');
                }}
                className="text-xs text-[var(--studio-muted)] hover:underline"
              >
                Cancelar edição
              </button>
            )}
          </div>
        </form>

        <div className="overflow-x-auto rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--studio-border)] text-xs text-[var(--studio-muted)] bg-[var(--studio-surface)]">
                <th className="py-3 px-4 font-medium">Serviço</th>
                <th className="py-3 px-4 font-medium">Modalidade</th>
                <th className="py-3 px-4 font-medium text-right">Duração</th>
                <th className="py-3 px-4 font-medium text-right">Preço</th>
                <th className="py-3 px-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--studio-border)]">
              {services.map((srv) => (
                <tr key={srv.id} className="hover:bg-[var(--studio-surface)]/60">
                  <td className="py-3 px-4">
                    <p className="font-medium text-[var(--studio-ink)]">{srv.name}</p>
                    {srv.description ? (
                      <p className="text-xs text-[var(--studio-muted)] truncate max-w-xs">
                        {srv.description}
                      </p>
                    ) : null}
                  </td>
                  <td className="py-3 px-4 text-xs text-[var(--studio-muted)]">{srv.categoryName}</td>
                  <td className="py-3 px-4 text-right font-mono-nums text-xs">
                    {formatDuration(srv.durationMinutes)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-nums font-semibold">
                    {formatBRL(srv.price)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSrvId(srv.id);
                          setSrvCatId(srv.categoryId);
                          setSrvName(srv.name);
                          setSrvDesc(srv.description || '');
                          setSrvPrice(String(srv.price));
                          setSrvDuration(String(srv.durationMinutes));
                          setSrvImage(srv.imageUrl || STUDIO_MEDIA.nails);
                        }}
                        aria-label="Editar serviço"
                        className="p-1.5 text-[var(--studio-muted)] hover:text-[var(--studio-ink)]"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteService(srv.id);
                          if (editingSrvId === srv.id) {
                            setEditingSrvId(undefined);
                            setSrvName('');
                            setSrvDesc('');
                          }
                          await onRefresh();
                          onNotify('Serviço excluído.');
                        }}
                        aria-label="Excluir serviço"
                        className="p-1.5 text-[var(--studio-muted)] hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
