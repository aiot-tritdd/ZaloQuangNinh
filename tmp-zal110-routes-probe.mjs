import { chromium } from 'playwright';
const routes = ['artifact-list','artifact-detail','qr-scanner','indoor-map','ar-tour','itinerary','tickets','chatbot'];
const browser = await chromium.launch({headless:true});
for (const r of routes) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }});
  const errors = [];
  page.on('console', msg => { if (msg.type()==='error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push('PAGEERROR:'+err.message));
  await page.goto(`http://127.0.0.1:3002/#/${r}`, { waitUntil: 'networkidle' });
  const info = await page.evaluate(() => ({
    title: document.title,
    appChildCount: document.querySelector('#app')?.childElementCount ?? -1,
    appHtmlLen: document.querySelector('#app')?.innerHTML?.length ?? -1,
    bodyHtmlLen: document.body?.innerHTML?.length ?? -1,
    bodyTextLen: document.body?.innerText?.trim()?.length ?? 0,
  }));
  console.log(r, JSON.stringify(info), 'errors', JSON.stringify(errors.slice(0,3)));
  await page.close();
}
await browser.close();
