import fs from "node:fs";
import path from "node:path";

const srcRoot = "D:/toying idea/apps/storefront/src/app/admin/agents";
const destRoot = "D:/toying-idea-site/src/pages/admin/agents";

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith(".ts") || name.endsWith(".tsx")) out.push(p);
  }
  return out;
}

const reps = [
  ["text-ti-cocoa", "text-ink"],
  ["bg-ti-cocoa", "bg-ink"],
  ["hover:border-ti-orange", "hover:border-clay"],
  ["border-ti-orange", "border-clay"],
  ["bg-ti-orange", "bg-clay"],
  ["text-ti-cream", "text-cream-50"],
  ["bg-ti-cream/60", "bg-cream-50"],
  ["bg-ti-cream", "bg-cream"],
  ["text-muted", "text-ink/50"],
  ["border-border", "border-ink/10"],
  ["bg-surface-2", "bg-ink/5"],
  ["bg-surface", "bg-cream-50"],
  ["font-[var(--font-ti-display)]", "font-display"],
  ["rounded-[var(--radius-lg)]", "rounded-3xl"],
  ["rounded-[var(--radius-md)]", "rounded-2xl"],
  ["@/app/admin/agents/", "./"],
];

for (const file of walk(srcRoot)) {
  if (path.basename(file) === "page.tsx") continue;
  let text = fs.readFileSync(file, "utf8").replace(/^"use client";\r?\n\r?\n/, "");
  for (const [a, b] of reps) text = text.split(a).join(b);
  const rel = path.relative(srcRoot, file);
  const dest = path.join(destRoot, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  // Files inside tabs/ imported ./tabs/ and ./api — fix after the prefix replace.
  if (rel.startsWith("tabs" + path.sep)) {
    text = text.replaceAll('from "./tabs/', 'from "./');
    text = text.replaceAll('from "./api"', 'from "../api"');
    text = text.replaceAll('from "./AgentOSClient"', 'from "../AgentOSClient"');
  }
  fs.writeFileSync(dest, text);
  console.log("wrote", rel);
}
