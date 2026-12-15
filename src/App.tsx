import { useEffect, useState } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { ContractPrintModal } from './components/modals/ContractPrintModal';
import { NewRentalModal } from './components/modals/NewRentalModal';
import { ReturnVehicleModal } from './components/modals/ReturnVehicleModal';
import { ClientsView } from './components/views/ClientsView';
import { DashboardView } from './components/views/DashboardView';
import { FinanceView } from './components/views/FinanceView';
import { FleetView } from './components/views/FleetView';
import { MaintenanceView } from './components/views/MaintenanceView';
import { PlanningView } from './components/views/PlanningView';
import { RentalsView } from './components/views/RentalsView';
import { SettingsView } from './components/views/SettingsView';
import { AppProvider } from './store/useAppStore';
import type { NavSection, Rental } from './types';

const THEME_STORAGE_KEY = 'autogest_dz_theme';

function AppShell() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  // Shared modals state
  const [newRentalModal, setNewRentalModal] = useState<{
    open: boolean;
    vehicleId?: string;
    startDate?: string;
  }>({ open: false });

  const [returnModalRental, setReturnModalRental] = useState<Rental | null>(null);
  const [printModalState, setPrintModalState] = useState<{
    rental: Rental;
    justCreated?: boolean;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const openNewRental = (vehicleId?: string, startDate?: string) => {
    setNewRentalModal({ open: true, vehicleId, startDate });
  };

  const handlePlanningSelectRental = (rental: Rental) => {
    if (rental.status === 'En cours' || rental.status === 'En retard') {
      setReturnModalRental(rental);
    } else {
      setPrintModalState({ rental });
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f5fb] dark:bg-[#090d16] text-slate-900 dark:text-slate-100 transition-colors">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div
        className={`transition-all duration-200 flex flex-col min-h-screen ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-68'
        }`}
      >
        <Header
          activeSection={activeSection}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenNewRental={() => openNewRental()}
          onNavigate={setActiveSection}
        />

        <main className="no-print flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          <div key={activeSection} className="animate-page-enter">
            {activeSection === 'dashboard' && (
              <DashboardView
                onNavigate={setActiveSection}
                onOpenReturnModal={(r) => setReturnModalRental(r)}
                onOpenPrintModal={(r) => setPrintModalState({ rental: r })}
              />
            )}

            {activeSection === 'planning' && (
              <PlanningView
                onCellClickNewRental={(vehicleId, startDate) =>
                  openNewRental(vehicleId, startDate)
                }
                onSelectRental={handlePlanningSelectRental}
              />
            )}

            {activeSection === 'rentals' && (
              <RentalsView
                onOpenNewRental={() => openNewRental()}
                onOpenReturnModal={(r) => setReturnModalRental(r)}
                onOpenPrintModal={(r) => setPrintModalState({ rental: r })}
              />
            )}

            {activeSection === 'fleet' && <FleetView />}

            {activeSection === 'clients' && <ClientsView />}

            {activeSection === 'maintenance' && <MaintenanceView />}

            {activeSection === 'finance' && (
              <FinanceView
                onOpenPrintModal={(r) => setPrintModalState({ rental: r })}
              />
            )}

            {activeSection === 'settings' && <SettingsView />}
          </div>
        </main>
      </div>

      {/* Global Toast */}
      {toastMessage && (
        <div className="no-print animate-toast fixed bottom-5 right-5 z-50 bg-slate-900 dark:bg-indigo-950 text-white px-4 py-3 rounded-xl shadow-xl border border-indigo-500/40 text-xs font-semibold">
          {toastMessage}
        </div>
      )}

      {/* Modals */}
      {newRentalModal.open && (
        <NewRentalModal
          key={`${newRentalModal.vehicleId || 'any'}-${newRentalModal.startDate || 'today'}`}
          isOpen={newRentalModal.open}
          prefillVehicleId={newRentalModal.vehicleId}
          prefillStartDate={newRentalModal.startDate}
          onClose={() => setNewRentalModal({ open: false })}
          onSuccess={(createdRental) => {
            showToast(`Contrat ${createdRental.contractNumber} enregistré avec succès.`);
            setPrintModalState({ rental: createdRental, justCreated: true });
          }}
        />
      )}

      {returnModalRental && (
        <ReturnVehicleModal
          key={returnModalRental.id}
          rental={returnModalRental}
          onClose={() => setReturnModalRental(null)}
        />
      )}

      <ContractPrintModal
        rental={printModalState?.rental || null}
        justCreated={printModalState?.justCreated}
        onClose={() => setPrintModalState(null)}
      />
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
