/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
  theme: {
    extend: {
      colors: {
        lnt: {
          ink: "#0f172a",
          mist: "#e2e8f0",
          ocean: "#0f766e",
          sky: "#0891b2",
          sand: "#f8fafc",
          gold: "#c0841a",
          navy: "#1e3a5f",
          emerald: "#10b981",
          amber: "#f59e0b",
        },
      },
      boxShadow: {
        panel: "0 24px 60px rgba(15, 23, 42, 0.16)",
      },
      backgroundImage: {
        "login-shell":
          "radial-gradient(circle at top left, rgba(8, 145, 178, 0.18), transparent 30%), radial-gradient(circle at bottom right, rgba(192, 132, 26, 0.18), transparent 24%), linear-gradient(135deg, #f8fafc 0%, #e2e8f0 50%, #cbd5e1 100%)",
      },
      fontFamily: {
        sans: ["Segoe UI", "Tahoma", "Geneva", "Verdana", "sans-serif"],
      },
    },
  },
  plugins: [],
};
