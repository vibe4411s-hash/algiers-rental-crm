export type FuelType = 'Essence' | 'Diesel' | 'GPL';

export type VehicleStatus = 'Disponible' | 'Louée' | 'Maintenance';

export type OwnershipType = 'Propre' | 'Sous-location';

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  year: number;
  plate: string;
  color: string;
  fuel: FuelType;
  dailyRate: number;
  currentMileage: number;
  status: VehicleStatus;
  ownership: OwnershipType;
  partnerName?: string;
  insuranceExpiry: string; // YYYY-MM-DD
  technicalControlExpiry: string; // YYYY-MM-DD
  vignetteExpiry: string; // YYYY-MM-DD
  oilChangeIntervalKm: number;
  lastOilChangeKm: number;
}

export interface Client {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  nin: string; // Numéro d'Identification Nationale
  driverLicenseNumber: string;
  driverLicenseIssueDate: string; // YYYY-MM-DD
  passportNumber?: string;
  isBlacklisted: boolean;
  blacklistReason?: string;
  createdAt: string;
}

export type CautionStatus = 'Détenue' | 'Restituée' | 'Retenue';

export type RentalStatus = 'En cours' | 'Réservée' | 'En retard' | 'Terminée';

export type FuelLevel = 'Réserve' | '1/4' | '1/2' | '3/4' | 'Plein';

export interface Rental {
  id: string;
  contractNumber: string;
  vehicleId: string;
  clientId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  actualReturnDate?: string;
  dailyRate: number;
  totalAmount: number;
  advancePaid: number;
  cautionAmount: number;
  cautionStatus: CautionStatus;
  departureMileage: number;
  returnMileage?: number;
  departureFuel: FuelLevel;
  returnFuel?: FuelLevel;
  status: RentalStatus;
  damageNotes?: string;
  extraKmFeeCharged?: number;
  notes?: string;
  createdAt: string;
}

export type MaintenanceType =
  | 'Vidange'
  | 'Pneus'
  | 'Freins'
  | 'Chaîne de distribution'
  | 'Réparation';

export interface MaintenanceRecord {
  id: string;
  vehicleId: string;
  date: string; // YYYY-MM-DD
  type: MaintenanceType;
  mileageAtService: number;
  cost: number;
  notes: string;
  garageName?: string;
}

export type ExpenseCategory =
  | 'Lavage'
  | 'Carburant'
  | 'Réparation'
  | 'Assurance'
  | 'Loyer'
  | 'Autre';

export type TransactionType = 'Revenu' | 'Dépense';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: string;
  amount: number;
  description: string;
  referenceId?: string;
}

export interface AgencySettings {
  agencyName: string;
  phone: string;
  address: string;
  wilaya: string;
  rcNumber: string;
  nifNumber: string;
  defaultDailyKmLimit: number;
  extraKmFee: number;
}

export type NavSection =
  | 'dashboard'
  | 'planning'
  | 'rentals'
  | 'fleet'
  | 'clients'
  | 'maintenance'
  | 'finance'
  | 'settings';
