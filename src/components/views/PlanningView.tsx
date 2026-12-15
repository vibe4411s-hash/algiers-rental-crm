import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Wrench } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { Rental } from '../../types';
import { formatDateFR, todayISO } from '../../utils/formatters';

interface PlanningViewProps {
  onCellClickNewRental: (vehicleId: string, startDate: string) => void;
  onSelectRental: (rental: Rental) => void;
}

const MONTH_NAMES_FR = [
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

export const PlanningView: React.FC<PlanningViewProps> = ({
  onCellClickNewRental,
  onSelectRental,
}) => {
  const { state } = useAppStore();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth()); // 0-indexed

  const today = todayISO();

  const daysInMonth = useMemo(
    () => new Date(year, month + 1, 0).getDate(),
    [year, month]
  );

  const dayColumns = useMemo(() => {
    return Array.from({ length: daysInMonth }, (_, i) => {
      const dayNum = i + 1;
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(
        2,
        '0'
      )}`;
      const dateObj = new Date(year, month, dayNum);
      const weekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'narrow' }).format(
        dateObj
      );
      return { dayNum, iso, weekday, isToday: iso === today };
    });
  }, [year, month, daysInMonth, today]);

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const t = new Date();
    setYear(t.getFullYear());
    setMonth(t.getMonth());
  };

  const monthStartISO = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const monthEndISO = `${year}-${String(month + 1).padStart(2, '0')}-${String(
    daysInMonth
  ).padStart(2, '0')}`;

  return (
    <div className="space-y-4">
      {/* Toolbar & Legend */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prevMonth}
            className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            title="Mois précédent"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="min-w-[160px] text-center font-bold text-slate-900 dark:text-white">
            {MONTH_NAMES_FR[month]} {year}
          </div>
          <button
            type="button"
            onClick={nextMonth}
            className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            title="Mois suivant"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goToday}
            className="ml-2 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            Aujourd&apos;hui
          </button>
        </div>

        {/* Color Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-indigo-500" /> En cours
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-sky-500" /> Réservé
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-rose-500" /> En retard
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-amber-500" /> Maintenance
          </span>
          <span className="text-slate-400 hidden md:inline">
            • Cliquez sur une case vide pour créer une location
          </span>
        </div>
      </div>

      {/* Horizontal Gantt Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[980px]">
            {/* Header Row */}
            <div
              className="grid border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60"
              style={{
                gridTemplateColumns: `220px repeat(${daysInMonth}, minmax(26px, 1fr))`,
              }}
            >
              <div className="sticky left-0 z-20 bg-slate-50 dark:bg-slate-900 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-800 flex items-center">
                Véhicule
              </div>
              {dayColumns.map((d) => (
                <div
                  key={d.iso}
                  className={`py-2 text-center border-r border-slate-100 dark:border-slate-800 last:border-r-0 ${
                    d.isToday
                      ? 'bg-indigo-100/80 dark:bg-indigo-500/25 text-indigo-900 dark:text-indigo-200 font-bold'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <div className="text-[10px] uppercase opacity-70">{d.weekday}</div>
                  <div className="text-xs">{d.dayNum}</div>
                </div>
              ))}
            </div>

            {/* Vehicle Rows */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.vehicles.map((vehicle) => {
                // Rentals overlapping this month (exclude completed? Wait: showing Terminée in subtle slate or active/reserved/late + maintenance)
                const vehicleRentals = state.rentals.filter(
                  (r) =>
                    r.vehicleId === vehicle.id &&
                    r.startDate <= monthEndISO &&
                    r.endDate >= monthStartISO &&
                    r.status !== 'Terminée'
                );

                return (
                  <div
                    key={vehicle.id}
                    className="relative grid h-14 items-center"
                    style={{
                      gridTemplateColumns: `220px repeat(${daysInMonth}, minmax(26px, 1fr))`,
                    }}
                  >
                    {/* Sticky Vehicle Info Cell */}
                    <div className="sticky left-0 z-10 h-full bg-white dark:bg-slate-900 px-4 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-center">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {vehicle.brand} {vehicle.model}
                        </span>
                        {vehicle.status === 'Maintenance' && (
                          <Wrench className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {vehicle.plate}
                      </span>
                    </div>

                    {/* Background clickable day cells */}
                    {dayColumns.map((d) => {
                      const isMaintToday =
                        vehicle.status === 'Maintenance' && d.isToday;
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          onClick={() => {
                            if (vehicle.status === 'Maintenance') return;
                            onCellClickNewRental(vehicle.id, d.iso);
                          }}
                          title={
                            vehicle.status === 'Maintenance'
                              ? `${vehicle.brand} ${vehicle.model} en maintenance`
                              : `Nouvelle location ${vehicle.brand} ${vehicle.model} le ${formatDateFR(
                                  d.iso
                                )}`
                          }
                          className={`h-full border-r border-slate-100 dark:border-slate-800 last:border-r-0 transition-colors ${
                            d.isToday ? 'bg-indigo-50/50 dark:bg-indigo-950/30' : ''
                          } ${
                            isMaintToday
                              ? 'bg-amber-100/70 dark:bg-amber-500/20'
                              : vehicle.status === 'Maintenance'
                              ? 'bg-amber-50/30 dark:bg-amber-950/15 cursor-not-allowed'
                              : 'hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer'
                          }`}
                        />
                      );
                    })}

                    {/* Maintenance full-bar overlay if vehicle is currently in Maintenance and it's current month */}
                    {vehicle.status === 'Maintenance' &&
                      today >= monthStartISO &&
                      today <= monthEndISO && (
                        <div
                          className="pointer-events-none absolute top-2.5 bottom-2.5 z-10 rounded-lg bg-amber-500 text-white text-[11px] font-bold px-2.5 flex items-center gap-1.5 shadow-xs"
                          style={{
                            left: `calc(220px + ((100% - 220px) * ${
                              (Number(today.slice(8, 10)) - 1) / daysInMonth
                            }))`,
                            width: `calc((100% - 220px) * ${Math.min(3, daysInMonth - Number(today.slice(8, 10)) + 1) / daysInMonth})`,
                          }}
                        >
                          <Wrench className="h-3 w-3 shrink-0" />
                          <span className="truncate">Maintenance</span>
                        </div>
                      )}

                    {/* Booking Bars Overlay */}
                    {vehicleRentals.map((rental) => {
                      const clampedStart =
                        rental.startDate < monthStartISO
                          ? monthStartISO
                          : rental.startDate;
                      const clampedEnd =
                        rental.endDate > monthEndISO ? monthEndISO : rental.endDate;

                      const startIdx = Number(clampedStart.slice(8, 10)) - 1; // 0-based
                      const endIdx = Number(clampedEnd.slice(8, 10)) - 1;
                      const spanDays = Math.max(1, endIdx - startIdx + 1);

                      const client = state.clients.find((c) => c.id === rental.clientId);

                      const barColors: Record<string, string> = {
                        'En cours': 'bg-indigo-600 hover:bg-indigo-700 text-white',
                        Réservée: 'bg-sky-500 hover:bg-sky-600 text-white',
                        'En retard': 'bg-rose-500 hover:bg-rose-600 text-white',
                      };

                      return (
                        <button
                          key={rental.id}
                          type="button"
                          onClick={() => onSelectRental(rental)}
                          title={`${rental.contractNumber} • ${client?.fullName} (${formatDateFR(
                            rental.startDate
                          )} → ${formatDateFR(rental.endDate)})`}
                          className={`absolute top-2.5 bottom-2.5 z-10 rounded-lg px-2.5 text-[11px] font-semibold flex items-center gap-1.5 shadow-sm transition-colors truncate cursor-pointer ${
                            barColors[rental.status] || 'bg-slate-600 text-white'
                          }`}
                          style={{
                            left: `calc(220px + ((100% - 220px) * ${
                              startIdx / daysInMonth
                            }) + 2px)`,
                            width: `calc((100% - 220px) * ${
                              spanDays / daysInMonth
                            } - 4px)`,
                          }}
                        >
                          <span className="truncate">
                            {client?.fullName || rental.contractNumber}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
