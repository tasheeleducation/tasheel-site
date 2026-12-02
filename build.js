// Static build: reads content/blog/*.json and writes the site to dist/
const fs = require('fs'), path = require('path');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\((https?:[^)\s]+|[^)\s]+)\)/g, '<a href="$2">$1</a>');
const YT = /https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:shorts\/|watch\?v=)|youtu\.be\/)([\w-]{11})/;
function ytBlock(t) {
  const m = t.match(YT), id = m[1], short = /shorts\//.test(m[0]);
  const label = t.replace(/\[[^\]]*\]\([^)]*\)/g, '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();
  const url = short ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`;
  return `          <div class="yt-wrap${short ? ' yt-short' : ''}">\n` + (label ? `            <p class="yt-label">${esc(label)}</p>\n` : '') +
    `            <a class="yt-card" href="${url}" target="_blank" rel="noopener" data-yt="${id}">\n` +
    `              <img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy">\n` +
    `              <span class="yt-play" aria-hidden="true"></span>\n` +
    `            </a>\n` +
    `            <a class="yt-link" href="${url}" target="_blank" rel="noopener"><svg viewBox="0 0 28 20" width="28" height="20" aria-hidden="true"><rect width="28" height="20" rx="5" fill="#f00"/><path d="M11 6l7 4-7 4z" fill="#fff"/></svg><span class="lang-ar">افتح على يوتيوب</span><span class="lang-en">Open on YouTube</span></a>\n          </div>`;
}
function md(src) {
  const out = []; const blocks = String(src || '').replace(/\r/g, '').split(/\n{2,}/);
  for (const b of blocks) {
    const t = b.trim(); if (!t) continue;
    if (/^#{1,6}\s/.test(t)) out.push(`          <h2>${inline(t.replace(/^#+\s*/, ''))}</h2>`);
    else if (/^\d+\.\s/.test(t)) out.push('          <ol>\n' + t.split('\n').map(l => `            <li>${inline(l.replace(/^\d+\.\s*/, ''))}</li>`).join('\n') + '\n          </ol>');
    else if (/^[-*]\s/.test(t)) out.push('          <ul>\n' + t.split('\n').map(l => `            <li>${inline(l.replace(/^[-*]\s*/, ''))}</li>`).join('\n') + '\n          </ul>');
    else if (YT.test(t)) out.push(ytBlock(t));
    else out.push(`          <p>${inline(t.replace(/\n/g, ' '))}</p>`);
  }
  return out.join('\n\n');
}
const fill = (tpl, o) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => o[k] !== undefined ? o[k] : '');
const copy = (from, to) => {
  const st = fs.statSync(from);
  if (st.isDirectory()) { fs.mkdirSync(to, { recursive: true }); for (const f of fs.readdirSync(from)) copy(path.join(from, f), path.join(to, f)); }
  else if (from.endsWith('.b64')) fs.writeFileSync(to.slice(0, -4), Buffer.from(fs.readFileSync(from, 'utf8').replace(/\s+/g, ''), 'base64')); // binary assets stored as base64 text
  else fs.copyFileSync(from, to);
};
fs.rmSync('dist', { recursive: true, force: true }); fs.mkdirSync('dist/blog', { recursive: true });
for (const f of ['index.html', 'about.html', 'contact.html', 'services.html']) copy(f, path.join('dist', f));
copy('assets', 'dist/assets'); copy('admin', 'dist/admin'); fs.mkdirSync('dist/content', { recursive: true });
const posts = fs.readdirSync('content/blog').filter(f => f.endsWith('.json')).map(f => ({ slug: f.replace(/\.json$/, ''), ...JSON.parse(fs.readFileSync('content/blog/' + f, 'utf8')) }))
  .sort((a, b) => String(b.date).localeCompare(String(a.date)));
const postTpl = fs.readFileSync('templates/post.html', 'utf8');
const imgSrc = p => p.image ? '../' + String(p.image).replace(/^\//, '') : '';
const icon = '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.500 3H20v15H6.500A2.500 2.500 0 0 0 4 20.500z"/><path d="M4 20.500A2.500 2.500 0 0 0 6.500 23H20v-5"/></svg>';
for (const p of posts) {
  const others = posts.filter(o => o.slug !== p.slug).slice(0, 3);
  const related = others.length ? `<section class="related">
          <h2><span class="lang-ar">اقرأ أيضاً</span><span class="lang-en">Read also</span></h2>
          <div class="related-grid">
` + others.map(o => `            <a class="rel-card" href="${o.slug}.html">
              <span class="rel-thumb">${o.image ? `<img src="${imgSrc(o)}" alt="" loading="lazy">` : icon}</span>
              <span class="rel-title"><span class="lang-ar">${esc(o.title_ar)}</span><span class="lang-en">${esc(o.title_en)}</span></span>
            </a>`).join('\n') + `
          </div>
        </section>` : '';
  fs.writeFileSync(`dist/blog/${p.slug}.html`, fill(postTpl, {
    HERO: p.image ? `<img class="post-hero" src="${imgSrc(p)}" alt="${esc(p.title_ar)}">` : '', RELATED: related,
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
