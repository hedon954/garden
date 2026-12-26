import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { codeLanguageLabel, fenceLanguage } from "../ui/garden/code-language.mjs";
import { previewStyleSheet, renderFilePreview } from "../scripts/file-preview.mjs";

test("one label per language, whatever alias the fence uses", () => {
  assert.equal(codeLanguageLabel("py"), "PYTHON");
  assert.equal(codeLanguageLabel("python"), "PYTHON");
  assert.equal(codeLanguageLabel("Python"), "PYTHON");
  assert.equal(codeLanguageLabel("js"), "JS");
  assert.equal(codeLanguageLabel("javascript"), "JS");
  assert.equal(codeLanguageLabel("mjs"), "JS");
  assert.equal(codeLanguageLabel("ts"), "TS");
  assert.equal(codeLanguageLabel("typescript"), "TS");
  assert.equal(codeLanguageLabel("tsx"), "TSX");
  for (const name of ["sh", "zsh", "bash", "shell", "console", "Bash"]) assert.equal(codeLanguageLabel(name), "SHELL", name);
  assert.equal(codeLanguageLabel("rs"), "RUST");
  assert.equal(codeLanguageLabel("rust"), "RUST");
  assert.equal(codeLanguageLabel("yml"), "YAML");
  assert.equal(codeLanguageLabel("golang"), "GO");
  assert.equal(codeLanguageLabel("c++"), "C++");
  assert.equal(codeLanguageLabel("go"), "GO");
  assert.equal(codeLanguageLabel("sql"), "SQL");
  assert.equal(codeLanguageLabel(""), "");
  assert.equal(codeLanguageLabel(undefined), "");
});

test("language names keep their symbols: the parser does not stop at # or +", () => {
  assert.equal(fenceLanguage("language-c#"), "c#");
  assert.equal(fenceLanguage("hljs language-c++"), "c++");
  assert.equal(fenceLanguage(["hljs", "language-f#"]), "f#");
  assert.equal(fenceLanguage("language-objective-c"), "objective-c");
  assert.equal(fenceLanguage("language-shell-session extra"), "shell-session");
  assert.equal(fenceLanguage("language-"), "");
  assert.equal(fenceLanguage("hljs"), "");
  assert.equal(fenceLanguage(undefined), "");
  for (const name of ["c#", "C#", "cs", "csharp"]) assert.equal(codeLanguageLabel(fenceLanguage(`language-${name}`)), "C#", name);
  for (const name of ["c++", "C++", "cpp", "cc", "hpp"]) assert.equal(codeLanguageLabel(fenceLanguage(`language-${name}`)), "C++", name);
  assert.equal(codeLanguageLabel("c"), "C");
  assert.equal(codeLanguageLabel("f#"), "F#");
  assert.match(renderFilePreview("```c#\nint x;\n```"), /^<pre class="code" data-language="C#"><code class="hljs language-c#">/u);
  assert.match(renderFilePreview("```c++\nint x;\n```"), /^<pre class="code" data-language="C\+\+"><code class="hljs language-c\+\+">/u);
});

test("the article, the preview drawer and the standalone page all label through the shared mapping", () => {
  const article = fs.readFileSync(new URL("../app/components/MarkdownArticle.tsx", import.meta.url), "utf8");
  assert.match(article, /data-language=\{codeLanguageLabel\(language\) \|\| undefined\}/u);
  assert.match(article, /const language = fenceLanguage\(className\);/u);
  assert.doesNotMatch(article, /language-\(\[\\w-\]\+\)/u);
  assert.match(fs.readFileSync(new URL("../scripts/file-preview.mjs", import.meta.url), "utf8"), /fenceLanguage\(/u);
  const ui = fs.readFileSync(new URL("../ui/react/components/media.tsx", import.meta.url), "utf8");
  assert.match(ui, /data-language=\{codeLanguageLabel\(lang\) \|\| undefined\}/u);
  assert.match(renderFilePreview("```py\nx = 1\n```"), /^<pre class="code" data-language="PYTHON">/u);
  assert.match(renderFilePreview("```python\nx = 1\n```"), /^<pre class="code" data-language="PYTHON">/u);
  for (const file of ["../app/components/MarkdownArticle.tsx", "../scripts/file-preview.mjs", "../ui/react/components/media.tsx"]) {
    assert.doesNotMatch(fs.readFileSync(new URL(file, import.meta.url), "utf8"), /language\?*\.toUpperCase\(\)|lang\.toUpperCase\(\)/u, `${file} uppercases on its own`);
  }
  const sheet = previewStyleSheet();
  assert.doesNotMatch(sheet, /::before|data-language|attr\(/u);
});
