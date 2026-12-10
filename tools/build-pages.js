/*
 * Builds the search-engine friendly pages from tools/shell.html and the site data.
 * Run after any change to assets/data.js or assets/gallery.js:   node tools/build-pages.js
 *
 * Every page loads the same app; in addition each one carries its own title,
 * description, canonical address and a plain-HTML copy of its content, so that
 * crawlers that do not run JavaScript (Baidu in particular) can read it.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const SITE_URL = 'https://9townstudio.com';
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/data.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/gallery.js'), 'utf8'), ctx);
const S = ctx.window.SITE, G = ctx.window.GALLERY, P = S.projects;
const shell = fs.readFileSync(path.join(__dirname, 'shell.html'), 'utf8');

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const zh = o => (o && (o.zh || o.en)) || '';
const en = o => (o && (o.en || o.zh)) || '';
const both = o => zh(o) + (en(o) && en(o) !== zh(o) ? ' / ' + en(o) : '');
const firmZh = zh(S.firm.full), firmEn = en(S.firm.full);
const cover = p => G[p.slug] && G[p.slug][0] ? '/assets/img/' + G[p.slug][0].f : '/assets/img/studio-office.jpg';
const pUrl = p => '/p/' + p.slug + '/';

const org = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: firmZh,
  alternateName: [firmEn, '九城都市', '9-Town Studio', '9town studio', '9TOWN-STUDIO'],
  url: SITE_URL + '/',
  logo: SITE_URL + '/assets/img/favicon-512.png',
  email: S.firm.email,
  telephone: S.firm.tel,
  foundingDate: '2002-01',
  founder: { '@type': 'Person', name: '张应鹏', alternateName: 'Zhang Yingpeng' },
  address: [
    { '@type': 'PostalAddress', streetAddress: '翠薇街9号月亮湾国际中心9楼', addressLocality: '苏州工业园区', addressRegion: '江苏省', postalCode: '215123', addressCountry: 'CN' },
    { '@type': 'PostalAddress', streetAddress: '大连路950号海上海新城603室', addressLocality: '杨浦区', addressRegion: '上海市', postalCode: '200092', addressCountry: 'CN' }
  ]
};

function head({ title, description, url, image }) {
  return [
    '<title>' + esc(title) + '</title>',
    '<meta name="description" content="' + esc(description) + '">',
    '<meta name="keywords" content="九城都市,九城都市建筑设计有限公司,9-Town Studio,9town studio,9-Town Design Studio for Urban Architecture,张应鹏,建筑设计,城市设计,苏州建筑设计事务所,上海建筑设计">',
    '<link rel="canonical" href="' + SITE_URL + url + '">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="九城都市 9-Town Studio">',
    '<meta property="og:title" content="' + esc(title) + '">',
    '<meta property="og:description" content="' + esc(description) + '">',
    '<meta property="og:url" content="' + SITE_URL + url + '">',
    '<meta property="og:image" content="' + SITE_URL + image + '">',
    '<script type="application/ld+json">' + JSON.stringify(org) + '</script>'
  ].join('\n');
}

const nav = '<nav><a href="/">九城都市 9-Town Studio</a> · <a href="/projects/">作品 Projects</a> · <a href="/studio/">事务所 Studio</a> · <a href="/architects/">建筑师 Architects</a> · <a href="/contact/">联系我们 Contact</a></nav>';
const contactBlock = '<section><h2>联系我们 Contact</h2>' +
  '<p>' + esc(firmZh) + '（苏州总部）<br>' + esc(zh(S.firm.address)).replace(/\n/g, '<br>') + '<br>电话 ' + esc(S.firm.tel) + '　邮箱 ' + esc(S.firm.email) + '</p>' +
  (S.firm.shanghai ? '<p>上海分部<br>' + esc(zh(S.firm.shanghai.address)).replace(/\n/g, '<br>') + '<br>电话 ' + esc(S.firm.shanghai.tel) + '　邮箱 ' + esc(S.firm.shanghai.email) + '</p>' : '') +
  '</section>';
const projectList = '<ul>' + P.map(p => '<li><a href="' + pUrl(p) + '">' + esc(zh(p.name)) + ' ' + esc(en(p.name)) + '</a> — ' + esc(zh(p.loc)) + (p.year ? '，' + p.year : '') + '</li>').join('') + '</ul>';

function seo(inner) { return '<div class="seo">' + nav + inner + '</div>'; }

function page(file, route, meta, body) {
  const html = shell
    .replace('{{HEAD}}', head(meta))
    .replace('{{SEO}}', seo(body))
    .replace('{{ROUTE}}', route ? " window.INITIAL_ROUTE = '" + route + "';" : '');
  const out = path.join(ROOT, file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  return meta.url;
}

const urls = [];
const intro = zh(S.home.intro), introEn = en(S.home.intro);

urls.push(page('index.html', '', {
  title: '九城都市建筑设计有限公司 | 9-Town Studio · 9-Town Design Studio for Urban Architecture',
  description: '九城都市建筑设计有限公司（9-Town Studio）成立于2002年，总部位于苏州，设上海分部，由江苏省设计大师张应鹏主持，从事城市设计、建筑设计、景观与室内设计。' + ' 9-Town Design Studio for Urban Architecture, Suzhou and Shanghai.',
  url: '/', image: cover(P.find(p => p.slug === S.home.heroSlugs[0]) || P[0])
}, '<h1>九城都市建筑设计有限公司 9-Town Design Studio for Urban Architecture</h1><p>' + esc(intro) + '</p><p>' + esc(introEn) + '</p><h2>作品 Projects</h2>' + projectList + contactBlock));

urls.push(page('projects/index.html', 'projects', {
  title: '作品 Projects | 九城都市 9-Town Studio',
  description: '九城都市建筑设计有限公司作品：教育、文化、办公、养老与市政建筑。Projects by 9-Town Studio: education, culture, workplace, care and infrastructure.',
  url: '/projects/', image: cover(P[0])
}, '<h1>作品 Projects</h1>' + projectList));

urls.push(page('studio/index.html', 'studio', {
  title: '事务所 Studio | 九城都市 9-Town Studio',
  description: S.studio.paras.map(zh)[0],
  url: '/studio/', image: '/assets/img/studio-office.jpg'
}, '<h1>' + esc(both(S.studio.title)) + '</h1>' + S.studio.paras.map(x => '<p>' + esc(zh(x)) + '</p><p>' + esc(en(x)) + '</p>').join('') +
  '<h2>' + esc(both(S.studio.awardsTitle)) + '</h2><ul>' + S.studio.awards.map(a => '<li>' + a.y + ' ' + esc(zh(a.a)) + ' — ' + esc(zh(a.p)) + '</li>').join('') + '</ul>'));

const Z = S.person;
urls.push(page('architects/index.html', 'zhang-yingpeng', {
  title: '张应鹏 Zhang Yingpeng · 建筑师 Architects | 九城都市 9-Town Studio',
  description: Z.paras.map(zh)[0],
  url: '/architects/', image: '/assets/img/zhang-yingpeng.jpg'
}, '<h1>张应鹏 Zhang Yingpeng</h1><p>' + esc(both(Z.role)) + '</p>' + Z.paras.map(x => '<p>' + esc(zh(x)) + '</p>').join('') +
  (S.partners ? '<h2>合伙人 Partners</h2>' + S.partners.people.map(m => '<h3>' + esc(zh(m.name)) + ' ' + esc(en(m.name)) + '</h3>' + m.bio.map(x => '<p>' + esc(zh(x)) + '</p>').join('')).join('') : '')));

urls.push(page('contact/index.html', 'contact', {
  title: '联系我们 Contact | 九城都市 9-Town Studio',
  description: '联系九城都市建筑设计有限公司：苏州总部与上海分部地址、电话与邮箱。Contact 9-Town Studio in Suzhou and Shanghai.',
  url: '/contact/', image: '/assets/img/studio-office.jpg'
}, '<h1>联系我们 Contact</h1>' + contactBlock));

P.forEach(p => {
  const facts = [['地点', zh(p.loc)], ['竣工', p.year], ['建筑面积', p.area ? p.area.toLocaleString('en-US') + ' m²' : ''], ['业主', zh(p.client)], ['主持建筑师', zh(p.lead)]]
    .filter(f => f[1]).map(f => '<li>' + f[0] + '：' + esc(f[1]) + '</li>').join('');
  urls.push(page('p/' + p.slug + '/index.html', 'p-' + p.slug, {
    title: zh(p.name) + ' ' + en(p.name) + ' | 九城都市 9-Town Studio',
    description: zh(p.tag) + ' ' + (p.text[0] ? zh(p.text[0]).slice(0, 90) : ''),
    url: pUrl(p), image: cover(p)
  }, '<h1>' + esc(zh(p.name)) + ' ' + esc(en(p.name)) + '</h1><p>' + esc(zh(p.tag)) + '</p><ul>' + facts + '</ul>' +
    p.text.map(x => '<p>' + esc(zh(x)) + '</p><p>' + esc(en(x)) + '</p>').join('') +
    '<p><img src="' + cover(p) + '" alt="' + esc(zh(p.name)) + '"></p>'));
});

const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(u => '  <url><loc>' + SITE_URL + u + '</loc><lastmod>' + today + '</lastmod></url>').join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(ROOT, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: ' + SITE_URL + '/sitemap.xml\n');
console.log('pages written:', urls.length);
