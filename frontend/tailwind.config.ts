import type { Config } from "tailwindcss";

/**
 * Design system tokens. Minet red is an *accent*, not the whole canvas.
 * Neutrals carry the layout; risk uses a dedicated sequential scale.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#C4171B",
          50: "#FDF3F3",
          100: "#FBE3E3",
          600: "#C4171B",
          700: "#9F1417",
          800: "#7F0F12",
        },
        // Sequential risk scale (low → high) — not raw brand red everywhere.
        risk: {
          low: "#0E9F6E",
          medium: "#D9A400",
          high: "#E8590C",
          critical: "#C4171B",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          muted: "#F6F7F9",
          sunken: "#EEF0F3",
        },
        ink: {
          DEFAULT: "#111114",
          soft: "#3F3F46",
          muted: "#71717A",
        },
        line: "#E7E8EC",
        // Dark navigation rail (matches the reference dashboards).
        sidebar: {
          DEFAULT: "#111318",
          raised: "#181B21",
          active: "#20242C",
          border: "#262A33",
          text: "#9AA1AC",
          "text-active": "#FFFFFF",
        },
      },
      borderRadius: { xl: "0.875rem", "2xl": "1.125rem" },
      boxShadow: {
        card: "0 1px 2px rgba(17,17,20,.04), 0 4px 16px rgba(17,17,20,.06)",
        pop: "0 12px 32px rgba(17,17,20,.16)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
