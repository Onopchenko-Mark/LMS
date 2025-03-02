import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        inter: ["Inter", "sans-serif"],
      },
      boxShadow: {
        small: "var(--shadow-sm)",
        medium: "var(--shadow-md)",
        large: "var(--shadow-lg)",
      },
      padding: {
        page: "var(--padding-page)",
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        lms: {
          white: "var(--white)",
          purple: { 500: "var(--purple-500)", 600: "var(--purple-600)" },
          black: {
            600: "var(--black-600)",
            500: "var(--black-500)",
            400: "var(--black-400)",
            300: "var(--black-300)",
            200: "var(--black-200)",
            100: "var(--black-100)",
          },
          green: "#2FB359",
        },
      },
    },
  },
  important: true,
  plugins: [],
} satisfies Config;
