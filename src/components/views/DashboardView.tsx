import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck2,
  Car,
  CheckCircle2,
  Clock,
  FileWarning,
  KeyRound,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { NavSection, Rental } from '../../types';
import { formatDA, formatDateFR, formatKm, todayISO } from '../../utils/formatters';

interface DashboardViewProps {
  onNavigate: (section: NavSection) => void;
  onOpenReturnModal: (rental: Rental) => void;
  onOpenPrintModal: (rental: Rental) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenReturnModal,
  onOpenPrintModal,
}) => {
  const { state, alerts } = useAppStore();

  const stats = useMemo(() => {
    const availableCount = state.vehicles.filter(
      (v) => v.status === 'Disponible'
    ).length;
    const rentedCount = state.rentals.filter(
      (r) => r.status === 'En cours' || r.status === 'En retard'
    ).length;
    const maintenanceCount = state.vehicles.filter(
      (v) => v.status === 'Maintenance'
    ).length;
    const returnsTodayCount = alerts.returnsDueToday.length;

    const currentMonthPrefix = todayISO().slice(0, 7);
    const monthlyRevenue = state.transactions
      .filter((t) => t.type === 'Revenu' && t.date.startsWith(currentMonthPrefix))
      .reduce((sum, t) => sum + t.amount, 0);

    const utilPct = Math.round(
      (state.vehicles.filter((v) => v.status === 'Louée').length /
        Math.max(1, state.vehicles.length)) *
        100
    );

    return {
      availableCount,
      rentedCount,
      maintenanceCount,
      returnsTodayCount,
      monthlyRevenue,
      utilPct,
    };
  }, [
    state.vehicles,
    state.rentals,
    state.transactions,
    alerts.returnsDueToday.length,
  ]);

  const kpiCards = [
    {
      label: 'Véhicules Disponibles',
      value: `${stats.availableCount} / ${state.vehicles.length}`,
      hint: `${stats.utilPct}% de la flotte en circulation`,
      icon: <Car className="h-5 w-5 text-white" />,
      iconGradient: 'from-indigo-500 to-violet-500 shadow-indigo-500/30',
      borderHover: 'hover:border-indigo-300 dark:hover:border-indigo-700',
      action: () => onNavigate('fleet'),
    },
    {
      label: 'En Location',
      value: String(stats.rentedCount),
      hint:
        alerts.overdueRentals.length > 0
          ? `Dont ${alerts.overdueRentals.length} en retard`
          : 'Contrats actifs sur route',
      icon: <KeyRound className="h-5 w-5 text-white" />,
      iconGradient: 'from-sky-500 to-blue-600 shadow-sky-500/30',
      borderHover: 'hover:border-sky-300 dark:hover:border-sky-700',
      action: () => onNavigate('rentals'),
    },
    {
      label: 'Retours du Jour',
      value: String(stats.returnsTodayCount),
      hint: 'Prévus aujourd’hui',
      icon: <CalendarCheck2 className="h-5 w-5 text-white" />,
      iconGradient: 'from-amber-500 to-orange-500 shadow-amber-500/30',
      borderHover: 'hover:border-amber-300 dark:hover:border-amber-700',
      action: () => onNavigate('rentals'),
    },
    {
      label: 'Recette du Mois (DA)',
      value: formatDA(stats.monthlyRevenue),
      hint: 'Voir le détail mensuel →',
      icon: <TrendingUp className="h-5 w-5 text-white" />,
      iconGradient: 'from-violet-600 to-fuchsia-500 shadow-violet-500/30',
      borderHover: 'hover:border-violet-300 dark:hover:border-violet-700',
      action: () => onNavigate('finance'),
    },
  ];

  const todayReturns = alerts.returnsDueToday;

  return (
    <div className="space-y-6">
      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={card.action}
            className={`text-left bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group ${card.borderHover}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {card.label}
                </p>
                <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {card.value}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.hint}
                </p>
              </div>
              <div
                className={`h-11 w-11 rounded-xl bg-gradient-to-br shadow-lg flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${card.iconGradient}`}
              >
                {card.icon}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* 2 Summary Operational Widgets */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Retours prévus aujourd'hui */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Retours prévus aujourd&apos;hui
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Clôturez les contrats en un clic dès restitution des clés
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rentals')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
            >
              Tout voir <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="p-4 flex-1 space-y-3">
            {todayReturns.length === 0 && alerts.overdueRentals.length === 0 ? (
              <div className="py-10 text-center text-slate-400 dark:text-slate-500 text-sm">
                <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-indigo-500/70" />
                Aucun retour prévu aujourd&apos;hui.
              </div>
            ) : (
              <>
                {todayReturns.map((rental) => {
                  const vehicle = state.vehicles.find(
                    (v) => v.id === rental.vehicleId
                  );
                  const client = state.clients.find(
                    (c) => c.id === rental.clientId
                  );
                  const remaining = Math.max(
                    0,
                    rental.totalAmount - rental.advancePaid
                  );

                  return (
                    <div
                      key={rental.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-slate-900 dark:bg-indigo-600 text-white font-mono">
                            {rental.contractNumber}
                          </span>
                          <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {vehicle?.brand} {vehicle?.model}
                          </span>
                          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            ({vehicle?.plate})
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                          Client : <strong>{client?.fullName}</strong> • Reste à payer :{' '}
                          <strong className="text-amber-600 dark:text-amber-400">
                            {formatDA(remaining)}
                          </strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenPrintModal(rental)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          Contrat
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenReturnModal(rental)}
                          className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shadow-xs cursor-pointer"
                        >
                          Clôturer / Retour
                        </button>
                      </div>
                    </div>
                  );
                })}

                {alerts.overdueRentals.map((rental) => {
                  const vehicle = state.vehicles.find(
                    (v) => v.id === rental.vehicleId
                  );
                  const client = state.clients.find(
                    (c) => c.id === rental.clientId
                  );
                  return (
                    <div
                      key={rental.id}
                      className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-600 text-white">
                            EN RETARD
                          </span>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {vehicle?.brand} {vehicle?.model} ({vehicle?.plate})
                          </span>
                        </div>
                        <p className="text-xs text-rose-800 dark:text-rose-300 mt-1">
                          Client : <strong>{client?.fullName}</strong> • Prévu le{' '}
                          <strong>{formatDateFR(rental.endDate)}</strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenReturnModal(rental)}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs shrink-0 cursor-pointer"
                      >
                        Clôturer / Retour
                      </button>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </section>

        {/* Alertes Urgentes */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 flex items-center justify-center">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Alertes Urgentes
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Assurances, contrôles techniques, vignettes et vidanges
                </p>
              </div>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300">
              {alerts.totalUrgentCount} alerte(s)
            </span>
          </div>

          <div className="p-4 flex-1 space-y-2.5 max-h-[380px] overflow-y-auto">
            {alerts.totalUrgentCount === 0 ? (
              <div className="py-10 text-center text-slate-400 dark:text-slate-500 text-sm">
                <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-indigo-500/70" />
                Tout le parc est conforme et à jour !
              </div>
            ) : (
              <>
                {alerts.overdueRentals.map((r) => {
                  const v = state.vehicles.find((veh) => veh.id === r.vehicleId);
                  return (
                    <button
                      key={`al-ret-${r.id}`}
                      type="button"
                      onClick={() => onNavigate('rentals')}
                      className="w-full text-left rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/30 hover:bg-rose-50 dark:hover:bg-rose-950/50 px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Clock className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-rose-900 dark:text-rose-200 truncate">
                            Retard contrat {r.contractNumber} — {v?.brand} {v?.model}
                          </p>
                          <p className="text-[11px] text-rose-700 dark:text-rose-300">
                            Date de retour dépassée ({formatDateFR(r.endDate)})
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-rose-400 shrink-0" />
                    </button>
                  );
                })}

                {alerts.docAlerts.map((doc, idx) => (
                  <button
                    key={`al-doc-${doc.vehicleId}-${doc.docName}-${idx}`}
                    type="button"
                    onClick={() => onNavigate('fleet')}
                    className={`w-full text-left rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      doc.health === 'expired'
                        ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/30 hover:bg-rose-50 dark:hover:bg-rose-950/50'
                        : 'border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/30 hover:bg-amber-50 dark:hover:bg-amber-950/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileWarning
                        className={`h-4 w-4 shrink-0 ${
                          doc.health === 'expired'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {doc.docName} — {doc.vehicleLabel} ({doc.plate})
                        </p>
                        <p
                          className={`text-[11px] font-medium ${
                            doc.health === 'expired'
                              ? 'text-rose-700 dark:text-rose-300'
                              : 'text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {doc.health === 'expired'
                            ? `Expirée depuis ${Math.abs(
                                doc.daysLeft
                              )} jour(s) (${formatDateFR(doc.expiryDate)})`
                            : `Expire dans ${doc.daysLeft} jour(s) (${formatDateFR(
                                doc.expiryDate
                              )})`}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
                  </button>
                ))}

                {alerts.oilAlerts.map((oil) => (
                  <button
                    key={`al-oil-${oil.vehicleId}`}
                    type="button"
                    onClick={() => onNavigate('maintenance')}
                    className={`w-full text-left rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      oil.status === 'due'
                        ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/30 hover:bg-rose-50 dark:hover:bg-rose-950/50'
                        : 'border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/30 hover:bg-amber-50 dark:hover:bg-amber-950/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Wrench
                        className={`h-4 w-4 shrink-0 ${
                          oil.status === 'due'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          Vidange — {oil.vehicleLabel} ({oil.plate})
                        </p>
                        <p
                          className={`text-[11px] font-medium ${
                            oil.status === 'due'
                              ? 'text-rose-700 dark:text-rose-300'
                              : 'text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {oil.status === 'due'
                            ? `Dépassée de ${formatKm(
                                Math.abs(oil.kmRemaining)
                              )} (Actuel: ${formatKm(oil.currentMileage)})`
                            : `Dans ${formatKm(oil.kmRemaining)} (Seuil: ${formatKm(
                                oil.nextOilChangeKm
                              )})`}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
