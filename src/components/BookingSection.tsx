import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { Calendar, Check, Clock, MessageCircle, Plus, Trash2, XCircle } from 'lucide-react';
import {
  Appointment,
  PublicSlot,
  SelectedServiceSnapshot,
  ServiceCategory,
  ServiceItem,
  StudioConfig,
  formatBRL,
  formatDateBR,
  formatDuration,
} from '../types';
import {
  buildWhatsAppBookingUrl,
  computeAvailableSlots,
  createBookingWithSlot,
  updateAppointmentStatus,
} from '../lib/studioService';
import { clearBookingDraft, consumeBookingFormDraft, saveBookingDraft } from '../lib/authHelpers';
import { StudioImage } from './StudioImage';

interface BookingSectionProps {
  config: StudioConfig;
  categories: ServiceCategory[];
  services: ServiceItem[];
  publicSlots: PublicSlot[];
  selectedServices: ServiceItem[];
  onToggleService: (srv: ServiceItem) => void;
  onClearSelected: () => void;
  firebaseUser: User | null;
  onRequireGoogleSignIn: () => Promise<User | null>;
  myAppointments: Appointment[];
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onRefreshBookings: () => Promise<void>;
}

function getUpcomingOpenDates(workingDays: number[], count = 18): { iso: string; label: string; weekday: string }[] {
  const days: { iso: string; label: string; weekday: string }[] = [];
  const weekdayFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
  const dayFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' });
  const cursor = new Date();

  for (let i = 0; i < 45 && days.length < count; i++) {
    const d = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + i);
    if (workingDays.includes(d.getDay())) {
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      days.push({
        iso,
        label: dayFmt.format(d),
        weekday: weekdayFmt.format(d).replace('.', ''),
      });
    }
  }
  return days;
}

export const BookingSection: React.FC<BookingSectionProps> = ({
  config,
  categories,
  services,
  publicSlots,
  selectedServices,
  onToggleService,
  onClearSelected,
  firebaseUser,
  onRequireGoogleSignIn,
  myAppointments,
  onNotify,
  onRefreshBookings,
}) => {
  const activeCategories = useMemo(
    () => categories.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );
  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const openDates = useMemo(
    () => getUpcomingOpenDates(config.workingDays.length > 0 ? config.workingDays : [1, 2, 3, 4, 5, 6]),
    [config.workingDays]
  );

  const [initialDraft] = useState(() => consumeBookingFormDraft());
  const [selectedDate, setSelectedDate] = useState<string>(
    initialDraft?.selectedDate || openDates[0]?.iso || ''
  );
  const [selectedTime, setSelectedTime] = useState<string>(initialDraft?.selectedTime || '');
  const [clientName, setClientName] = useState<string>(
    initialDraft?.clientName || firebaseUser?.displayName || ''
  );
  const [clientPhone, setClientPhone] = useState<string>(initialDraft?.clientPhone || '');
  const [notes, setNotes] = useState<string>(initialDraft?.notes || '');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (firebaseUser?.displayName && !clientName.trim()) {
      setClientName(firebaseUser.displayName);
    }
  }, [firebaseUser?.displayName, clientName]);

  const [confirmedBooking, setConfirmedBooking] = useState<{
    clientName: string;
    date: string;
    time: string;
    services: SelectedServiceSnapshot[];
    totalPrice: number;
    totalDurationMinutes: number;
    notes?: string;
  } | null>(null);

  const filteredServices = useMemo(() => {
    if (selectedCategoryId === 'all') return activeServices;
    return activeServices.filter((s) => s.categoryId === selectedCategoryId);
  }, [activeServices, selectedCategoryId]);

  const totalPrice = useMemo(
    () => selectedServices.reduce((sum, s) => sum + Number(s.price || 0), 0),
    [selectedServices]
  );
  const totalDuration = useMemo(
    () => selectedServices.reduce((sum, s) => sum + Number(s.durationMinutes || 30), 0),
    [selectedServices]
  );

  const effectiveDate = openDates.some((d) => d.iso === selectedDate)
    ? selectedDate
    : openDates[0]?.iso || '';
  const slots = useMemo(
    () =>
      computeAvailableSlots(
        effectiveDate,
        totalDuration > 0 ? totalDuration : 30,
        config,
        publicSlots
      ),
    [effectiveDate, totalDuration, config, publicSlots]
  );

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedServices.length === 0) {
      onNotify('Selecione pelo menos um serviço antes de agendar.', 'error');
      return;
    }
    if (!effectiveDate || !selectedTime) {
      onNotify('Escolha uma data e um horário disponível na agenda.', 'error');
      return;
    }
    const cleanName = clientName.trim();
    const cleanPhone = clientPhone.trim();
    if (cleanName.length < 2) {
      onNotify('Informe seu nome completo para o agendamento.', 'error');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 8) {
      onNotify('Informe um número de WhatsApp válido com DDD.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      let currentUser = firebaseUser;
      if (!currentUser) {
        saveBookingDraft({
          selectedServiceIds: selectedServices.map((s) => s.id),
          selectedDate: effectiveDate,
          selectedTime,
          clientName: cleanName,
          clientPhone: cleanPhone,
          notes: notes.trim(),
        });
        currentUser = await onRequireGoogleSignIn();
        if (!currentUser) {
          setSubmitting(false);
          return;
        }
        clearBookingDraft();
      }

      const snapshots: SelectedServiceSnapshot[] = selectedServices.map((s) => ({
        id: s.id,
        name: s.name,
        price: s.price,
        durationMinutes: s.durationMinutes,
      }));

      await createBookingWithSlot({
        clientUid: currentUser.uid,
        clientEmail: currentUser.email || '',
        clientName: cleanName,
        clientPhone: cleanPhone,
        date: effectiveDate,
        time: selectedTime,
        services: snapshots,
        notes: notes.trim(),
        status: 'pending',
      });

      setConfirmedBooking({
        clientName: cleanName,
        date: effectiveDate,
        time: selectedTime,
        services: snapshots,
        totalPrice,
        totalDurationMinutes: totalDuration,
        notes: notes.trim(),
      });
      setSelectedTime('');
      setNotes('');
      onClearSelected();
      await onRefreshBookings();
      onNotify('Pré-agendamento registrado! Agora confirme no WhatsApp do estúdio.');
    } catch (err) {
      console.error(err);
      onNotify('Não foi possível salvar o agendamento. Tente outro horário ou tente novamente.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelMyBooking = async (apt: Appointment) => {
    try {
      await updateAppointmentStatus(apt, 'cancelled');
      await onRefreshBookings();
      onNotify('Pré-agendamento cancelado com sucesso.');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao cancelar agendamento.', 'error');
    }
  };

  return (
    <section id="servicos" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[var(--studio-border)]">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-xs font-medium text-[var(--studio-primary)] tracking-wide">
            Catálogo & Seleção Multi-Serviço
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--studio-ink)] mt-1 text-balance">
            Escolha seus procedimentos
          </h2>
          <p className="text-sm text-[var(--studio-muted)] mt-2 max-w-2xl">
            Você pode selecionar mais de um serviço (ex.: manicure + design de sobrancelhas) para ver automaticamente os horários contínuos disponíveis.
          </p>
        </div>

        {/* Category filter tabs */}
        <div
          className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[var(--studio-surface)] border border-[var(--studio-border)]"
          role="tablist"
          aria-label="Filtrar por modalidade"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategoryId === 'all'}
            onClick={() => setSelectedCategoryId('all')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedCategoryId === 'all'
                ? 'bg-[var(--studio-primary)] text-white'
                : 'text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
            }`}
          >
            Todas
          </button>
          {activeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selectedCategoryId === cat.id}
              onClick={() => setSelectedCategoryId(cat.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategoryId === cat.id
                  ? 'bg-[var(--studio-primary)] text-white'
                  : 'text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Service Catalog Grid + Live Schedule Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Services List */}
        <div className="lg:col-span-7">
          {filteredServices.length === 0 ? (
            <div className="p-10 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] text-center">
              <p className="text-sm text-[var(--studio-muted)]">
                Nenhum procedimento ativo nesta modalidade no momento.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {filteredServices.map((srv) => {
                const isSelected = selectedServices.some((s) => s.id === srv.id);
                return (
                  <article
                    key={srv.id}
                    className={`rounded-2xl border transition-all overflow-hidden flex flex-col justify-between bg-[var(--studio-bg)] ${
                      isSelected
                        ? 'border-[var(--studio-primary)] ring-1 ring-[var(--studio-primary)]'
                        : 'border-[var(--studio-border)] hover:-translate-y-0.5'
                    }`}
                  >
                    <div>
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--studio-surface)]">
                        <StudioImage
                          src={srv.imageUrl}
                          alt={srv.name}
                          fallbackTitle={srv.categoryName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5">
                        <div className="flex items-center gap-2 text-xs text-[var(--studio-muted)] mb-1.5">
                          <span>{srv.categoryName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-nums">{formatDuration(srv.durationMinutes)}</span>
                        </div>
                        <h3 className="text-base font-semibold text-[var(--studio-ink)] leading-snug">
                          {srv.name}
                        </h3>
                        {srv.description ? (
                          <p className="mt-1.5 text-xs text-[var(--studio-muted)] leading-relaxed line-clamp-2">
                            {srv.description}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-3 border-t border-[var(--studio-border)] flex items-center justify-between gap-3">
                      <span className="font-mono-nums text-base font-semibold text-[var(--studio-ink)]">
                        {formatBRL(srv.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleService(srv)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          isSelected
                            ? 'bg-[var(--studio-primary)] text-white'
                            : 'bg-[var(--studio-surface)] text-[var(--studio-ink)] hover:bg-[var(--studio-surface-alt)] border border-[var(--studio-border)]'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Selecionado</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Adicionar</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Live Availability & Multi-Service Checkout */}
        <div id="agenda" className="lg:col-span-5 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--studio-border)]">
              <div>
                <p className="text-xs font-medium text-[var(--studio-primary)]">Agenda Online</p>
                <h3 className="font-display text-2xl font-semibold text-[var(--studio-ink)]">
                  Horários disponíveis
                </h3>
              </div>
              <Calendar className="w-5 h-5 text-[var(--studio-primary)]" />
            </div>

            {/* Selected Services Summary */}
            <div className="py-4 border-b border-[var(--studio-border)]">
              <div className="flex items-center justify-between text-xs text-[var(--studio-muted)] mb-2">
                <span>Procedimentos selecionados ({selectedServices.length})</span>
                {selectedServices.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearSelected}
                    className="text-[var(--studio-primary)] hover:underline font-medium"
                  >
                    Limpar seleção
                  </button>
                )}
              </div>

              {selectedServices.length === 0 ? (
                <p className="text-xs text-[var(--studio-muted)] py-2">
                  Selecione ao lado um ou mais procedimentos para calcular o tempo e o valor total.
                </p>
              ) : (
                <ul className="space-y-2">
                  {selectedServices.map((srv) => (
                    <li
                      key={srv.id}
                      className="flex items-center justify-between gap-2 text-xs bg-[var(--studio-bg)] px-3 py-2 rounded-lg border border-[var(--studio-border)]"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--studio-ink)] truncate">{srv.name}</p>
                        <p className="text-[var(--studio-muted)] font-mono-nums">
                          {formatDuration(srv.durationMinutes)} · {formatBRL(srv.price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleService(srv)}
                        aria-label={`Remover ${srv.name}`}
                        className="p-1.5 text-[var(--studio-muted)] hover:text-red-600 transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {selectedServices.length > 0 && (
                <div className="mt-3 pt-3 border-t border-[var(--studio-border)] flex items-center justify-between text-sm">
                  <span className="text-[var(--studio-muted)] flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span className="font-mono-nums">{formatDuration(totalDuration)}</span>
                  </span>
                  <span className="font-mono-nums font-semibold text-base text-[var(--studio-ink)]">
                    Total: {formatBRL(totalPrice)}
                  </span>
                </div>
              )}
            </div>

            {/* Date Picker Strip */}
            <div className="py-4 border-b border-[var(--studio-border)]">
              <label className="block text-xs font-medium text-[var(--studio-ink)] mb-2.5">
                1. Escolha a data
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-36 overflow-y-auto pr-1">
                {openDates.map((d) => {
                  const active = effectiveDate === d.iso;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => {
                        setSelectedDate(d.iso);
                        setSelectedTime('');
                      }}
                      className={`py-2 px-1.5 rounded-lg text-center border transition-colors ${
                        active
                          ? 'bg-[var(--studio-primary)] text-white border-[var(--studio-primary)]'
                          : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-border)] hover:border-[var(--studio-primary)]'
                      }`}
                    >
                      <span className="block text-[10px] uppercase opacity-80">{d.weekday}</span>
                      <span className="block font-mono-nums text-xs font-semibold">{d.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Available Times Grid */}
            <div className="py-4 border-b border-[var(--studio-border)]">
              <div className="flex items-center justify-between mb-2.5">
                <label className="block text-xs font-medium text-[var(--studio-ink)]">
                  2. Horários livres em {formatDateBR(effectiveDate)}
                </label>
                <span className="text-[11px] text-[var(--studio-muted)] font-mono-nums">
                  {slots.filter((s) => s.available).length} vagas
                </span>
              </div>

              {slots.length === 0 ? (
                <p className="text-xs text-[var(--studio-muted)] py-2">
                  Sem atendimento configurado para esta data. Escolha outro dia.
                </p>
              ) : (
                <div className="grid grid-cols-4 gap-1.5 max-h-44 overflow-y-auto pr-1">
                  {slots.map((slot) => {
                    const isPicked = selectedTime === slot.time;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setSelectedTime(slot.time)}
                        className={`py-2 rounded-lg font-mono-nums text-xs font-medium border transition-colors ${
                          !slot.available
                            ? 'bg-black/5 text-[var(--studio-muted)]/50 border-transparent line-through cursor-not-allowed'
                            : isPicked
                            ? 'bg-[var(--studio-primary)] text-white border-[var(--studio-primary)]'
                            : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-border)] hover:border-[var(--studio-primary)]'
                        }`}
                      >
                        {slot.time}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Confirmed WhatsApp Callout OR Booking Form */}
            {confirmedBooking ? (
              <div className="pt-5 space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950">
                  <p className="text-sm font-semibold">Pré-agendamento realizado com sucesso!</p>
                  <p className="text-xs mt-1 leading-relaxed">
                    Seu horário de{' '}
                    <strong className="font-mono-nums">
                      {formatDateBR(confirmedBooking.date)} às {confirmedBooking.time}
                    </strong>{' '}
                    está reservado como pendente. Clique abaixo para confirmar direto pelo WhatsApp do estúdio.
                  </p>
                </div>

                <a
                  href={buildWhatsAppBookingUrl(
                    config.whatsappNumber,
                    config.studioName,
                    confirmedBooking
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Confirmar Agenda no WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => setConfirmedBooking(null)}
                  className="w-full py-2 text-xs font-medium text-[var(--studio-muted)] hover:text-[var(--studio-ink)]"
                >
                  Fazer novo agendamento
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitBooking} className="pt-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
                    Seu nome completo
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex.: Maria Clara Silva"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)] text-[var(--studio-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
                    WhatsApp com DDD
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={25}
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)] text-[var(--studio-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
                    Observações (opcional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferência de cor, alergias ou detalhes..."
                    className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)] text-[var(--studio-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-primary)]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || selectedServices.length === 0 || !selectedTime}
                  className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {submitting
                    ? 'Registrando horário...'
                    : firebaseUser
                    ? 'Pré-agendar Horário'
                    : 'Conectar Google e Pré-agendar'}
                </button>
                {!firebaseUser && (
                  <p className="text-[11px] text-[var(--studio-muted)] text-center leading-relaxed">
                    Conexão rápida com sua conta Google garante a reserva exclusiva e permite acompanhar seus horários.
                  </p>
                )}
              </form>
            )}
          </div>

          {/* Client's Own Appointments */}
          {firebaseUser && myAppointments.length > 0 && (
            <div className="mt-6 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-5">
              <h4 className="text-sm font-semibold text-[var(--studio-ink)] mb-3">
                Meus Agendamentos
              </h4>
              <div className="space-y-3">
                {myAppointments.slice(0, 5).map((apt) => {
                  const statusLabel =
                    apt.status === 'confirmed'
                      ? 'Confirmado'
                      : apt.status === 'completed'
                      ? 'Concluído'
                      : apt.status === 'cancelled'
                      ? 'Cancelado'
                      : 'Pendente de confirmação';
                  const waLink = buildWhatsAppBookingUrl(config.whatsappNumber, config.studioName, apt);
                  return (
                    <div
                      key={apt.id}
                      className="p-3.5 rounded-xl bg-[var(--studio-surface)] border border-[var(--studio-border)] text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-nums font-semibold text-[var(--studio-ink)]">
                          {formatDateBR(apt.date)} · {apt.time}
                        </span>
                        <span className="font-medium text-[var(--studio-primary)]">{statusLabel}</span>
                      </div>
                      <p className="text-[var(--studio-muted)]">
                        {apt.services.map((s) => s.name).join(', ')} ·{' '}
                        <span className="font-mono-nums">{formatBRL(apt.totalPrice)}</span>
                      </p>
                      <div className="flex items-center gap-3 pt-1">
                        {apt.status === 'pending' && (
                          <>
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-emerald-700 font-medium hover:underline"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>Confirmar no WhatsApp</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => handleCancelMyBooking(apt)}
                              className="inline-flex items-center gap-1 text-red-600 font-medium hover:underline"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Cancelar</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
