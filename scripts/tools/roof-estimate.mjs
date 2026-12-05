#!/usr/bin/env node
// The online roof estimate (/roof-estimate/) and its entry points on the rest of the site.
//
//  - Builds site/roof-estimate/index.html from custom/roof-estimate/page.html, its settings
//    (custom/roof-estimate/settings.json: markets, offices, packages, prices), the house
//    drawing taken from the panda-roof-builder demo (custom/roof-estimate/draw.js) and the lead
//    settings in custom/site-fixes/launch.json ("leads": where a request is sent).
//  - Copies the entry stylesheet and script to site/_custom/roof-estimate/.
//  - On every page: links them, adds "Get my roof estimate" to the header and the phone menu,
//    adds the phone bar (Call and Get my roof estimate), and points the footer's estimate
//    button at the estimate.
//  - On the pages in settings.entry.heroPages: the hero card's estimate form becomes the
//    address box that starts the estimate (its heading and line follow), and the hero's
//    "Get a free estimate" button leads to it.
//  - Lists /roof-estimate/ in page-sitemap.xml.
//
// Every edit is marked (<!--pest:…-->) and gives the same result on a page that already has it,
// so it can run after `npm run update:site` (which runs it at the end) or on its own:
//
//   node scripts/tools/roof-estimate.mjs [--dry-run]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE = path.join(ROOT, 'site');
const DIR = path.join(ROOT, 'custom', 'roof-estimate');
const dryRun = process.argv.includes('--dry-run');

const settings = JSON.parse(fs.readFileSync(path.join(DIR, 'settings.json'), 'utf8'));
const launch = JSON.parse(fs.readFileSync(path.join(ROOT, 'custom', 'site-fixes', 'launch.json'), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const hash = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 8);
const telOf = (p) => 'tel:+1' + p.replace(/\D/g, '');
let written = 0;
const write = (file, data) => {
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === data) return false;
  written++;
  if (!dryRun) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, data); }
  return true;
};

// ---------- the estimate page ----------
const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === 'about' ? undefined : v)));
const config = strip({
  phone: settings.phone, round: settings.round, markets: settings.markets, confirmStates: settings.confirmStates,
  offices: settings.offices, packages: settings.packages, sizes: settings.sizes, needs: settings.needs,
  every: settings.every, proof: settings.proof,
});
const leads = { endpoint: launch.leads?.endpoint || '', noCors: !!launch.leads?.noCors, liveHosts: launch.liveHosts || [] };
const jsonForScript = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const packagesHtml = settings.packages.map((p) => `<article><h3>${esc(p.name)}</h3><p class="t">${esc(p.tag)}</p><ul>${p.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></article>`).join('');
const everyHtml = settings.every.map((x) => `<li>${esc(x)}</li>`).join('');
const reviewsHtml = settings.reviews.map((r) => `<figure><div class="stars" aria-label="5 out of 5 stars">★★★★★</div><blockquote>${esc(r.text)}</blockquote><figcaption>${esc(r.name)} · Google review</figcaption></figure>`).join('');
const faqHtml = settings.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
const licenseText = settings.licenses.length ? ' ' + settings.licenses.map((l) => esc(l)).join(' · ') + '.' : '';
const jsonLd = jsonForScript({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://pandaexteriors.com/' },
      { '@type': 'ListItem', position: 2, name: 'Online roof estimate', item: 'https://pandaexteriors.com/roof-estimate/' },
    ] },
    { '@type': 'FAQPage', mainEntity: settings.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
});
let page = fs.readFileSync(path.join(DIR, 'page.html'), 'utf8');
const fill = { CONFIG_JSON: jsonForScript(config), LEADS_JSON: jsonForScript(leads), DRAW_JS: fs.readFileSync(path.join(DIR, 'draw.js'), 'utf8'),
  PACKAGES_HTML: packagesHtml, EVERY_HTML: everyHtml, REVIEWS_HTML: reviewsHtml, FAQ_HTML: faqHtml, LICENSE_TEXT: licenseText, JSON_LD: jsonLd };
page = page.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => { if (!(k in fill)) throw new Error('page.html: unknown placeholder ' + m); return fill[k]; });
if (write(path.join(SITE, 'roof-estimate', 'index.html'), page)) console.log(`${dryRun ? 'would write' : 'wrote'} site/roof-estimate/index.html (${Math.round(page.length / 1024)} KB)`);

// ---------- the entry files ----------
const css = fs.readFileSync(path.join(DIR, 'entry.css'), 'utf8');
const js = fs.readFileSync(path.join(DIR, 'entry.js'), 'utf8');
write(path.join(SITE, '_custom', 'roof-estimate', 'entry.css'), css);
write(path.join(SITE, '_custom', 'roof-estimate', 'entry.js'), js);
const v = hash(css + js);

// ---------- every page ----------
const PHONE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" fill="currentColor"/></svg>';
const HERO_TOKEN = '\u0000pest-hero\u0000';
const mark = (name, html) => `<!--pest:${name}-->${html}<!--/pest:${name}-->`;
const unmark = (html) => html.replace(/<!--pest:([a-z-]+)-->[\s\S]*?<!--\/pest:\1-->/g, (m, name) => (name === 'hero' ? HERO_TOKEN : ''));
const box = () => mark('hero', `<div class="pest-box" id="pest-box" data-pest-hero><form class="pest-box__form" action="/roof-estimate/" method="get" novalidate data-pest-form><label>Street address<input type="text" autocomplete="street-address" data-pest-street placeholder="123 Main St"></label><div class="pest-box__row"><label>City <span style="font-weight:400">(optional)</span><input type="text" autocomplete="address-level2"></label><label>ZIP<input type="text" inputmode="numeric" maxlength="5" autocomplete="postal-code" data-pest-zip placeholder="20708"></label></div><p class="pest-box__err" role="alert"></p><button type="submit" class="pest-box__go">Get my roof estimate</button><p class="pest-box__fine">Free, about two minutes. See your new roof in your color.</p></form></div>`);

/** The end of the element that starts at `start` (an opening div), by counting divs. */
function divEnd(html, start) {
  const re = /<(\/?)div\b[^>]*>/gi;
  re.lastIndex = start;
  let depth = 0, m;
  while ((m = re.exec(html))) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return m.index + m[0].length;
  }
  return -1;
}

const heroPages = new Set(settings.entry.heroPages);
const skip = new Set(settings.entry.skipPages);
const pages = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) { if (!['_raw', '_custom', '_external', 'wp-content', 'wp-includes', 'feed'].includes(e.name)) walk(f); }
    else if (e.name === 'index.html' || (dir === SITE && e.name === '404.html')) pages.push(f);
  }
})(SITE);

const counts = {};
const count = (k) => (counts[k] = (counts[k] || 0) + 1);
let pagesChanged = 0;
for (const file of pages) {
  const d = path.relative(SITE, path.dirname(file)).split(path.sep).join('/');
  const urlPath = file.endsWith('404.html') ? '/404' : d ? `/${d}/` : '/';
  if (skip.has(urlPath)) continue;
  const before = fs.readFileSync(file, 'utf8');
  let html = unmark(before);

  // Stylesheet and script.
  if (html.includes('</head>')) {
    html = html.replace('</head>', mark('head', `<link rel="stylesheet" href="/_custom/roof-estimate/entry.css?v=${v}"><script src="/_custom/roof-estimate/entry.js?v=${v}" defer></script>`) + '</head>');
    count('stylesheet and script');
  }
  // Header button (desktop) and the phone menu's button.
  const desk = html.indexOf('<div class="bde-button-974-219');
  if (desk > -1) { html = html.slice(0, desk) + mark('hbtn', '<a class="pest-hbtn" href="/roof-estimate/">Get my roof estimate</a>') + html.slice(desk); count('header button'); }
  const menu = html.indexOf('<div class="bde-button-974-218');
  if (menu > -1) { const open = html.indexOf('>', menu) + 1; html = html.slice(0, open) + mark('mbtn', '<a class="pest-hbtn pest-hbtn--menu" href="/roof-estimate/">Get my roof estimate</a>') + html.slice(open); count('menu button'); }
  // Footer estimate button.
  html = html.replace(/<a class="pfix-ft__btn pfix-ft__btn--estimate" href="\/contact-us\/">[\s\S]*?<\/a>/, () => {
    count('footer button');
    return '<a class="pfix-ft__btn pfix-ft__btn--estimate" href="/roof-estimate/">Get my roof estimate</a>';
  });

  // The hero card's form becomes the address box (an earlier box is rebuilt in place).
  if (html.includes(HERO_TOKEN)) html = heroPages.has(urlPath) ? html.replace(HERO_TOKEN, box()) : html.replace(HERO_TOKEN, '');
  if (heroPages.has(urlPath) && !html.includes('<!--pest:hero-->')) {
    const formAt = html.indexOf('id="pfix-lead-1"');
    const start = formAt > -1 ? html.lastIndexOf('<div class="pfix-lead', formAt) : -1;
    const end = start > -1 ? divEnd(html, start) : -1;
    if (end > -1) {
      const storm = urlPath === '/storm-damage/';
      const line = storm ? 'Enter your address to book your free storm inspection and see your new roof.' : 'Enter your address to see your home with a new GAF roof and get your estimate.';
      let head = html.slice(Math.max(0, start - 9000), start);
      const headStart = start - head.length;
      const hm = [...head.matchAll(/>(Free Estimate|10% OFF Roof Replacement|Free Storm Inspection)<([\s\S]*?)>([^<>]{12,})</g)].pop();
      if (hm) {
        const h = hm[1];
        head = head.slice(0, hm.index) + `>${h === 'Free Storm Inspection' ? h : 'See your roof estimate'}<${hm[2]}>${esc(line)}<` + head.slice(hm.index + hm[0].length);
        count('hero card heading');
      }
      html = html.slice(0, headStart) + head + box() + html.slice(end);
      count('hero address box');
    } else console.warn(`no hero form found on ${urlPath}`);
  }
  // The hero card's heading and line (the Oxygen cards: heading-form, form-text-p).
  if (heroPages.has(urlPath) && html.includes('<!--pest:hero-->')) {
    const at = html.indexOf('<!--pest:hero-->');
    const from = Math.max(0, at - 9000);
    let head = html.slice(from, at);
    const storm = urlPath === '/storm-damage/';
    const want = [storm ? 'Free Storm Inspection' : 'See your roof estimate',
      storm ? 'Enter your address to book your free storm inspection and see your new roof.' : 'Enter your address to see your home with a new GAF roof and get your estimate.'];
    ['heading-form', 'form-text-p'].forEach((cls, n) => {
      const m = [...head.matchAll(new RegExp(`(<p class="[^"]*\\b${cls}\\b[^"]*">)([\\s\\S]*?)(</p>)`, 'g'))].pop();
      if (m && m[2].trim() !== want[n]) { head = head.slice(0, m.index) + m[1] + esc(want[n]) + m[3] + head.slice(m.index + m[0].length); count('hero card ' + (n ? 'line' : 'heading')); }
    });
    html = html.slice(0, from) + head + html.slice(at);
  }
  if (heroPages.has(urlPath)) {
    html = html.replace(/<a\b([^>]*)href="#pfix-lead-1"([^>]*)>([\s\S]*?)<\/a>/g, (m, a, b, inner) => {
      count('hero button');
      return `<a${a}href="#pest-box"${b}>${inner.replace(/Get a free estimate/, 'Get my roof estimate')}</a>`;
    });
  }

  // The phone bar.
  const phone = settings.entry.officePhones[urlPath] || settings.phone;
  if (html.includes('</body>')) {
    html = html.replace(/<\/body>(?![\s\S]*<\/body>)/, mark('bar', `<nav class="pest-bar" aria-label="Quick actions"><a class="pest-bar__call" href="${telOf(phone)}">${PHONE_SVG}Call</a><a class="pest-bar__est" href="/roof-estimate/">Get my roof estimate</a></nav>`) + '</body>');
    count('phone bar');
  }

  if (html !== before) { pagesChanged++; written++; if (!dryRun) fs.writeFileSync(file, html); }
}

// ---------- the sitemap ----------
const sm = path.join(SITE, 'page-sitemap.xml');
if (fs.existsSync(sm)) {
  const xml = fs.readFileSync(sm, 'utf8');
  if (!xml.includes('/roof-estimate/</loc>')) {
    const today = new Date().toISOString().slice(0, 10);
    write(sm, xml.replace('</urlset>', `\t<url>\n\t\t<loc>https://pandaexteriors.com/roof-estimate/</loc>\n\t\t<lastmod>${today}</lastmod>\n\t</url>\n</urlset>`));
    console.log(`${dryRun ? 'would add' : 'added'} /roof-estimate/ to page-sitemap.xml`);
  }
}

console.log(`${dryRun ? 'Would update' : 'Updated'} ${pagesChanged} of ${pages.length} page(s).`);
for (const [k, n] of Object.entries(counts).sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(3)} × ${k}`);
