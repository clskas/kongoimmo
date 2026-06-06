import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        earth: "#8B5000",
        gold: "#D47A00",
        cream: "#FEF3E2",
        sand: "#f0e8d8",
        forest: "#1A7A3C",
        alert: "#CC2A1A",
        info: "#155FA5",
        ink: "#1A1100",
      },
      fontFamily: {
        sans: ["Inter", "Segoe UI", "system-ui", "sans-serif"],
        display: ["Playfair Display", "serif"],
      },
      borderRadius: {
        card: "12px",
        btn: "11px",
      },
    },
  },
  plugins: [],
};
export default config;
