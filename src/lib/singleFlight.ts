export interface SingleFlightLock {
  current: boolean;
}

/** Executa uma operação por vez; chamadas simultâneas são ignoradas antes de iniciar. */
export async function runSingleFlight<T>(lock: SingleFlightLock, operation: () => Promise<T>): Promise<T | undefined> {
  if (lock.current) return undefined;
  lock.current = true;
  try {
    return await operation();
  } finally {
    lock.current = false;
  }
}
