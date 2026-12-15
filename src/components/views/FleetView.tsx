import React, { useMemo, useState } from 'react';
import {
  Car,
  Edit3,
  Fuel,
  Gauge,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { FuelType, OwnershipType, Vehicle, VehicleStatus } from '../../types';
import { getDocumentHealth } from '../../utils/alerts';
import { addDaysISO, formatDA, formatDateFR, formatKm, todayISO } from '../../utils/formatters';

const emptyVehicleForm = (): Omit<Vehicle, 'id'> => {
  const today = todayISO();
  return {
    brand: '',
    model: '',
    year: new Date().getFullYear(),
    plate: '',
    color: 'Blanc',
    fuel: 'Essence',
    dailyRate: 6000,
    currentMileage: 0,
    status: 'Disponible',
    ownership: 'Propre',
    partnerName: '',
    insuranceExpiry: addDaysISO(today, 180),
    technicalControlExpiry: addDaysISO(today, 365),
    vignetteExpiry: addDaysISO(today, 120),
    oilChangeIntervalKm: 10000,
    lastOilChangeKm: 0,
  };
};

export const FleetView: React.FC = () => {
  const { state, addVehicle, updateVehicle, deleteVehicle } = useAppStore();
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [ownershipFilter, setOwnershipFilter] = useState<'Tous' | OwnershipType>('Tous');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Vehicle, 'id'>>(emptyVehicleForm());
  const [deleteError, setDeleteError] = useState('');

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.vehicles.filter((v) => {
      if (ownershipFilter !== 'Tous' && v.ownership !== ownershipFilter) return false;
      if (!q) return true;
      return (
        v.brand.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.plate.toLowerCase().includes(q) ||
        (v.partnerName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [state.vehicles, ownershipFilter, search]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyVehicleForm());
    setDeleteError('');
    setModalOpen(true);
  };

  const openEditModal = (v: Vehicle) => {
    setEditingId(v.id);
    const { id: _id, ...rest } = v;
    setForm({ ...rest, partnerName: rest.partnerName || '' });
    setDeleteError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Omit<Vehicle, 'id'> = {
      ...form,
      year: Number(form.year),
      dailyRate: Number(form.dailyRate),
      currentMileage: Number(form.currentMileage),
      oilChangeIntervalKm: Number(form.oilChangeIntervalKm),
      lastOilChangeKm: Number(form.lastOilChangeKm),
      partnerName: form.ownership === 'Sous-location' ? form.partnerName?.trim() : undefined,
    };

    if (editingId) {
      updateVehicle({ id: editingId, ...payload });
    } else {
      addVehicle(payload);
    }
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    const res = deleteVehicle(id);
    if (!res.ok) {
      setDeleteError(res.error || 'Suppression impossible.');
    }
  };

  const statusBadge = (status: VehicleStatus) => {
    const styles: Record<VehicleStatus, string> = {
      Disponible:
        'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30',
      Louée:
        'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-500/30',
      Maintenance:
        'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
    };
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${styles[status]}`}
      >
        {status}
      </span>
    );
  };

  const docPill = (label: string, date: string) => {
    const { health, daysLeft } = getDocumentHealth(date);
    const cls =
      health === 'expired'
        ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-500/30'
        : health === 'warning'
        ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/30'
        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';

    return (
      <div className={`px-2 py-1 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${cls}`}>
        <span className="font-semibold">{label}</span>
        <span className="font-mono font-bold">
          {formatDateFR(date)}
          {health === 'expired'
            ? ' (Expiré)'
            : health === 'warning'
            ? ` (${daysLeft}j)`
            : ''}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'Tous', label: `Toute la Flotte (${state.vehicles.length})` },
              {
                id: 'Propre',
                label: `Véhicules Propres (${
                  state.vehicles.filter((v) => v.ownership === 'Propre').length
                })`,
              },
              {
                id: 'Sous-location',
                label: `Sous-location (Partenaire) (${
                  state.vehicles.filter((v) => v.ownership === 'Sous-location').length
                })`,
              },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setOwnershipFilter(f.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                ownershipFilter === f.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-56">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Modèle, matricule..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-700 shadow-xs text-slate-900 dark:text-white'
                  : 'text-slate-400'
              }`}
              title="Vue Grille"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-700 shadow-xs text-slate-900 dark:text-white'
                  : 'text-slate-400'
              }`}
              title="Vue Tableau"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Ajouter Véhicule
          </button>
        </div>
      </div>

      {deleteError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700 flex items-center justify-between">
          <span>{deleteError}</span>
          <button
            type="button"
            onClick={() => setDeleteError('')}
            className="underline cursor-pointer"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Grid or Table View */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredVehicles.map((v) => (
            <div
              key={v.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {v.brand} {v.model}
                      </h3>
                      <span className="text-xs font-medium text-slate-400">{v.year}</span>
                    </div>
                    <p className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 mt-0.5 bg-slate-100 dark:bg-slate-800 inline-block px-2 py-0.5 rounded-md">
                      {v.plate}
                    </p>
                  </div>
                  {statusBadge(v.status)}
                </div>

                {/* Specs */}
                <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                  <div className="bg-slate-50 dark:bg-slate-800/70 rounded-xl p-2.5 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                      <Fuel className="h-3 w-3" /> Énergie
                    </span>
                    <p className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">{v.fuel}</p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/70 rounded-xl p-2.5 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                      <Gauge className="h-3 w-3" /> Odomètre
                    </span>
                    <p className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">{formatKm(v.currentMileage)}</p>
                  </div>
                  <div className="bg-indigo-50/80 dark:bg-indigo-500/15 rounded-xl p-2.5 border border-indigo-100 dark:border-indigo-500/25">
                    <span className="text-indigo-700 dark:text-indigo-300 text-[11px]">Tarif / jour</span>
                    <p className="font-extrabold text-indigo-800 dark:text-indigo-200 mt-0.5">{formatDA(v.dailyRate)}</p>
                  </div>
                </div>

                {/* Ownership */}
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Propriété :{' '}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {v.ownership === 'Propre'
                        ? 'Véhicule Propre'
                        : `Sous-location (${v.partnerName || 'Partenaire'})`}
                    </strong>
                  </span>
                  <span>{v.color}</span>
                </div>

                {/* Legal Documents Tracker */}
                <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Documents Administratifs
                  </p>
                  {docPill('Assurance', v.insuranceExpiry)}
                  {docPill('Contrôle Tech.', v.technicalControlExpiry)}
                  {docPill('Vignette', v.vignetteExpiry)}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => handleDelete(v.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Supprimer
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Modifier
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">Véhicule</th>
                  <th className="py-3.5 px-4">Matricule</th>
                  <th className="py-3.5 px-4">Propriété</th>
                  <th className="py-3.5 px-4">Carburant</th>
                  <th className="py-3.5 px-4">Odomètre</th>
                  <th className="py-3.5 px-4">Tarif/j</th>
                  <th className="py-3.5 px-4">Documents (Assur. / CT / Vign.)</th>
                  <th className="py-3.5 px-4">Statut</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredVehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">
                        {v.brand} {v.model}
                      </div>
                      <div className="text-xs text-slate-500">
                        {v.year} • {v.color}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-xs">{v.plate}</td>
                    <td className="py-3 px-4 text-xs">
                      <span className="font-semibold text-slate-800">{v.ownership}</span>
                      {v.partnerName && (
                        <div className="text-slate-400">{v.partnerName}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium">{v.fuel}</td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      {formatKm(v.currentMileage)}
                    </td>
                    <td className="py-3 px-4 text-xs font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                      {formatDA(v.dailyRate)}
                    </td>
                    <td className="py-3 px-4 min-w-[220px] space-y-1">
                      {docPill('Ass.', v.insuranceExpiry)}
                      {docPill('CT', v.technicalControlExpiry)}
                      {docPill('Vig.', v.vignetteExpiry)}
                    </td>
                    <td className="py-3 px-4">{statusBadge(v.status)}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(v)}
                        className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                        title="Modifier"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(v.id)}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Vehicle Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl my-auto overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <Car className="h-5 w-5 text-indigo-400" />
                <h2 className="text-base font-bold">
                  {editingId ? 'Modifier le Véhicule' : 'Ajouter un Véhicule'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Marque
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Dacia"
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Modèle
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Sandero Stepway"
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Année
                  </label>
                  <input
                    type="number"
                    required
                    min={2005}
                    max={2030}
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Matricule (Plaque DZ)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="01452-123-16"
                    value={form.plate}
                    onChange={(e) => setForm({ ...form, plate: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Couleur
                  </label>
                  <input
                    type="text"
                    required
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Carburant
                  </label>
                  <select
                    value={form.fuel}
                    onChange={(e) => setForm({ ...form, fuel: e.target.value as FuelType })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Essence">Essence</option>
                    <option value="Diesel">Diesel</option>
                    <option value="GPL">GPL</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Tarif Journalier (DA)
                  </label>
                  <input
                    type="number"
                    required
                    min={500}
                    step={100}
                    value={form.dailyRate}
                    onChange={(e) => setForm({ ...form, dailyRate: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Kilométrage Actuel (km)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.currentMileage}
                    onChange={(e) =>
                      setForm({ ...form, currentMileage: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Statut
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as VehicleStatus })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Disponible">Disponible</option>
                    <option value="Louée">Louée</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
              </div>

              {/* Ownership */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Type de Propriété
                  </label>
                  <select
                    value={form.ownership}
                    onChange={(e) =>
                      setForm({ ...form, ownership: e.target.value as OwnershipType })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Propre">Véhicule Propre</option>
                    <option value="Sous-location">Sous-location (Partenaire)</option>
                  </select>
                </div>

                {form.ownership === 'Sous-location' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nom du Partenaire / Propriétaire
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Auto El Bahia Partners"
                      value={form.partnerName || ''}
                      onChange={(e) => setForm({ ...form, partnerName: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>

              {/* Legal Docs & Oil Change */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Échéance Assurance
                  </label>
                  <input
                    type="date"
                    required
                    value={form.insuranceExpiry}
                    onChange={(e) =>
                      setForm({ ...form, insuranceExpiry: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Échéance Contrôle Tech.
                  </label>
                  <input
                    type="date"
                    required
                    value={form.technicalControlExpiry}
                    onChange={(e) =>
                      setForm({ ...form, technicalControlExpiry: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Échéance Vignette
                  </label>
                  <input
                    type="date"
                    required
                    value={form.vignetteExpiry}
                    onChange={(e) =>
                      setForm({ ...form, vignetteExpiry: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Dernière Vidange à (km)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.lastOilChangeKm}
                    onChange={(e) =>
                      setForm({ ...form, lastOilChangeKm: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Intervalle Vidange (km)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    required
                    value={form.oilChangeIntervalKm}
                    onChange={(e) =>
                      setForm({ ...form, oilChangeIntervalKm: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-semibold cursor-pointer"
                >
                  {editingId ? 'Enregistrer les modifications' : 'Ajouter au Parc'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
