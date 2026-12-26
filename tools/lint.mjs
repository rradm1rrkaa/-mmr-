// Static check without dependencies: syntax, missing exports, unused imports, line length. `--fix` wraps long lines and drops unused names.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), MAX = 140, fix = process.argv.includes('--fix');
const walk = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p)
  .isDirectory() ? walk(p) : /\.m?js$/.test(n) ? [p] : []; });
const files = ['js', 'tests', 'tools'].flatMap(d => walk(join(ROOT, d)));
const bad = [];
const exportsOf = new Map();
function names(file) {
  if (!exportsOf.has(file)) {
    const s = readFileSync(file, 'utf8'), out = new Set();
    for (const m of s.matchAll(/^export (?:default )?(?:async )?(?:const|let|function\*?|class) (\w+)/gm)) out.add(m[1]);
    for (const m of s.matchAll(/^export \{([^}]*)\}/gm)) for (const n of m[1].split(',')) out.add(n.trim().split(/\s+as\s+/).at(-1));
    if (/^export default/m.test(s)) out.add('default');
    for (const m of s.matchAll(/^export (?:const|let) [^;]*?;/gm)) for (const n of m[0].matchAll(/[,(]\s*(\w+)\s*=/g)) out.add(n[1]);
    exportsOf.set(file, out);
  }
  return exportsOf.get(file);
}
/** Positions of commas and operators outside strings where a long line may be broken. */
function breakAt(line) {
  let q = '', best = -1, esc = false;
  const indent = line.match(/^\s*/)[0].length;
  for (let i = 0; i < Math.min(line.length, MAX - 2); i++) {
    const c = line[i];
    if (esc) { esc = false; continue; }
    if (c === '\\') { esc = true; continue; }
    if (q) { if (c === q) q = ''; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if (c === '/' && line[i + 1] === '/') return -1;
    if (i > indent + 30 && ((c === ',' && line[i + 1] === ' ') || (c === ';' && line[i + 1] === ' ') || (c === '{'
      && line[i + 1] === ' ') || (line.startsWith('&& ', i + 1) && c === ' ') || (line.startsWith('|| ', i + 1)
      && c === ' '))) best = c === ' ' ? i : i + 1;
    if (i > indent + 30 && c === ')' && line[i + 1] === '.') best = i + 1;
  }
  return best;
}
/** A long text is cut at a space into two literals joined by a plus. */
function breakText(line) {
  let q = '', deep = 0, cut = -1, mark = '';
  for (let i = 0; i < Math.min(line.length, MAX - 5); i++) {
    const c = line[i];
    if (c === '\\') { i++; continue; }
    if (!q) { if (c === "'" || c === '`') { q = c; cut = -1; } continue; }
    if (q === '`' && c === '$' && line[i + 1] === '{') deep++;
    if (deep) { if (c === '}') deep--; continue; }
    if (c === q) { q = ''; cut = -1; continue; }
    if (c === ' ' && i > 60) { cut = i + 1; mark = q; }
  }
  return q && cut > 0 ? [`${line.slice(0, cut)}${mark} +`, `${mark}${line.slice(cut)}`] : null;
}
for (const f of files) {
  const rel = relative(ROOT, f).replaceAll('\\', '/');
  let src = readFileSync(f, 'utf8'), changed = false;
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); } catch (e) {
    bad.push(`${rel}: ${String(e.stderr).split('\n').slice(0, 5).join(' ')}`); continue; }
  for (const m of src.matchAll(/^import\s+(?:(\w+)(?:,\s*)?)?(?:\{([^}]*)\})?\s*(?:from )?'(\.[^']+)';/gm)) {
    const target = resolve(dirname(f), m[3]);
    // GitHub Pages is case-sensitive and Windows is not: compare with the real name in the folder.
    if (!readdirSync(dirname(target)).includes(target.split(/[\\/]/).at(-1))) bad.push(`${rel}: регистр в ${m[3]}`);
    let have;
    try { have = names(target); } catch { bad.push(`${rel}: нет файла ${m[3]}`); continue; }
    if (m[1] && !have.has('default')) bad.push(`${rel}: в ${m[3]} нет default`);
    const list = (m[2] || '').split(',').map(n => n.trim()).filter(Boolean), keep = [];
    for (const n of list) {
      const [orig, local = orig] = n.split(/\s+as\s+/);
      if (!have.has(orig)) bad.push(`${rel}: в ${m[3]} нет ${orig}`);
      const rest = src.replace(m[0], '');
      if (new RegExp(`(?<![\\w$]|(?<!\\.\\.)\\.)${local.replace('$', '\\$')}(?![\\w$])`).test(rest)) keep.push(n);
        else if (!fix) bad.push(`${rel}: лишний импорт ${local}`);
    }
    if (fix && keep.length !== list.length) {
      const line = keep.length || m[1] ? `import ${[m[1], keep.length ? `{
        ${keep.join(', ')} }` : ''].filter(Boolean).join(', ')} from '${m[3]}';` : `import '${m[3]}';`;
      src = src.replace(m[0], keep.length || m[1] ? line : '');
      changed = true;
    }
  }
  let lines = src.split('\n');
  if (fix) {
    const out = [];
    for (let line of lines) {
      const pad = `${line.match(/^\s*/)[0]}  `;
      for (let n = 0; line.length > MAX && n < 60; n++) {
        const at = breakAt(line);
        if (at < 0) {
          const two = breakText(line);
          if (!two) break;
          out.push(two[0]);
          line = pad + two[1];
          changed = true;
          continue;
        }
        out.push(line.slice(0, at).trimEnd());
        line = pad + line.slice(at).trimStart();
        changed = true;
      }
      out.push(line);
    }
    lines = out;
  }
  lines.forEach((l, i) => { if (l.length > MAX) bad.push(`${rel}:${i + 1}: строка ${l.length} символов`); });
  if (changed) writeFileSync(f, lines.join('\n').replace(/\n{3,}/g, '\n\n'));
}
// A name exported somewhere in the project and called here without an import or a declaration is a crash in waiting.
const everything = new Set(files.filter(f => /[\\/]js[\\/]/.test(f)).flatMap(f => [...names(f)]).filter(n => n.length > 3));
for (const f of files) {
  const src = readFileSync(f, 'utf8'),
    code = src.replace(/'(?:[^'\\\n]|\\.)*'/g, "''").replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of new Set([...code.matchAll(/(?:(?<=\.\.\.)|(?<![\w$.'`]))([A-Za-z]\w+)(?=\(|(?<=\.\.\.\w+)\b)/g)].map(q => q[1]))) {
    if (!everything.has(m)) continue;
    const known = [`import[^;]*\\b${m}\\b`, `(?:const|let|function\\*?|class|async|static|get)\\s+[^;]*?\\b${m}\\b`,
      `\\b${m}\\([^)]*\\)\\s*\\{`,
      `[({,]\\s*${m}\\s*[,)}=:]`];
    if (new RegExp(known.join('|'), 'm').test(code)) continue;
    bad.push(`${relative(ROOT, f).replaceAll('\\', '/')}: ${m}() без импорта`);
  }
}
console.log(bad.length ? bad.join('\n') : `Чисто: ${files.length} файлов`);
process.exitCode = bad.length ? 1 : 0;
