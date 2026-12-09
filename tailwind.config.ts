/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: [
    "./src/**/*.{js,ts,jsx,tsx}",
    "./app/**/*.{js,ts,jsx,tsx}",
    "./pages/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        primary: "var(--primary)",
        secondary: "var(--secondary)",
        accent: "var(--accent)",
        neutral: "var(--neutral)",
        "neutral-dim": "var(--neutral-dim)",
        "neutral-shadow": "var(--neutral-shadow)",
        dark: "var(--dark)",
        lighter: "var(--lighter)",
      },
      borderRadius: {
        lg: "var(--radius-lg)",
        md: "var(--radius-md)",
        sm: "var(--radius-sm)",
      },
      keyframes: {
        accordionDown: {
          from: { height: "0" },
          to: { height: "var(--foreground-height, 100px)" },
        },
        accordionUp: {
          from: { height: "var(--foreground-height, 100px)" },
          to: { height: "0" },
        },
      },
      animation: {
        accordionDown: "accordionDown 0.2s ease-out",
        accordionUp: "accordionUp 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}