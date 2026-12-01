/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Sora", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        // Deep navy typography
        navy: {
          50: "#f2f6fb",
          100: "#e3ebf6",
          200: "#c7d6ec",
          300: "#9bb5dc",
          400: "#688cc6",
          500: "#446caf",
          600: "#325493",
          700: "#294477",
          800: "#253b63",
          900: "#172748",
          950: "#0d1729",
        },
        // Primary teal accent
        brand: {
          50: "#edfcfb",
          100: "#d2f7f4",
          200: "#a9efeb",
          300: "#73e1dd",
          400: "#3bcac8",
          500: "#1fb0af",
          600: "#158e8f",
          700: "#157174",
          800: "#175a5d",
          900: "#184b4e",
          950: "#082e31",
        },
        // Secondary blue accent
        azure: {
          50: "#eef7ff",
          100: "#d9edff",
          200: "#bce0ff",
          300: "#8ecdff",
          400: "#59b0ff",
          500: "#338eff",
          600: "#1b6ef5",
          700: "#1457e1",
          800: "#1747b6",
          900: "#193f8f",
          950: "#142857",
        },
        surface: {
          DEFAULT: "#ffffff",
          subtle: "#f8fafc",
          muted: "#f1f5f9",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(16, 34, 64, 0.04), 0 8px 24px -12px rgba(16, 34, 64, 0.12)",
        "card-hover":
          "0 2px 4px rgba(16, 34, 64, 0.06), 0 16px 32px -16px rgba(16, 34, 64, 0.2)",
        ring: "0 0 0 4px rgba(31, 176, 175, 0.14)",
      },
      borderRadius: {
        xl: "0.9rem",
        "2xl": "1.15rem",
        "3xl": "1.5rem",
      },
      keyframes: {
        "fade-in-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-in-up": "fade-in-up 0.4s ease-out both",
        "fade-in": "fade-in 0.3s ease-out both",
      },
    },
  },
  plugins: [],
};
