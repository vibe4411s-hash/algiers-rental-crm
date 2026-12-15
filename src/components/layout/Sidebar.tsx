import React from 'react';
import {
  CalendarDays,
  Car,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Settings,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { NavSection } from '../../types';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { state, alerts } = useAppStore();

  const navItems: Array<{
    id: NavSection;
    label: string;
    icon: React.ReactNode;
    badgeCount?: number;
    badgeTone?: 'red' | 'amber';
  }> = [
    {
      id: 'dashboard',
      label: 'Tableau de Bord',
      icon: <LayoutDashboard className="h-4 w-4 shrink-0" strokeWidth={1.75} />,
      badgeCount: alerts.totalUrgentCount > 0 ? alerts.totalUrgentCount : undefined,
      badgeTone: alerts.overdueRentals.length > 0 ? 'red' : 'amber',
    },
    {
      id: 'planning',
      label: 'Planning',
      icon: <CalendarDays className="h-4 w-4 shrink-0" strokeWidth={1.75} />,
    },
    {
      id: 'rentals',
      label: 'Locations & Contrats',
      icon: <FileText className="h-4 w-4 shrink-0" strokeWidth={1.75} />,
      badgeCount: alerts.rentalsBadgeCount > 0 ? alerts.rentalsBadgeCount : undefined,
      badgeTone: 'red',
    },
    {
      id: 'fleet',
      label: 'Parc Automobile',
      icon: <Car className="h-4 w-4 shrink-0" strokeWidth={1.75} />,
      badgeCount: alerts.fleetBadgeCount > 0 ? alerts.fleetBadgeCount : undefined,
      badgeTone: alerts.docAlerts.some((d) => d.health === 'expired')
        ? 'red'
        : 'amber',
    },
    {
      id: 'clients',
      label: 'Clients',
      icon: <Users className="h-4 w-4 shrink-0" strokeWidth={1.75} />,
    },
    {
      id: 'maintenance',
      label: 'Entretien & Alertes',
      icon: <Wrench className="h-4 w-4 shrink-0" strokeWidth={1.75} />,
      badgeCount:
        alerts.maintenanceBadgeCount > 0 ? alerts.maintenanceBadgeCount : undefined,
      badgeTone: alerts.oilAlerts.some((o) => o.status === 'due')
        ? 'red'
        : 'amber',
    },
    {
      id: 'finance',
      label: 'Caisse & Finances',
      icon: <Wallet className="h-4 w-4 shrink-0" strokeWidth={1.75} />,
    },
  ];

  const handleNavClick = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const renderBadge = (count?: number, tone: 'red' | 'amber' = 'red') => {
    if (!count) return null;
    const cls =
      tone === 'red'
        ? 'bg-rose-500/90 text-white'
        : 'bg-amber-400/90 text-zinc-950';
    return (
      <span
        className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-semibold tabular-nums ${cls}`}
      >
        {count}
      </span>
    );
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs lg:hidden no-print"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex flex-col bg-[#09090b] text-zinc-300 border-r border-zinc-800/80 transition-all duration-200 ${
          collapsed ? 'lg:w-[68px]' : 'lg:w-60'
        } ${
          mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header with compact minimal SVG mark */}
        <div className="flex items-center justify-between h-14 px-3.5 border-b border-zinc-800/80 shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white shrink-0 shadow-xs">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-3.5 w-3.5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 17h14M6 17l1.5-5.5A2 2 0 0 1 9.4 10h5.2a2 2 0 0 1 1.9 1.5L18 17" />
                <circle cx="8" cy="17" r="1.5" />
                <circle cx="16" cy="17" r="1.5" />
              </svg>
            </div>
            {(!collapsed || mobileOpen) && (
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-white truncate tracking-tight leading-tight">
                  AutoGest
                </p>
                <p className="text-[10px] text-zinc-500 truncate">
                  {state.settings.agencyName}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:inline-flex items-center justify-center h-6 w-6 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/80 transition-colors cursor-pointer"
            title={collapsed ? 'Déplier le menu' : 'Réduire le menu'}
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden inline-flex items-center justify-center h-7 w-7 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                title={collapsed ? item.label : undefined}
                className={`group relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-500/18 to-blue-500/5 text-white border border-sky-400/25'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 border border-transparent'
                } ${collapsed && !mobileOpen ? 'justify-center' : 'justify-between'}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={
                      isActive
                        ? 'text-sky-400'
                        : 'text-zinc-500 group-hover:text-zinc-200'
                    }
                  >
                    {item.icon}
                  </span>
                  {(!collapsed || mobileOpen) && (
                    <span className="truncate">{item.label}</span>
                  )}
                </div>

                {(!collapsed || mobileOpen) &&
                  renderBadge(item.badgeCount, item.badgeTone)}

                {collapsed && !mobileOpen && item.badgeCount ? (
                  <span
                    className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ring-2 ring-[#09090b] ${
                      item.badgeTone === 'red' ? 'bg-rose-500' : 'bg-amber-400'
                    }`}
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Bottom Utility: Paramètres */}
        <div className="p-2.5 border-t border-zinc-800/80 shrink-0 space-y-1.5">
          <button
            type="button"
            onClick={() => handleNavClick('settings')}
            title={collapsed ? 'Paramètres' : undefined}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-all cursor-pointer ${
              activeSection === 'settings'
                ? 'bg-gradient-to-r from-sky-500/18 to-blue-500/5 text-white border border-sky-400/25'
                : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 border border-transparent'
            } ${collapsed && !mobileOpen ? 'justify-center' : ''}`}
          >
            <Settings
              className={`h-4 w-4 shrink-0 ${
                activeSection === 'settings' ? 'text-sky-400' : 'text-zinc-500'
              }`}
              strokeWidth={1.75}
            />
            {(!collapsed || mobileOpen) && <span>Paramètres</span>}
          </button>

          {(!collapsed || mobileOpen) && (
            <div className="px-2.5 py-1.5 rounded-lg bg-zinc-900/90 border border-zinc-800/80 text-[11px] text-zinc-500 flex items-center justify-between">
              <span className="truncate">{state.settings.wilaya}</span>
              <span className="inline-flex items-center gap-1 text-sky-400 font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                DZ
              </span>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
