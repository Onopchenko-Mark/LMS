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
        gutter: "var(--page-gutter)",
      },
      // What is left of the screen under the site navigation
      height: { page: "calc(100dvh - var(--nav-h))" },
      minHeight: { page: "calc(100dvh - var(--nav-h))" },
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
      screens: {
        xs: "375px", // Extra small screens (e.g., small mobile devices)
        sm: "640px", // Small screens (e.g., large mobile devices)
        md: "768px", // Medium screens (e.g., tablets)
        lg: "1024px", // Large screens (e.g., laptops)
        xl: "1280px", // Extra large screens (e.g., desktops)
        "2xl": "1536px", // Larger desktops & high-res monitors
      },
    },
  },
  important: true,
  plugins: [],
} satisfies Config;
