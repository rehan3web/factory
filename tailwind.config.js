/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: "class",
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                "primary": "#7311d4",
                "primary-hover": "#5e0db0",
                "primary-dark": "#5b0da8",
                "background-light": "#f7f6f8",
                "background-dark": "#191022",
                "surface-dark": "#2d1b3e",
                "surface-dark-token": "#241b2f",
                "surface-darker": "#1a1122",
                "card-dark": "#261933",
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
    plugins: [],
}
