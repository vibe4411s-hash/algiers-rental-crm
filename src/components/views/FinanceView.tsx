import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Calendar,
  FileText,
  Landmark,
  Plus,
  Printer,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { ExpenseCategory, Rental } from '../../types';
import { formatDA, formatDateFR, todayISO } from '../../utils/formatters';

interface FinanceViewProps {
  onOpenPrintModal?: (rental: Rental) => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Lavage',
  'Carburant',
  'Réparation',
  'Assurance',
  'Loyer',
  'Autre',
];

const MONTH_SHORT_FR = [
  'Jan',
  'Fév',
  'Mar',
  'Avr',
  'Mai',
  'Juin',
  'Juil',
  'Août',
  'Sept',
  'Oct',
  'Nov',
  'Déc',
];

const MONTH_FULL_FR = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

function formatMonthLabel(ym: string): string {
  if (ym === 'ALL') return 'Tous les mois';
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return `${MONTH_FULL_FR[m - 1]} ${y}`;
}

export const FinanceView: React.FC<FinanceViewProps> = ({ onOpenPrintModal }) => {
  const { state, addExpense } = useAppStore();
  const currentMonth = todayISO().slice(0, 7);

  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [filterType, setFilterType] = useState<'Tous' | 'Revenu' | 'Dépense'>('Tous');
  const [modalOpen, setModalOpen] = useState(false);

  const [date, setDate] = useState(todayISO());
  const [category, setCategory] = useState<ExpenseCategory>('Lavage');
  const [amount, setAmount] = useState(1500);
  const [description, setDescription] = useState('');

  // Collect all unique YYYY-MM months across transactions + rentals + last 6 months
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    const [cy, cm] = currentMonth.split('-').map(Number);
    for (let i = 0; i < 6; i++) {
      const d = new Date(cy, cm - 1 - i, 1);
      set.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    state.transactions.forEach((t) => set.add(t.date.slice(0, 7)));
    state.rentals.forEach((r) => set.add(r.startDate.slice(0, 7)));
    return Array.from(set).sort((a, b) => (a < b ? 1 : -1));
  }, [state.transactions, state.rentals, currentMonth]);

  // Last 6 months bar chart data
  const monthlyChartSeries = useMemo(() => {
    const [cy, cm] = currentMonth.split('-').map(Number);
    const items = [];
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(cy, cm - 1 - offset, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      const revenue = state.transactions
        .filter((t) => t.type === 'Revenu' && t.date.startsWith(key))
        .reduce((s, t) => s + t.amount, 0);
      const expenses = state.transactions
        .filter((t) => t.type === 'Dépense' && t.date.startsWith(key))
        .reduce((s, t) => s + t.amount, 0);
      items.push({
        key,
        shortLabel: MONTH_SHORT_FR[m],
        fullLabel: `${MONTH_FULL_FR[m]} ${y}`,
        revenue,
        expenses,
        net: revenue - expenses,
      });
    }
    return items;
  }, [state.transactions, currentMonth]);

  const maxChartVal = useMemo(
    () =>
      Math.max(
        10000,
        ...monthlyChartSeries.map((m) => Math.max(m.revenue, m.expenses))
      ),
    [monthlyChartSeries]
  );

  // Rentals that occurred in the selected month
  const monthRentals = useMemo(() => {
    return state.rentals
      .filter((r) => {
        if (selectedMonth === 'ALL') return true;
        const monthStart = `${selectedMonth}-01`;
        const monthEnd = `${selectedMonth}-31`;
        return r.startDate <= monthEnd && r.endDate >= monthStart;
      })
      .sort((a, b) => (a.startDate < b.startDate ? 1 : -1));
  }, [state.rentals, selectedMonth]);

  // Transactions in the selected month
  const monthTransactions = useMemo(() => {
    return state.transactions
      .filter((t) =>
        selectedMonth === 'ALL' ? true : t.date.startsWith(selectedMonth)
      )
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [state.transactions, selectedMonth]);

  const summary = useMemo(() => {
    const totalIncome = monthTransactions
      .filter((t) => t.type === 'Revenu')
      .reduce((s, t) => s + t.amount, 0);

    const totalExpenses = monthTransactions
      .filter((t) => t.type === 'Dépense')
      .reduce((s, t) => s + t.amount, 0);

    const netBalance = totalIncome - totalExpenses;

    const totalCautionsHeld = state.rentals
      .filter((r) => r.cautionStatus === 'Détenue')
      .reduce((s, r) => s + r.cautionAmount, 0);

    const contractedVolume = monthRentals.reduce((s, r) => s + r.totalAmount, 0);

    return {
      totalIncome,
      totalExpenses,
      netBalance,
      totalCautionsHeld,
      contractedVolume,
    };
  }, [monthTransactions, monthRentals, state.rentals]);

  const filteredTransactions = useMemo(() => {
    return monthTransactions.filter((t) =>
      filterType === 'Tous' ? true : t.type === filterType
    );
  }, [monthTransactions, filterType]);

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || amount <= 0) return;
    addExpense({
      date,
      category,
      amount: Number(amount),
      description: description.trim(),
    });
    setModalOpen(false);
    setDescription('');
    setAmount(1500);
  };

  return (
    <div className="space-y-6">
      {/* Month Selector & Compact Revenue Bar Chart */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/25">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Revenus Mensuels &amp; Activité par Mois
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sélectionnez un mois pour afficher les recettes, dépenses et toutes les locations associées
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
              <Calendar className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
              >
                <option value="ALL" className="dark:bg-slate-900">
                  Tous les mois
                </option>
                {availableMonths.map((ym) => (
                  <option key={ym} value={ym} className="dark:bg-slate-900">
                    {formatMonthLabel(ym)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setDate(todayISO());
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Ajouter une Dépense
            </button>
          </div>
        </div>

        {/* Clickable 6-month Bar Chart */}
        <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-40 pt-3 px-1 border-t border-slate-100 dark:border-slate-800">
          {monthlyChartSeries.map((m, i) => {
            const revPct = Math.max(5, Math.round((m.revenue / maxChartVal) * 100));
            const expPct =
              m.expenses > 0
                ? Math.max(5, Math.round((m.expenses / maxChartVal) * 100))
                : 0;
            const isSelected = selectedMonth === m.key;

            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setSelectedMonth(m.key)}
                className={`group flex flex-col items-center h-full justify-end rounded-xl p-1.5 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 ring-2 ring-indigo-500/40'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1 truncate max-w-full">
                  {m.revenue > 0 ? `${Math.round(m.revenue / 1000)}k` : '0'}
                </span>
                <div className="flex items-end justify-center gap-1 w-full h-24">
                  <div
                    style={{ height: `${revPct}%`, animationDelay: `${i * 50}ms` }}
                    className="animate-bar-grow w-3.5 sm:w-5 rounded-t-md bg-gradient-to-t from-indigo-600 to-violet-400"
                  />
                  {expPct > 0 && (
                    <div
                      style={{ height: `${expPct}%`, animationDelay: `${i * 50 + 30}ms` }}
                      className="animate-bar-grow w-2.5 sm:w-3.5 rounded-t-md bg-gradient-to-t from-rose-500 to-amber-400 opacity-85"
                    />
                  )}
                </div>
                <span
                  className={`mt-1.5 text-xs font-bold ${
                    isSelected
                      ? 'text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {m.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Monthly Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Encaissé ({formatMonthLabel(selectedMonth)})
            </span>
            <div className="h-9 w-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/20 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
            {formatDA(summary.totalIncome)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Volume contrats : {formatDA(summary.contractedVolume)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Dépenses
            </span>
            <div className="h-9 w-9 rounded-xl bg-rose-50 dark:bg-rose-500/20 border border-rose-200 dark:border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400">
              <TrendingDown className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-rose-600 dark:text-rose-400">
            {formatDA(summary.totalExpenses)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Entretiens, loyers, lavage, carburant
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Solde Net
            </span>
            <div className="h-9 w-9 rounded-xl bg-sky-50 dark:bg-sky-500/20 border border-sky-200 dark:border-sky-500/30 flex items-center justify-center text-sky-600 dark:text-sky-400">
              <Landmark className="h-4 w-4" />
            </div>
          </div>
          <p
            className={`mt-2 text-2xl font-extrabold ${
              summary.netBalance >= 0
                ? 'text-slate-900 dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatDA(summary.netBalance)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {monthRentals.length} location(s) sur la période
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Cautions en Garde
            </span>
            <div className="h-9 w-9 rounded-xl bg-amber-50 dark:bg-amber-500/20 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-amber-600 dark:text-amber-400">
            {formatDA(summary.totalCautionsHeld)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Dépôts de garantie actifs à restituer
          </p>
        </div>
      </div>

      {/* Rentals that happened in the selected month */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Locations du mois : {formatMonthLabel(selectedMonth)}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tous les contrats ayant eu lieu durant cette période
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
            {monthRentals.length} contrat(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Contrat</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Véhicule</th>
                <th className="py-3 px-4">Période</th>
                <th className="py-3 px-4 text-right">Total Contrat</th>
                <th className="py-3 px-4 text-right">Encaissé</th>
                <th className="py-3 px-4 text-right">Reste</th>
                <th className="py-3 px-4">Statut</th>
                {onOpenPrintModal && <th className="py-3 px-4 text-right">Contrat</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {monthRentals.length === 0 ? (
                <tr>
                  <td
                    colSpan={onOpenPrintModal ? 9 : 8}
                    className="py-10 text-center text-slate-400 dark:text-slate-500"
                  >
                    Aucune location enregistrée pour ce mois.
                  </td>
                </tr>
              ) : (
                monthRentals.map((r) => {
                  const client = state.clients.find((c) => c.id === r.clientId);
                  const vehicle = state.vehicles.find((v) => v.id === r.vehicleId);
                  const remaining = Math.max(0, r.totalAmount - r.advancePaid);

                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-xs text-slate-900 dark:text-white whitespace-nowrap">
                        {r.contractNumber}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {client?.fullName || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {vehicle ? `${vehicle.brand} ${vehicle.model}` : '—'}
                        </div>
                        <div className="font-mono text-slate-400">{vehicle?.plate}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatDateFR(r.startDate)} → {formatDateFR(r.endDate)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatDA(r.totalAmount)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {formatDA(r.advancePaid)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                        {formatDA(remaining)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                          {r.status}
                        </span>
                      </td>
                      {onOpenPrintModal && (
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onOpenPrintModal(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            <Printer className="h-3 w-3" />
                            Voir
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ledger Filter + Transactions */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Journal des Encaissements &amp; Dépenses ({formatMonthLabel(selectedMonth)})
            </h3>
          </div>

          <div className="flex items-center gap-1.5">
            {(['Tous', 'Revenu', 'Dépense'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  filterType === t
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {t === 'Tous' ? 'Toutes' : t === 'Revenu' ? 'Revenus' : 'Dépenses'}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Catégorie</th>
                <th className="py-3.5 px-4">Libellé / Détail</th>
                <th className="py-3.5 px-4 text-right">Montant (DA)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-slate-400 dark:text-slate-500"
                  >
                    Aucune opération de caisse pour cette période.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((trx) => {
                  const isIncome = trx.type === 'Revenu';
                  return (
                    <tr
                      key={trx.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4 text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatDateFR(trx.date)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isIncome
                              ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300'
                              : 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300'
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft className="h-3 w-3" />
                          ) : (
                            <ArrowUpRight className="h-3 w-3" />
                          )}
                          {trx.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {trx.category}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                        {trx.description}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-extrabold whitespace-nowrap ${
                          isIncome
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isIncome ? '+' : '-'} {formatDA(trx.amount)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Expense Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4">
          <div className="animate-modal-pop bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-rose-400" />
                <h2 className="text-base font-bold">Ajouter une Dépense</h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Catégorie
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Montant (DA)
                </label>
                <input
                  type="number"
                  min={50}
                  step={50}
                  required
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Description / Motif
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Lavage complet Dacia Sandero + plein essence"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Enregistrer Dépense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
