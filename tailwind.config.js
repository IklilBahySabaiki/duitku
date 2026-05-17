/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        gold: "#d6b34a",
      },
      boxShadow: {
        soft: "0 10px 30px -18px rgb(15 23 42 / 0.35)",
      },
    },
  },
  plugins: [],
};
