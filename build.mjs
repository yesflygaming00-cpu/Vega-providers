// Builds dist/<provider>/*.js from providers/<provider>/*.ts.
// Uses only Node's built-in type stripping (Node 22.6+): no dependencies.
// Our provider sources use a deliberately simple style (only
// `export const name = ...` at top level) so this transform is exact.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const providersDir = join(root, "providers");
const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));

for (const entry of manifest) {
  const name = entry.value;
  const srcDir = join(providersDir, name);
  const outDir = join(root, "dist", name);
  if (!existsSync(srcDir)) throw new Error(`Missing providers/${name}`);
  mkdirSync(outDir, { recursive: true });
  for (const file of readdirSync(srcDir).filter((f) => f.endsWith(".ts"))) {
    const source = readFileSync(join(srcDir, file), "utf8");
    // Type-only imports vanish with the types.
    const withoutImports = source.replace(/^import[^;]+;\s*$/gm, "");
    let js = stripTypeScriptTypes(withoutImports);
    const exported = [];
    js = js.replace(/^export const (\w+)\s*=/gm, (_m, id) => {
      exported.push(id);
      return `const ${id} =`;
    });
    if (/^export /m.test(js)) throw new Error(`${file}: unsupported export style`);
    const banner = `// @vega-provider ${name}\n// @vega-version ${entry.version}\n"use strict";\n`;
    const footer = exported.map((id) => `exports.${id} = ${id};`).join("\n") + "\n";
    writeFileSync(join(outDir, file.replace(/\.ts$/, ".js")), banner + js.trim() + "\n" + footer);
    console.log(`dist/${name}/${file.replace(/\.ts$/, ".js")}  exports: ${exported.join(", ")}`);
  }
}
console.log("Build done.");
