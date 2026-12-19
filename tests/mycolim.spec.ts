import { expect, test } from '@playwright/test';
import { hostOf, mycolim } from '../sites';
import { collectPageErrors, openPage } from './helpers';

// What mycolim.fr has besides its WordPress pages, which wordpress.spec.ts
// tests (same test.describe name, so the same issue).
test.describe(hostOf(mycolim.url), () => {
  for (const app of mycolim.apps) {
    test(`${app.name} : l'appli s'ouvre`, async ({ page }) => {
      const errors = collectPageErrors(page);
      await openPage(page, mycolim.url + app.path);
      // Not page.title(): MycoNav Mobile's is empty for a moment after loading.
      await expect(page, `${app.path} n'est plus ${app.name}`).toHaveTitle(app.title);
      expect(errors, 'erreurs JavaScript sur la page').toEqual([]);
    });
  }

  test('autres adresses : redirigent vers mycolim.fr', async ({ request }) => {
    for (const { from, to } of mycolim.redirects) {
      const response = await request.get(from, { maxRedirects: 0 });
      const location = response.headers()['location'] ?? '';
      expect(response.status(), `${from} répond ${response.status()} au lieu d'une redirection 301`).toBe(301);
      expect(location, `${from} redirige vers ${location}`).toBe(to);
    }
  });

  test('MycoNav Mobile : les anciennes adresses transfèrent les inventaires', async ({ request }) => {
    const { from, reception } = mycolim.inventoryTransfer;
    for (const url of from) {
      const response = await request.get(url, { maxRedirects: 0 });
      expect(response.status(), `${url} répond ${response.status()} au lieu de la page de transfert`).toBe(200);
      expect(await response.text(), `${url} ne sert plus la page de transfert des inventaires`).toContain(reception);
    }
    const response = await request.get(reception);
    expect(response.status(), `${reception} répond ${response.status()}`).toBe(200);
  });
});
