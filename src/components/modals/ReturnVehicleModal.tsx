import React, { useMemo, useState } from 'react';
import { CheckCircle2, Fuel, Gauge, ShieldCheck, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { CautionStatus, FuelLevel, Rental } from '../../types';
import { daysBetween, formatDA, formatKm, todayISO } from '../../utils/formatters';

interface ReturnVehicleModalProps {
  rental: Rental | null;
  onClose: () => void;
}

const FUEL_LEVELS: FuelLevel[] = ['Réserve', '1/4', '1/2', '3/4', 'Plein'];

export const ReturnVehicleModal: React.FC<ReturnVehicleModalProps> = ({
  rental,
  onClose,
}) => {
  const { state, returnRental } = useAppStore();

  const vehicle = useMemo(
    () => state.vehicles.find((v) => v.id === rental?.vehicleId),
    [state.vehicles, rental]
  );

  const client = useMemo(
    () => state.clients.find((c) => c.id === rental?.clientId),
    [state.clients, rental]
  );

  const [actualReturnDate, setActualReturnDate] = useState(() => todayISO());
  const [returnMileage, setReturnMileage] = useState(() =>
    rental
      ? Math.max(
          rental.departureMileage + 120,
          vehicle?.currentMileage || rental.departureMileage
        )
      : 0
  );
  const [returnFuel, setReturnFuel] = useState<FuelLevel>(
    rental?.departureFuel || '3/4'
  );
  const [damageNotes, setDamageNotes] = useState('');
  const [extraKmFeeCharged, setExtraKmFeeCharged] = useState(0);
  const [additionalPayment, setAdditionalPayment] = useState(() =>
    rental ? Math.max(0, rental.totalAmount - rental.advancePaid) : 0
  );
  const [cautionStatus, setCautionStatus] = useState<CautionStatus>('Restituée');

  if (!rental) return null;

  const rentalDays = daysBetween(rental.startDate, rental.endDate);
  const allowedKm = rentalDays * state.settings.defaultDailyKmLimit;
  const drivenKm = Math.max(0, returnMileage - rental.departureMileage);
  const exceededKm = Math.max(0, drivenKm - allowedKm);
  const suggestedExtraFee = exceededKm * state.settings.extraKmFee;

  const totalDue = rental.totalAmount + extraKmFeeCharged;
  const remainingBeforeReturn = Math.max(0, totalDue - rental.advancePaid);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (returnMileage < rental.departureMileage) return;

    returnRental({
      rentalId: rental.id,
      actualReturnDate,
      returnMileage,
      returnFuel,
      damageNotes: damageNotes.trim() || 'RAS — Bon état général.',
      extraKmFeeCharged,
      additionalPayment,
      cautionStatus,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4 overflow-y-auto no-print">
      <div className="animate-modal-pop bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl my-auto overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-indigo-400" />
            <div>
              <h2 className="text-base font-bold">Retour & Clôture Véhicule</h2>
              <p className="text-xs text-slate-400">
                {rental.contractNumber} • {vehicle?.brand} {vehicle?.model} ({vehicle?.plate})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>
              Client : <strong className="text-slate-900">{client?.fullName}</strong>
            </span>
            <span>
              Km départ : <strong>{formatKm(rental.departureMileage)}</strong>
            </span>
            <span>
              Forfait inclus : <strong>{formatKm(allowedKm)}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Date de Retour Réelle
              </label>
              <input
                type="date"
                value={actualReturnDate}
                onChange={(e) => setActualReturnDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                <span className="inline-flex items-center gap-1">
                  <Gauge className="h-3.5 w-3.5" /> Kilométrage Retour (km)
                </span>
              </label>
              <input
                type="number"
                min={rental.departureMileage}
                value={returnMileage}
                onChange={(e) => setReturnMileage(Number(e.target.value))}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Parcouru : <strong>{formatKm(drivenKm)}</strong>
                {exceededKm > 0 && (
                  <span className="text-amber-700 font-semibold">
                    {' '}
                    (+{formatKm(exceededKm)} hors forfait)
                  </span>
                )}
              </p>
            </div>
          </div>

          {exceededKm > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center justify-between gap-3 text-xs">
              <span className="text-amber-900">
                Dépassement de {formatKm(exceededKm)} ({formatDA(state.settings.extraKmFee)}/km) ={' '}
                <strong>{formatDA(suggestedExtraFee)}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setExtraKmFeeCharged(suggestedExtraFee);
                  setAdditionalPayment(
                    Math.max(0, rental.totalAmount + suggestedExtraFee - rental.advancePaid)
                  );
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-700 cursor-pointer shrink-0"
              >
                Appliquer
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                <span className="inline-flex items-center gap-1">
                  <Fuel className="h-3.5 w-3.5" /> Carburant au Retour
                </span>
              </label>
              <select
                value={returnFuel}
                onChange={(e) => setReturnFuel(e.target.value as FuelLevel)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              >
                {FUEL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">
                Départ était : <strong>{rental.departureFuel}</strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Frais Km Supplémentaires (DA)
              </label>
              <input
                type="number"
                min={0}
                step={100}
                value={extraKmFeeCharged}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setExtraKmFeeCharged(val);
                  setAdditionalPayment(
                    Math.max(0, rental.totalAmount + val - rental.advancePaid)
                  );
                }}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              État du Véhicule / Constat Dégâts
            </label>
            <textarea
              rows={2}
              value={damageNotes}
              onChange={(e) => setDamageNotes(e.target.value)}
              placeholder="RAS — Véhicule rendu en parfait état, ou noter toute anomalie..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          {/* Settlement */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
            <div className="flex justify-between text-xs text-slate-600">
              <span>Montant total actualisé :</span>
              <strong className="text-slate-900">{formatDA(totalDue)}</strong>
            </div>
            <div className="flex justify-between text-xs text-slate-600">
              <span>Déjà versé (Avance) :</span>
              <strong className="text-emerald-700">{formatDA(rental.advancePaid)}</strong>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-200 pt-2">
              <span>Reste à encaisser :</span>
              <span className="text-amber-700">{formatDA(remainingBeforeReturn)}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Montant Encaissé à la Clôture (DA)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={additionalPayment}
                  onChange={(e) => setAdditionalPayment(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" /> Statut Caution ({formatDA(rental.cautionAmount)})
                  </span>
                </label>
                <select
                  value={cautionStatus}
                  onChange={(e) => setCautionStatus(e.target.value as CautionStatus)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
                >
                  <option value="Restituée">Restituée au client</option>
                  <option value="Retenue">Retenue (dégâts / retard)</option>
                  <option value="Détenue">Maintenue en garde</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-semibold shadow-sm cursor-pointer"
            >
              Valider le Retour &amp; Mettre à jour l&apos;odomètre
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
