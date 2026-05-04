// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import vercel from "@astrojs/vercel";

// https://astro.build/config
export default defineConfig({
  site: "https://laporan-pnl-dashboard.vercel.app",
  // 'server' default; pages mark themselves with `export const prerender = true`
  // when they don't depend on the query string (overview, outlet detail, 404).
  output: "server",
  adapter: vercel(),
  vite: {
    plugins: [tailwindcss()],
  },
});
