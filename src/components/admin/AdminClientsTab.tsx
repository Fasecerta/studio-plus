import React, { useMemo, useState } from 'react';
import { Edit2, MessageCircle, Plus, Search, Trash2 } from 'lucide-react';
import { Appointment, ClientProfile, formatBRL, formatDateBR } from '../../types';
import { deleteClient, saveClient } from '../../lib/studioService';

interface AdminClientsTabProps {
  clients: ClientProfile[];
  appointments: Appointment[];
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onRefresh: () => Promise<void>;
}

export const AdminClientsTab: React.FC<AdminClientsTabProps> = ({
  clients,
  appointments,
  onNotify,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [instagram, setInstagram] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const clientStats = useMemo(() => {
    const map = new Map<string, { visits: number; spent: number; lastDate: string }>();
    for (const apt of appointments) {
      if (apt.status === 'cancelled') continue;
      const key = apt.clientPhone.replace(/\D/g, '') || apt.clientName.toLowerCase();
      const prev = map.get(key) || { visits: 0, spent: 0, lastDate: '' };
      map.set(key, {
        visits: prev.visits + 1,
        spent: prev.spent + Number(apt.totalPrice || 0),
        lastDate: apt.date > prev.lastDate ? apt.date : prev.lastDate,
      });
    }
    return map;
  }, [appointments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.instagram || '').toLowerCase().includes(q)
    );
  }, [clients, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || phone.trim().length < 8) {
      onNotify('Informe nome e telefone/WhatsApp válidos.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveClient(
        {
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          instagram: instagram.trim(),
          birthDate,
          notes: notes.trim(),
        },
        editingId
      );
      setEditingId(undefined);
      setName('');
      setPhone('');
      setEmail('');
      setInstagram('');
      setBirthDate('');
      setNotes('');
      await onRefresh();
      onNotify('Cliente salva no cadastro!');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao salvar cliente.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[var(--studio-ink)]">
          Cadastro de Clientes
        </h2>
        <p className="text-xs text-[var(--studio-muted)] mt-1">
          Mantenha o histórico de contatos, aniversários, Instagram e observações/alergias das suas clientes.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-6 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] space-y-4"
      >
        <h3 className="text-sm font-semibold text-[var(--studio-ink)]">
          {editingId ? 'Editar Cliente' : 'Cadastrar Nova Cliente'}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome completo"
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <input
            type="tel"
            required
            maxLength={25}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="WhatsApp (DDD + número)"
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <input
            type="text"
            maxLength={60}
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            placeholder="@instagram"
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <input
            type="email"
            maxLength={120}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="E-mail (opcional)"
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <input
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            title="Data de nascimento"
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          <input
            type="text"
            maxLength={400}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Preferências, cor favorita, alergias..."
            className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{editingId ? 'Atualizar Cadastro' : 'Salvar Cliente'}</span>
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(undefined);
                setName('');
                setPhone('');
                setEmail('');
                setInstagram('');
                setBirthDate('');
                setNotes('');
              }}
              className="text-xs text-[var(--studio-muted)] hover:underline"
            >
              Cancelar edição
            </button>
          )}
        </div>
      </form>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[var(--studio-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome, WhatsApp ou @instagram..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] text-center">
          <p className="text-sm text-[var(--studio-muted)]">
            Nenhuma cliente cadastrada ainda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((cli) => {
            const digits = cli.phone.replace(/\D/g, '');
            const stats = clientStats.get(digits) || clientStats.get(cli.name.toLowerCase());
            const waUrl = `https://wa.me/${digits.startsWith('55') ? digits : `55${digits}`}`;
            return (
              <div
                key={cli.id}
                className="p-5 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-base font-semibold text-[var(--studio-ink)]">{cli.name}</h4>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--studio-muted)] mt-1">
                      <span className="font-mono-nums">{cli.phone}</span>
                      {cli.instagram ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{cli.instagram}</span>
                        </>
                      ) : null}
                      {cli.birthDate ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-nums">Nasc.: {formatDateBR(cli.birthDate)}</span>
                        </>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Abrir WhatsApp"
                      className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-lg"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(cli.id);
                        setName(cli.name);
                        setPhone(cli.phone);
                        setEmail(cli.email || '');
                        setInstagram(cli.instagram || '');
                        setBirthDate(cli.birthDate || '');
                        setNotes(cli.notes || '');
                      }}
                      aria-label="Editar cliente"
                      className="p-1.5 text-[var(--studio-muted)] hover:text-[var(--studio-ink)]"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteClient(cli.id);
                        await onRefresh();
                        onNotify('Cliente removida.');
                      }}
                      aria-label="Excluir cliente"
                      className="p-1.5 text-[var(--studio-muted)] hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {cli.notes ? (
                  <p className="text-xs text-[var(--studio-muted)] bg-[var(--studio-surface)] p-2.5 rounded-lg">
                    {cli.notes}
                  </p>
                ) : null}

                {stats && (
                  <div className="pt-2 border-t border-[var(--studio-border)] flex items-center justify-between text-xs text-[var(--studio-muted)] font-mono-nums">
                    <span>{stats.visits} atendimento(s)</span>
                    <span>Total: {formatBRL(stats.spent)}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
