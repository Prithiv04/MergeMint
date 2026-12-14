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
          50: "#F2FBF7",
          100: "#E2F7ED",
          200: "#B8F0D8",
          300: "#91E7C0",
          400: "#50D29E",
          500: "#20B985",
          600: "#15966F",
          700: "#127759",
          800: "#123B32",
          900: "#0C241E",
        },
        surface: {
          dark: "#0C1110",
          sidebar: "#101917",
          elevated: "#151F1B",
          card: "#18241F",
          border: "rgba(160, 200, 180, 0.12)",
        },
        light: {
          bg: "#F8FAF8",
          secondary: "#EEF6F0",
          mint: "#E9F7EF",
          text: "#16231E",
          muted: "#66766E",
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
