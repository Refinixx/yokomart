/**
 * Regenerates previews/emails/* (HTML + PNG), index.json and the offline gallery index.html.
 *
 * Usage (with the Next.js server already running):
 *   node scripts/generate-email-previews.mjs
 *
 * Env:
 *   APP_URL       Base URL of the running app (default http://localhost:3000)
 *   BROWSER_PATH  Path to a Chromium-based browser executable (auto-detected if omitted)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP_URL = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
const EMAIL_DIR = path.join(ROOT, "previews", "emails");
const ASSET_DIR = path.join(ROOT, "previews", "assets");
const CATEGORIES = ["Account & security", "Store & seller", "Orders & payments", "Marketing & support"];

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] || ch);
}

function findBrowser() {
  const candidates = [
    process.env.BROWSER_PATH,
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return undefined;
}

function buildGalleryHtml(templates) {
  const groups = CATEGORIES.map((category) => {
    const items = templates.filter((t) => t.category === category);
    const cards = items
      .map((t) => {
        const search = [t.name, t.subject, t.description, t.trigger, t.when, t.category].join(" ").toLowerCase();
        return `      <article class="card" data-search="${escapeHtml(search)}">
        <a class="shot" href="${t.id}.html" target="_blank" rel="noreferrer">
          <img src="${t.id}.png" alt="${escapeHtml(t.name)} email preview" loading="lazy" />
        </a>
        <div class="meta">
          <span class="pill ${t.transactional ? "tx" : "mk"}">${t.transactional ? "Transactional" : "Marketing"}</span>
          <span class="cat">${escapeHtml(t.category)}</span>
        </div>
        <h3>${escapeHtml(t.name)}</h3>
        <p class="subject"><strong>Subject:</strong> ${escapeHtml(t.subject)}</p>
        <p class="desc">${escapeHtml(t.description)}</p>
        <p class="when"><strong>When:</strong> ${escapeHtml(t.when)}</p>
        <p class="trigger"><strong>Trigger:</strong> ${escapeHtml(t.trigger)}</p>
        <div class="links"><a href="${t.id}.html" target="_blank" rel="noreferrer">Open HTML</a><a href="${t.id}.png" target="_blank" rel="noreferrer">Open PNG</a><span class="id">${t.id}</span></div>
      </article>`;
      })
      .join("\n");
    return `    <section class="group" data-cat="${escapeHtml(category)}">
      <h2 class="group-title">${escapeHtml(category)} <span>${items.length} templates</span></h2>
      <div class="grid">
${cards}
      </div>
    </section>`;
  }).join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>YokaMart — Email previews (${templates.length} templates)</title>
<link rel="icon" href="favicon.ico" sizes="any" />
<link rel="icon" type="image/svg+xml" href="favicon.svg" />
<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png" />
<link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
<style>
  :root { --ink:#191725; --soft:#5d5973; --muted:#8a86a0; --brand:#522e91; --brand-mid:#6d45b8; --paper:#f4f2f9; --card:#ffffff; --line:#e7e2f2; --gold:#f3d45f; }
  * { box-sizing:border-box; }
  body { margin:0; background:var(--paper); color:var(--ink); font-family:"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; -webkit-font-smoothing:antialiased; }
  header { background:#ffffff; border-bottom:1px solid var(--line); padding:26px 28px 24px; position:relative; overflow:hidden; }
  header::before { content:""; position:absolute; inset:0 0 auto 0; height:5px; background:linear-gradient(90deg,var(--brand) 0%,var(--brand) 82%,var(--gold) 82%,var(--gold) 100%); }
  header .inner { max-width:1480px; margin:0 auto; display:flex; flex-wrap:wrap; align-items:flex-end; justify-content:space-between; gap:20px; }
  .brand-logo { display:block; height:38px; width:auto; }
  header h1 { margin:18px 0 8px; font-size:clamp(26px, 3vw, 38px); letter-spacing:-.04em; line-height:1.04; }
  header h1 em { font-family:"Instrument Serif", Georgia, serif; font-weight:400; font-style:italic; color:var(--brand); letter-spacing:-.02em; }
  header p { margin:0; max-width:740px; color:var(--soft); font-size:13px; line-height:1.68; }
  .stats { display:flex; flex-wrap:wrap; gap:8px; }
  .stat { border:1px solid var(--line); background:var(--paper); border-radius:999px; padding:8px 13px; font-size:10.5px; font-weight:800; color:var(--brand); letter-spacing:.03em; }
  main { max-width:1480px; margin:0 auto; padding:26px 28px 64px; }
  .toolbar { display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin-bottom:8px; }
  .toolbar input { flex:1; min-width:240px; height:46px; border-radius:14px; border:1px solid var(--line); background:#fff; padding:0 15px; font:inherit; font-size:12.5px; font-weight:600; color:var(--ink); outline:none; box-shadow:0 16px 36px -30px rgba(52,30,110,.55); }
  .toolbar input:focus { border-color:var(--brand-mid); box-shadow:0 0 0 4px rgba(109,69,184,.12); }
  .chips { display:flex; flex-wrap:wrap; gap:7px; }
  .chip { border:1px solid var(--line); background:#fff; color:var(--soft); border-radius:999px; padding:8px 13px; font:inherit; font-size:10.5px; font-weight:800; cursor:pointer; transition:.18s; }
  .chip:hover { border-color:rgba(82,46,145,.35); color:var(--brand); }
  .chip.active { background:var(--brand); border-color:var(--brand); color:#fff; }
  h2.group-title { margin:36px 0 15px; font-size:16px; font-weight:800; letter-spacing:-.01em; color:var(--ink); display:flex; align-items:center; gap:9px; }
  h2.group-title span { font-size:10px; font-weight:800; color:var(--brand); background:#fff; border:1px solid var(--line); border-radius:999px; padding:4px 9px; }
  .grid { display:grid; gap:20px; grid-template-columns:repeat(auto-fill, minmax(310px, 1fr)); }
  .card { background:var(--card); border:1px solid var(--line); border-radius:22px; padding:12px; display:flex; flex-direction:column; min-width:0; box-shadow:0 24px 48px -38px rgba(52,30,110,.5); transition:transform .2s, box-shadow .2s; }
  .card:hover { transform:translateY(-2px); box-shadow:0 30px 56px -38px rgba(52,30,110,.55); }
  .card[hidden], .group[hidden] { display:none; }
  .shot { display:block; border-radius:15px; border:1px solid var(--line); overflow:hidden; background:var(--paper); max-height:300px; }
  .shot img { display:block; width:100%; height:auto; }
  .meta { display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin:12px 2px 0; }
  .pill { border-radius:999px; padding:4px 9px; font-size:8.5px; font-weight:800; letter-spacing:.07em; text-transform:uppercase; }
  .pill.tx { background:#e9f7f0; color:#0a6b4e; }
  .pill.mk { background:#fff4d6; color:#7a5607; }
  .cat { font-size:9.5px; font-weight:700; color:var(--muted); }
  .card h3 { margin:9px 2px 0; font-size:14.5px; font-weight:800; letter-spacing:-.01em; color:var(--ink); }
  .card p { margin:5px 2px 0; font-size:10.5px; line-height:1.58; color:var(--soft); }
  .card p strong { color:var(--ink); font-weight:800; }
  .card .subject { color:var(--brand); }
  .links { display:flex; align-items:center; gap:12px; margin:13px 2px 2px; padding-top:11px; border-top:1px solid var(--line); font-size:10px; font-weight:800; }
  .links a { color:var(--brand); text-decoration:none; }
  .links a:hover { text-decoration:underline; }
  .links .id { margin-left:auto; font-family:Consolas, monospace; font-size:9px; font-weight:600; color:var(--muted); }
  .empty { padding:40px; text-align:center; color:var(--muted); font-size:13px; font-weight:600; }
  footer { margin-top:44px; padding:26px 28px; background:var(--ink); color:rgba(255,255,255,.5); font-size:11px; line-height:1.65; }
  footer .foot { max-width:1480px; margin:0 auto; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:14px; }
  footer img { height:26px; width:auto; display:block; }
  footer code { color:rgba(255,255,255,.75); }
  @media (max-width:640px) { header { padding:22px 18px 20px; } main { padding:20px 16px 48px; } .grid { grid-template-columns:1fr; } }
</style>
</head>
<body>
<header>
  <div class="inner">
    <div>
      <img class="brand-logo" src="yokomart-wordmark.png" alt="YokaMart" />
      <h1>Every email, <em>previewed.</em></h1>
      <p>${templates.length} modern YokaMart email templates — account security, seller onboarding, orders, payments, returns, marketing and support — each with the original YokaMart logo, refined header and footer, email-preferences link and unsubscribe link.</p>
    </div>
    <div class="stats">
      <span class="stat">${templates.length} templates</span>
      <span class="stat">4 categories</span>
      <span class="stat">Original YokaMart logo</span>
      <span class="stat">Offline gallery</span>
    </div>
  </div>
</header>
<main>
  <div class="toolbar">
    <input id="search" type="search" placeholder="Search all ${templates.length} emails by name, subject, trigger or category…" aria-label="Search emails" />
    <div class="chips" id="chips"></div>
  </div>
  <div id="groups">
${groups}
  </div>
  <p class="empty" id="empty" hidden>No emails match your search.</p>
  <footer>
    <div class="foot">
      <img src="yokomart-wordmark-white.png" alt="YokaMart" />
      <span>Open any card to view the full email HTML or PNG. These previews are generated from the live <code>/api/emails/templates</code> endpoint. The interactive in-app preview lives at <code>/emails</code>.</span>
    </div>
  </footer>
</main>
<script>
  const chipsEl = document.getElementById("chips");
  const search = document.getElementById("search");
  const categories = ${JSON.stringify(CATEGORIES)};
  let active = "All";
  for (const cat of ["All", ...categories]) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (cat === "All" ? " active" : "");
    b.textContent = cat === "All" ? "All (${templates.length})" : cat;
    b.onclick = () => { active = cat; for (const chip of chipsEl.children) chip.classList.toggle("active", chip === b); apply(); };
    chipsEl.appendChild(b);
  }
  function apply() {
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    document.querySelectorAll(".group").forEach((group) => {
      const catOk = active === "All" || group.dataset.cat === active;
      let visibleInGroup = 0;
      group.querySelectorAll(".card").forEach((card) => {
        const ok = catOk && (!q || card.dataset.search.includes(q));
        card.hidden = !ok;
        if (ok) visibleInGroup++;
      });
      group.hidden = visibleInGroup === 0;
      shown += visibleInGroup;
    });
    document.getElementById("empty").hidden = shown > 0;
  }
  search.addEventListener("input", apply);
</script>
</body>
</html>
`;
}

async function main() {
  fs.mkdirSync(EMAIL_DIR, { recursive: true });
  fs.mkdirSync(ASSET_DIR, { recursive: true });

  // Make sure the exact original logo assets are available next to the gallery and every preview
  // (same-folder assets load both offline and inside the OpenCode in-app preview origin).
  const assetSources = [
    ["public/logo/yokomart-wordmark.png", "yokomart-wordmark.png"],
    ["public/logo/yokomart-wordmark-white.png", "yokomart-wordmark-white.png"],
    ["public/logo/favicon.svg", "favicon.svg"],
    ["public/favicon.ico", "favicon.ico"],
    ["public/icons/icon-192.png", "icon-192.png"],
    ["public/icons/apple-touch-icon.png", "apple-touch-icon.png"],
  ];
  for (const [relative, file] of assetSources) {
    const src = path.join(ROOT, relative);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(ASSET_DIR, file));
      fs.copyFileSync(src, path.join(EMAIL_DIR, file));
    }
  }

  const response = await fetch(`${APP_URL}/api/emails/templates`);
  if (!response.ok) throw new Error(`Template API returned ${response.status}`);
  const json = await response.json();
  const templates = json.templates;
  if (!Array.isArray(templates) || !templates.length) throw new Error("No templates returned by the API");

  // Remove previews from templates that no longer exist so the gallery never shows stale files.
  const currentIds = new Set(templates.map((t) => t.id));
  const protectedAssets = new Set(["yokomart-wordmark", "yokomart-wordmark-white", "favicon", "icon-192", "apple-touch-icon", "index"]);
  for (const file of fs.readdirSync(EMAIL_DIR)) {
    const ext = path.extname(file).toLowerCase();
    if (ext !== ".html" && ext !== ".png") continue;
    const base = path.basename(file, ext);
    if (!currentIds.has(base) && !protectedAssets.has(base)) fs.rmSync(path.join(EMAIL_DIR, file), { force: true });
  }

  const browserPath = findBrowser();
  const browser = await chromium.launch({ executablePath: browserPath, headless: true });
  const context = await browser.newContext({ viewport: { width: 820, height: 1000 }, deviceScaleFactor: 1 });
  const page = await context.newPage();

  for (const template of templates) {
    // Rewrite hosted logo URLs to the same-folder offline asset copies for standalone HTML previews.
    const html = template.html.replace(/src="https?:\/\/[^"]+\/logo\/(yokomart-wordmark(?:-white)?\.png)"/g, 'src="$1"');
    const htmlPath = path.join(EMAIL_DIR, `${template.id}.html`);
    fs.writeFileSync(htmlPath, html, "utf8");

    const fileUrl = `file:///${htmlPath.replace(/\\/g, "/")}`;
    await page.goto(fileUrl, { waitUntil: "load" });
    await page.evaluate(() => document.fonts?.ready);
    await page.screenshot({ path: path.join(EMAIL_DIR, `${template.id}.png`), fullPage: true });
    console.log(`✓ ${template.id}`);
  }

  await browser.close();

  const metadata = templates.map((t) => ({
    id: t.id,
    name: t.name,
    category: t.category,
    description: t.description,
    when: t.when,
    trigger: t.trigger,
    transactional: t.transactional,
    subject: t.subject,
    previewText: t.previewText,
  }));
  fs.writeFileSync(path.join(EMAIL_DIR, "index.json"), `${JSON.stringify(metadata, null, 2)}\n`, "utf8");
  fs.writeFileSync(path.join(EMAIL_DIR, "index.html"), buildGalleryHtml(templates), "utf8");
  console.log(`\nGenerated ${templates.length} email previews + gallery in previews/emails.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
