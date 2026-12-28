// 网站构建脚本：把 content/site.json 填入 src/template.html，输出到 dist/
// 零依赖，Node 18+ 即可运行（Cloudflare Pages 构建环境自带 Node）
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const content = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'site.json'), 'utf8'));
const template = fs.readFileSync(path.join(ROOT, 'src', 'template.html'), 'utf8');

// ---------- 迷你模板引擎 ----------
function parse(tpl) {
  const re = /\{\{([#/]?)([^{}]+)\}\}/g;
  const root = { children: [] };
  const stack = [root];
  let last = 0;
  let m;
  while ((m = re.exec(tpl))) {
    if (m.index > last) stack[stack.length - 1].children.push({ type: 'text', text: tpl.slice(last, m.index) });
    const kind = m[1];
    const name = m[2].trim();
    if (kind === '#') {
      const node = { type: 'section', name, children: [] };
      stack[stack.length - 1].children.push(node);
      stack.push(node);
    } else if (kind === '/') {
      if (stack.length > 1 && stack[stack.length - 1].name === name) stack.pop();
      else throw new Error('unmatched section close: ' + name);
    } else {
      stack[stack.length - 1].children.push({ type: 'var', name });
    }
    last = re.lastIndex;
  }
  if (stack.length !== 1) throw new Error('unclosed section: ' + stack[stack.length - 1].name);
  if (last < tpl.length) stack[0].children.push({ type: 'text', text: tpl.slice(last) });
  return root;
}

function lookup(stack, name) {
  if (name === '.') return stack[stack.length - 1];
  const parts = name.split('.');
  for (let i = stack.length - 1; i >= 0; i--) {
    let v = stack[i];
    if (v === undefined || v === null || typeof v !== 'object') continue;
    let ok = true;
    for (const p of parts) {
      if (v && typeof v === 'object' && p in v) v = v[p];
      else { ok = false; break; }
    }
    if (ok) return v;
  }
  return undefined;
}

function renderNodes(nodes, stack) {
  let out = '';
  for (const n of nodes) {
    if (n.type === 'text') out += n.text;
    else if (n.type === 'var') {
      const v = lookup(stack, n.name);
      out += v === undefined || v === null ? '' : String(v);
    } else {
      const v = lookup(stack, n.name);
      if (Array.isArray(v)) {
        for (const item of v) out += renderNodes(n.children, [...stack, item]);
      } else if (v && typeof v === 'object') {
        out += renderNodes(n.children, [...stack, v]);
      } else if (v) {
        out += renderNodes(n.children, [...stack, v]);
      }
    }
  }
  return out;
}

// ---------- 生成 FAQ 结构化数据 ----------
function plainText(html) {
  return String(html)
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

const ctx = {
  ...content,
  faqJson: JSON.stringify(
    (content.faq?.items || []).map((it) => ({
      '@type': 'Question',
      name: plainText(it.q),
      acceptedAnswer: { '@type': 'Answer', text: plainText(it.a) },
    })),
    null,
    2
  ).split('\n').map((l, i) => (i === 0 ? l : '        ' + l)).join('\n'),
};

const tree = parse(template);
const html = renderNodes(tree.children, [ctx]);

// ---------- 输出 ----------
const dist = path.join(ROOT, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, 'index.html'), html, 'utf8');

function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

copyDir(path.join(ROOT, 'images'), path.join(dist, 'images'));
for (const f of ['robots.txt', 'sitemap.xml', '4f77ec907c1c4b929337cd48b2dd92b9.txt']) {
  const src = path.join(ROOT, f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(dist, f));
}

// 基本健康检查
const checks = [
  ['<!DOCTYPE html>', html.includes('<!DOCTYPE html>')],
  ['has <title>', /<title>[^<]+<\/title>/.test(html)],
  ['no leftover {{ }}', !/\{\{[^}]+\}\}/.test(html)],
];
let bad = 0;
for (const [name, ok] of checks) {
  if (!ok) { console.error('BUILD CHECK FAILED: ' + name); bad++; }
}
if (bad) process.exit(1);
console.log(`Built dist/index.html (${html.length} bytes) + ${fs.readdirSync(dist).length} top-level entries`);
