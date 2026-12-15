import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedData, type AppDataState } from '../data/seedData';
import { supabase } from '../supabaseClient';
import type {
  AgencySettings,
  CautionStatus,
  Client,
  ExpenseCategory,
  FuelLevel,
  MaintenanceRecord,
  Rental,
  Transaction,
  Vehicle,
} from '../types';
import { computeSystemAlerts, getEffectiveRentalStatus } from '../utils/alerts';
import { datesOverlap, generateId, todayISO } from '../utils/formatters';

export interface CreateRentalInput {
  vehicleId: string;
  clientId: string;
  startDate: string;
  endDate: string;
  dailyRate: number;
  totalAmount: number;
  advancePaid: number;
  cautionAmount: number;
  departureMileage: number;
  departureFuel: FuelLevel;
  notes?: string;
}

export interface ReturnRentalInput {
  rentalId: string;
  actualReturnDate: string;
  returnMileage: number;
  returnFuel: FuelLevel;
  damageNotes: string;
  extraKmFeeCharged: number;
  additionalPayment: number;
  cautionStatus: CautionStatus;
}

export interface AddMaintenanceInput {
  vehicleId: string;
  date: string;
  type: MaintenanceRecord['type'];
  mileageAtService: number;
  cost: number;
  notes: string;
  garageName?: string;
  putVehicleInMaintenance?: boolean;
  logExpense?: boolean;
}

export interface AddExpenseInput {
  date: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
}

interface AppContextValue {
  state: AppDataState;
  isLoading: boolean;
  alerts: ReturnType<typeof computeSystemAlerts>;
  createRental: (input: CreateRentalInput) => { ok: boolean; error?: string; rental?: Rental };
  startReservedRental: (rentalId: string) => void;
  returnRental: (input: ReturnRentalInput) => void;
  addVehicle: (vehicle: Omit<Vehicle, 'id'>) => void;
  updateVehicle: (vehicle: Vehicle) => void;
  deleteVehicle: (vehicleId: string) => { ok: boolean; error?: string };
  addClient: (client: Omit<Client, 'id' | 'createdAt'>) => Client;
  updateClient: (client: Client) => void;
  toggleClientBlacklist: (clientId: string, isBlacklisted: boolean, reason?: string) => void;
  addMaintenanceRecord: (input: AddMaintenanceInput) => void;
  addExpense: (input: AddExpenseInput) => void;
  updateSettings: (settings: AgencySettings) => void;
  resetDemoData: () => Promise<void>;
  checkVehicleAvailability: (
    vehicleId: string,
    startDate: string,
    endDate: string,
    ignoreRentalId?: string
  ) => { available: boolean; conflict?: Rental };
}

function mapSettingsToRow(s: AgencySettings) {
  return {
    id: 'default',
    agency_name: s.agencyName,
    phone: s.phone,
    address: s.address,
    wilaya: s.wilaya,
    rc_number: s.rcNumber,
    nif_number: s.nifNumber,
    default_daily_km_limit: s.defaultDailyKmLimit,
    extra_km_fee: s.extraKmFee,
  };
}

function mapRowToSettings(r: any): AgencySettings {
  return {
    agencyName: r.agency_name,
    phone: r.phone,
    address: r.address,
    wilaya: r.wilaya,
    rcNumber: r.rc_number,
    nifNumber: r.nif_number,
    defaultDailyKmLimit: r.default_daily_km_limit,
    extraKmFee: r.extra_km_fee,
  };
}

function mapVehicleToRow(v: Vehicle) {
  return {
    id: v.id,
    brand: v.brand,
    model: v.model,
    year: v.year,
    plate: v.plate,
    color: v.color,
    fuel: v.fuel,
    daily_rate: v.dailyRate,
    current_mileage: v.currentMileage,
    status: v.status,
    ownership: v.ownership,
    partner_name: v.partnerName ?? null,
    insurance_expiry: v.insuranceExpiry,
    technical_control_expiry: v.technicalControlExpiry,
    vignette_expiry: v.vignetteExpiry,
    oil_change_interval_km: v.oilChangeIntervalKm,
    last_oil_change_km: v.lastOilChangeKm,
  };
}

function mapRowToVehicle(r: any): Vehicle {
  return {
    id: r.id,
    brand: r.brand,
    model: r.model,
    year: r.year,
    plate: r.plate,
    color: r.color,
    fuel: r.fuel,
    dailyRate: r.daily_rate,
    currentMileage: r.current_mileage,
    status: r.status,
    ownership: r.ownership,
    partnerName: r.partner_name ?? undefined,
    insuranceExpiry: r.insurance_expiry,
    technicalControlExpiry: r.technical_control_expiry,
    vignetteExpiry: r.vignette_expiry,
    oilChangeIntervalKm: r.oil_change_interval_km,
    lastOilChangeKm: r.last_oil_change_km,
  };
}

function mapClientToRow(c: Client) {
  return {
    id: c.id,
    full_name: c.fullName,
    phone: c.phone,
    email: c.email ?? null,
    address: c.address ?? null,
    nin: c.nin,
    driver_license_number: c.driverLicenseNumber,
    driver_license_issue_date: c.driverLicenseIssueDate,
    passport_number: c.passportNumber ?? null,
    is_blacklisted: c.isBlacklisted,
    blacklist_reason: c.blacklistReason ?? null,
    created_at: c.createdAt,
  };
}

function mapRowToClient(r: any): Client {
  return {
    id: r.id,
    fullName: r.full_name,
    phone: r.phone,
    email: r.email ?? undefined,
    address: r.address ?? undefined,
    nin: r.nin,
    driverLicenseNumber: r.driver_license_number,
    driverLicenseIssueDate: r.driver_license_issue_date,
    passportNumber: r.passport_number ?? undefined,
    isBlacklisted: Boolean(r.is_blacklisted),
    blacklistReason: r.blacklist_reason ?? undefined,
    createdAt: r.created_at,
  };
}

function mapRentalToRow(r: Rental) {
  return {
    id: r.id,
    contract_number: r.contractNumber,
    vehicle_id: r.vehicleId,
    client_id: r.clientId,
    start_date: r.startDate,
    end_date: r.endDate,
    actual_return_date: r.actualReturnDate ?? null,
    daily_rate: r.dailyRate,
    total_amount: r.totalAmount,
    advance_paid: r.advancePaid,
    caution_amount: r.cautionAmount,
    caution_status: r.cautionStatus,
    departure_mileage: r.departureMileage,
    return_mileage: r.returnMileage ?? null,
    departure_fuel: r.departureFuel,
    return_fuel: r.returnFuel ?? null,
    status: r.status,
    notes: r.notes ?? null,
    damage_notes: r.damageNotes ?? null,
    extra_km_fee_charged: r.extraKmFeeCharged ?? null,
    created_at: r.createdAt,
  };
}

function mapRowToRental(r: any): Rental {
  return {
    id: r.id,
    contractNumber: r.contract_number,
    vehicleId: r.vehicle_id,
    clientId: r.client_id,
    startDate: r.start_date,
    endDate: r.end_date,
    actualReturnDate: r.actual_return_date ?? undefined,
    dailyRate: r.daily_rate,
    totalAmount: r.total_amount,
    advancePaid: r.advance_paid,
    cautionAmount: r.caution_amount,
    cautionStatus: r.caution_status,
    departureMileage: r.departure_mileage,
    returnMileage: r.return_mileage ?? undefined,
    departureFuel: r.departure_fuel,
    returnFuel: r.return_fuel ?? undefined,
    status: r.status,
    notes: r.notes ?? undefined,
    damageNotes: r.damage_notes ?? undefined,
    extraKmFeeCharged: r.extra_km_fee_charged ?? undefined,
    createdAt: r.created_at,
  };
}

function mapMaintenanceToRow(m: MaintenanceRecord) {
  return {
    id: m.id,
    vehicle_id: m.vehicleId,
    date: m.date,
    type: m.type,
    mileage_at_service: m.mileageAtService,
    cost: m.cost,
    notes: m.notes,
    garage_name: m.garageName ?? null,
  };
}

function mapRowToMaintenance(r: any): MaintenanceRecord {
  return {
    id: r.id,
    vehicleId: r.vehicle_id,
    date: r.date,
    type: r.type,
    mileageAtService: r.mileage_at_service,
    cost: r.cost,
    notes: r.notes,
    garageName: r.garage_name ?? undefined,
  };
}

function mapTransactionToRow(t: Transaction) {
  return {
    id: t.id,
    date: t.date,
    type: t.type,
    category: t.category,
    amount: t.amount,
    description: t.description,
    reference_id: t.referenceId ?? null,
  };
}

function mapRowToTransaction(r: any): Transaction {
  return {
    id: r.id,
    date: r.date,
    type: r.type,
    category: r.category,
    amount: r.amount,
    description: r.description,
    referenceId: r.reference_id ?? undefined,
  };
}

async function seedDatabaseIfEmpty(seed: AppDataState) {
  await supabase.from('agency_settings').upsert(mapSettingsToRow(seed.settings));
  if (seed.vehicles.length) {
    await supabase.from('vehicles').upsert(seed.vehicles.map(mapVehicleToRow));
  }
  if (seed.clients.length) {
    await supabase.from('clients').upsert(seed.clients.map(mapClientToRow));
  }
  if (seed.rentals.length) {
    await supabase.from('rentals').upsert(seed.rentals.map(mapRentalToRow));
  }
  if (seed.maintenanceRecords.length) {
    await supabase
      .from('maintenance_records')
      .upsert(seed.maintenanceRecords.map(mapMaintenanceToRow));
  }
  if (seed.transactions.length) {
    await supabase.from('transactions').upsert(seed.transactions.map(mapTransactionToRow));
  }
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppDataState>(() => createSeedData());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadFromSupabase() {
      setIsLoading(true);
      try {
        const [
          { data: settingsRows },
          { data: vehicleRows },
          { data: clientRows },
          { data: rentalRows },
          { data: maintenanceRows },
          { data: transactionRows },
        ] = await Promise.all([
          supabase.from('agency_settings').select('*').eq('id', 'default').maybeSingle(),
          supabase.from('vehicles').select('*'),
          supabase.from('clients').select('*'),
          supabase.from('rentals').select('*'),
          supabase.from('maintenance_records').select('*'),
          supabase.from('transactions').select('*'),
        ]);

        const hasExistingSettings = Boolean(settingsRows);
        const hasExistingVehicles = Array.isArray(vehicleRows) && vehicleRows.length > 0;
        const hasExistingRentals = Array.isArray(rentalRows) && rentalRows.length > 0;

        if (!hasExistingSettings && !hasExistingVehicles && !hasExistingRentals) {
          const seed = createSeedData();
          await seedDatabaseIfEmpty(seed);
          if (active) {
            setState(seed);
          }
          return;
        }

        const fallback = createSeedData();
        if (active) {
          setState({
            settings: settingsRows ? mapRowToSettings(settingsRows) : fallback.settings,
            vehicles: (vehicleRows ?? []).map(mapRowToVehicle),
            clients: (clientRows ?? []).map(mapRowToClient),
            rentals: (rentalRows ?? []).map(mapRowToRental),
            maintenanceRecords: (maintenanceRows ?? []).map(mapRowToMaintenance),
            transactions: (transactionRows ?? []).map(mapRowToTransaction),
          });
        }
      } catch (err) {
        console.error('Failed to load from Supabase:', err);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadFromSupabase();
    return () => {
      active = false;
    };
  }, []);

  const normalizedRentals = useMemo(
    () =>
      state.rentals.map((r) => ({
        ...r,
        status: getEffectiveRentalStatus(r),
      })),
    [state.rentals]
  );

  const normalizedState = useMemo(
    () => ({
      ...state,
      rentals: normalizedRentals,
    }),
    [state, normalizedRentals]
  );

  const alerts = useMemo(
    () => computeSystemAlerts(normalizedState.vehicles, normalizedState.rentals),
    [normalizedState.vehicles, normalizedState.rentals]
  );

  const checkVehicleAvailability = (
    vehicleId: string,
    startDate: string,
    endDate: string,
    ignoreRentalId?: string
  ) => {
    const conflict = normalizedState.rentals.find(
      (r) =>
        r.id !== ignoreRentalId &&
        r.vehicleId === vehicleId &&
        r.status !== 'Terminée' &&
        datesOverlap(startDate, endDate, r.startDate, r.endDate)
    );
    return { available: !conflict, conflict };
  };

  const createRental: AppContextValue['createRental'] = (input) => {
    const client = state.clients.find((c) => c.id === input.clientId);
    if (!client) return { ok: false, error: 'Client introuvable.' };
    if (client.isBlacklisted) {
      return {
        ok: false,
        error: `Client sur Liste Noire : ${client.blacklistReason || 'Location bloquée.'}`,
      };
    }

    const vehicle = state.vehicles.find((v) => v.id === input.vehicleId);
    if (!vehicle) return { ok: false, error: 'Véhicule introuvable.' };
    if (vehicle.status === 'Maintenance') {
      return {
        ok: false,
        error: 'Ce véhicule est actuellement en maintenance.',
      };
    }

    const avail = checkVehicleAvailability(
      input.vehicleId,
      input.startDate,
      input.endDate
    );
    if (!avail.available && avail.conflict) {
      return {
        ok: false,
        error: `Conflit de dates avec le contrat ${avail.conflict.contractNumber} (${avail.conflict.startDate} → ${avail.conflict.endDate}).`,
      };
    }

    const today = todayISO();
    const isActiveNow = input.startDate <= today;
    const status: Rental['status'] =
      input.endDate < today ? 'En retard' : isActiveNow ? 'En cours' : 'Réservée';

    const nextSeq = 100 + state.rentals.length + 1;
    const year = today.slice(0, 4);
    const contractNumber = `CTR-${year}-${String(nextSeq).padStart(3, '0')}`;

    const newRental: Rental = {
      id: generateId('loc'),
      contractNumber,
      vehicleId: input.vehicleId,
      clientId: input.clientId,
      startDate: input.startDate,
      endDate: input.endDate,
      dailyRate: input.dailyRate,
      totalAmount: input.totalAmount,
      advancePaid: input.advancePaid,
      cautionAmount: input.cautionAmount,
      cautionStatus: 'Détenue',
      departureMileage: input.departureMileage,
      departureFuel: input.departureFuel,
      status,
      notes: input.notes,
      createdAt: today,
    };

    const addedTransactions: Transaction[] = [];
    if (input.advancePaid > 0) {
      addedTransactions.push({
        id: generateId('trx'),
        date: today,
        type: 'Revenu',
        category: 'Location',
        amount: input.advancePaid,
        description: `${isActiveNow ? 'Avance contrat' : 'Avance réservation'} ${contractNumber} (${vehicle.brand} ${vehicle.model})`,
        referenceId: newRental.id,
      });
    }

    const updatedVehicle: Vehicle | null = isActiveNow
      ? {
          ...vehicle,
          status: 'Louée',
          currentMileage: Math.max(vehicle.currentMileage, input.departureMileage),
        }
      : null;

    setState((prev) => ({
      ...prev,
      rentals: [newRental, ...prev.rentals],
      vehicles: updatedVehicle
        ? prev.vehicles.map((v) => (v.id === updatedVehicle.id ? updatedVehicle : v))
        : prev.vehicles,
      transactions: [...addedTransactions, ...prev.transactions],
    }));

    void (async () => {
      await supabase.from('rentals').insert(mapRentalToRow(newRental));
      if (updatedVehicle) {
        await supabase.from('vehicles').upsert(mapVehicleToRow(updatedVehicle));
      }
      if (addedTransactions.length) {
        await supabase
          .from('transactions')
          .insert(addedTransactions.map(mapTransactionToRow));
      }
    })();

    return { ok: true, rental: newRental };
  };

  const startReservedRental = (rentalId: string) => {
    const rental = state.rentals.find((r) => r.id === rentalId);
    if (!rental) return;
    const vehicle = state.vehicles.find((v) => v.id === rental.vehicleId);

    setState((prev) => ({
      ...prev,
      rentals: prev.rentals.map((r) =>
        r.id === rentalId ? { ...r, status: 'En cours' } : r
      ),
      vehicles: prev.vehicles.map((v) =>
        v.id === rental.vehicleId ? { ...v, status: 'Louée' } : v
      ),
    }));

    void (async () => {
      await supabase.from('rentals').update({ status: 'En cours' }).eq('id', rentalId);
      if (vehicle) {
        await supabase
          .from('vehicles')
          .update({ status: 'Louée' })
          .eq('id', rental.vehicleId);
      }
    })();
  };

  const returnRental = (input: ReturnRentalInput) => {
    const rental = state.rentals.find((r) => r.id === input.rentalId);
    if (!rental) return;
    const vehicle = state.vehicles.find((v) => v.id === rental.vehicleId);

    const addedTransactions: Transaction[] = [];
    if (input.additionalPayment > 0) {
      addedTransactions.push({
        id: generateId('trx'),
        date: input.actualReturnDate,
        type: 'Revenu',
        category: 'Location',
        amount: input.additionalPayment,
        description: `Solde clôture contrat ${rental.contractNumber} (${vehicle ? `${vehicle.brand} ${vehicle.model}` : ''})`,
        referenceId: rental.id,
      });
    }

    if (input.cautionStatus === 'Retenue' && rental.cautionAmount > 0) {
      addedTransactions.push({
        id: generateId('trx'),
        date: input.actualReturnDate,
        type: 'Revenu',
        category: 'Caution retenue',
        amount: rental.cautionAmount,
        description: `Caution retenue — contrat ${rental.contractNumber}`,
        referenceId: rental.id,
      });
    }

    const updatedTotal = rental.totalAmount + (input.extraKmFeeCharged || 0);
    const updatedPaid = rental.advancePaid + (input.additionalPayment || 0);

    const updatedRental: Rental = {
      ...rental,
      status: 'Terminée',
      actualReturnDate: input.actualReturnDate,
      returnMileage: input.returnMileage,
      returnFuel: input.returnFuel,
      damageNotes: input.damageNotes,
      extraKmFeeCharged: input.extraKmFeeCharged,
      totalAmount: updatedTotal,
      advancePaid: updatedPaid,
      cautionStatus: input.cautionStatus,
    };

    const updatedVehicle: Vehicle | null = vehicle
      ? {
          ...vehicle,
          currentMileage: Math.max(vehicle.currentMileage, input.returnMileage),
          status: vehicle.status === 'Maintenance' ? 'Maintenance' : 'Disponible',
        }
      : null;

    setState((prev) => ({
      ...prev,
      rentals: prev.rentals.map((r) => (r.id === input.rentalId ? updatedRental : r)),
      vehicles: updatedVehicle
        ? prev.vehicles.map((v) => (v.id === updatedVehicle.id ? updatedVehicle : v))
        : prev.vehicles,
      transactions: [...addedTransactions, ...prev.transactions],
    }));

    void (async () => {
      await supabase
        .from('rentals')
        .update(mapRentalToRow(updatedRental))
        .eq('id', input.rentalId);
      if (updatedVehicle) {
        await supabase.from('vehicles').upsert(mapVehicleToRow(updatedVehicle));
      }
      if (addedTransactions.length) {
        await supabase
          .from('transactions')
          .insert(addedTransactions.map(mapTransactionToRow));
      }
    })();
  };

  const addVehicle = (vehicle: Omit<Vehicle, 'id'>) => {
    const newVehicle: Vehicle = { ...vehicle, id: generateId('veh') };
    setState((prev) => ({
      ...prev,
      vehicles: [newVehicle, ...prev.vehicles],
    }));

    void (async () => {
      const { error } = await supabase
        .from('vehicles')
        .insert(mapVehicleToRow(newVehicle));

      if (error) {
        console.error('Supabase addVehicle error:', error);
        alert(`Erreur ajout véhicule : ${error.message}`);
        setState((prev) => ({
          ...prev,
          vehicles: prev.vehicles.filter((v) => v.id !== newVehicle.id),
        }));
      }
    })();
  };

  const updateVehicle = (vehicle: Vehicle) => {
    setState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) => (v.id === vehicle.id ? vehicle : v)),
    }));

    void (async () => {
      const { error } = await supabase
        .from('vehicles')
        .upsert(mapVehicleToRow(vehicle));

      if (error) {
        console.error('Supabase updateVehicle error:', error);
        alert(`Erreur mise à jour véhicule : ${error.message}`);
      }
    })();
  };

  const deleteVehicle: AppContextValue['deleteVehicle'] = (vehicleId) => {
    const hasActiveRental = normalizedState.rentals.some(
      (r) => r.vehicleId === vehicleId && r.status !== 'Terminée'
    );
    if (hasActiveRental) {
      return {
        ok: false,
        error: 'Impossible de supprimer un véhicule ayant une location ou réservation active.',
      };
    }

    setState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.filter((v) => v.id !== vehicleId),
      rentals: prev.rentals.filter((r) => r.vehicleId !== vehicleId),
      maintenanceRecords: prev.maintenanceRecords.filter((m) => m.vehicleId !== vehicleId),
    }));

    void (async () => {
      await supabase.from('maintenance_records').delete().eq('vehicle_id', vehicleId);
      await supabase.from('rentals').delete().eq('vehicle_id', vehicleId);
      const { error } = await supabase.from('vehicles').delete().eq('id', vehicleId);
      if (error) {
        console.error('Supabase deleteVehicle error:', error);
        alert(`Erreur suppression véhicule : ${error.message}`);
      }
    })();

    return { ok: true };
  };

  const addClient = (client: Omit<Client, 'id' | 'createdAt'>): Client => {
    const newClient: Client = {
      ...client,
      id: generateId('cli'),
      createdAt: todayISO(),
    };
    setState((prev) => ({
      ...prev,
      clients: [newClient, ...prev.clients],
    }));
    void supabase.from('clients').insert(mapClientToRow(newClient));
    return newClient;
  };

  const updateClient = (client: Client) => {
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === client.id ? client : c)),
    }));
    void supabase.from('clients').upsert(mapClientToRow(client));
  };

  const toggleClientBlacklist = (
    clientId: string,
    isBlacklisted: boolean,
    reason?: string
  ) => {
    const nextReason = isBlacklisted ? reason || 'Non spécifié' : undefined;
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId
          ? {
              ...c,
              isBlacklisted,
              blacklistReason: nextReason,
            }
          : c
      ),
    }));
    void supabase
      .from('clients')
      .update({
        is_blacklisted: isBlacklisted,
        blacklist_reason: nextReason ?? null,
      })
      .eq('id', clientId);
  };

  const addMaintenanceRecord = (input: AddMaintenanceInput) => {
    const vehicle = state.vehicles.find((v) => v.id === input.vehicleId);
    const newRecord: MaintenanceRecord = {
      id: generateId('mnt'),
      vehicleId: input.vehicleId,
      date: input.date,
      type: input.type,
      mileageAtService: input.mileageAtService,
      cost: input.cost,
      notes: input.notes,
      garageName: input.garageName,
    };

    const addedTransactions: Transaction[] = [];
    if (input.logExpense !== false && input.cost > 0) {
      addedTransactions.push({
        id: generateId('trx'),
        date: input.date,
        type: 'Dépense',
        category: 'Réparation',
        amount: input.cost,
        description: `${input.type} — ${vehicle ? `${vehicle.brand} ${vehicle.model} (${vehicle.plate})` : ''}`,
        referenceId: newRecord.id,
      });
    }

    const updatedVehicle: Vehicle | null = vehicle
      ? {
          ...vehicle,
          currentMileage: Math.max(vehicle.currentMileage, input.mileageAtService),
          lastOilChangeKm:
            input.type === 'Vidange'
              ? input.mileageAtService
              : vehicle.lastOilChangeKm,
          status: input.putVehicleInMaintenance
            ? 'Maintenance'
            : vehicle.status === 'Maintenance'
              ? 'Disponible'
              : vehicle.status,
        }
      : null;

    setState((prev) => ({
      ...prev,
      maintenanceRecords: [newRecord, ...prev.maintenanceRecords],
      vehicles: updatedVehicle
        ? prev.vehicles.map((v) => (v.id === updatedVehicle.id ? updatedVehicle : v))
        : prev.vehicles,
      transactions: [...addedTransactions, ...prev.transactions],
    }));

    void (async () => {
      await supabase.from('maintenance_records').insert(mapMaintenanceToRow(newRecord));
      if (updatedVehicle) {
        await supabase.from('vehicles').upsert(mapVehicleToRow(updatedVehicle));
      }
      if (addedTransactions.length) {
        await supabase
          .from('transactions')
          .insert(addedTransactions.map(mapTransactionToRow));
      }
    })();
  };

  const addExpense = (input: AddExpenseInput) => {
    const trx: Transaction = {
      id: generateId('trx'),
      date: input.date,
      type: 'Dépense',
      category: input.category,
      amount: input.amount,
      description: input.description,
    };
    setState((prev) => ({
      ...prev,
      transactions: [trx, ...prev.transactions],
    }));
    void supabase.from('transactions').insert(mapTransactionToRow(trx));
  };

  const updateSettings = (settings: AgencySettings) => {
    setState((prev) => ({ ...prev, settings }));
    void supabase.from('agency_settings').upsert(mapSettingsToRow(settings));
  };

  const resetDemoData = async () => {
    setIsLoading(true);
    try {
      await supabase.from('transactions').delete().neq('id', '');
      await supabase.from('maintenance_records').delete().neq('id', '');
      await supabase.from('rentals').delete().neq('id', '');
      await supabase.from('clients').delete().neq('id', '');
      await supabase.from('vehicles').delete().neq('id', '');
      await supabase.from('agency_settings').delete().eq('id', 'default');

      const fresh = createSeedData();
      await seedDatabaseIfEmpty(fresh);
      setState(fresh);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AppContext.Provider
      value={{
        state: normalizedState,
        isLoading,
        alerts,
        createRental,
        startReservedRental,
        returnRental,
        addVehicle,
        updateVehicle,
        deleteVehicle,
        addClient,
        updateClient,
        toggleClientBlacklist,
        addMaintenanceRecord,
        addExpense,
        updateSettings,
        resetDemoData,
        checkVehicleAvailability,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}
