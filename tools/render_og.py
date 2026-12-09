"""Render tools/og.html to og.png (1200x630) and the apple touch icon. Needs Playwright."""
import asyncio, http.server, threading, functools, socketserver
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent

def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd

async def main():
    httpd = serve()
    port = httpd.server_address[1]
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 1200, "height": 630})
        await pg.goto(f"http://127.0.0.1:{port}/tools/og.html")
        await pg.evaluate("document.fonts.ready")
        await pg.wait_for_timeout(9000)  # let the germ infect a few cells
        await pg.screenshot(path=str(ROOT / "og.png"))
        icon = await b.new_page(viewport={"width": 180, "height": 180})
        await icon.set_content(f'<body style="margin:0;background:#1a0a14"><img src="http://127.0.0.1:{port}/favicon.svg" style="display:block;width:180px;height:180px">')
        await icon.wait_for_timeout(300)
        await icon.screenshot(path=str(ROOT / "apple-touch-icon.png"))
        await b.close()
    httpd.shutdown()
    print("wrote og.png and apple-touch-icon.png")

asyncio.run(main())
