import mongoose, { type ClientSession } from "mongoose";
export type { ClientSession };

mongoose.set("transactionAsyncLocalStorage", true);

export function withTransaction<T>(fn: (session: ClientSession) => Promise<T>): Promise<T> {
  return mongoose.connection.transaction(fn);
}

export function inTransaction() {
  const storage = (mongoose as { transactionAsyncLocalStorage?: { getStore(): { session?: ClientSession } | undefined } })
    .transactionAsyncLocalStorage;
  return storage?.getStore()?.session != null;
}
