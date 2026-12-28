#!/usr/bin/env node
/**
 * Smoke test against a running production build (`next start`).
 *
 * Checks what a recruiter's first visit depends on, in both languages and
 * at desktop and phone widths: the page answers, the first screen names
 * the person and the role, says what they are open to, the calls to action
 * point at the case log and at contact, the featured cases are marked and
 * the first one is open from md (phones get the outline), the hero
 * carries its three proof figures, nothing scrolls sideways, every public project links to its
 * repository, the phone menu opens, the visual summaries are there
 * (evidence rows, flow drawings, screenshots), a link to an area lands on
 * it open, a filter goes into the address, the case and experience
 * pages answer, name the author, lead back and end with a way to get in
 * touch, and nothing logs an error. Also checks the sitemap, robots, the
 * Open Graph image, the 404s and redirects, and that no URL still points
 * at a placeholder domain.
 *
 * It also checks that the stylesheet carries the whole design (the
 * component kit and the colour utilities) and that it is applied on the
 * page: a build can ship a stylesheet compiled from a stale globals.css,
 * and such a page still renders, just with its labels, nodes and marks
 * unstyled.
 *
 *   BASE_URL       server to test       (default: http://localhost:3100)
 *   CHROME_PATH    browser executable   (default: installed Google Chrome)
 *   EXPECT_COMMIT  after a deploy: wait until BASE_URL serves this commit
 *                  (its build-commit meta), then test it
 *
 * Usage: npm run build && (npm start -- -p 3100 &) && npm run smoke
 */
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const failures = [];
const check = (ok, message) => {
  if (!ok) failures.push(message);
  console.log(`${ok ? "ok  " : "FAIL"} ${message}`);
};

async function waitForServer(url, tries = 60) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Server at ${url} did not answer`);
}

await waitForServer(`${BASE}/en`);

// After a deploy, the address may still serve the previous one for a
// moment: wait (up to 10 minutes) for the commit being checked.
if (process.env.EXPECT_COMMIT) {
  const want = process.env.EXPECT_COMMIT.slice(0, 12);
  let got = "";
  for (let i = 0; i < 40; i += 1) {
    const page = await (await fetch(`${BASE}/en`, { cache: "no-store" })).text();
    got = page.match(/<meta name="build-commit" content="([^"]+)"/)?.[1] ?? "";
    if (got === want) break;
    await new Promise((r) => setTimeout(r, 15000));
  }
  check(got === want, `serves commit ${want} (got ${got || "none"})`);
}

// The stylesheet carries the component kit and the colour utilities by
// name. A stylesheet compiled from a stale globals.css lacks them.
{
  const page = await (await fetch(`${BASE}/en`)).text();
  const hrefs = [...page.matchAll(/<link\b[^>]*>/g)]
    .map((m) => m[0])
    .filter((tag) => /rel="stylesheet"/.test(tag))
    .map((tag) => tag.match(/href="([^"]+)"/)?.[1])
    .filter(Boolean);
  const css = (
    await Promise.all(
      hrefs.map((h) => fetch(new URL(h, BASE)).then((r) => r.text())),
    )
  ).join("\n");
  check(hrefs.length > 0, `${hrefs.length} stylesheet(s) linked`);
  for (const [name, pattern] of [
    ["the component layer", /@layer components\s*\{/],
    ["labels (.coord)", /\.coord\s*\{/],
    ["stations (.node)", /\.node\s*\{/],
    ["marks (.mark)", /\.mark\s*\{/],
    ["text links (.go)", /\.go\s*\{/],
    ["lists (.bullets)", /\.bullets\s*\{/],
    ["the green ink utility", /\.text-echo-2-ink\s*\{/],
  ]) {
    check(pattern.test(css), `stylesheet has ${name}`);
  }
}

// Wrong addresses: the language's own 404, with a 404 status; a language in
// the wrong case, or a path without one, is sent to the right place.
for (const [path, status, where] of [
  ["/no-such-page", 404, null],
  ["/en/no-such-page", 404, null],
  ["/en/work/no-such-case", 404, null],
  ["/EN", 308, "/en"],
  ["/zh-tw", 308, "/zh-TW"],
  ["/zh-tw/work/vanishing-index", 308, "/zh-TW/work/vanishing-index"],
  ["/En/experience/messaging", 308, "/en/experience/messaging"],
  ["/EN/no-such-page", 308, "/en/no-such-page"],
  ["/en/work", 307, "/en#work"],
  ["/en/work/ffmpeg-licence", 307, "/en#work"],
]) {
  const res = await fetch(`${BASE}${path}`, { redirect: "manual" });
  const location = res.headers.get("location") ?? "";
  check(
    res.status === status && (!where || location.endsWith(where)),
    `${path} answers ${res.status}${location ? ` → ${location}` : ""}`,
  );
  if (status === 404 && !path.includes("/work/")) {
    const body = await res.text();
    check(/404/.test(body) && body.includes("<h1"), `${path} renders the site's 404 page`);
  }
}

for (const path of ["/sitemap.xml", "/robots.txt"]) {
  const res = await fetch(`${BASE}${path}`);
  const body = await res.text();
  check(res.ok, `${path} answers ${res.status}`);
  check(!body.includes("example.com"), `${path} has no placeholder domain`);
  if (path === "/sitemap.xml") {
    check(
      body.includes("/work/vanishing-index") && body.includes("/experience/messaging"),
      `${path} lists the case and experience pages`,
    );
  }
}

const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);

const viewports = [
  { name: "desktop", viewport: { width: 1440, height: 900 }, mobile: false },
  { name: "phone", viewport: { width: 390, height: 844 }, mobile: true },
];

for (const lang of ["zh-TW", "en"]) {
  for (const vp of viewports) {
    const label = `${lang} ${vp.name}`;
    const context = await browser.newContext({
      viewport: vp.viewport,
      isMobile: vp.mobile,
      hasTouch: vp.mobile,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));

    const res = await page.goto(`${BASE}/${lang}`, { waitUntil: "networkidle" });
    check(res?.ok(), `${label}: page answers ${res?.status()}`);

    const h1 = await page.locator("h1").innerText();
    check(/Amo/.test(h1), `${label}: h1 names Amo`);
    const a11y = await page.locator("h1 .sr-only").innerText();
    check(a11y.includes("Amo Feng"), `${label}: h1 carries the full name`);

    const cta = page.locator('main a[href="#work"]').first();
    check(await cta.isVisible(), `${label}: case-log call to action is visible`);
    const contactCta = page.locator('main section a[href="#contact"]').first();
    check(await contactCta.isVisible(), `${label}: contact call to action is visible`);
    const status = await page.locator("#hero-title ~ p").filter({ hasText: /\S/ }).count();
    check(status >= 2, `${label}: positioning and availability lines under the name`);

    // The three featured cases are marked; from md the first one is open
    // as an example, and phones get the list as an outline.
    const marked = await page.locator("#work .log-featured").count();
    check(marked === 3, `${label}: ${marked} cases marked "start here"`);
    const want = vp.mobile ? 0 : 1;
    const open = await page.locator("#work details.log-entry[open]").count();
    check(open === want, `${label}: ${open} featured cases open (want ${want})`);

    // The kit is applied, not only shipped: a station is a circle, a
    // category mark has a size, a label and the "start here" marker are not
    // in the title's ink.
    const kit = await page.evaluate(() => {
      const style = (selector) => {
        const el = document.querySelector(selector);
        return el ? getComputedStyle(el) : null;
      };
      const node = style("#experience .node");
      const mark = style("#work .mark");
      const meta = style("#work .log-meta");
      const chip = style("#work .log-featured");
      const title = style("#work .log-entry h3");
      return {
        node: !!node && node.borderRadius === "50%" && parseFloat(node.width) >= 24,
        mark: !!mark && parseFloat(mark.width) > 0 && parseFloat(mark.height) > 0,
        label: !!meta && !!title && meta.color !== title.color,
        chip: !!chip && !!title && chip.color !== title.color,
      };
    });
    check(
      Object.values(kit).every(Boolean),
      `${label}: design kit applied ${JSON.stringify(kit)}`,
    );

    const proof = await page.locator("#hero-title ~ dl > div").count();
    check(proof === 3, `${label}: ${proof} proof figures under the headline`);

    // Phones fold the detail of the experience, principles and projects.
    if (vp.mobile) {
      const folds = await page.$$eval("details.phone-fold", (ds) => [
        ds.length,
        ds.filter((d) => d.open).length,
      ]);
      check(folds[0] > 0 && folds[1] === 0, `${label}: ${folds[0]} phone folds, ${folds[1]} open (want 0)`);

      // The first screen holds the way in, and contact stays in the bar.
      const cta = await page.locator('#hero-title ~ div a[href="#contact"]').boundingBox();
      check(!!cta && cta.y + cta.height < vp.viewport.height, `${label}: contact button on the first screen`);
      check(await page.locator('header a[href="#contact"]:visible').count() > 0, `${label}: contact in the header bar`);

      // Three cases first; the button brings the rest.
      const cases = page.locator("#work .log-list > li:visible");
      const before = await cases.count();
      await page.locator("#work .log-more").click();
      const after = await cases.count();
      check(before === 3 && after > before, `${label}: ${before} cases, ${after} after the button`);

      // Back to the top, where the header is out again.
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(600);

      // A link to a case further down still lands on it, open.
      const deep = await context.newPage();
      await deep.goto(`${BASE}/${lang}#case-usage-api-worker`);
      const row = deep.locator("#case-usage-api-worker");
      await row.waitFor({ state: "visible" });
      await deep.waitForTimeout(2500);
      const box = await row.boundingBox();
      check(
        (await row.evaluate((d) => d.open)) && !!box && box.y >= 0 && box.y < vp.viewport.height,
        `${label}: a #case link lands on its case, open`,
      );
      // Closing it must not move it: nothing is let in above.
      const top = box?.y ?? 0;
      await row.locator("summary").first().click();
      await deep.waitForTimeout(500);
      const closed = await row.boundingBox();
      check(
        !!closed && Math.abs(closed.y - top) < 60,
        `${label}: a linked case keeps its place when closed`,
      );
      await deep.close();
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    check(overflow <= 0, `${label}: no horizontal scroll (${overflow}px over)`);

    // Live work first: real sites open, and every link leaves over https.
    const links = await page.$$eval('#projects a[target="_blank"]', (as) =>
      as.map((a) => a.getAttribute("href")),
    );
    check(
      links[0] === "https://tmcdf.canceraway.org.tw/" &&
        links.every((h) => h?.startsWith("https://")),
      `${label}: ${links.length} project links, the live site first`,
    );

    const canonical = await page
      .locator('link[rel="canonical"]')
      .getAttribute("href");
    check(
      !!canonical && !canonical.includes("example.com"),
      `${label}: canonical is ${canonical}`,
    );

    if (vp.mobile) {
      const button = page.locator('button[aria-controls="section-menu"]');
      await button.click();
      const visible = await page.locator("#section-menu").isVisible();
      check(visible, `${label}: section menu opens`);
      await page.locator('#section-menu a[href="#contact"]').click();
      await page.waitForTimeout(600);
      check(
        !(await page.locator("#section-menu").isVisible()),
        `${label}: section menu closes after a link`,
      );
    }

    // The visual first layer: what-I-do rows, a flow drawing per main
    // track, a screenshot per project, and the way to each full write-up.
    const cards = await page.locator("#signal a.vs-row").count();
    check(cards === 4, `${label}: ${cards} what-I-do rows`);
    const flows = await page.locator("#experience .track-flow").count();
    check(flows === 2, `${label}: ${flows} experience flow drawings`);
    const shots = await page.locator("#projects figure img").count();
    check(shots === 3, `${label}: ${shots} project screenshots`);
    const caseLinks = await page.locator('#work a[href*="/work/"]').count();
    check(caseLinks > 0, `${label}: ${caseLinks} links to full case pages`);

    // A filter is kept in the address, so a filtered list can be shared.
    if (!vp.mobile) {
      await page.locator('#work button[aria-pressed="false"]').first().click();
      await page.waitForTimeout(500);
      const query = await page.evaluate(() => window.location.search);
      check(/[?&](type|track)=/.test(query), `${label}: filter goes into the address (${query})`);
      await page.locator('#work button[aria-pressed="false"]', { hasText: /All|全部/ }).first().click();
      await page.waitForTimeout(500);
    }

    // A link to an area of ownership (shared, or from the other language)
    // opens it and lands on it.
    const target = await page
      .locator("#experience li.area-item")
      .nth(1)
      .getAttribute("id");
    await page.goto(`${BASE}/${lang}#${target}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    const landed = await page.evaluate((id) => {
      const el = document.getElementById(id);
      const top = el?.getBoundingClientRect().top ?? -1;
      return [!!el?.querySelector("details[open]"), top >= 0 && top < 200];
    }, target);
    check(landed[0] && landed[1], `${label}: a link to #${target} opens it and lands on it`);

    // One case page and one experience page: they answer, carry an h1,
    // lead back to the item they expand, and don't scroll sideways.
    for (const path of [`/${lang}/work/vanishing-index`, `/${lang}/experience/messaging`]) {
      const r = await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
      check(r?.ok(), `${label}: ${path} answers ${r?.status()}`);
      check((await page.locator("h1").count()) === 1, `${label}: ${path} has one h1`);
      const back = await page.locator("header a").first().getAttribute("href");
      check(!!back && back.startsWith(`/${lang}#`), `${label}: ${path} leads back to ${back}`);
      const author = await page.locator(`header a[href="/${lang}"]`).innerText();
      check(author.includes("Amo Feng"), `${label}: ${path} names the author`);
      const resume = await page
        .locator('#contact-strip-title ~ * a[href^="mailto:"], section[aria-labelledby="contact-strip-title"] a[href*="body="]')
        .count();
      check(resume > 0, `${label}: ${path} ends with a way to get in touch`);
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      check(over <= 0, `${label}: ${path} no horizontal scroll (${over}px over)`);
    }

    check(errors.length === 0, `${label}: no console errors ${errors.join(" | ")}`);
    await context.close();
  }

  for (const card of ["opengraph-image/card", "work/vanishing-index/opengraph-image/card"]) {
    const og = await fetch(`${BASE}/${lang}/${card}`);
    check(
      og.ok && (og.headers.get("content-type") ?? "").startsWith("image/png"),
      `${lang}: share card ${card} answers ${og.status}`,
    );
  }
}

await browser.close();

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\nAll smoke checks passed");
