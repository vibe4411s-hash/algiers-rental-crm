import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Plus,
  Wrench,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { MaintenanceType } from '../../types';
import { getOilChangeStatus } from '../../utils/alerts';
import { formatDA, formatDateFR, formatKm, todayISO } from '../../utils/formatters';

const MAINTENANCE_TYPES: MaintenanceType[] = [
  'Vidange',
  'Pneus',
  'Freins',
  'Chaîne de distribution',
  'Réparation',
];

export const MaintenanceView: React.FC = () => {
  const { state, addMaintenanceRecord } = useAppStore();
  const [modalOpen, setModalOpen] = useState(false);

  const [vehicleId, setVehicleId] = useState(state.vehicles[0]?.id || '');
  const [date, setDate] = useState(todayISO());
  const [type, setType] = useState<MaintenanceType>('Vidange');
  const [mileageAtService, setMileageAtService] = useState(0);
  const [cost, setCost] = useState(6500);
  const [garageName, setGarageName] = useState('');
  const [notes, setNotes] = useState('');
  const [putVehicleInMaintenance, setPutVehicleInMaintenance] = useState(false);
  const [logExpense, setLogExpense] = useState(true);

  const oilTrackers = useMemo(
    () =>
      state.vehicles
        .map((v) => ({ vehicle: v, oil: getOilChangeStatus(v) }))
        .sort((a, b) => a.oil.kmRemaining - b.oil.kmRemaining),
    [state.vehicles]
  );

  const openLogModal = (preVehicleId?: string, preType: MaintenanceType = 'Vidange') => {
    const v =
      state.vehicles.find((item) => item.id === preVehicleId) || state.vehicles[0];
    if (v) {
      setVehicleId(v.id);
      setMileageAtService(v.currentMileage);
    }
    setDate(todayISO());
    setType(preType);
    setCost(preType === 'Vidange' ? 6500 : 12000);
    setGarageName('');
    setNotes(
      preType === 'Vidange'
        ? 'Vidange moteur + remplacement filtre à huile et filtre à air.'
        : ''
    );
    setPutVehicleInMaintenance(false);
    setLogExpense(true);
    setModalOpen(true);
  };

  const handleVehicleChange = (newId: string) => {
    setVehicleId(newId);
    const v = state.vehicles.find((item) => item.id === newId);
    if (v) setMileageAtService(v.currentMileage);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleId) return;
    addMaintenanceRecord({
      vehicleId,
      date,
      type,
      mileageAtService: Number(mileageAtService),
      cost: Number(cost),
      notes: notes.trim() || `${type} effectuée.`,
      garageName: garageName.trim() || undefined,
      putVehicleInMaintenance,
      logExpense,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Suivi Automatique des Vidanges
          </h2>
          <p className="text-xs text-slate-500">
            Comparaison automatique du kilométrage actuel avec la prochaine échéance vidange
          </p>
        </div>
        <button
          type="button"
          onClick={() => openLogModal(undefined, 'Vidange')}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shadow-xs cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Enregistrer un Entretien / Vidange
        </button>
      </div>

      {/* Oil Change Progress Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {oilTrackers.map(({ vehicle, oil }) => {
          const barColor =
            oil.status === 'due'
              ? 'bg-rose-500'
              : oil.status === 'soon'
              ? 'bg-amber-500'
              : 'bg-indigo-500';

          const badgeCls =
            oil.status === 'due'
              ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
              : oil.status === 'soon'
              ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
              : 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30';

          return (
            <div
              key={vehicle.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {vehicle.brand} {vehicle.model}
                    </h3>
                    <p className="text-xs font-mono text-slate-500">{vehicle.plate}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${badgeCls}`}
                  >
                    {oil.status === 'due' ? (
                      <>
                        <AlertTriangle className="h-3 w-3" /> Vidange dépassée
                      </>
                    ) : oil.status === 'soon' ? (
                      <>
                        <Droplets className="h-3 w-3" /> Bientôt due
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> OK
                      </>
                    )}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="mt-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500">
                      Actuel : <strong className="text-slate-900">{formatKm(oil.currentMileage)}</strong>
                    </span>
                    <span className="text-slate-500">
                      Prochaine : <strong className="text-slate-900">{formatKm(oil.nextOilChangeKm)}</strong>
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${oil.percentUsed}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-medium mt-1.5 text-slate-600">
                    {oil.kmRemaining <= 0 ? (
                      <span className="text-rose-700 font-bold">
                        Dépassement de {formatKm(Math.abs(oil.kmRemaining))}
                      </span>
                    ) : (
                      <span>
                        Reste <strong>{formatKm(oil.kmRemaining)}</strong> avant vidange (intervalle{' '}
                        {formatKm(vehicle.oilChangeIntervalKm)})
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openLogModal(vehicle.id, 'Vidange')}
                className="w-full py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
              >
                Faire Vidange (Réinitialiser le compteur)
              </button>
            </div>
          );
        })}
      </div>

      {/* Maintenance Log Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-slate-600 dark:text-slate-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Historique des Entretiens &amp; Réparations
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {state.maintenanceRecords.length} intervention(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Véhicule</th>
                <th className="py-3.5 px-4">Type d&apos;intervention</th>
                <th className="py-3.5 px-4">Kilométrage</th>
                <th className="py-3.5 px-4 text-right">Coût (DA)</th>
                <th className="py-3.5 px-4">Notes / Garage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {state.maintenanceRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Aucun entretien enregistré.
                  </td>
                </tr>
              ) : (
                state.maintenanceRecords.map((rec) => {
                  const v = state.vehicles.find((item) => item.id === rec.vehicleId);
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatDateFR(rec.date)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {v ? `${v.brand} ${v.model}` : '—'}
                        </div>
                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">{v?.plate}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                          {rec.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatKm(rec.mileageAtService)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                        {formatDA(rec.cost)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 max-w-md">
                        <p>{rec.notes}</p>
                        {rec.garageName && (
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Prestataire : {rec.garageName}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log New Service Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg my-auto overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-indigo-400" />
                <h2 className="text-base font-bold">Nouvel Entretien Véhicule</h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Véhicule
                </label>
                <select
                  value={vehicleId}
                  onChange={(e) => handleVehicleChange(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
                >
                  {state.vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.brand} {v.model} ({v.plate}) — {formatKm(v.currentMileage)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Type d&apos;entretien
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as MaintenanceType)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {MAINTENANCE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {type === 'Vidange' && (
                <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 text-xs text-indigo-800 font-medium">
                  Enregistrer une <strong>Vidange</strong> réinitialise automatiquement le compteur
                  de vidange de ce véhicule à partir du kilométrage saisi ci-dessous.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Kilométrage au compteur (km)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={mileageAtService}
                    onChange={(e) => setMileageAtService(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Coût Total (DA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    required
                    value={cost}
                    onChange={(e) => setCost(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Garage / Station (Optionnel)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Station Naftal / Atelier El Harrach"
                  value={garageName}
                  onChange={(e) => setGarageName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Notes / Détails des pièces
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={logExpense}
                    onChange={(e) => setLogExpense(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Enregistrer automatiquement ce coût en Dépense dans Caisse & Finances</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={putVehicleInMaintenance}
                    onChange={(e) => setPutVehicleInMaintenance(e.target.checked)}
                    className="rounded border-slate-300 text-amber-600"
                  />
                  <span>Immobiliser le véhicule (Statut : En Maintenance)</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-semibold cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
