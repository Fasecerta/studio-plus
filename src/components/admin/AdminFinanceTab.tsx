import React, { useMemo, useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import {
  FinancialEntry,
  FinancialScope,
  FinancialType,
  PaymentMethod,
  StudioConfig,
  formatBRL,
  formatDateBR,
} from '../../types';
import {
  deleteFinancialEntry,
  exportFinancialCSV,
  saveFinancialEntry,
} from '../../lib/studioService';

interface AdminFinanceTabProps {
  config: StudioConfig;
  entries: FinancialEntry[];
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onRefresh: () => Promise<void>;
}

export const AdminFinanceTab: React.FC<AdminFinanceTabProps> = ({
  config,
  entries,
  onNotify,
  onRefresh,
}) => {
  const [scopeFilter, setScopeFilter] = useState<'all' | FinancialScope>('all');
  const [monthFilter, setMonthFilter] = useState<string>(new Date().toISOString().slice(0, 7));

  const [type, setType] = useState<FinancialType>('income');
  const [scope, setScope] = useState<FinancialScope>('business');
  const [category, setCategory] = useState('Atendimentos');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [saving, setSaving] = useState(false);

  const monthEntries = useMemo(() => {
    return entries.filter((e) => (monthFilter ? e.date.startsWith(monthFilter) : true));
  }, [entries, monthFilter]);

  const metrics = useMemo(() => {
    let businessIncome = 0;
    let businessExpense = 0;
    let personalIncome = 0;
    let personalExpense = 0;

    for (const e of monthEntries) {
      if (e.scope === 'business') {
        if (e.type === 'income') businessIncome += e.amount;
        else businessExpense += e.amount;
      } else {
        if (e.type === 'income') personalIncome += e.amount;
        else personalExpense += e.amount;
      }
    }

    return {
      businessIncome,
      businessExpense,
      businessNet: businessIncome - businessExpense,
      personalIncome,
      personalExpense,
      personalNet: personalIncome - personalExpense,
    };
  }, [monthEntries]);

  const visibleEntries = useMemo(() => {
    return monthEntries
      .filter((e) => (scopeFilter === 'all' ? true : e.scope === scopeFilter))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [monthEntries, scopeFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!description.trim() || !numericAmount || numericAmount <= 0) {
      onNotify('Informe descrição e valor maior que zero.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveFinancialEntry({
        type,
        scope,
        category: category.trim() || (scope === 'business' ? 'Estúdio' : 'Pessoal'),
        description: description.trim(),
        amount: numericAmount,
        date,
        paymentMethod,
      });
      setDescription('');
      setAmount('');
      await onRefresh();
      onNotify('Movimentação financeira registrada!');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao salvar lançamento financeiro.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--studio-ink)]">
            Controle Financeiro — Empresa vs. Pessoal
          </h2>
          <p className="text-xs text-[var(--studio-muted)] mt-1">
            Separe claramente o caixa de <strong>{config.studioName}</strong> das suas contas e retiradas pessoais.
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportFinancialCSV(visibleEntries, config.studioName)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border border-[var(--studio-border)] bg-[var(--studio-bg)] hover:border-[var(--studio-primary)] whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Exportar CSV</span>
        </button>
      </div>

      {/* KPI Strip separating Studio vs Personal */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]">
          <p className="text-xs text-[var(--studio-muted)]">Saldo do Estúdio (Empresa)</p>
          <p
            className={`font-mono-nums text-2xl font-semibold mt-1 ${
              metrics.businessNet >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatBRL(metrics.businessNet)}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]">
          <p className="text-xs text-[var(--studio-muted)]">Entradas do Estúdio</p>
          <p className="font-mono-nums text-2xl font-semibold text-emerald-700 mt-1">
            {formatBRL(metrics.businessIncome)}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]">
          <p className="text-xs text-[var(--studio-muted)]">Saídas do Estúdio</p>
          <p className="font-mono-nums text-2xl font-semibold text-amber-700 mt-1">
            {formatBRL(metrics.businessExpense)}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)]">
          <p className="text-xs text-[var(--studio-muted)]">Gastos Pessoais (Separados)</p>
          <p className="font-mono-nums text-2xl font-semibold text-[var(--studio-primary)] mt-1">
            {formatBRL(metrics.personalExpense)}
          </p>
        </div>
      </div>

      {/* Add Financial Entry Form */}
      <form
        onSubmit={handleSubmit}
        className="p-6 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] space-y-4"
      >
        <h3 className="text-sm font-semibold text-[var(--studio-ink)]">Novo Lançamento</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-[var(--studio-muted)] mb-1">
              Carteira
            </label>
            <select
              value={scope}
              onChange={(e) => {
                const nextScope = e.target.value as FinancialScope;
                setScope(nextScope);
                if (nextScope === 'personal') {
                  setType('expense');
                  setCategory('Pessoal');
                } else {
                  setCategory(type === 'income' ? 'Atendimentos' : 'Materiais e Produtos');
                }
              }}
              className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)] font-medium"
            >
              <option value="business">Empresa ({config.studioName})</option>
              <option value="personal">Gasto / Conta Pessoal</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[var(--studio-muted)] mb-1">
              Tipo
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as FinancialType)}
              className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            >
              <option value="income">Entrada (+)</option>
              <option value="expense">Saída (-)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[var(--studio-muted)] mb-1">
              Categoria
            </label>
            <input
              type="text"
              required
              maxLength={60}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Ex.: Materiais, Aluguel, Mercado"
              className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-medium text-[var(--studio-muted)] mb-1">
              Descrição
            </label>
            <input
              type="text"
              required
              maxLength={160}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalhe da movimentação"
              className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[var(--studio-muted)] mb-1">
              Valor (R$)
            </label>
            <input
              type="number"
              required
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
              className="w-full px-3 py-2 rounded-lg text-sm font-mono-nums bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            >
              <option value="pix">Pix</option>
              <option value="cartao">Cartão</option>
              <option value="dinheiro">Dinheiro</option>
              <option value="transferencia">Transferência</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{saving ? 'Registrando...' : 'Lançar Movimentação'}</span>
          </button>
        </div>
      </form>

      {/* Filter Bar + Table */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--studio-surface)] border border-[var(--studio-border)]">
          {[
            { id: 'all', label: 'Tudo' },
            { id: 'business', label: `Empresa (${config.studioName})` },
            { id: 'personal', label: 'Gastos Pessoais' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScopeFilter(tab.id as 'all' | FinancialScope)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                scopeFilter === tab.id
                  ? 'bg-[var(--studio-primary)] text-white'
                  : 'text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg text-xs bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
          {monthFilter && (
            <button
              type="button"
              onClick={() => setMonthFilter('')}
              className="text-xs text-[var(--studio-primary)] hover:underline"
            >
              Ver todos os meses
            </button>
          )}
        </div>
      </div>

      {visibleEntries.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] text-center">
          <p className="text-sm text-[var(--studio-muted)]">
            Nenhum lançamento registrado neste filtro ainda.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--studio-border)] text-xs text-[var(--studio-muted)] bg-[var(--studio-surface)]">
                <th className="py-3 px-4 font-medium">Data</th>
                <th className="py-3 px-4 font-medium">Carteira</th>
                <th className="py-3 px-4 font-medium">Categoria</th>
                <th className="py-3 px-4 font-medium">Descrição</th>
                <th className="py-3 px-4 font-medium text-right">Valor</th>
                <th className="py-3 px-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--studio-border)]">
              {visibleEntries.map((entry) => (
                <tr key={entry.id} className="hover:bg-[var(--studio-surface)]/50">
                  <td className="py-3 px-4 font-mono-nums text-xs text-[var(--studio-muted)] whitespace-nowrap">
                    {formatDateBR(entry.date)}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium">
                    {entry.scope === 'business' ? 'Estúdio (Empresa)' : 'Pessoal'}
                  </td>
                  <td className="py-3 px-4 text-xs text-[var(--studio-muted)]">{entry.category}</td>
                  <td className="py-3 px-4 text-sm text-[var(--studio-ink)]">{entry.description}</td>
                  <td
                    className={`py-3 px-4 text-right font-mono-nums font-semibold whitespace-nowrap ${
                      entry.type === 'income' ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {entry.type === 'income' ? '+' : '-'} {formatBRL(entry.amount)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteFinancialEntry(entry.id);
                        await onRefresh();
                        onNotify('Lançamento removido.');
                      }}
                      aria-label="Excluir lançamento"
                      className="p-1.5 text-[var(--studio-muted)] hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
