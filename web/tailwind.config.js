/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Plus Jakarta Sans", "Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        navy: {
          950: "#060B19",
          900: "#0A1128",
          800: "#111B3A",
          700: "#1A2752",
          600: "#24356B",
        },
        cream: {
          50: "#FDFCF9",
          100: "#F8F6F0",
          200: "#EFECE4",
          300: "#DFDAD0",
          400: "#B8B2A6",
        },
        coral: {
          300: "#FF9E8E",
          400: "#FF7F6E",
          500: "#FF6B5B",
          600: "#F05342",
        },
      },
      keyframes: {
        "pulse-glow": {
          "0%, 100%": { opacity: "0.45", transform: "scale(1)" },
          "50%": { opacity: "0.9", transform: "scale(1.04)" },
        },
        "float-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "flow-dash": {
          "0%": { strokeDashoffset: "24" },
          "100%": { strokeDashoffset: "0" },
        },
      },
      animation: {
        "pulse-glow": "pulse-glow 3s ease-in-out infinite",
        "float-up": "float-up 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "flow-dash": "flow-dash 1.2s linear infinite",
      },
    },
  },
  plugins: [],
};
