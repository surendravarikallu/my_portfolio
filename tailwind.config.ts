import type { Config } from "tailwindcss";

const color = (name: string) => `hsl(var(--${name}) / <alpha-value>)`;

export default {
  // Phones keep a hover style after a tap, so only devices that can hover get them.
  future: { hoverOnlyWhenSupported: true },
  content: ["./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        background: color("background"),
        foreground: color("foreground"),
        card: color("card"),
        muted: { foreground: color("muted-foreground") },
        destructive: color("destructive"),
        signal: color("signal"),
        zone: color("zone"),
        border: color("border"),
        input: color("input"),
      },
    },
  },
  plugins: [],
} satisfies Config;
