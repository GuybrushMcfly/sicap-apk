// Publica un cambio para los celulares que ya tienen la app instalada (EAS Update).
// Uso: npm run publicar -- "Que cambia"
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const PERFIL = "preview";

const { build } = JSON.parse(readFileSync(new URL("../eas.json", import.meta.url), "utf8"));
const { env, channel } = build[PERFIL];

// El mensaje viaja entre comillas por la consola: se sacan los caracteres que la confunden
const mensaje = process.argv.slice(2).join(" ").replace(/["%!]/g, "").trim();
if (!mensaje) {
  console.error('Falta el mensaje. Uso: npm run publicar -- "Que cambia"');
  process.exit(1);
}

console.log(`Publicando en el canal "${channel}" contra ${env.EXPO_PUBLIC_API_URL}`);

const resultado = spawnSync(
  `npx --yes eas-cli update --channel ${channel} --environment ${PERFIL} --platform android --message "${mensaje}"`,
  {
    stdio: "inherit",
    shell: true,
    // La direccion sale de eas.json. Sin esto la actualizacion tomaria la IP local
    // de .env.local y la app dejaria de conectarse en los celulares.
    env: { ...process.env, ...env, EXPO_NO_DOTENV: "1" },
  }
);

process.exit(resultado.status ?? 1);
