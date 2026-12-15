import React, { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Edit3,
  MessageCircle,
  Plus,
  Search,
  ShieldAlert,
  UserPlus,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { Client } from '../../types';
import { formatDateFR, getWhatsAppLink } from '../../utils/formatters';

const emptyClientForm = (): Omit<Client, 'id' | 'createdAt'> => ({
  fullName: '',
  phone: '+213 ',
  email: '',
  address: '',
  nin: '',
  driverLicenseNumber: '',
  driverLicenseIssueDate: '',
  passportNumber: '',
  isBlacklisted: false,
  blacklistReason: '',
});

export const ClientsView: React.FC = () => {
  const { state, addClient, updateClient, toggleClientBlacklist } = useAppStore();
  const [search, setSearch] = useState('');
  const [onlyBlacklisted, setOnlyBlacklisted] = useState(false);

  // Add/Edit client modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [form, setForm] = useState<Omit<Client, 'id' | 'createdAt'>>(emptyClientForm());

  // Blacklist modal
  const [blacklistTarget, setBlacklistTarget] = useState<Client | null>(null);
  const [blacklistReason, setBlacklistReason] = useState('');

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.clients.filter((c) => {
      if (onlyBlacklisted && !c.isBlacklisted) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.nin.toLowerCase().includes(q) ||
        c.driverLicenseNumber.toLowerCase().includes(q) ||
        (c.passportNumber?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [state.clients, search, onlyBlacklisted]);

  const openAdd = () => {
    setEditingClient(null);
    setForm(emptyClientForm());
    setModalOpen(true);
  };

  const openEdit = (c: Client) => {
    setEditingClient(c);
    setForm({
      fullName: c.fullName,
      phone: c.phone,
      email: c.email || '',
      address: c.address || '',
      nin: c.nin,
      driverLicenseNumber: c.driverLicenseNumber,
      driverLicenseIssueDate: c.driverLicenseIssueDate,
      passportNumber: c.passportNumber || '',
      isBlacklisted: c.isBlacklisted,
      blacklistReason: c.blacklistReason || '',
    });
    setModalOpen(true);
  };

  const handleSaveClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingClient) {
      updateClient({
        ...editingClient,
        ...form,
        email: form.email?.trim() || undefined,
        address: form.address?.trim() || undefined,
        passportNumber: form.passportNumber?.trim() || undefined,
        blacklistReason: form.isBlacklisted ? form.blacklistReason?.trim() : undefined,
      });
    } else {
      addClient({
        ...form,
        email: form.email?.trim() || undefined,
        address: form.address?.trim() || undefined,
        passportNumber: form.passportNumber?.trim() || undefined,
        blacklistReason: form.isBlacklisted ? form.blacklistReason?.trim() : undefined,
      });
    }
    setModalOpen(false);
  };

  const handleBlacklistClick = (client: Client) => {
    if (client.isBlacklisted) {
      // Remove from blacklist immediately
      toggleClientBlacklist(client.id, false);
    } else {
      setBlacklistTarget(client);
      setBlacklistReason('');
    }
  };

  const confirmBlacklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blacklistTarget || !blacklistReason.trim()) return;
    toggleClientBlacklist(blacklistTarget.id, true, blacklistReason.trim());
    setBlacklistTarget(null);
    setBlacklistReason('');
  };

  const blacklistCount = state.clients.filter((c) => c.isBlacklisted).length;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyBlacklisted(false)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              !onlyBlacklisted
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Tous les Clients ({state.clients.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyBlacklisted(true)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              onlyBlacklisted
                ? 'bg-rose-600 text-white'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Liste Noire ({blacklistCount})
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nom, téléphone, NIN, permis..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nouveau Client
          </button>
        </div>
      </div>

      {/* Clients Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4">Client</th>
                <th className="py-3.5 px-4">Téléphone & WhatsApp</th>
                <th className="py-3.5 px-4">NIN</th>
                <th className="py-3.5 px-4">Permis de Conduire</th>
                <th className="py-3.5 px-4">Passeport</th>
                <th className="py-3.5 px-4">Statut / Liste Noire</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Aucun client correspondant.
                  </td>
                </tr>
              ) : (
                filteredClients.map((c) => (
                  <tr
                    key={c.id}
                    className={
                      c.isBlacklisted
                        ? 'bg-rose-50/40 dark:bg-rose-950/20 hover:bg-rose-50/70 dark:hover:bg-rose-950/35'
                        : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                    }
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">{c.fullName}</span>
                        {c.isBlacklisted && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                            <Ban className="h-2.5 w-2.5" /> LISTE NOIRE
                          </span>
                        )}
                      </div>
                      {c.address && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{c.address}</p>
                      )}
                      {c.isBlacklisted && c.blacklistReason && (
                        <p className="text-[11px] font-medium text-rose-700 dark:text-rose-400 mt-1">
                          Motif : {c.blacklistReason}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{c.phone}</div>
                      <a
                        href={getWhatsAppLink(c.phone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-500/20 hover:bg-sky-200 text-sky-800 dark:text-sky-300 text-[11px] font-semibold transition-colors"
                      >
                        <MessageCircle className="h-3 w-3" />
                        WhatsApp
                      </a>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {c.nin}
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <div className="font-bold text-slate-800 dark:text-slate-200">{c.driverLicenseNumber}</div>
                      <div className="text-slate-500 dark:text-slate-400">
                        Délivré le {formatDateFR(c.driverLicenseIssueDate)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {c.passportNumber || '—'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleBlacklistClick(c)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          c.isBlacklisted
                            ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-200'
                            : 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 hover:bg-rose-200'
                        }`}
                      >
                        {c.isBlacklisted ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Réhabiliter
                          </>
                        ) : (
                          <>
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Mettre Liste Noire
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Modifier
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Client Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl my-auto overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-indigo-400" />
                <h2 className="text-base font-bold">
                  {editingClient ? 'Modifier la Fiche Client' : 'Nouveau Client'}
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

            <form onSubmit={handleSaveClient} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Nom Complet
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Karim Benali"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Téléphone (+213...)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="+213 550 00 00 00"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    NIN (Numéro d&apos;Identification Nationale)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="18 chiffres"
                    value={form.nin}
                    onChange={(e) => setForm({ ...form, nin: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    N° Passeport (Optionnel)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 198421054"
                    value={form.passportNumber || ''}
                    onChange={(e) => setForm({ ...form, passportNumber: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    N° Permis de Conduire
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: 16/248910"
                    value={form.driverLicenseNumber}
                    onChange={(e) =>
                      setForm({ ...form, driverLicenseNumber: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Date de Délivrance du Permis
                  </label>
                  <input
                    type="date"
                    required
                    value={form.driverLicenseIssueDate}
                    onChange={(e) =>
                      setForm({ ...form, driverLicenseIssueDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Email (Optionnel)
                  </label>
                  <input
                    type="email"
                    value={form.email || ''}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Adresse
                  </label>
                  <input
                    type="text"
                    value={form.address || ''}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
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
                  {editingClient ? 'Mettre à jour' : 'Enregistrer le Client'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Blacklist Reason Modal */}
      {blacklistTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-rose-200 w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-rose-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5" />
                <h3 className="font-bold text-sm">Inscrire sur la Liste Noire</h3>
              </div>
              <button
                type="button"
                onClick={() => setBlacklistTarget(null)}
                className="text-rose-100 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={confirmBlacklist} className="p-6 space-y-4">
              <p className="text-xs text-slate-600">
                Vous êtes sur le point de bloquer{' '}
                <strong className="text-slate-900">{blacklistTarget.fullName}</strong>. Toute
                nouvelle location sera automatiquement bloquée pour ce client.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Motif obligatoire *
                </label>
                <textarea
                  rows={3}
                  required
                  value={blacklistReason}
                  onChange={(e) => setBlacklistReason(e.target.value)}
                  placeholder="Ex: Dégâts non réglés, retard abusif, faux document..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBlacklistTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  Confirmer Liste Noire
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
