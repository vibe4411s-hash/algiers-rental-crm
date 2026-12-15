import React from 'react';
import { CheckCircle2, Printer, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { Rental } from '../../types';
import { daysBetween, formatDA, formatDateFR, formatKm } from '../../utils/formatters';

interface ContractPrintModalProps {
  rental: Rental | null;
  justCreated?: boolean;
  onClose: () => void;
}

export const ContractPrintModal: React.FC<ContractPrintModalProps> = ({
  rental,
  justCreated,
  onClose,
}) => {
  const { state } = useAppStore();
  if (!rental) return null;

  const client = state.clients.find((c) => c.id === rental.clientId);
  const vehicle = state.vehicles.find((v) => v.id === rental.vehicleId);
  const { settings } = state;

  const days = daysBetween(rental.startDate, rental.endDate);
  const remaining = Math.max(0, rental.totalAmount - rental.advancePaid);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto print-only-container">
      <div className="animate-modal-pop bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl my-auto overflow-hidden print-only-container">
        {/* Celebratory Banner when opened right after creating a rental */}
        {justCreated && (
          <div className="no-print bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>
                Contrat {rental.contractNumber} créé avec succès ! Prêt à imprimer.
              </span>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-indigo-700 text-xs font-bold shadow-md cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimer maintenant
            </button>
          </div>
        )}

        {/* Modal Toolbar (Hidden when printing) */}
        <div className="no-print flex items-center justify-between px-6 py-3.5 bg-slate-900 text-white">
          <div className="flex items-center gap-2">
            <Printer className="h-4 w-4 text-indigo-400" />
            <span className="text-sm font-semibold">
              Aperçu Contrat Officiel — {rental.contractNumber}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimer / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Contract Document */}
        <div className="p-8 text-slate-900 text-[13px] leading-relaxed space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
            <div>
              <h1 className="text-xl font-extrabold uppercase tracking-tight text-slate-900">
                {settings.agencyName}
              </h1>
              <p className="text-xs text-slate-600 mt-0.5">
                {settings.address} — {settings.wilaya}
              </p>
              <p className="text-xs text-slate-600">
                Tél : {settings.phone}
                {settings.rcNumber ? ` • RC : ${settings.rcNumber}` : ''}
                {settings.nifNumber ? ` • NIF : ${settings.nifNumber}` : ''}
              </p>
            </div>
            <div className="text-right">
              <div className="inline-block border-2 border-slate-900 px-3 py-1.5 rounded-lg">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  Contrat de Location de Véhicule
                </p>
                <p className="text-base font-extrabold text-slate-900">
                  N° {rental.contractNumber}
                </p>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Établi le : {formatDateFR(rental.createdAt)}
              </p>
            </div>
          </div>

          {/* Client & Vehicle Info Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="border border-slate-300 rounded-lg p-3.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1 mb-2">
                1. Identité du Locataire
              </h3>
              <p>
                <span className="text-slate-500">Nom & Prénom :</span>{' '}
                <strong>{client?.fullName || '—'}</strong>
              </p>
              <p>
                <span className="text-slate-500">Téléphone :</span>{' '}
                <strong>{client?.phone || '—'}</strong>
              </p>
              <p>
                <span className="text-slate-500">NIN :</span>{' '}
                <strong className="font-mono">{client?.nin || '—'}</strong>
              </p>
              <p>
                <span className="text-slate-500">Permis de Conduire :</span>{' '}
                <strong>
                  N° {client?.driverLicenseNumber || '—'} (délivré le{' '}
                  {formatDateFR(client?.driverLicenseIssueDate)})
                </strong>
              </p>
              {client?.passportNumber && (
                <p>
                  <span className="text-slate-500">Passeport :</span>{' '}
                  <strong>{client.passportNumber}</strong>
                </p>
              )}
              {client?.address && (
                <p>
                  <span className="text-slate-500">Adresse :</span> {client.address}
                </p>
              )}
            </div>

            <div className="border border-slate-300 rounded-lg p-3.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1 mb-2">
                2. Véhicule Loué
              </h3>
              <p>
                <span className="text-slate-500">Marque & Modèle :</span>{' '}
                <strong>
                  {vehicle ? `${vehicle.brand} ${vehicle.model} (${vehicle.year})` : '—'}
                </strong>
              </p>
              <p>
                <span className="text-slate-500">Immatriculation :</span>{' '}
                <strong className="font-mono">{vehicle?.plate || '—'}</strong>
              </p>
              <p>
                <span className="text-slate-500">Carburant / Couleur :</span>{' '}
                <strong>
                  {vehicle?.fuel} — {vehicle?.color}
                </strong>
              </p>
              <p>
                <span className="text-slate-500">Km Départ :</span>{' '}
                <strong>{formatKm(rental.departureMileage)}</strong>
                {rental.returnMileage ? (
                  <>
                    {' '}
                    • <span className="text-slate-500">Km Retour :</span>{' '}
                    <strong>{formatKm(rental.returnMileage)}</strong>
                  </>
                ) : null}
              </p>
              <p>
                <span className="text-slate-500">Carburant Départ :</span>{' '}
                <strong>{rental.departureFuel}</strong>
                {rental.returnFuel ? (
                  <>
                    {' '}
                    • <span className="text-slate-500">Retour :</span>{' '}
                    <strong>{rental.returnFuel}</strong>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          {/* Dates & Financial Table */}
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <div className="bg-slate-100 px-3.5 py-2 border-b border-slate-300 text-[11px] font-bold uppercase tracking-wider text-slate-700">
              3. Durée & Conditions Financières
            </div>
            <div className="p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-b border-slate-200">
              <div>
                <p className="text-slate-500">Date de Départ</p>
                <p className="font-bold text-slate-900">{formatDateFR(rental.startDate)}</p>
              </div>
              <div>
                <p className="text-slate-500">Date de Retour Prévue</p>
                <p className="font-bold text-slate-900">{formatDateFR(rental.endDate)}</p>
              </div>
              <div>
                <p className="text-slate-500">Durée / Tarif Jour</p>
                <p className="font-bold text-slate-900">
                  {days} j × {formatDA(rental.dailyRate)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Kilométrage Autorisé</p>
                <p className="font-bold text-slate-900">
                  {formatKm(days * settings.defaultDailyKmLimit)} ({settings.defaultDailyKmLimit} km/j)
                </p>
              </div>
            </div>

            <div className="p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50">
              <div>
                <p className="text-slate-500">Total Location</p>
                <p className="text-sm font-extrabold text-slate-900">
                  {formatDA(rental.totalAmount)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Avance Versée</p>
                <p className="text-sm font-bold text-emerald-700">
                  {formatDA(rental.advancePaid)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Reste à Payer</p>
                <p className="text-sm font-bold text-amber-700">
                  {formatDA(remaining)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Caution ({rental.cautionStatus})</p>
                <p className="text-sm font-bold text-slate-900">
                  {formatDA(rental.cautionAmount)}
                </p>
              </div>
            </div>
          </div>

          {/* Legal Clauses */}
          <div className="border border-slate-300 rounded-lg p-3.5 text-[11px] text-slate-700 space-y-1.5">
            <h3 className="font-bold uppercase tracking-wider text-slate-800">
              4. Conditions Générales de Location (République Algérienne Démocratique et Populaire)
            </h3>
            <p>
              • Le locataire reconnaît prendre le véhicule en bon état mécanique et de carrosserie, muni de ses documents réglementaires (Carte Grise, Attestation d'Assurance, Vignette, Contrôle Technique).
            </p>
            <p>
              • Tout dépassement du forfait journalier ({settings.defaultDailyKmLimit} km/jour) sera facturé au tarif de{' '}
              <strong>{formatDA(settings.extraKmFee)} / km</strong> supplémentaire.
            </p>
            <p>
              • Le véhicule est strictement réservé à l'usage personnel du locataire désigné ci-dessus sur le territoire national algérien. Toute sous-location, transport rémunéré ou conduite par un tiers non déclaré est formellement interdite.
            </p>
            <p>
              • Le locataire demeure entièrement responsable des infractions au code de la route, amendes, contraventions et dégâts non couverts par l'assurance durant toute la période de location.
            </p>
            {rental.notes && (
              <p className="pt-1 text-slate-900">
                <strong>Observations :</strong> {rental.notes}
              </p>
            )}
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-6 pt-3">
            <div className="border border-dashed border-slate-400 rounded-lg p-3.5 h-28 flex flex-col justify-between">
              <p className="text-xs font-bold uppercase text-slate-700">
                Signature & Cachet de l'Agence
              </p>
              <p className="text-[11px] text-slate-400">
                {settings.agencyName} — Lu et approuvé
              </p>
            </div>
            <div className="border border-dashed border-slate-400 rounded-lg p-3.5 h-28 flex flex-col justify-between">
              <p className="text-xs font-bold uppercase text-slate-700">
                Signature du Locataire
              </p>
              <p className="text-[11px] text-slate-400">
                Précédée de la mention « Lu et approuvé »
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
