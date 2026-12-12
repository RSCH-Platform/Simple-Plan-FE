let isMaintenance = false;

const listeners = new Set<() => void>();

// ==========================================
// GET MAINTENANCE STATE
// ==========================================

export function getMaintenanceState(): boolean {
  return isMaintenance;
}

// ==========================================
// SUBSCRIBE MAINTENANCE
// ==========================================

export function subscribeMaintenance(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

// ==========================================
// SHOW MAINTENANCE
// ==========================================

export function dispatchSystemUnavailable(): void {
  if (isMaintenance) return;

  isMaintenance = true;

  listeners.forEach((listener) => listener());
}

// ==========================================
// CLEAR MAINTENANCE
// ==========================================

export function clearMaintenanceState(): void {
  if (!isMaintenance) return;

  isMaintenance = false;

  listeners.forEach((listener) => listener());
}
