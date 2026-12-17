import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        mint: {
          50: "#ECFDF5",
          100: "#D1FAE5",
          200: "#A7F3D0",
          300: "#6EE7B7",
          400: "#34D399",
          500: "#10B981",
          600: "#059669",
          700: "#047857",
          800: "#0F172A",
          900: "#0A0D12",
        },
        surface: {
          dark: "#090B10",
          sidebar: "#10141C",
          elevated: "#181E29",
          card: "#141821",
          border: "#222936",
        },
        light: {
          bg: "#090B10",
          canvas: "#10141C",
          secondary: "#141821",
          mint: "#6385FF",
          text: "#F5F6FA",
          muted: "#929BAA",
        },
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
