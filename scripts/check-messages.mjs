// Reports translation keys used in src/ that are missing from messages/en.json or messages/bn.json,
// and keys present in one locale but not the other. Static keys only (template-literal keys are skipped).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url));
const en = JSON.parse(readFileSync(join(root, "messages/en.json"), "utf8"));
const bn = JSON.parse(readFileSync(join(root, "messages/bn.json"), "utf8"));
const flat = (o, p = "", out = new Set()) => {
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === "object") flat(v, `${p}${k}.`, out);
    else out.add(`${p}${k}`);
  }
  return out;
};
const enKeys = flat(en), bnKeys = flat(bn);
const files = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) { if (f !== "generated") walk(p); }
    else if (/\.tsx?$/.test(f)) files.push(p);
  }
};
walk(join(root, "src"));
const missing = new Map();
for (const file of files) {
  const src = readFileSync(file, "utf8");
  // Map variable name -> namespace for this file (best effort).
  const ns = new Map();
  // A variable name may be declared in several components of one file with different namespaces;
  // a key passes when it resolves under any of them.
  for (const m of src.matchAll(/(?:const|let)\s+(\w+)\s*=\s*(?:await\s+)?(?:useTranslations|getTranslations)\(\s*(?:"([\w.]+)")?\s*\)/g)) {
    if (!ns.has(m[1])) ns.set(m[1], new Set());
    ns.get(m[1]).add(m[2] ?? "");
  }
  for (const [v, spaces] of ns) {
    const re = new RegExp(`\\b${v}(?:\\.rich|\\.has|\\.markup)?\\(\\s*"([\\w.]+)"`, "g");
    for (const m of src.matchAll(re)) {
      const candidates = [...spaces].map((n) => (n ? `${n}.${m[1]}` : m[1]));
      if (!candidates.some((k) => enKeys.has(k))) missing.set(`en:${candidates[0]}`, file.replace(root, ""));
      if (!candidates.some((k) => bnKeys.has(k))) missing.set(`bn:${candidates[0]}`, file.replace(root, ""));
    }
  }
}
const onlyEn = [...enKeys].filter((k) => !bnKeys.has(k));
const onlyBn = [...bnKeys].filter((k) => !enKeys.has(k));
for (const [k, f] of missing) console.log(`missing ${k}  (${f})`);
for (const k of onlyEn) console.log(`bn lacks ${k}`);
for (const k of onlyBn) console.log(`en lacks ${k}`);
if (missing.size || onlyEn.length || onlyBn.length) process.exit(1);
console.log("messages OK");
