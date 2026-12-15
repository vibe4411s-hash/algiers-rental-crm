import type { Rental, Vehicle } from '../types';
import { diffDaysFromToday, todayISO } from './formatters';

export type DocHealth = 'ok' | 'warning' | 'expired';

export interface DocumentAlertItem {
  vehicleId: string;
  vehicleLabel: string;
  plate: string;
  docName: 'Assurance' | 'Contrôle Technique' | 'Vignette';
  expiryDate: string;
  daysLeft: number;
  health: DocHealth;
}

export interface OilAlertItem {
  vehicleId: string;
  vehicleLabel: string;
  plate: string;
  currentMileage: number;
  nextOilChangeKm: number;
  kmRemaining: number;
  percentUsed: number;
  status: 'ok' | 'soon' | 'due';
}

export function getDocumentHealth(expiryDate: string): {
  health: DocHealth;
  daysLeft: number;
} {
  const daysLeft = diffDaysFromToday(expiryDate);
  if (daysLeft < 0) return { health: 'expired', daysLeft };
  if (daysLeft < 15) return { health: 'warning', daysLeft };
  return { health: 'ok', daysLeft };
}

export function getOilChangeStatus(vehicle: Vehicle): OilAlertItem {
  const nextOilChangeKm = vehicle.lastOilChangeKm + vehicle.oilChangeIntervalKm;
  const kmSinceLast = Math.max(0, vehicle.currentMileage - vehicle.lastOilChangeKm);
  const kmRemaining = nextOilChangeKm - vehicle.currentMileage;
  const percentUsed = Math.min(
    100,
    Math.round((kmSinceLast / Math.max(1, vehicle.oilChangeIntervalKm)) * 100)
  );
  let status: 'ok' | 'soon' | 'due' = 'ok';
  if (kmRemaining <= 0) {
    status = 'due';
  } else if (kmRemaining <= 1000) {
    status = 'soon';
  }

  return {
    vehicleId: vehicle.id,
    vehicleLabel: `${vehicle.brand} ${vehicle.model}`,
    plate: vehicle.plate,
    currentMileage: vehicle.currentMileage,
    nextOilChangeKm,
    kmRemaining,
    percentUsed,
    status,
  };
}

export function getEffectiveRentalStatus(rental: Rental): Rental['status'] {
  if (rental.status === 'Terminée') return 'Terminée';
  if (rental.status === 'Réservée') return 'Réservée';
  const today = todayISO();
  if (rental.endDate < today) return 'En retard';
  return 'En cours';
}

export function computeSystemAlerts(vehicles: Vehicle[], rentals: Rental[]) {
  const docAlerts: DocumentAlertItem[] = [];
  const oilAlerts: OilAlertItem[] = [];

  for (const v of vehicles) {
    const label = `${v.brand} ${v.model}`;
    const checks: Array<{
      name: DocumentAlertItem['docName'];
      date: string;
    }> = [
      { name: 'Assurance', date: v.insuranceExpiry },
      { name: 'Contrôle Technique', date: v.technicalControlExpiry },
      { name: 'Vignette', date: v.vignetteExpiry },
    ];

    for (const c of checks) {
      const { health, daysLeft } = getDocumentHealth(c.date);
      if (health !== 'ok') {
        docAlerts.push({
          vehicleId: v.id,
          vehicleLabel: label,
          plate: v.plate,
          docName: c.name,
          expiryDate: c.date,
          daysLeft,
          health,
        });
      }
    }

    const oil = getOilChangeStatus(v);
    if (oil.status !== 'ok') {
      oilAlerts.push(oil);
    }
  }

  const overdueRentals = rentals.filter(
    (r) => getEffectiveRentalStatus(r) === 'En retard'
  );

  const today = todayISO();
  const returnsDueToday = rentals.filter(
    (r) =>
      (r.status === 'En cours' || r.status === 'En retard') &&
      r.endDate === today
  );

  return {
    docAlerts,
    oilAlerts,
    overdueRentals,
    returnsDueToday,
    fleetBadgeCount: docAlerts.length,
    rentalsBadgeCount: overdueRentals.length,
    maintenanceBadgeCount: oilAlerts.length,
    totalUrgentCount:
      docAlerts.length + oilAlerts.length + overdueRentals.length,
  };
}
