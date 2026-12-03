// Dapr Support Pro CTA tests.
//
// The CTA (shortcode `dapr-support-pro`) promotes Dapr Support Pro on
// production, troubleshooting and workflow pages. These tests pin what a reader
// gets: the copy, a link whose UTM string is exactly the one marketing gave
// (the campaign keeps its %20, %24 and %2F encoding, so the href is compared as
// a string), a card in the page flow, no sideways overflow on a phone, and
// legible text in both themes.

const { test, expect } = require('@playwright/test');

const BASE =
  'https://www.diagrid.io/dapr-support?utm_source=dapr-docs&utm_medium=referral' +
  '&utm_campaign=56790865-26Q3%20Dapr%20Support%20Pro%20%2499%2Fmo&utm_content=';

const COPY = {
  main: {
    text:
      "Need help running Dapr in production? Dapr Support Pro gives you direct help from the developers who build and maintain Dapr. We launched it because so many teams asked for it. It's $99 a month, and you can sign up in one click.",
    link: 'Try Dapr Support Pro →',
  },
  short: {
    text:
      "Stuck on something in this guide? Get help from the Dapr maintainers with Dapr Support Pro. It's $99/month, and you sign up in one click.",
    link: 'Try it →',
  },
};

const PLACEMENTS = [
  { path: '/developing-applications/building-blocks/workflow/workflow-overview/', variant: 'main', content: 'workflow-overview' },
];

const CARD = '.d-support-pro';

async function gotoInTheme(page, path, theme) {
  await page.emulateMedia({ colorScheme: theme });
  await page.goto(path, { waitUntil: 'load' });
  await expect(page.locator('html')).toHaveAttribute('data-bs-theme', theme);
}

test('utm_content values are unique', () => {
  const contents = PLACEMENTS.map((p) => p.content);
  expect(new Set(contents).size).toBe(contents.length);
});

for (const p of PLACEMENTS) {
  test.describe(`Support Pro CTA on ${p.path}`, () => {
    test(`renders one ${p.variant} CTA with the copy and the exact link`, async ({ page }) => {
      await page.goto(p.path, { waitUntil: 'domcontentloaded' });
      const card = page.locator(CARD);
      await expect(card).toHaveCount(1);
      await expect(card).toHaveAttribute('data-variant', p.variant);
      await expect(card.locator('.d-promo-card-eyebrow')).toHaveText('Dapr Support Pro');
      await expect(card.locator('.d-promo-card-lead')).toHaveText(COPY[p.variant].text);
      const link = card.locator('a.btn.d-promo-card-btn');
      await expect(link).toHaveText(COPY[p.variant].link);
      expect(await link.getAttribute('href')).toBe(BASE + p.content);
    });

    test('card sits in page flow', async ({ page }) => {
      await page.goto(p.path, { waitUntil: 'domcontentloaded' });
      const facts = await page.locator(CARD).evaluate((el) => ({
        ancestors: ['a', 'li', 'pre', 'code'].filter((tag) => el.parentElement.closest(tag)),
        headings: el.querySelectorAll('h1, h2, h3, h4, h5, h6').length,
        links: el.querySelectorAll('a').length,
      }));
      expect(facts).toEqual({ ancestors: [], headings: 0, links: 1 });
    });

    for (const width of [360, 1280]) {
      test(`no horizontal overflow at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(p.path, { waitUntil: 'domcontentloaded' });
        const m = await page.locator(CARD).evaluate((el) => ({
          viewport: window.innerWidth,
          cardRight: el.getBoundingClientRect().right,
          cardOverflow: el.scrollWidth - el.clientWidth,
        }));
        expect(m.cardRight).toBeLessThanOrEqual(m.viewport);
        expect(m.cardOverflow).toBeLessThanOrEqual(0);
      });
    }

    for (const theme of ['light', 'dark']) {
      test(`button text meets WCAG AA contrast in ${theme} theme`, async ({ page }) => {
        await gotoInTheme(page, p.path, theme);
        const ratio = await page.locator(`${CARD} .d-promo-card-btn`).evaluate((el) => {
          const rgb = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number);
          const lum = ([r, g, b]) => {
            const c = [r, g, b].map((v) => {
              v /= 255;
              return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
          };
          const cs = getComputedStyle(el);
          const [a, b] = [lum(rgb(cs.color)), lum(rgb(cs.backgroundColor))];
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        });
        expect(ratio).toBeGreaterThanOrEqual(4.5);
      });
    }
  });
}
