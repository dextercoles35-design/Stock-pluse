import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        base: {
          950: "#09090b", // zinc-950 — app background
          900: "#18181b", // panels
          800: "#27272a", // hairline borders / raised surfaces
          700: "#3f3f46", // dividers
        },
        signal: {
          gain: "#34d399",     // muted neon green — body text / fills
          "gain-glow": "#00ffa3", // pure neon — glow/accent only, never body text
          loss: "#e5484d",     // muted red
          neutral: "#d4a72c",  // muted yellow
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        "glow-green": "0 0 24px -4px rgba(0, 255, 163, 0.35)",
        "glow-red": "0 0 24px -4px rgba(229, 72, 77, 0.30)",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px)",
      },
      backgroundSize: {
        grid: "24px 24px",
      },
    },
  },
  plugins: [],
};

export default config;
