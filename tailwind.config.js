/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: {
          DEFAULT: "var(--cream)",
          50: "var(--cream-50)",
          100: "var(--cream-100)",
          200: "var(--cream-200)",
        },
        ink: "var(--ink)",
        muted: "var(--muted)",
        line: "var(--line)",
        elevated: "var(--elevated)",
        scrim: "var(--scrim)",
        clay: {
          DEFAULT: "#FF6B21",
          light: "#FF8A4C",
          deep: "#E25512",
        },
        teal: {
          DEFAULT: "#28C6D8",
          light: "#7DDEE8",
          deep: "#149AAB",
        },
        gold: {
          DEFAULT: "#FFD52E",
          light: "#FFE58A",
        },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', "system-ui", "sans-serif"],
        sans: ['"DM Sans"', "system-ui", "sans-serif"],
        card: ['"Cormorant Garamond"', "Georgia", "serif"],
      },
      letterSpacing: {
        tightish: "-0.02em",
      },
    },
  },
  plugins: [],
};
