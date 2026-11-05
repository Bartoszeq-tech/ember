const shutdownController = new AbortController();

export const shutdownSignal = shutdownController.signal;

export function signalShutdown() {
  shutdownController.abort();
}
