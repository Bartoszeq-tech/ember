import mongoose from "mongoose";

export type MongoClient = mongoose.mongo.MongoClient;

export function createMongoClient(uri: string): MongoClient {
  return new mongoose.mongo.MongoClient(uri);
}

export async function connectDb(client: MongoClient) {
  await client.connect();
  mongoose.set("strictQuery", true);
  mongoose.connection.setClient(client);
  return mongoose.connection;
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
