import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Play,
  Plus,
  Printer,
  Search,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { CautionStatus, Rental, RentalStatus } from '../../types';
import { formatDA, formatDateFR } from '../../utils/formatters';

interface RentalsViewProps {
  onOpenNewRental: () => void;
  onOpenReturnModal: (rental: Rental) => void;
  onOpenPrintModal: (rental: Rental) => void;
}

type FilterTab = 'Toutes' | 'En cours' | 'Réservées' | 'En retard' | 'Terminées';

export const RentalsView: React.FC<RentalsViewProps> = ({
  onOpenNewRental,
  onOpenReturnModal,
  onOpenPrintModal,
}) => {
  const { state, startReservedRental } = useAppStore();
  const [activeTab, setActiveTab] = useState<FilterTab>('Toutes');
  const [search, setSearch] = useState('');

  const counts = useMemo(() => {
    return {
      Toutes: state.rentals.length,
      'En cours': state.rentals.filter((r) => r.status === 'En cours').length,
      Réservées: state.rentals.filter((r) => r.status === 'Réservée').length,
      'En retard': state.rentals.filter((r) => r.status === 'En retard').length,
      Terminées: state.rentals.filter((r) => r.status === 'Terminée').length,
    };
  }, [state.rentals]);

  const filteredRentals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.rentals.filter((r) => {
      if (activeTab === 'En cours' && r.status !== 'En cours') return false;
      if (activeTab === 'Réservées' && r.status !== 'Réservée') return false;
      if (activeTab === 'En retard' && r.status !== 'En retard') return false;
      if (activeTab === 'Terminées' && r.status !== 'Terminée') return false;

      if (!q) return true;
      const client = state.clients.find((c) => c.id === r.clientId);
      const vehicle = state.vehicles.find((v) => v.id === r.vehicleId);
      return (
        r.contractNumber.toLowerCase().includes(q) ||
        (client?.fullName.toLowerCase().includes(q) ?? false) ||
        (vehicle?.brand.toLowerCase().includes(q) ?? false) ||
        (vehicle?.model.toLowerCase().includes(q) ?? false) ||
        (vehicle?.plate.toLowerCase().includes(q) ?? false)
      );
    });
  }, [state.rentals, state.clients, state.vehicles, activeTab, search]);

  const statusBadge = (status: RentalStatus) => {
    const map: Record<RentalStatus, string> = {
      'En cours':
        'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30',
      Réservée:
        'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-500/30',
      'En retard':
        'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
      Terminée:
        'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    };
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${map[status]}`}
      >
        {status}
      </span>
    );
  };

  const cautionBadge = (cautionStatus: CautionStatus) => {
    const map: Record<CautionStatus, string> = {
      Détenue: 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300',
      Restituée: 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300',
      Retenue: 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300',
    };
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${map[cautionStatus]}`}
      >
        {cautionStatus}
      </span>
    );
  };

  const tabs: Array<{ id: FilterTab; label: string }> = [
    { id: 'Toutes', label: 'Toutes' },
    { id: 'En cours', label: 'En cours' },
    { id: 'Réservées', label: 'Réservations' },
    { id: 'En retard', label: 'En retard' },
    { id: 'Terminées', label: 'Terminées' },
  ];

  return (
    <div className="space-y-4">
      {/* Filter Tabs & Search */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-2 ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="N° contrat, client, matricule..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={onOpenNewRental}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Créer Location
          </button>
        </div>
      </div>

      {/* Rentals Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4">Contrat</th>
                <th className="py-3.5 px-4">Client</th>
                <th className="py-3.5 px-4">Véhicule & Matricule</th>
                <th className="py-3.5 px-4">Période</th>
                <th className="py-3.5 px-4 text-right">Total</th>
                <th className="py-3.5 px-4 text-right">Payé</th>
                <th className="py-3.5 px-4 text-right">Reste</th>
                <th className="py-3.5 px-4">Caution</th>
                <th className="py-3.5 px-4">Statut</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredRentals.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    Aucun contrat trouvé pour ce filtre.
                  </td>
                </tr>
              ) : (
                filteredRentals.map((r) => {
                  const client = state.clients.find((c) => c.id === r.clientId);
                  const vehicle = state.vehicles.find((v) => v.id === r.vehicleId);
                  const remaining = Math.max(0, r.totalAmount - r.advancePaid);

                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-xs text-slate-900 dark:text-white whitespace-nowrap">
                        {r.contractNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {client?.fullName || '—'}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">{client?.phone}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {vehicle ? `${vehicle.brand} ${vehicle.model}` : '—'}
                        </div>
                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {vehicle?.plate}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        <div>Du {formatDateFR(r.startDate)}</div>
                        <div>Au {formatDateFR(r.endDate)}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatDA(r.totalAmount)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {formatDA(r.advancePaid)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                        {formatDA(remaining)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-0.5">
                          {formatDA(r.cautionAmount)}
                        </div>
                        {cautionBadge(r.cautionStatus)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {statusBadge(r.status)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {r.status === 'Réservée' && (
                            <button
                              type="button"
                              onClick={() => startReservedRental(r.id)}
                              title="Démarrer la location (Remise des clés)"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              <Play className="h-3.5 w-3.5" />
                              Départ
                            </button>
                          )}

                          {(r.status === 'En cours' || r.status === 'En retard') && (
                            <button
                              type="button"
                              onClick={() => onOpenReturnModal(r)}
                              title="Enregistrer le retour du véhicule"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Retour
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onOpenPrintModal(r)}
                            title="Imprimer le Contrat Officiel"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Contrat
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
