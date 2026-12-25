import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        coral: { DEFAULT: "#E03828", deep: "#C42D1F" }, green: "#087848", gold: "#F0A820", teal: "#006078",
        ink: "#111111", ivory: "#F4F0E8", mute: "#5C564C", line: "#DDD6C8",
      },
      fontFamily: {
        display: ["Bricolage Grotesque Variable", "system-ui", "sans-serif"],
        sans: ["Instrument Sans Variable", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
