import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const vendorDir = path.join(root, "public", "vendor");

function copyFileIfExists(src, dest) {
  if (!fs.existsSync(src)) return false;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  return true;
}

function copyDirIfExists(src, dest) {
  if (!fs.existsSync(src)) return false;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirIfExists(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
  return true;
}

const katexDist = path.join(root, "node_modules", "katex", "dist");
copyFileIfExists(
  path.join(katexDist, "katex.min.css"),
  path.join(vendorDir, "katex", "katex.min.css")
);
copyDirIfExists(
  path.join(katexDist, "fonts"),
  path.join(vendorDir, "katex", "fonts")
);

const mermaidMin = path.join(root, "node_modules", "mermaid", "dist", "mermaid.min.js");
copyFileIfExists(mermaidMin, path.join(vendorDir, "mermaid", "mermaid.min.js"));

console.log("[copy-vendor] Vendor assets synced to public/vendor/");
