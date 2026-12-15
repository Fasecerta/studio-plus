import React, { useMemo, useState } from 'react';
import { Check, DollarSign, MessageCircle, Plus, Trash2, X } from 'lucide-react';
import {
  Appointment,
  AppointmentStatus,
  SelectedServiceSnapshot,
  ServiceItem,
  StudioConfig,
  formatBRL,
  formatDateBR,
  formatDuration,
} from '../../types';
import {
  buildWhatsAppBookingUrl,
  createBookingWithSlot,
  deleteAppointmentAndSlot,
  recordAppointmentInFinance,
  updateAppointmentStatus,
} from '../../lib/studioService';

interface AdminAgendaTabProps {
  config: StudioConfig;
  appointments: Appointment[];
  services: ServiceItem[];
  adminUid: string;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onRefresh: () => Promise<void>;
}

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending: 'Pendente',
  confirmed: 'Confirmado',
  completed: 'Concluído',
  cancelled: 'Cancelado',
};

const STATUS_CLASSES: Record<AppointmentStatus, string> = {
  pending: 'text-amber-700',
  confirmed: 'text-emerald-700',
  completed: 'text-sky-700',
  cancelled: 'text-red-700',
};

export const AdminAgendaTab: React.FC<AdminAgendaTabProps> = ({
  config,
  appointments,
  services,
  adminUid,
  onNotify,
  onRefresh,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [showNewModal, setShowNewModal] = useState(false);

  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));
  const [newTime, setNewTime] = useState('09:00');
  const [newSelectedIds, setNewSelectedIds] = useState<string[]>([]);
  const [newNotes, setNewNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    return appointments
      .filter((a) => (statusFilter === 'all' ? true : a.status === statusFilter))
      .filter((a) => (dateFilter ? a.date === dateFilter : true))
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  }, [appointments, statusFilter, dateFilter]);

  const handleStatusChange = async (apt: Appointment, status: AppointmentStatus) => {
    try {
      await updateAppointmentStatus(apt, status);
      await onRefresh();
      onNotify(`Agendamento atualizado para ${STATUS_LABELS[status]}.`);
    } catch (err) {
      console.error(err);
      onNotify('Erro ao atualizar status do agendamento.', 'error');
    }
  };

  const handleRecordFinance = async (apt: Appointment) => {
    try {
      await recordAppointmentInFinance(apt, 'pix');
      await onRefresh();
      onNotify(`Receita de ${formatBRL(apt.totalPrice)} lançada no Caixa do Estúdio!`);
    } catch (err) {
      console.error(err);
      onNotify('Erro ao lançar atendimento no financeiro.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAppointmentAndSlot(id);
      await onRefresh();
      onNotify('Agendamento removido.');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao excluir agendamento.', 'error');
    }
  };

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosen: SelectedServiceSnapshot[] = services
      .filter((s) => newSelectedIds.includes(s.id))
      .map((s) => ({
        id: s.id,
        name: s.name,
        price: s.price,
        durationMinutes: s.durationMinutes,
      }));
    if (chosen.length === 0) {
      onNotify('Selecione ao menos um serviço.', 'error');
      return;
    }

    setSaving(true);
    try {
      await createBookingWithSlot({
        clientUid: adminUid,
        clientName: newName.trim(),
        clientPhone: newPhone.trim(),
        date: newDate,
        time: newTime,
        services: chosen,
        notes: newNotes.trim(),
        status: 'confirmed',
      });
      setShowNewModal(false);
      setNewName('');
      setNewPhone('');
      setNewSelectedIds([]);
      setNewNotes('');
      await onRefresh();
      onNotify('Atendimento cadastrado na agenda!');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao salvar atendimento manual.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--studio-ink)]">
            Agenda de Atendimentos
          </h2>
          <p className="text-xs text-[var(--studio-muted)] mt-1">
            Confirme pré-agendamentos, envie lembretes no WhatsApp e lance procedimentos concluídos no caixa.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewModal((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo Agendamento</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)]">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? 'bg-[var(--studio-primary)] text-white'
                  : 'text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
              }`}
            >
              {st === 'all' ? 'Todos' : STATUS_LABELS[st]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg text-xs bg-[var(--studio-bg)] border border-[var(--studio-border)] text-[var(--studio-ink)]"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-xs text-[var(--studio-primary)] hover:underline"
            >
              Limpar data
            </button>
          )}
        </div>
      </div>

      {/* Manual Appointment Form */}
      {showNewModal && (
        <form
          onSubmit={handleCreateManual}
          className="p-6 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--studio-ink)]">
              Cadastrar Agendamento Direto
            </h3>
            <button type="button" onClick={() => setShowNewModal(false)} aria-label="Fechar">
              <X className="w-4 h-4 text-[var(--studio-muted)]" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="Nome da cliente"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
            <input
              type="tel"
              required
              placeholder="WhatsApp"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
            <input
              type="date"
              required
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
            <input
              type="time"
              required
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>

          <div>
            <p className="text-xs font-medium text-[var(--studio-ink)] mb-2">
              Selecione um ou mais serviços:
            </p>
            <div className="flex flex-wrap gap-2">
              {services.filter((s) => s.active).map((srv) => {
                const active = newSelectedIds.includes(srv.id);
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() =>
                      setNewSelectedIds((prev) =>
                        prev.includes(srv.id) ? prev.filter((id) => id !== srv.id) : [...prev, srv.id]
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                      active
                        ? 'bg-[var(--studio-primary)] text-white border-[var(--studio-primary)]'
                        : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-border)]'
                    }`}
                  >
                    {srv.name} ({formatBRL(srv.price)})
                  </button>
                );
              })}
            </div>
          </div>

          <input
            type="text"
            placeholder="Observações (opcional)"
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
            className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Confirmar na Agenda'}
            </button>
          </div>
        </form>
      )}

      {/* Appointments List */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] text-center">
          <p className="text-sm text-[var(--studio-muted)]">
            Nenhum agendamento encontrado para os filtros selecionados.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((apt) => {
            const clientWa = `https://wa.me/${apt.clientPhone.replace(/\D/g, '').startsWith('55') ? apt.clientPhone.replace(/\D/g, '') : `55${apt.clientPhone.replace(/\D/g, '')}`}?text=${encodeURIComponent(
              `Olá ${apt.clientName}! Aqui é do ${config.studioName}. Confirmando seu horário em ${formatDateBR(
                apt.date
              )} às ${apt.time}.`
            )}`;
            const fallbackUrl = buildWhatsAppBookingUrl(config.whatsappNumber, config.studioName, apt);
            return (
              <div
                key={apt.id}
                className="p-5 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-nums font-semibold text-[var(--studio-ink)]">
                      {formatDateBR(apt.date)} · {apt.time}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${STATUS_CLASSES[apt.status]}`}>
                      {STATUS_LABELS[apt.status]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-nums text-[var(--studio-muted)]">
                      {formatDuration(apt.totalDurationMinutes)}
                    </span>
                    {apt.isRecordedInFinance && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 font-medium">Lançado no caixa</span>
                      </>
                    )}
                  </div>

                  <h4 className="text-base font-semibold text-[var(--studio-ink)]">
                    {apt.clientName}{' '}
                    <span className="text-xs font-normal font-mono-nums text-[var(--studio-muted)]">
                      ({apt.clientPhone})
                    </span>
                  </h4>

                  <p className="text-xs text-[var(--studio-muted)]">
                    {apt.services.map((s) => s.name).join(' + ')} ·{' '}
                    <strong className="font-mono-nums text-[var(--studio-ink)]">
                      {formatBRL(apt.totalPrice)}
                    </strong>
                  </p>
                  {apt.notes ? (
                    <p className="text-xs text-[var(--studio-muted)] italic">Obs.: {apt.notes}</p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={apt.clientPhone ? clientWa : fallbackUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-[var(--studio-border)] bg-[var(--studio-surface)] text-emerald-700 hover:border-emerald-400"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>

                  {apt.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(apt, 'confirmed')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Confirmar</span>
                    </button>
                  )}

                  {!apt.isRecordedInFinance && apt.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => handleRecordFinance(apt)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[var(--studio-primary)] text-white hover:bg-[var(--studio-primary-hover)]"
                    >
                      <DollarSign className="w-3.5 h-3.5" />
                      <span>Concluir e Lançar Caixa</span>
                    </button>
                  )}

                  {apt.status !== 'cancelled' && apt.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(apt, 'cancelled')}
                      className="px-3 py-2 rounded-lg text-xs font-medium border border-[var(--studio-border)] text-amber-700 hover:bg-amber-50"
                    >
                      Cancelar
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDelete(apt.id)}
                    aria-label="Excluir agendamento"
                    className="p-2 rounded-lg border border-[var(--studio-border)] text-[var(--studio-muted)] hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
