import { createMongoClient } from "@anymatch/db";
import { env } from "../config/env.js";

export const mongoClient = createMongoClient(env.MONGODB_URI);
