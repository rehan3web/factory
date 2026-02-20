/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      colors: {
        "primary": "#7311d4",
        "primary-hover": "#5e0db0", // From Deploy
        "primary-dark": "#5b0da8", // From Token
        "background-light": "#f7f6f8",
        "background-dark": "#191022", // Majority rule (Deploy had #130b1a)
        "surface-dark": "#2d1b3e", // Manage
         // Deploy had #1e1226, Token #241b2f, Select #231530
         // This is very inconsistent. I will add all variants if possible or just use one. 
         // Let's use Token's as it has surface-dark AND surface-darker
        "surface-dark-token": "#241b2f",
        "surface-darker": "#1a1122",
        "card-dark": "#261933", // Reciept
        "border-dark": "#362348",
        "border-light": "#e5e7eb",
        "text-muted": "#ad92c9",
        "text-secondary-dark": "#ad92c9",
        "text-secondary-light": "#6b7280",
      },
      fontFamily: {
        "display": ["Space Grotesk", "sans-serif"],
        "body": ["Noto Sans", "sans-serif"],
        "sans": ["Space Grotesk", "sans-serif"]
      },
      borderRadius: { 
        "DEFAULT": "0.25rem", 
        "lg": "0.5rem", 
        "xl": "0.75rem", 
        "2xl": "1rem",
        "full": "9999px" 
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/container-queries'),
  ],
}
