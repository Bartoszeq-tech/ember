import { createMongoClient } from "@ember/db";
import { env } from "../config/env.js";

export const mongoClient = createMongoClient(env.MONGODB_URI);
