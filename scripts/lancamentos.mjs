// Gera uma página de compartilhamento para cada lançamento: lancamento/ID/index.html
// Ela existe para o link mandado no WhatsApp mostrar a foto, o nome e o valor do empreendimento
// (o WhatsApp não roda o JavaScript do site). Quem abre o link é levado na hora para a ficha completa.
// Os dados saem da própria lista EMP do index.html, então lançamento novo ganha página sozinho.
//   node scripts/lancamentos.mjs _site
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const SAIDA = process.argv[2] || "_site";
const RAIZ = process.cwd();
const SITE = (process.env.SITE_URL || "").replace(/\/+$/, "");
const INDEXAR = process.env.SITE_INDEXAR === "1";
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const html = fs.readFileSync(path.join(RAIZ, "index.html"), "utf8");
const a = html.indexOf("var YT='https://www.youtube.com/';");
const b = html.indexOf("var POR={};EMP.forEach");
if (a < 0 || b < 0) { console.log("Lista de lançamentos não encontrada no index.html: nenhuma página gerada."); process.exit(0); }
const ctx = { window: {}, document: { querySelector: () => null } };
vm.createContext(ctx);
try { vm.runInContext(html.slice(a, b) + ";this.__E=EMP;", ctx); }
catch (err) { console.log("Não deu para ler os lançamentos:", err.message); process.exit(0); }

const existe = (rel) => fs.existsSync(path.join(RAIZ, rel));
function foto(e) {
  for (const rel of [e.imgM && `lx-media/${e.imgM}.webp`, `lx-media/decorados/${e.id}/01.webp`]) if (rel && existe(rel)) return rel;
  return "og-image.png";
}
const primeira = (t) => (String(Array.isArray(t) ? t[0] : t || "").match(/^.*?[.!?](\s|$)/) || [""])[0].trim();

let n = 0;
for (const e of ctx.__E) {
  if (!e.id || !e.nome) continue;
  const ficha = `../../?emp=${encodeURIComponent(e.id)}#lancamento-ficha`;
  const url = SITE ? `${SITE}/lancamento/${encodeURIComponent(e.id)}/` : "";
  const img = SITE ? `${SITE}/${foto(e)}` : `../../${foto(e)}`;
  const breve = e.sit === "Em breve";
  const linha = [e.inc, e.onde || e.regiao, breve ? "Em breve" : e.apartir ? `A partir de ${e.apartir}` : ""].filter(Boolean).join(" · ");
  const desc = [linha, primeira(e.descr)].filter(Boolean).join(". ").slice(0, 200) || "Lançamento em Indaiatuba. Fotos, plantas e o caminho até a visita, na Cris Maciel.";
  const titulo = `${e.nome}, lançamento em Indaiatuba · Cris Maciel`;
  const pag = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="${INDEXAR ? "index, follow" : "noindex, nofollow"}">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
${url ? `<link rel="canonical" href="${esc(url)}">` : ""}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Cris Maciel Consultoria Imobiliária">
<meta property="og:title" content="${esc(e.nome)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(img)}">
${url ? `<meta property="og:url" content="${esc(url)}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#F7F4EE">
<script>location.replace(${JSON.stringify(ficha)});</script>
<style>body{font-family:Georgia,serif;background:#F7F4EE;color:#474342;display:grid;place-items:center;min-height:90vh;text-align:center;padding:24px}a{color:#8A6316}</style>
</head><body><p>${esc(e.nome)}<br><a href="${esc(ficha)}">Ver o lançamento</a></p></body></html>
`;
  const dir = path.join(SAIDA, "lancamento", e.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), pag);
  n++;
}
console.log(`${n} páginas de lançamento geradas em ${path.join(SAIDA, "lancamento")}.`);
