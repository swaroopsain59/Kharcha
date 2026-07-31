import type { Config } from "tailwindcss";

/**
 * KHARCHA AI — Design Token System
 *
 * Direction: "midnight ledger" — a near-black slate base (not pure #000,
 * which flattens glass/blur effects) with a two-color signal system:
 *   - Violet (Nova AI presence — anything the AI says or touches)
 *   - Emerald (money moving in your favor — savings, positive deltas)
 *   - Coral (money at risk — overspend, warnings)
 * This lets the UI communicate financial state through color instantly,
 * while keeping Nova AI visually distinct from raw financial data —
 * important for trust: the user should always know "is this a fact or
 * is this the AI talking."
 */
const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: {
          950: "#0A0B10", // app background
          900: "#12141C", // sunken panels
          800: "#1A1D28", // card surface
          700: "#252A38", // borders / dividers
          600: "#383F52",
        },
        nova: {
          // Nova Intelligence signature — violet-to-cyan, used ONLY for AI-originated content
          400: "#A78BFA",
          500: "#8B5CF6",
          600: "#7C3AED",
          glow: "#22D3EE",
        },
        money: {
          positive: "#34D399", // savings, income, on-track
          negative: "#FB7185", // overspend, at-risk
          neutral: "#94A3B8",
        },
        ink: {
          primary: "#F1F2F6",
          secondary: "#9CA3AF",
          muted: "#6B7280",
        },
      },
      fontFamily: {
        // Display: used sparingly for hero numbers (health score, big amounts)
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        // Body/UI: everything else
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        // Tabular numerals for money — never let digits jitter in width
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      backgroundImage: {
        "nova-gradient": "linear-gradient(135deg, #7C3AED 0%, #22D3EE 100%)",
        "health-glow": "radial-gradient(circle at 50% 0%, rgba(139,92,246,0.25), transparent 70%)",
      },
      boxShadow: {
        glass: "0 8px 32px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.06)",
        "glow-nova": "0 0 40px rgba(139,92,246,0.35)",
      },
      backdropBlur: {
        glass: "20px",
      },
      borderRadius: {
        card: "20px",
        pill: "999px",
      },
      keyframes: {
        "score-fill": {
          from: { strokeDashoffset: "283" },
          to: { strokeDashoffset: "var(--score-offset)" },
        },
        "pulse-glow": {
          "0%, 100%": { opacity: "0.6" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        "score-fill": "score-fill 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "pulse-glow": "pulse-glow 2.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
