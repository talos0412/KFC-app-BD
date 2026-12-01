import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { fileURLToPath, URL } from "node:url";

/**
 * Cada máquina de autoservicio tiene su propio frontend apuntando a SU backend:
 *   MAQUINA=sierra  -> http://127.0.0.1:4174  (/api -> :3001)
 *   MAQUINA=costa   -> http://127.0.0.1:4175  (/api -> :3002)
 *   MAQUINA=oriente -> http://127.0.0.1:4176  (/api -> :3003)
 * Sin MAQUINA: modo web (4174 -> :3001).
 * Estilos: SOLO el CSS compilado real de kfc.com.ec (public/_next/static/css). Sin Tailwind propio.
 */
const PUERTOS: Record<string, [number, number]> = { sierra: [4174, 3001], costa: [4175, 3002], oriente: [4176, 3003] };
const maquina = process.env.MAQUINA && PUERTOS[process.env.MAQUINA] ? process.env.MAQUINA : "";
const [web, api] = PUERTOS[maquina] ?? [4174, Number(process.env.API_PORT ?? 3001)];

export default defineConfig({
  plugins: [tanstackRouter({ target: "react", autoCodeSplitting: true }), react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  define: { "import.meta.env.VITE_MAQUINA": JSON.stringify(maquina) },
  // Caché propia por máquina: si las 3 comparten node_modules/.vite chocan al reescribirla (EPERM en Windows).
  cacheDir: `node_modules/.vite${maquina ? `-${maquina}` : ""}`,
  build: { outDir: "dist" },
  server: {
    host: "127.0.0.1",
    port: web,
    strictPort: true,
    proxy: { "/api": `http://127.0.0.1:${api}` },
  },
});
