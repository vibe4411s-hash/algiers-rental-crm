import React, { useState } from 'react';
import { Bell, Menu, Moon, Plus, Sun } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { NavSection } from '../../types';

interface HeaderProps {
  activeSection: NavSection;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  onOpenNewRental: () => void;
  onNavigate: (section: NavSection) => void;
}

const SECTION_META: Record<NavSection, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Tableau de Bord',
    subtitle: 'Activité du jour et suivi des échéances',
  },
  planning: {
    title: 'Planning & Calendrier',
    subtitle: 'Disponibilité mensuelle de la flotte',
  },
  rentals: {
    title: 'Locations & Contrats',
    subtitle: 'Contrats actifs, retours et cautions',
  },
  fleet: {
    title: 'Parc Automobile',
    subtitle: 'Véhicules et documents administratifs',
  },
  clients: {
    title: 'Clients',
    subtitle: 'Dossiers NIN, permis, WhatsApp et liste noire',
  },
  maintenance: {
    title: 'Entretien & Alertes',
    subtitle: 'Suivi des vidanges et interventions',
  },
  finance: {
    title: 'Caisse & Finances',
    subtitle: 'Revenus mensuels, locations associées et dépenses',
  },
  settings: {
    title: 'Paramètres',
    subtitle: 'Identité de l’agence et tarification kilométrique',
  },
};

export const Header: React.FC<HeaderProps> = ({
  activeSection,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  onOpenNewRental,
  onNavigate,
}) => {
  const { alerts } = useAppStore();
  const meta = SECTION_META[activeSection];

  const [formattedDate] = useState(() =>
    new Intl.DateTimeFormat('fr-DZ', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date())
  );

  return (
    <header className="no-print sticky top-0 z-30 h-14 bg-white/85 dark:bg-[#09090b]/85 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800/80 px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden inline-flex items-center justify-center h-8 w-8 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <h1 className="text-[15px] font-semibold text-zinc-950 dark:text-white tracking-tight truncate">
            {meta.title}
          </h1>
          <p className="hidden sm:block text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden md:inline-block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 capitalize px-2.5 py-1 rounded-md border border-zinc-200/70 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
          {formattedDate}
        </span>

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-medium cursor-pointer"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-sky-400" />
              <span className="hidden sm:inline">Clair</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-zinc-700" />
              <span className="hidden sm:inline">Sombre</span>
            </>
          )}
        </button>

        {alerts.totalUrgentCount > 0 && (
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="relative inline-flex items-center justify-center h-8 w-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            title={`${alerts.totalUrgentCount} alerte(s) urgente(s)`}
          >
            <Bell className="h-3.5 w-3.5" />
            <span className="absolute -top-1 -right-1 inline-flex items-center justify-center h-4 min-w-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-semibold tabular-nums">
              {alerts.totalUrgentCount}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenNewRental}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-xs font-semibold shadow-xs cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Nouvelle Location</span>
          <span className="sm:hidden">Location</span>
        </button>
      </div>
    </header>
  );
};
