// Generates one real page per product (/qr-connect/index.html, ...) plus 404.html, sitemap.xml and robots.txt.
// Each product page is a copy of index.html with its own title, description and share-preview tags, so a link
// sent on WhatsApp, LinkedIn, email etc. shows that product. The router in assets/site.js renders the product view.
//
// Run after editing index.html or the product data in assets/site.js:   node scripts/build-pages.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = "https://eazenet.online";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const home = readFileSync(join(root, "index.html"), "utf8");
const js = readFileSync(join(root, "assets/site.js"), "utf8");

const order = JSON.parse(js.match(/const ORDER = (\[[^\]]*\])/)[1]);
const P = new Function("return " + js.slice(js.indexOf("const P = ") + 10, js.indexOf("const ORDER")).trim().replace(/;$/, ""))();
const products = order.map(slug => ({ slug, ...P[slug], desc: P[slug].one }));

const esc = s => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
function page({ title, desc, url, robots }) {
  let h = home
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n/, "") // company and site data belong on the home page only
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(desc)}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(desc)}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`);
  if (robots) h = h.replace("<title>", `<meta name="robots" content="${robots}">\n<title>`);
  return h;
}

// Puts the main product text into the HTML for search engines. site.js replaces it with the full view.
function withContent(h, p) {
  const list = a => a.map(([t, d]) => `<h2>${t}</h2><p>${d}</p>`).join("");
  const body = `<div class="wrap doc"><h1>${p.name}</h1><p>${p.one}</p>${list(p.feats.map(f => [f[1], f[2]]))}${list(p.faq)}</div>`;
  return h
    .replace('<section class="view" id="view-home">', '<section class="view" id="view-home" hidden>')
    .replace('<section class="view" id="view-product" hidden></section>', () => `<section class="view" id="view-product">${body}</section>`);
}

// Plain text pages: same header and footer as the home page, content from scripts/pages/<slug>.html
const INFO = {
  about: ["About", "What Eazenet builds, who it is for and how we work."],
  privacy: ["Privacy Policy", "How the Eazenet website handles the information you send us."],
  terms: ["Terms of Use", "Terms for using the Eazenet website."]
};
const between = (a, z) => home.slice(home.indexOf(a), home.indexOf(z) + z.length);
const menu = `<script>const s=document.getElementById("sheet"),m=document.getElementById("menuBtn");m.onclick=()=>{s.hidden=!s.hidden;m.setAttribute("aria-expanded",String(!s.hidden))};</script>`;
for (const [slug, [name, desc]] of Object.entries(INFO)) {
  const head = page({ title: `${name} · Eazenet`, desc, url: `${SITE}/${slug}/` }).split("<body>")[0];
  const content = readFileSync(join(root, "scripts/pages", slug + ".html"), "utf8");
  mkdirSync(join(root, slug), { recursive: true });
  writeFileSync(join(root, slug, "index.html"),
    `${head}<body>\n${between('<header class="nav">', "</header>")}\n${between('<nav class="sheet"', "</nav>")}\n<main><div class="wrap doc">\n${content}</div></main>\n${between("<footer>", "</footer>")}\n${menu}\n</body>\n</html>\n`);
  console.log(`wrote ${slug}/index.html`);
}

for (const p of products) {
  if (!p.name || !p.desc) throw new Error(`Could not read product data for ${p.slug}`);
  mkdirSync(join(root, p.slug), { recursive: true });
  writeFileSync(join(root, p.slug, "index.html"),
    withContent(page({ title: `${p.name} · Eazenet`, desc: p.desc, url: `${SITE}/${p.slug}/` }), p));
  console.log(`wrote ${p.slug}/index.html`);
}

// Home page sections get their own folder, so /contact/ and friends work without a # in the address.
for (const s of ["products", "approach", "process", "contact"]) {
  mkdirSync(join(root, s), { recursive: true });
  writeFileSync(join(root, s, "index.html"), home);
  console.log(`wrote ${s}/index.html`);
}

writeFileSync(join(root, "404.html"),
  page({ title: "Page not found · Eazenet", desc: "This page doesn't exist. Explore Eazenet products instead.", url: `${SITE}/`, robots: "noindex" }));

const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(root, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  ["", ...products.map(p => p.slug + "/"), ...Object.keys(INFO).map(s => s + "/")].map(u => `  <url><loc>${SITE}/${u}</loc><lastmod>${today}</lastmod></url>`).join("\n") +
  `\n</urlset>\n`);
writeFileSync(join(root, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log("wrote 404.html, sitemap.xml, robots.txt");
