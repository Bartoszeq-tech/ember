// Identifies this browser tab to the API, so live events caused by this tab's own changes can be told apart
export const clientId = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random()).slice(2);
