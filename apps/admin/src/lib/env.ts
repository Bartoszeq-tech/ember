// Base URL of the API service; Next.js inlines NEXT_PUBLIC_* values at build time
export const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:4000";
