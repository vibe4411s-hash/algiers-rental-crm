import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Car,
  CheckCircle2,
  Printer,
  ShieldAlert,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { FuelLevel, Rental } from '../../types';
import {
  addDaysISO,
  daysBetween,
  formatDA,
  formatDateFR,
  formatKm,
  todayISO,
} from '../../utils/formatters';

interface NewRentalModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefillVehicleId?: string;
  prefillStartDate?: string;
  onSuccess?: (rental: Rental) => void;
}

const FUEL_LEVELS: FuelLevel[] = ['Réserve', '1/4', '1/2', '3/4', 'Plein'];

export const NewRentalModal: React.FC<NewRentalModalProps> = ({
  isOpen,
  onClose,
  prefillVehicleId,
  prefillStartDate,
  onSuccess,
}) => {
  const { state, createRental, addClient, checkVehicleAvailability } = useAppStore();

  const defaultStart = prefillStartDate || todayISO();
  const initialClient =
    state.clients.find((c) => !c.isBlacklisted) || state.clients[0];
  const initialVehicle =
    state.vehicles.find((v) => v.id === prefillVehicleId) ||
    state.vehicles.find((v) => v.status === 'Disponible') ||
    state.vehicles[0];

  const [clientId, setClientId] = useState<string>(initialClient?.id || '');
  const [vehicleId, setVehicleId] = useState<string>(initialVehicle?.id || '');
  const [startDate, setStartDate] = useState<string>(defaultStart);
  const [endDate, setEndDate] = useState<string>(addDaysISO(defaultStart, 3));
  const [dailyRate, setDailyRate] = useState<number>(initialVehicle?.dailyRate || 6500);
  const [advancePaid, setAdvancePaid] = useState<number>(
    (initialVehicle?.dailyRate || 6500) * 2
  );
  const [cautionAmount, setCautionAmount] = useState<number>(30000);
  const [departureMileage, setDepartureMileage] = useState<number>(
    initialVehicle?.currentMileage || 0
  );
  const [departureFuel, setDepartureFuel] = useState<FuelLevel>('Plein');
  const [notes, setNotes] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Inline quick-add client state
  const [showNewClientForm, setShowNewClientForm] = useState(false);
  const [justAddedClientName, setJustAddedClientName] = useState<string | null>(null);
  const [newClient, setNewClient] = useState({
    fullName: '',
    phone: '+213 ',
    nin: '',
    driverLicenseNumber: '',
    driverLicenseIssueDate: '',
    passportNumber: '',
    address: '',
  });
  const [newClientError, setNewClientError] = useState('');

  const handleVehicleChange = (newVehId: string) => {
    setVehicleId(newVehId);
    const v = state.vehicles.find((item) => item.id === newVehId);
    if (v) {
      setDailyRate(v.dailyRate);
      setDepartureMileage(v.currentMileage);
    }
    setErrorMsg('');
  };

  const handleQuickCreateClient = () => {
    if (
      !newClient.fullName.trim() ||
      !newClient.phone.trim() ||
      !newClient.nin.trim() ||
      !newClient.driverLicenseNumber.trim() ||
      !newClient.driverLicenseIssueDate
    ) {
      setNewClientError(
        'Veuillez remplir Nom, Téléphone, NIN, N° Permis et Date de délivrance.'
      );
      return;
    }

    const created = addClient({
      fullName: newClient.fullName.trim(),
      phone: newClient.phone.trim(),
      nin: newClient.nin.trim(),
      driverLicenseNumber: newClient.driverLicenseNumber.trim(),
      driverLicenseIssueDate: newClient.driverLicenseIssueDate,
      passportNumber: newClient.passportNumber.trim() || undefined,
      address: newClient.address.trim() || undefined,
      isBlacklisted: false,
    });

    setClientId(created.id);
    setJustAddedClientName(created.fullName);
    setShowNewClientForm(false);
    setNewClientError('');
    setNewClient({
      fullName: '',
      phone: '+213 ',
      nin: '',
      driverLicenseNumber: '',
      driverLicenseIssueDate: '',
      passportNumber: '',
      address: '',
    });
  };

  const selectedClient = useMemo(
    () => state.clients.find((c) => c.id === clientId),
    [state.clients, clientId]
  );

  const selectedVehicle = useMemo(
    () => state.vehicles.find((v) => v.id === vehicleId),
    [state.vehicles, vehicleId]
  );

  const rentalDays = useMemo(() => {
    if (!startDate || !endDate || endDate < startDate) return 1;
    return daysBetween(startDate, endDate);
  }, [startDate, endDate]);

  const totalAmount = rentalDays * (Number(dailyRate) || 0);
  const remainingAmount = Math.max(0, totalAmount - (Number(advancePaid) || 0));

  const availability = useMemo(() => {
    if (!vehicleId || !startDate || !endDate) return { available: true };
    if (selectedVehicle?.status === 'Maintenance') {
      return { available: false, reason: 'Véhicule actuellement en maintenance.' };
    }
    const res = checkVehicleAvailability(vehicleId, startDate, endDate);
    if (!res.available && res.conflict) {
      return {
        available: false,
        reason: `Chevauchement avec ${res.conflict.contractNumber} (${formatDateFR(
          res.conflict.startDate
        )} → ${formatDateFR(res.conflict.endDate)})`,
      };
    }
    return { available: true };
  }, [vehicleId, startDate, endDate, selectedVehicle, checkVehicleAvailability]);

  if (!isOpen) return null;

  const isBlocked =
    Boolean(selectedClient?.isBlacklisted) ||
    !availability.available ||
    endDate < startDate;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (endDate < startDate) {
      setErrorMsg(
        'La date de retour doit être postérieure ou égale à la date de départ.'
      );
      return;
    }
    const res = createRental({
      vehicleId,
      clientId,
      startDate,
      endDate,
      dailyRate: Number(dailyRate),
      totalAmount,
      advancePaid: Number(advancePaid),
      cautionAmount: Number(cautionAmount),
      departureMileage: Number(departureMileage),
      departureFuel,
      notes: notes.trim() || undefined,
    });

    if (!res.ok || !res.rental) {
      setErrorMsg(res.error || 'Impossible de créer la location.');
      return;
    }

    onClose();
    onSuccess?.(res.rental);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4 overflow-y-auto no-print">
      <div className="animate-modal-pop bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl my-auto overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 text-white">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
              <Car className="h-4 w-4 text-indigo-300" />
            </div>
            <div>
              <h2 className="text-base font-bold">Nouvelle Location / Réservation</h2>
              <p className="text-[11px] text-slate-400">
                Le contrat officiel s&apos;ouvrira automatiquement après validation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-5 max-h-[82vh] overflow-y-auto"
        >
          {/* Client Selection + Inline Quick-Add */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" /> Client Locataire
                </span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setShowNewClientForm((v) => !v);
                  setNewClientError('');
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  showNewClientForm
                    ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                {showNewClientForm ? 'Fermer' : '+ Nouveau Client'}
              </button>
            </div>

            {!showNewClientForm && (
              <select
                value={clientId}
                onChange={(e) => {
                  setClientId(e.target.value);
                  setJustAddedClientName(null);
                  setErrorMsg('');
                }}
                required
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {state.clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} — {c.phone} {c.isBlacklisted ? '⛔ [LISTE NOIRE]' : ''}
                  </option>
                ))}
              </select>
            )}

            {justAddedClientName && !showNewClientForm && (
              <div className="mt-2 rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-2 flex items-center gap-2 text-xs font-semibold text-indigo-800">
                <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
                <span>
                  Client <strong>{justAddedClientName}</strong> créé et sélectionné !
                </span>
              </div>
            )}

            {/* Inline Quick-Add Client Panel */}
            {showNewClientForm && (
              <div className="mt-2 rounded-2xl bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/60 border border-indigo-200 p-4 space-y-3 animate-modal-pop">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-indigo-950 uppercase tracking-wider">
                    Ajout Rapide d&apos;un Nouveau Client
                  </p>
                  <span className="text-[11px] text-indigo-600 font-medium">
                    Sauvegardé dans votre base Clients
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Nom Complet *
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Walid Belkacem"
                      value={newClient.fullName}
                      onChange={(e) =>
                        setNewClient({ ...newClient, fullName: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Téléphone (+213...) *
                    </label>
                    <input
                      type="text"
                      placeholder="+213 550 12 34 56"
                      value={newClient.phone}
                      onChange={(e) =>
                        setNewClient({ ...newClient, phone: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      NIN (18 chiffres) *
                    </label>
                    <input
                      type="text"
                      placeholder="1099416..."
                      value={newClient.nin}
                      onChange={(e) =>
                        setNewClient({ ...newClient, nin: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      N° Permis de Conduire *
                    </label>
                    <input
                      type="text"
                      placeholder="16/445890"
                      value={newClient.driverLicenseNumber}
                      onChange={(e) =>
                        setNewClient({
                          ...newClient,
                          driverLicenseNumber: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Date Délivrance Permis *
                    </label>
                    <input
                      type="date"
                      value={newClient.driverLicenseIssueDate}
                      onChange={(e) =>
                        setNewClient({
                          ...newClient,
                          driverLicenseIssueDate: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Passeport (Optionnel)
                    </label>
                    <input
                      type="text"
                      placeholder="Optionnel"
                      value={newClient.passportNumber}
                      onChange={(e) =>
                        setNewClient({ ...newClient, passportNumber: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Adresse (Optionnel)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Hydra, Alger"
                      value={newClient.address}
                      onChange={(e) =>
                        setNewClient({ ...newClient, address: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                </div>

                {newClientError && (
                  <p className="text-xs font-semibold text-rose-600">{newClientError}</p>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowNewClientForm(false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickCreateClient}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                  >
                    Enregistrer & Sélectionner
                  </button>
                </div>
              </div>
            )}

            {selectedClient?.isBlacklisted && !showNewClientForm && (
              <div className="mt-2.5 rounded-xl bg-rose-50 border border-rose-300 p-3.5 flex items-start gap-3 text-rose-800">
                <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-bold text-rose-900">
                    ALERTE BLOCAGE : Client inscrit sur la Liste Noire
                  </p>
                  <p className="mt-0.5">
                    Motif : {selectedClient.blacklistReason || 'Non spécifié'}
                  </p>
                  <p className="mt-1 font-medium">
                    La création d&apos;un contrat est bloquée pour ce client.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Vehicle & Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Véhicule (Disponibilité vérifiée automatiquement)
              </label>
              <select
                value={vehicleId}
                onChange={(e) => handleVehicleChange(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {state.vehicles.map((v) => {
                  const avail =
                    v.status !== 'Maintenance' &&
                    checkVehicleAvailability(v.id, startDate, endDate).available;
                  return (
                    <option key={v.id} value={v.id}>
                      {v.brand} {v.model} ({v.plate}) — {formatDA(v.dailyRate)}/j —{' '}
                      {v.status === 'Maintenance'
                        ? 'En Maintenance'
                        : avail
                        ? 'Disponible sur ces dates'
                        : 'Déjà réservé/loué'}
                    </option>
                  );
                })}
              </select>

              {!availability.available && (
                <div className="mt-2 rounded-xl bg-amber-50 border border-amber-300 p-3 flex items-center gap-2.5 text-xs text-amber-900 font-medium">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>Double réservation bloquée : {availability.reason}</span>
                </div>
              )}

              {availability.available && selectedVehicle && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-indigo-700 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    Véhicule libre sur la période • Odomètre actuel :{' '}
                    {formatKm(selectedVehicle.currentMileage)}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> Date de Départ
                </span>
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> Date de Retour prévue
                </span>
              </label>
              <input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Pricing & Caution */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tarif Journalier (DA)
              </label>
              <input
                type="number"
                min={500}
                step={100}
                value={dailyRate}
                onChange={(e) => setDailyRate(Number(e.target.value))}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Avance Encaissée (DA)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={advancePaid}
                onChange={(e) => setAdvancePaid(Number(e.target.value))}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Caution / Dépôt (DA)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={cautionAmount}
                onChange={(e) => setCautionAmount(Number(e.target.value))}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
              />
            </div>

            <div className="sm:col-span-3 pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="text-slate-600">
                Durée : <strong className="text-slate-900">{rentalDays} jour(s)</strong>
              </span>
              <span className="text-slate-600">
                Total Contrat :{' '}
                <strong className="text-slate-900 text-base">{formatDA(totalAmount)}</strong>
              </span>
              <span className="text-slate-600">
                Reste à payer :{' '}
                <strong className="text-amber-700">{formatDA(remainingAmount)}</strong>
              </span>
            </div>
          </div>

          {/* Mileage & Fuel */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Kilométrage Départ (km)
              </label>
              <input
                type="number"
                min={0}
                value={departureMileage}
                onChange={(e) => setDepartureMileage(Number(e.target.value))}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Niveau Carburant Départ
              </label>
              <select
                value={departureFuel}
                onChange={(e) => setDepartureFuel(e.target.value as FuelLevel)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              >
                {FUEL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Observations / Remarques (optionnel)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Rayure pare-chocs arrière gauche, roue de secours présente..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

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
              disabled={isBlocked}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:from-slate-300 disabled:to-slate-300 disabled:cursor-not-allowed text-white text-sm font-bold shadow-lg shadow-indigo-500/25 transition-all cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Valider &amp; Voir le Contrat
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
