// Static build: reads content/blog/*.json and writes the site to dist/
const fs = require('fs'), path = require('path');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\((https?:[^)\s]+|[^)\s]+)\)/g, '<a href="$2">$1</a>');
function md(src) {
  const out = []; const blocks = String(src || '').replace(/\r/g, '').split(/\n{2,}/);
  for (const b of blocks) {
    const t = b.trim(); if (!t) continue;
    if (/^#{1,6}\s/.test(t)) out.push(`          <h2>${inline(t.replace(/^#+\s*/, ''))}</h2>`);
    else if (/^\d+\.\s/.test(t)) out.push('          <ol>\n' + t.split('\n').map(l => `            <li>${inline(l.replace(/^\d+\.\s*/, ''))}</li>`).join('\n') + '\n          </ol>');
    else if (/^[-*]\s/.test(t)) out.push('          <ul>\n' + t.split('\n').map(l => `            <li>${inline(l.replace(/^[-*]\s*/, ''))}</li>`).join('\n') + '\n          </ul>');
    else out.push(`          <p>${inline(t.replace(/\n/g, ' '))}</p>`);
  }
  return out.join('\n\n');
}
const fill = (tpl, o) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => o[k] !== undefined ? o[k] : '');
const copy = (from, to) => {
  const st = fs.statSync(from);
  if (st.isDirectory()) { fs.mkdirSync(to, { recursive: true }); for (const f of fs.readdirSync(from)) copy(path.join(from, f), path.join(to, f)); }
  else fs.copyFileSync(from, to);
};
fs.rmSync('dist', { recursive: true, force: true }); fs.mkdirSync('dist/blog', { recursive: true });
for (const f of ['index.html', 'about.html', 'contact.html', 'services.html']) copy(f, path.join('dist', f));
copy('assets', 'dist/assets'); copy('admin', 'dist/admin'); fs.mkdirSync('dist/content', { recursive: true });
const posts = fs.readdirSync('content/blog').filter(f => f.endsWith('.json')).map(f => ({ slug: f.replace(/\.json$/, ''), ...JSON.parse(fs.readFileSync('content/blog/' + f, 'utf8')) }))
  .sort((a, b) => String(b.date).localeCompare(String(a.date)));
const postTpl = fs.readFileSync('templates/post.html', 'utf8');
for (const p of posts) {
  fs.writeFileSync(`dist/blog/${p.slug}.html`, fill(postTpl, {
    TITLE_AR: esc(p.title_ar), TITLE_EN: esc(p.title_en), DESC: esc(p.description || ''),
    BYLINE_AR: esc(p.byline_ar || 'فريق تسهيل'), BYLINE_EN: esc(p.byline_en || 'Tasheel Team'),
    BODY_AR: md(p.body_ar), BODY_EN: md(p.body_en) }));
}
const cards = posts.map(p => `        <div class="card post-card">
          <h3>
            <a href="blog/${p.slug}.html">
              <span class="lang-ar">${esc(p.title_ar)}</span>
              <span class="lang-en">${esc(p.title_en)}</span>
            </a>
          </h3>
          <p>
            <span class="lang-ar">${esc(p.summary_ar || '')}</span>
            <span class="lang-en">${esc(p.summary_en || '')}</span>
          </p>
          <span class="post-meta">
            <span class="lang-ar">${esc(p.label_ar || '')}</span>
            <span class="lang-en">${esc(p.label_en || '')}</span>
          </span>
        </div>
`).join('\n');
fs.writeFileSync('dist/blog.html', fill(fs.readFileSync('templates/blog.html', 'utf8'), { CARDS: cards }));
console.log('built', posts.length, 'posts');
