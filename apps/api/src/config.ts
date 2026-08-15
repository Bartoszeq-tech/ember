export const config = {
  port: Number(process.env.API_PORT ?? 4000),
  host: process.env.API_HOST ?? "0.0.0.0",
  mongoUri: process.env.MONGODB_URI ?? "mongodb://localhost:27017/anymatch",
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:3000",
  betterAuthUrl: process.env.BETTER_AUTH_URL,
  discordClientId: process.env.DISCORD_CLIENT_ID as string,
  discordClientSecret: process.env.DISCORD_CLIENT_SECRET as string,
  isDev: process.env.NODE_ENV === "development",
};
