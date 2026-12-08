// Arruma o lugar de cada imóvel: separa CONDOMÍNIO (ou edifício) de BAIRRO e junta os nomes
// escritos de jeitos diferentes ("Jardim Residencia Dona Maria Candida", "Jardim Maria Cândida"...).
// Vale para qualquer fonte (backup da Kenlo ou C2S). Usado pelo scripts/paginas.mjs.
//
// Entra, em cada imóvel:  bairro (o que o cadastro chama de bairro, muitas vezes o nome do condomínio),
//                         bairroReal (o bairro de verdade, quando a fonte tem), edificio (empreendimento),
//                         fechado (true quando é condomínio fechado)
// Sai, em cada imóvel:    condominio  nome único do condomínio ou edifício ('' quando não tem)
//                         bairroNome  nome único do bairro ('' quando não se sabe)
//                         bairro      o lugar que aparece no cartão: o condomínio, ou o bairro
const sem = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
// palavras que não distinguem um condomínio do outro
const VAZIAS = new Set("condominio cond loteamento edificio ed residencial residencia resid res jardim jd dona de do da dos das e o a".split(" "));
const TROCA = { villa: "vila", villagio: "village", parc: "park", parque: "park", sta: "santa", sto: "santo", "st": "santo", grand: "gran" };
// nomes que o cadastro escreve de formas muito diferentes: chave errada -> chave certa
const APELIDOS = {};
export const chaveCond = (t) => { const k = sem(t).split(" ").map((w) => TROCA[w] || w).filter((w) => w && !VAZIAS.has(w)).join(" "); return APELIDOS[k] || k || sem(t); };
// bairros que o cadastro escreve de mais de um jeito: jeito errado -> jeito certo (tudo sem acento e em minúsculas)
const APELIDOS_BAIRRO = { "jardim reserva bom vive": "jardim reserva bom viver", "jardim reserva bom viver de indaiatuba": "jardim reserva bom viver", "jardim bonsucesso": "jardim bom sucesso" };
// nome para mostrar quando nenhum dos jeitos do cadastro está certo
const NOMES = { "jardim reserva bom viver": "Jardim Reserva Bom Viver" };
export const chaveBairro = (t) => { const k = sem(t).replace(/^jd /, "jardim ").replace(/^pq /, "parque ").replace(/^vl /, "vila ").replace(/\bvilla\b/g, "vila"); return APELIDOS_BAIRRO[k] || k; };

function distancia(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let ant = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const at = [i]; let min = i;
    for (let j = 1; j <= b.length; j++) { at[j] = Math.min(ant[j] + 1, at[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (at[j] < min) min = at[j]; }
    if (min > max) return max + 1; ant = at;
  }
  return ant[b.length];
}
// duas chaves são o mesmo lugar com erro de digitação? (nunca quando a diferença é um número: "Vila Romana 1" x "2")
const semNumero = (t) => t.split(" ").filter((w) => !/^(\d+|i|ii|iii|iv|v|vi)$/.test(w)).join(" ");
export const JUNTOU = [];
function quaseIgual(a, b) {
  if (a === b) return true;
  if (semNumero(a) === semNumero(b)) return false;
  if (Math.min(a.length, b.length) < 12) return false;
  const ok = distancia(a, b, 1) <= 1 || (Math.min(a.length, b.length) >= 18 && distancia(a, b, 2) <= 2);
  if (ok) JUNTOU.push(a + " ~ " + b);
  return ok;
}

function grupos(nomes, chave, fonteAcento) {
  // nomes: Map(nome escrito -> quantos imóveis). Devolve Map(chave final -> nome para mostrar) e função nome->chave final
  const porChave = new Map();
  for (const [n, q] of nomes) { const k = chave(n); if (!k) continue; if (!porChave.has(k)) porChave.set(k, new Map()); porChave.get(k).set(n, q); }
  const chaves = [...porChave.keys()].sort((a, b) => soma(porChave.get(b)) - soma(porChave.get(a)));
  const final = new Map();
  for (const k of chaves) { const pai = [...new Set(final.values())].find((p) => quaseIgual(p, k)); final.set(k, pai || k); }
  // acentos: a forma acentuada mais usada de cada palavra, em todos os nomes
  const acento = new Map();
  for (const [n, q] of fonteAcento || nomes) for (const w of String(n).split(/\s+/)) { const s = sem(w); if (s && s !== w.toLowerCase()) { const m = acento.get(s) || new Map(); m.set(w.toLowerCase(), (m.get(w.toLowerCase()) || 0) + q); acento.set(s, m); } }
  const MINUSC = new Set(["de", "do", "da", "dos", "das", "e", "di"]);
  const CERTO = { residecial: "residencial", resiencial: "residencial", condominio: "condomínio", edificio: "edifício", candida: "cândida", helvetia: "helvétia", evidencias: "evidências", suica: "suíça", jose: "josé", itanhanga: "itanhangá", imperio: "império", brescia: "bréscia", sao: "são", lourenco: "lourenço", sabias: "sabiás" };
  const bonito = (n) => String(n).replace(/[,;]/g, " ").replace(/[.\s]+$/, "").trim().split(/\s+/).map((w, i) => { const s = sem(w); let x = CERTO[s] || w.toLowerCase(); const m = acento.get(s); if (m) x = [...m].sort((a, b) => b[1] - a[1])[0][0];
    if (/^(i|ii|iii|iv|v)$/.test(x)) return x.toUpperCase(); return i && MINUSC.has(x) ? x : x.charAt(0).toUpperCase() + x.slice(1); }).join(" ");
  const mostra = new Map();
  for (const k of new Set(final.values())) {
    const todos = new Map(); for (const [kk, p] of final) if (p === k) for (const [n, q] of porChave.get(kk)) todos.set(n, q);
    mostra.set(k, NOMES[k] || bonito([...todos].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0]));
  }
  return { mostra, de: (n) => final.get(chave(n)) || "" };
}
const soma = (m) => [...m.values()].reduce((a, b) => a + b, 0);
const conta = (lista) => { const m = new Map(); for (const n of lista) if (n) m.set(n, (m.get(n) || 0) + 1); return m; };

export function arruma(itens) {
  const bruto = itens.map((i) => {
    const comercial = String(i.bairroComercial ?? i.bairro ?? "").trim(), real = String(i.bairroReal ?? "").trim(), emp = String(i.edificio || "").trim();
    const fechado = i.fechado ?? (/condom[ií]nio/i.test(i.tipo || "") || (i.carac || []).includes("Condomínio fechado") || (i.extras || []).includes("Condomínio fechado"));
    // condomínio só quando há empreendimento cadastrado ou o imóvel é de condomínio fechado.
    // Fora de condomínio, vale o bairro comercial (o nome que as pessoas procuram), não o loteamento do cadastro.
    const cond = emp || (fechado ? comercial : "");
    const cidade = sem(i.cidade || "Indaiatuba");
    let bairro = cond ? real : comercial || real;
    if (sem(bairro) === cidade || /^(edificio|condominio) /.test(sem(bairro))) bairro = "";
    return { cond, bairro };
  });
  const todosNomes = conta(itens.flatMap((i) => [i.bairroComercial ?? i.bairro, i.bairroReal, i.edificio].map((x) => String(x || "").replace(/[,;]/g, " ").trim())));
  const gc = grupos(conta(bruto.map((b) => b.cond)), chaveCond, todosNomes);
  // bairro que é só o nome do condomínio de novo não é bairro
  bruto.forEach((b) => { if (b.bairro && b.cond && chaveCond(b.bairro) === chaveCond(b.cond)) b.bairro = ""; });
  const gb = grupos(conta(bruto.map((b) => b.bairro)), chaveBairro, todosNomes);
  // condomínio sem bairro: usa o bairro mais comum dos outros imóveis do mesmo condomínio
  const bairroDoCond = new Map();
  bruto.forEach((b) => { const kc = gc.de(b.cond), kb = gb.de(b.bairro); if (kc && kb) { const m = bairroDoCond.get(kc) || new Map(); m.set(kb, (m.get(kb) || 0) + 1); bairroDoCond.set(kc, m); } });
  return itens.map((i, n) => {
    const kc = gc.de(bruto[n].cond); let kb = gb.de(bruto[n].bairro);
    if (kc && !kb && bairroDoCond.has(kc)) { const m = [...bairroDoCond.get(kc)].sort((a, b) => b[1] - a[1])[0]; if (m[1] >= 2) kb = m[0]; }
    const condominio = kc ? gc.mostra.get(kc) : "", bairroNome = kb ? gb.mostra.get(kb) : "";
    const { bairroReal, fechado, bairroComercial, ...resto } = i;
    return { ...resto, bairroComercial: bairroComercial ?? i.bairro ?? "", bairroReal: bairroReal ?? "", ...(fechado === undefined ? {} : { fechado }), condominio, bairroNome, bairro: condominio || bairroNome || String(i.bairro || "").trim() };
  });
}

// node scripts/lugares.mjs <imoveis.json>  → mostra os nomes que foram juntados, para conferir
if (process.argv[1] && process.argv[1].endsWith("lugares.mjs") && process.argv[2]) {
  const fs = await import("node:fs");
  const d = JSON.parse(fs.readFileSync(process.argv[2], "utf8")); const l = d.imoveis || d;
  const r = arruma(l);
  const j = new Map();
  r.forEach((x, n) => { for (const [campo, de] of [["condominio", l[n].edificio || l[n].bairro], ["bairroNome", l[n].bairroReal]]) if (x[campo] && de) { const k = campo[0] + " " + x[campo]; if (!j.has(k)) j.set(k, new Map()); j.get(k).set(de, (j.get(k).get(de) || 0) + 1); } });
  for (const [k, m] of [...j].sort()) if (m.size > 1 || process.argv[3] === "tudo") console.log(k, "<=", [...m].map(([a, b]) => `${a} (${b})`).join(" | "));
  console.log("Juntados por erro de digitação:", [...new Set(JUNTOU)].join(" | "));
  console.log("condomínios:", new Set(r.map((x) => x.condominio).filter(Boolean)).size, "| bairros:", new Set(r.map((x) => x.bairroNome).filter(Boolean)).size, "| sem condomínio:", r.filter((x) => !x.condominio).length, "| sem bairro:", r.filter((x) => !x.bairroNome).length);
}
