// Gera as miniaturas das telas do fluxo atual usadas pelo diagrama
// "Cards + telas" de fluxograma.html.
//
// As imagens são fotografias da réplica fiel (biometria-atual.html?ref), para o
// diagrama não manter uma segunda cópia desenhada das telas.
//
// Uso: node tools/gerar-telas-atual.mjs
// Saída: screens/atual/<código>.jpg (390x844)
//
// Requer puppeteer-core (já instalado no node_modules do repositório) e o Chrome.

import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const puppeteer = require("puppeteer-core");

const TOOLS_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(TOOLS_DIR, "..");
const REPO_ROOT = path.resolve(ROOT, "..");
const OUT = path.join(ROOT, "screens", "atual");
const FLUXO = path.join(ROOT, "fluxograma.html");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2"
};

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe"
  ].filter(Boolean);
  for (const file of candidates) {
    if (fs.existsSync(file)) return file;
  }
  throw new Error("Chrome/Edge não encontrado. Defina CHROME_PATH.");
}

// Códigos do fluxo atual, na ordem em que aparecem em fluxograma.html.
function flowCodes() {
  const html = fs.readFileSync(FLUXO, "utf8");
  const start = html.indexOf("atual: {");
  const end = html.indexOf("remodelado: {");
  if (start < 0 || end < 0) throw new Error("Não foi possível localizar o fluxo atual em fluxograma.html.");
  const section = html.slice(start, end);
  return [...new Set([...section.matchAll(/code:\s*"([^"]+)"/g)].map((m) => m[1]))];
}

// Telas sem atalho próprio na réplica: chegam ao estado equivalente por ações.
// As funções rodam no contexto da página.
const EXTRAS = {
  "001-1": () => window.irPara("001"),
  "001-2": () => {
    const ok = window.irPara("001");
    const btn = document.getElementById("sigRefresh");
    if (btn) btn.click();
    return ok;
  },
  "017-1": () => {
    const ok = window.irPara("017");
    const star = document.querySelector('#stars .star[data-n="3"]');
    if (star) star.click();
    return ok;
  }
};

const server = http.createServer((req, res) => {
  let pathname = decodeURIComponent(req.url.split("?")[0]);
  if (pathname === "/") pathname = "/BiometriaAssDigital/biometria-atual.html";
  const file = path.join(REPO_ROOT, pathname);
  if (!file.startsWith(REPO_ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); res.end("not found"); return; }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream" });
    res.end(buf);
  });
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: findChrome(),
  headless: "new",
  args: ["--no-sandbox", "--font-render-hinting=none"]
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 900, height: 1100, deviceScaleFactor: 1 });
  page.on("pageerror", (err) => console.warn("Erro na réplica:", err.message));
  await page.goto(`http://127.0.0.1:${port}/BiometriaAssDigital/biometria-atual.html?ref`, { waitUntil: "networkidle2", timeout: 60000 });
  await page.waitForFunction("typeof window.irPara === 'function'", { timeout: 20000 });
  await page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    // Fotografa a tela em tamanho real, sem a escala de encaixe do palco.
    document.getElementById("phone").style.transform = "none";
  });

  const codes = flowCodes();
  const screen = await page.$(".screen");
  if (!screen) throw new Error("Elemento .screen não encontrado na réplica.");

  const missing = [];
  for (const code of codes) {
    const ok = await page.evaluate(EXTRAS[code] || ((c) => window.irPara(c)), EXTRAS[code] ? undefined : code);

    if (!ok) { missing.push(code); continue; }

    // Espera a transição de entrada da tela terminar antes de fotografar.
    await new Promise((resolve) => setTimeout(resolve, 420));
    await screen.screenshot({ path: path.join(OUT, code + ".jpg"), type: "jpeg", quality: 88 });
    process.stdout.write(code + " ");
  }

  console.log("\n" + codes.length + " telas geradas em screens/atual/");
  if (missing.length) {
    console.warn("Sem atalho na réplica: " + missing.join(", "));
    process.exitCode = 1;
  }
} finally {
  await browser.close();
  server.close();
}
