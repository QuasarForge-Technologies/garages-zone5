export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#18251e",
        muted: "#66736b",
        brand: { DEFAULT: "#176b48", dark: "#10553a", soft: "#eaf5ed" },
        canvas: "#f5f7f4",
        line: "#e5eae5",
      },
      boxShadow: {
        card: "0 2px 12px rgba(24, 37, 30, .045)",
        float: "0 24px 64px rgba(24, 37, 30, .18)",
      },
    },
  },
  plugins: [],
};
