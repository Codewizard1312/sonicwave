import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#070e12",
        midnight: "#0b141a",
        emeraldAccent: "#22e58b",
        mintGlow: "#1ed760",
        cyanAccent: "#2dd4bf",
        violetGlow: "#6d28d9",
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glass: "0 28px 80px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.16)",
        playGlow: "0 0 34px rgba(255, 255, 255, 0.35), 0 0 60px rgba(34, 229, 139, 0.18)",
        mintGlow: "0 0 18px rgba(34, 229, 139, 0.45)",
      },
    },
  },
  plugins: [],
};

export default config;
