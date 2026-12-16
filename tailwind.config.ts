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
          dark: "#F8FAFC",
          sidebar: "#F8FAFC",
          elevated: "#F1F5F9",
          card: "#FFFFFF",
          border: "#E2E8F0",
        },
        light: {
          bg: "#FFFFFF",
          canvas: "#F8FAFC",
          secondary: "#F3F4F6",
          mint: "#EFF6FF",
          text: "#0F172A",
          muted: "#64748B",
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
