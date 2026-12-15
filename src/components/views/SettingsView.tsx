import React, { useState } from 'react';
import { Building2, CheckCircle2, RotateCcw, Save } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { formatDA, formatKm } from '../../utils/formatters';

export const SettingsView: React.FC = () => {
  const { state, updateSettings, resetDemoData } = useAppStore();
  const [form, setForm] = useState(state.settings);
  const [savedToast, setSavedToast] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      ...form,
      defaultDailyKmLimit: Number(form.defaultDailyKmLimit),
      extraKmFee: Number(form.extraKmFee),
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  const handleReset = () => {
    if (
      window.confirm(
        'Voulez-vous réinitialiser toutes les données avec les données de démonstration algériennes ?'
      )
    ) {
      resetDemoData();
      setForm({
        agencyName: 'El Djazaïr Prestige Location',
        phone: '+213 550 42 18 90',
        address: '14 Rue Didouche Mourad, Alger Centre',
        wilaya: 'Alger (16)',
        rcNumber: '16/00-0948215B21',
        nifNumber: '002116094821542',
        defaultDailyKmLimit: 250,
        extraKmFee: 15,
      });
      setSavedToast(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Settings Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Building2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Informations de l&apos;Agence &amp; Tarification Km
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ces informations apparaissent automatiquement sur vos contrats imprimés
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nom de l&apos;Agence
              </label>
              <input
                type="text"
                required
                value={form.agencyName}
                onChange={(e) => setForm({ ...form, agencyName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Téléphone
              </label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Wilaya
              </label>
              <input
                type="text"
                required
                value={form.wilaya}
                onChange={(e) => setForm({ ...form, wilaya: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Adresse complète
              </label>
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                N° Registre de Commerce (RC)
              </label>
              <input
                type="text"
                value={form.rcNumber}
                onChange={(e) => setForm({ ...form, rcNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                NIF (Numéro d&apos;Identification Fiscale)
              </label>
              <input
                type="text"
                value={form.nifNumber}
                onChange={(e) => setForm({ ...form, nifNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Forfait Km Journalier par défaut
              </label>
              <input
                type="number"
                min={50}
                step={10}
                required
                value={form.defaultDailyKmLimit}
                onChange={(e) =>
                  setForm({ ...form, defaultDailyKmLimit: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tarif Km Supplémentaire (DA)
              </label>
              <input
                type="number"
                min={1}
                step={1}
                required
                value={form.extraKmFee}
                onChange={(e) => setForm({ ...form, extraKmFee: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            {savedToast ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                <CheckCircle2 className="h-4 w-4" />
                Paramètres enregistrés et appliqués aux contrats !
              </span>
            ) : (
              <span className="text-xs text-slate-400">
                Sauvegarde locale automatique dans votre navigateur
              </span>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-semibold shadow-xs cursor-pointer"
            >
              <Save className="h-4 w-4" />
              Enregistrer
            </button>
          </div>
        </form>

        {/* Live Contract Header Preview + Reset */}
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Aperçu En-tête Contrat Imprimé
            </p>
            <div className="border border-slate-300 dark:border-slate-700 rounded-xl p-3.5 bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1">
              <p className="font-extrabold text-slate-900 dark:text-white uppercase text-sm">
                {form.agencyName || 'Nom Agence'}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {form.address} — {form.wilaya}
              </p>
              <p className="text-slate-600 dark:text-slate-300">Tél : {form.phone}</p>
              {form.rcNumber && (
                <p className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">RC : {form.rcNumber}</p>
              )}
              <div className="pt-2 mt-2 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-300">
                Inclus : <strong>{formatKm(form.defaultDailyKmLimit)}/j</strong> • Supp. :{' '}
                <strong>{formatDA(form.extraKmFee)}/km</strong>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Données de Démonstration
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Toutes vos saisies sont enregistrées dans <code>localStorage</code>. Vous pouvez
              restaurer le jeu de données initial à tout moment.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Réinitialiser les données démo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
