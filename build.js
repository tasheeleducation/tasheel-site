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
    `            <a class="yt-link" href="${url}" target="_blank" rel="noopener"><svg viewBox="0 0 28 20" width="28" height="20" aria-hidden="true"><rect width="28" height="20" rx="5" fill="#f00"/><path d="M11 6l7 4-7 4z" fill="#fff"/></svg>افتح على يوتيوب</a>\n          </div>`;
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

// Render reviewed, structured illustrated articles without changing ordinary Markdown posts.
const reviewedMedia = (p, index, asset) => {
  const id = `${p.slug}-${index + 1}.webp`;
  if (!/^[a-z0-9-]+\.webp$/.test(id)) throw new Error('Invalid article asset name');
  const data = Buffer.from(asset.webp, 'base64');
  if (data.length > 450000 || data.subarray(0,4).toString() !== 'RIFF' || data.subarray(8,12).toString() !== 'WEBP') throw new Error('Invalid article asset');
  const dir = path.join('dist', 'assets', 'img', 'blog');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, id), data);
  return '../assets/img/blog/' + id;
};
const reviewedArticle = (p, sources) => p.illustrated_ar.map((b) => {
  if (b.kind === 'heading') return `          <h2>${esc(b.text)}</h2>`;
  if (b.kind === 'paragraph') return `          <p>${inline(b.text)}</p>`;
  if (b.kind === 'figure') {
    const a = p.approved_images[b.index];
    if (!a || !sources[b.index]) throw new Error('Article image unavailable');
    return `          <figure style="margin:16px 0 25px" class="scholar-guide-figure"><img src="${esc(sources[b.index])}" alt="${esc(a.alt)}" width="${Number(a.width)}" height="${Number(a.height)}" loading="lazy" decoding="async" style="display:block;width:100%;height:auto;border-radius:12px"></figure>`;
  }
  if (b.kind === 'reel') {
    const inner = `<strong>${esc(b.title)}</strong><span style="color:#526983;font-size:.9rem">${esc(b.note)}</span>`;
    const style = 'display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;padding:10px 14px;margin:0 0 24px;background:#ebf2fa;border-inline-start:4px solid #d8a238;border-radius:8px;color:#102e53';
    if (b.url && b.cover) return `          <a class="scholar-guide-reel" href="${esc(b.url)}" target="_blank" rel="noopener" aria-label="${esc(b.title)}" style="position:relative;display:block;width:min(220px,60vw);margin:0 auto 24px;border-radius:14px;overflow:hidden;text-decoration:none"><img src="../assets/img/blog/${esc(b.cover)}" alt="${esc(b.title)}" width="1080" height="1920" loading="lazy" decoding="async" style="display:block;width:100%;height:auto"><span aria-hidden="true" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"><span style="width:56px;height:56px;border-radius:50%;background:rgba(16,46,83,.72);color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;padding-inline-start:4px">▶</span></span></a>`;
    if (b.url) return `          <a class="scholar-guide-reel" href="${esc(b.url)}" target="_blank" rel="noopener" aria-label="${esc(b.title)}" style="${style};text-decoration:none">${inner}</a>`;
    return `          <aside class="scholar-guide-reel" aria-label="${esc(b.title)}" style="${style}">${inner}</aside>`;
  }
  throw new Error('Unknown illustrated article block');
}).join('\n');
const pageTemplate = (tpl, p) => {
  if (!p.illustrated_ar) return tpl;
  return tpl.replaceAll('{{TITLE_AR}} | مدونة تسهيل', '{{META_TITLE_AR}}')
    .replace(/\s*<div class="worksheet-cta">[\s\S]*?<\/div>/, '')
    .replace('<article class="post">', '<article class="post scholar-guide" lang="ar" dir="rtl">');
};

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
  const illustrated = Array.isArray(p.illustrated_ar);
  const imageURLs = illustrated ? p.approved_images.map((asset, i) => reviewedMedia(p, i, asset)) : [];
  const others = illustrated ? p.related_slugs.map(slug => posts.find(o => o.slug === slug)).filter(Boolean) : posts.filter(o => o.slug !== p.slug && !o.illustrated_ar).slice(0, 3);
  const related = others.length ? `<section class="related">
          <h2>اقرأ أيضاً</h2>
          <div class="related-grid">
` + others.map(o => `            <a class="rel-card" href="${o.slug}.html">
              <span class="rel-thumb">${o.image ? `<img src="${imgSrc(o)}" alt="" loading="lazy">` : icon}</span>
              <span class="rel-title">${esc(o.title_ar)}</span>
            </a>`).join('\n') + `
          </div>
        </section>` : '';
  fs.writeFileSync(`dist/blog/${p.slug}.html`, fill(pageTemplate(postTpl, p), {
    HERO: !illustrated && p.image ? `<img class="post-hero" src="${imgSrc(p)}" alt="${esc(p.title_ar)}">` : '', RELATED: related,
    TITLE_AR: esc(p.title_ar), META_TITLE_AR: esc(p.meta_title_ar || p.title_ar), DESC: esc(p.description || ''), CANONICAL: illustrated ? 'https://tasheeleducation.pages.dev/blog/' + p.slug : 'https://tasheeleducation.netlify.app/blog/' + p.slug + '/',
    BYLINE_AR: esc(p.byline_ar || 'فريق تسهيل'),
    DOWNLOAD_CTA: p.download_url ? `<a class="guide-download" href="${esc(p.download_url)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.9 4.4 19 19.1c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.2.2-.4.4-.9.4l.3-4.6L18.5 7c.4-.3-.1-.5-.6-.2L7.6 13.2 3.2 11.8c-1-.3-1-1 .2-1.4l17.3-6.7c.8-.3 1.5.2 1.2.7z"/></svg><span>${esc(p.download_label_ar || 'حمّل الدليل كاملًا مجانًا')}</span><span class="dl-arrow" aria-hidden="true">⬇</span></a>` : '',
    BODY_AR: illustrated ? reviewedArticle(p, imageURLs) : md(p.body_ar) }));
}
const cards = posts.map(p => `        <div class="card post-card">
          <h3>
            <a href="blog/${p.slug}.html">
              ${esc(p.title_ar)}
            </a>
          </h3>
          <p>
            ${esc(p.summary_ar || '')}
          </p>
          <span class="post-meta">
            ${esc(p.label_ar || '')}
          </span>
        </div>
`).join('\n');
fs.writeFileSync('dist/blog.html', fill(fs.readFileSync('templates/blog.html', 'utf8'), { CARDS: cards }));
const base = 'https://tasheeleducation.netlify.app';
const urls = ['/', '/blog.html', '/services.html', '/about.html', '/contact.html', ...posts.filter(p => !p.illustrated_ar).map(p => '/blog/' + p.slug + '/')];
fs.writeFileSync('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(u => '  <url><loc>' + base + u + '</loc></url>').join('\n') + '\n</urlset>\n');
fs.writeFileSync('dist/robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + base + '/sitemap.xml\n');
console.log('built', posts.length, 'posts');
