"""Ridwan Academy · automatic tests (run by GitHub after every change).
Uses the built-in DEMO mode only: no real accounts, no real data, no passwords.
Opens every page for every role (Admin, Principal, Teacher, Parent, Student) on a computer
and on a phone screen, and fails if any page shows an error or runs off a phone screen."""
import asyncio, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765"
ROLES = ["admin", "principal", "diallo", "parent", "ibrahim"]

async def run(p, viewport, mobile):
    b = await p.chromium.launch()
    ctx = await b.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile)
    pg = await ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)[:300]))
    pg.on("dialog", lambda d: asyncio.ensure_future(d.dismiss()))
    await ctx.route("**/config.js", lambda r: r.fulfill(body="window.RIDWAN_FIREBASE=null;", content_type="application/javascript"))
    await pg.goto(BASE + "/app/")
    await pg.evaluate("localStorage.clear();sessionStorage.clear()")
    problems = []
    for who in ROLES:
        await pg.evaluate("sessionStorage.removeItem('ra-user')")
        await pg.goto(BASE + "/app/?r=" + who)
        await pg.wait_for_timeout(1200)
        await pg.click(f"[data-demo^='{who}']")
        await pg.wait_for_timeout(2500)
        if who in ("parent", "ibrahim"):  # families must agree to the academy rules first
            if not await pg.query_selector("#agC"):
                problems.append(f"{who}: the rules were not shown before the platform")
            else:
                await pg.check("#agC")
                await pg.click("[data-ag=yes]")
                await pg.wait_for_timeout(2500)
        views = await pg.evaluate("[...new Set([...document.querySelectorAll('[data-v]')].flatMap(x=>[x.dataset.v,...(x.dataset.tabs||'').split(' ')]).filter(Boolean))]")
        for v in views:
            n = len(errors)
            await pg.evaluate(f"(()=>{{document.querySelectorAll('.msheet,.modal').forEach(m=>m.remove());const e=document.querySelector('[data-v=\"{v}\"]');if(e)e.click();else{{const b=document.createElement('button');b.dataset.v='{v}';document.body.append(b);b.click();b.remove()}}}})()")
            await pg.wait_for_timeout(900)
            txt = (await pg.inner_text("#main"))[:120]
            wide = await pg.evaluate("document.documentElement.scrollWidth>document.documentElement.clientWidth+4")
            if len(errors) > n:
                problems.append(f"{who} › {v}: error {errors[n:]}")
            if mobile and wide:
                problems.append(f"{who} › {v}: wider than a phone screen")
        print(f"{'phone' if mobile else 'computer'} · {who}: {len(views)} pages checked")
    await b.close()
    return problems

async def main():
    async with async_playwright() as p:
        problems = await run(p, {"width": 1280, "height": 900}, False)
        problems += await run(p, {"width": 390, "height": 844}, True)
    if problems:
        print("\n".join("❌ " + x for x in problems))
        sys.exit(1)
    print("✅ All pages open without errors on computer and phone.")

asyncio.run(main())
