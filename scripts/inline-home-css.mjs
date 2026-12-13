import { readFileSync, writeFileSync } from "node:fs";

const css = readFileSync(new URL("../home-editorial.css", import.meta.url), "utf8").trimEnd();
const styleBlock = /<style data-home-editorial>\r?\n[\s\S]*?<\/style>/;

for (const path of ["index.html", "ru/index.html", "kz/index.html"]) {
  const file = new URL(`../${path}`, import.meta.url);
  const html = readFileSync(file, "utf8");
  if (!styleBlock.test(html)) {
    throw new Error(`Missing home editorial style block in ${path}`);
  }

  const newline = html.includes("\r\n") ? "\r\n" : "\n";
  const inline = css.replace(/\r?\n/g, newline);
  const updated = html.replace(styleBlock, () =>
    `<style data-home-editorial>${newline}${inline}${newline}  </style>`
  );

  if (updated !== html) writeFileSync(file, updated);
}
