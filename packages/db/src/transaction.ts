import mongoose, { type ClientSession } from "mongoose";
export type { ClientSession };

export function withTransaction<T>(fn: (session: ClientSession) => Promise<T>): Promise<T> {
  return mongoose.connection.transaction(fn);
}
