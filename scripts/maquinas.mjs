/**
 * Levanta las máquinas de autoservicio: cada una con SU backend (API) y SU frontend (kiosco).
 *   npm run maquinas               -> sierra, costa y oriente
 *   npm run maquina -- costa       -> solo una
 * Ctrl+C detiene todo.
 */
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";

const M = { sierra: { api: 3001, web: 4174 }, costa: { api: 3002, web: 4175 }, oriente: { api: 3003, web: 4176 } };
const pedidas = process.argv.slice(2).filter((x) => M[x]);
const lista = pedidas.length ? pedidas : Object.keys(M);
const hijos = [];

function lanzar(nombre, cmd, env) {
  const p = spawn(cmd, { shell: true, env: { ...process.env, ...env } });
  const pref = `[${nombre}]`.padEnd(18);
  const out = (d) => String(d).split(/\r?\n/).filter(Boolean).forEach((l) => console.log(pref, l));
  p.stdout.on("data", out);
  p.stderr.on("data", out);
  p.on("exit", (c) => console.log(pref, `terminó (${c})`));
  hijos.push(p);
}

// Comprueba que el puerto esté libre antes de lanzar (evita EADDRINUSE por instancias huérfanas).
function libre(port) {
  return new Promise((ok) => {
    const s = createServer().once("error", () => ok(false)).once("listening", () => s.close(() => ok(true)));
    s.listen(port, "127.0.0.1");
  });
}

const ocupados = [];
for (const m of lista) for (const port of [M[m].api, M[m].web]) if (!(await libre(port))) ocupados.push(port);
if (ocupados.length) {
  console.error(`Puertos ocupados: ${ocupados.join(", ")}. Probablemente quedó corriendo una ejecución anterior.`);
  console.error(process.platform === "win32"
    ? `Libéralos en PowerShell con:\n  ${ocupados.map((p) => `Get-NetTCPConnection -LocalPort ${p} -State Listen | % { Stop-Process -Id $_.OwningProcess -Force }`).join("\n  ")}`
    : `Libéralos con: npx kill-port ${ocupados.join(" ")}`);
  process.exit(1);
}

for (const m of lista) {
  lanzar(`${m}-api`, "npx tsx server/index.ts", { MAQUINA: m, PORT: String(M[m].api) });
  lanzar(`${m}-kiosco`, "npx vite", { MAQUINA: m });
}
console.log(lista.map((m) => `Máquina ${m}: kiosco http://127.0.0.1:${M[m].web}  ·  API http://127.0.0.1:${M[m].api}`).join("\n"));

// En Windows, shell:true crea un cmd.exe intermedio: kill() solo mata ese cmd y deja vivos los node
// hijos (tsx/vite). taskkill /T mata el árbol completo.
function matar(h) {
  if (h.exitCode !== null || !h.pid) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(h.pid), "/T", "/F"], { stdio: "ignore" });
  else h.kill("SIGTERM");
}
const fin = () => { hijos.forEach(matar); process.exit(); };
process.on("SIGINT", fin);
process.on("SIGTERM", fin);
process.on("SIGHUP", fin);
