/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DATA_MODE?: "mock" | "development" | "production";
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_MAPS_PROVIDER?: string;
  readonly VITE_MAPS_API_KEY?: string;
  readonly VITE_EMERGENCY_NUMBER?: string;
  readonly VITE_SHOW_DEMO_BADGES?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
