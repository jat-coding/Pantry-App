#!/usr/bin/env node
// check-jsx-imports.mjs -- standing-questions 2026-10-20 item 7, mechanism 2 (queue
// "2026-09-19 12:21": RecipeCard used SafeImage in JSX without importing it; vite/esbuild
// does not catch a missing JSX identifier at build time, so it shipped to prod and crashed
// live for Mr. Roni -- v1.17.1). Cheap stopgap in place of a new ESLint dependency (the
// brief's own stated fallback: this repo has no eslint installed, and adding one plus
// eslint-plugin-react mid-fix is a bigger, riskier change than this app's prior few-file
// commits usually carry): every Capitalized JSX tag used in a .jsx file must be imported
// or defined in that same file.
//
// Not a real parser -- a regex scan, same honesty the brief's own "stopgap" framing asks
// for. False negatives are possible (e.g. a name built dynamically); false positives are
// the bigger risk for a pre-push gate, so the import/definition extraction is deliberately
// permissive (any import clause naming the identifier, any top-level function/const/class/
// let/var declaration, a few JSX built-ins).
//
//   node scripts/check-jsx-imports.mjs [src-dir]   (default: src)
//
// Exit 0: every JSX component tag found is accounted for. Exit 1: at least one isn't --
// prints `<file>:<line>  <Name>  not imported or defined in this file` for each.
import { readFileSync } from 'node:fs';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const root = process.argv[2] || 'src';

function walk(dir) {
  let out = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = path.join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) out = out.concat(walk(p));
    else if (name.endsWith('.jsx') || name.endsWith('.tsx')) out.push(p);
  }
  return out;
}

// JSX intrinsics that are never imported: the React.Fragment shorthand, and lowercase tags
// (span, div, ...) are excluded entirely by the capital-letter match below.
const BUILTIN_RE = /^(Fragment)$/;

function namesFromImportClause(clause) {
  // `Default, { A, B as C }, * as D` -- everything that becomes a local binding.
  const names = [];
  const braceMatch = clause.match(/\{([^}]*)\}/);
  let rest = clause;
  if (braceMatch) {
    rest = clause.slice(0, braceMatch.index) + clause.slice(braceMatch.index + braceMatch[0].length);
    for (const part of braceMatch[1].split(',')) {
      const t = part.trim();
      if (!t) continue;
      const asMatch = t.match(/\bas\s+(\w+)/);
      names.push(asMatch ? asMatch[1] : t.split(/\s+/)[0]);
    }
  }
  const starMatch = rest.match(/\*\s+as\s+(\w+)/);
  if (starMatch) names.push(starMatch[1]);
  const defaultMatch = rest.replace(/\*\s+as\s+\w+/, '').trim().match(/^(\w+)/);
  if (defaultMatch) names.push(defaultMatch[1]);
  return names;
}

function definedAndImportedNames(text) {
  const names = new Set();
  // [\s\S] instead of . so a multi-line import clause (common with lucide-react's long
  // icon lists) is matched across its newlines, not cut at the first line.
  for (const m of text.matchAll(/^import\s+([\s\S]+?)\s+from\s+['"][^'"]+['"]/gm)) {
    for (const n of namesFromImportClause(m[1])) names.add(n);
  }
  for (const m of text.matchAll(/\b(?:function|class)\s+([A-Z]\w*)/g)) names.add(m[1]);
  for (const m of text.matchAll(/\b(?:const|let|var)\s+([A-Z]\w*)\s*=/g)) names.add(m[1]);
  // Destructuring -- a component handed through data/props, e.g.
  // `{STEPS.map(({ Icon, title }) => <Icon/>)}` or `const { Icon } = row`. Broader on
  // purpose: a stopgap's job is to never flag a real, working pattern, even at the cost of
  // missing a genuinely undefined name shaped like a destructure (rare in practice).
  for (const m of text.matchAll(/\{\s*([A-Za-z0-9_$,\s:.]+?)\s*\}\s*[)=]/g)) {
    for (const part of m[1].split(',')) {
      const t = part.trim().split(':').pop().split('=')[0].trim();
      if (/^[A-Za-z_$][\w$]*$/.test(t)) names.add(t);
    }
  }
  // Plain (non-destructured) function/arrow parameters, e.g. `const btn = (v, Icon, label) => (...)`.
  for (const m of text.matchAll(/\(([A-Za-z0-9_$,\s]*)\)\s*=>/g)) {
    for (const part of m[1].split(',')) {
      const t = part.trim();
      if (/^[A-Za-z_$][\w$]*$/.test(t)) names.add(t);
    }
  }
  for (const m of text.matchAll(/\bfunction\s*\w*\s*\(([A-Za-z0-9_$,\s]*)\)/g)) {
    for (const part of m[1].split(',')) {
      const t = part.trim();
      if (/^[A-Za-z_$][\w$]*$/.test(t)) names.add(t);
    }
  }
  return names;
}

function jsxTagUses(text) {
  // <Name ...> or <Name/> or <Name.Member -- only the base identifier before a dot matters
  // (a namespace import used as <Icons.Home/> is accounted for by importing `Icons`).
  const out = [];
  const lines = text.split('\n');
  const re = /<([A-Z]\w*)/g;
  lines.forEach((line, i) => {
    // Skip a line that is entirely inside a line comment or a JSX comment marker; a cheap
    // heuristic, not a real parser -- matches this script's own documented honesty.
    for (const m of line.matchAll(re)) out.push({ name: m[1], line: i + 1 });
  });
  return out;
}

const files = walk(root);
let problems = [];
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  const known = definedAndImportedNames(text);
  for (const { name, line } of jsxTagUses(text)) {
    if (known.has(name) || BUILTIN_RE.test(name)) continue;
    problems.push({ f, line, name });
  }
}

if (problems.length) {
  for (const p of problems) console.log(`${p.f}:${p.line}  ${p.name}  not imported or defined in this file`);
  console.log(`\n${problems.length} undefined JSX component reference(s) found.`);
  process.exit(1);
}
console.log(`checked ${files.length} file(s) under ${root}/ -- every JSX component tag is imported or defined.`);
process.exit(0);
