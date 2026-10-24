import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#14213d",
        muted: "#667085",
        brand: { DEFAULT: "#2459e0", dark: "#1745bf", soft: "#edf3ff" },
        canvas: "#f6f8fb",
        line: "#e7ebf2",
        mint: "#e6f7ef",
        amber: "#fff5dd",
        rose: "#fff0ef",
      },
      boxShadow: {
        card: "0 2px 10px rgba(16, 24, 40, 0.035)",
        float: "0 24px 64px rgba(16, 24, 40, 0.14)",
      },
      borderRadius: { "2.5xl": "1.25rem" },
    },
  },
  plugins: [],
};

export default config;
