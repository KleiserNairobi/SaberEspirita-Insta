import { spawn } from "node:child_process";

const isWin = process.platform === "win32";
const binExt = isWin ? ".cmd" : "";

const server = spawn(
  `./node_modules/.bin/tsx${binExt}`,
  ["watch", "--exclude", "server/data/**", "server/index.ts"],
  {
    stdio: "inherit",
    env: process.env,
  }
);

const client = spawn(`./node_modules/.bin/vite${binExt}`, ["--host"], {
  stdio: "inherit",
  env: process.env,
});

function shutdown(signal) {
  server.kill(signal);
  client.kill(signal);
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

server.on("exit", code => {
  if (code && code !== 0) {
    client.kill("SIGTERM");
    process.exit(code);
  }
});

client.on("exit", code => {
  server.kill("SIGTERM");
  process.exit(code ?? 0);
});
