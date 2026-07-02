/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        card: "var(--card)",
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "aura-pulse": {
          "0%, 100%": { "border-color": "rgba(99, 102, 241, 0.4)", "box-shadow": "0 0 15px rgba(168, 85, 247, 0.2)" },
          "50%": { "border-color": "rgba(236, 72, 153, 0.8)", "box-shadow": "0 0 25px rgba(236, 72, 153, 0.5)" },
        },
        "scan-line": {
          "0%": { transform: "translateY(0%)" },
          "50%": { transform: "translateY(240px)" },
          "100%": { transform: "translateY(0%)" },
        },
        "pulse-fast": {
          "0%, 100%": { opacity: 1 },
          "50%": { opacity: 0.3 }
        },
        "ai-pulse": {
          "0%, 100%": { opacity: 0.5 },
          "50%": { opacity: 0.85 }
        }
      },
      animation: {
        "aura-glow": "aura-pulse 3s infinite ease-in-out",
        "scanner": "scan-line 3s infinite linear",
        "pulse-fast": "pulse-fast 1s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "ai-pulse": "ai-pulse 3s ease-in-out infinite",
      }
    },
  },
  plugins: [],
}
