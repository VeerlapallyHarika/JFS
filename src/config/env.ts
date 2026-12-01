/**
 * Central, typed access to frontend environment configuration.
 *
 * NOTE: everything in `import.meta.env` is shipped to the browser and is
 * therefore PUBLIC. Never place secrets, private API keys, JWT signing keys
 * or database credentials here — those belong exclusively on the Spring Boot
 * backend.
 */

export type DataMode = "mock" | "development" | "production";

const rawMode = import.meta.env.VITE_DATA_MODE as DataMode | undefined;

/** How the application should resolve data: bundled demo layer or real API. */
export const DATA_MODE: DataMode = rawMode ?? "mock";

/** Base URL of the Spring Boot REST API. Only used when DATA_MODE !== "mock". */
export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080/api/v1"
).replace(/\/$/, "");

/** Maps/places provider configuration (public, referrer-restricted keys only). */
export const MAPS_PROVIDER = import.meta.env.VITE_MAPS_PROVIDER ?? "";
export const MAPS_API_KEY = import.meta.env.VITE_MAPS_API_KEY ?? "";

/** Emergency contact number displayed for the demo region. */
export const EMERGENCY_NUMBER = import.meta.env.VITE_EMERGENCY_NUMBER ?? "108";

/** Whether demonstration badges are rendered over sample records. */
export const SHOW_DEMO_BADGES = (import.meta.env.VITE_SHOW_DEMO_BADGES ?? "true") !== "false";

/** True when the UI is backed by the bundled demonstration service layer. */
export const IS_MOCK = DATA_MODE === "mock";
