import { expect, test } from '@playwright/test';
import { hostOf, mycocleApi } from '../sites';
import { expectValidCertificate } from './helpers';

const { key } = mycocleApi;
const json = { Accept: 'application/json' };

test.use({ baseURL: mycocleApi.url });

test.describe(hostOf(mycocleApi.url), () => {
  test('clés : la liste répond, avec des clés à parcourir', async ({ request }) => {
    // The list as champis.net's /keys page asks it: every key, a few fields.
    const start = Date.now();
    const response = await request.get('/keys?itemsPerPage=2000&properties[]=id&properties[]=readable', { headers: json });
    const ms = Date.now() - start;
    expect(response.status(), `/keys répond ${response.status()}`).toBe(200);
    expect(ms, `/keys a mis ${(ms / 1000).toFixed(1)} s à répondre`).toBeLessThan(5_000);
    const keys: { id: string; readable: boolean }[] = await response.json();
    expect(keys.filter((k) => k.readable).length, 'aucune clé à parcourir dans la liste').toBeGreaterThan(0);
    expect(keys.map((k) => k.id), `la clé ${key.id} n'est plus publiée`).toContain(key.id);
  });

  test("une clé : ses étapes s'affichent et son fichier se télécharge", async ({ request }) => {
    const content = await request.get(`/keys/${key.id}/content`, { headers: json });
    expect(content.status(), `/keys/${key.id}/content répond ${content.status()}`).toBe(200);
    const { startSection, sections } = await content.json();
    expect(Object.keys(sections?.[startSection]?.steps ?? {}).length, `la clé ${key.id} n'a pas d'étapes`).toBeGreaterThan(0);

    const file = await request.get(`/keys/${key.id}/file`);
    expect(file.status(), `/keys/${key.id}/file répond ${file.status()}`).toBe(200);
    expect((await file.body()).length, `le fichier de ${key.id} est vide`).toBeGreaterThan(0);
  });

  test("fiches espèces : les clés d'un taxon sont trouvées", async ({ request }) => {
    const response = await request.get(`/keys?gbifId=${key.gbifId}&properties[]=id`, { headers: json });
    expect(response.status(), `/keys?gbifId=${key.gbifId} répond ${response.status()}`).toBe(200);
    const keys: { id: string }[] = await response.json();
    expect(keys.map((k) => k.id), `${key.id} absente des clés du taxon GBIF ${key.gbifId}`).toContain(key.id);
  });

  test(`navigateurs : ${hostOf(mycocleApi.clientOrigin)} a le droit de lire l'API (CORS)`, async ({ request }) => {
    const origin = mycocleApi.clientOrigin;
    const response = await request.get('/keys?itemsPerPage=1&properties[]=id', { headers: { ...json, Origin: origin } });
    expect(response.status(), `/keys répond ${response.status()}`).toBe(200);
    const allowed = response.headers()['access-control-allow-origin'];
    expect([origin, '*'], `l'API refuse les pages de ${origin} (Access-Control-Allow-Origin : ${allowed ?? 'absent'})`).toContain(allowed);
  });

  test("hors-ligne : le paquet des clés de l'application est disponible", async ({ request }) => {
    // HEAD: the package is a few MB, not worth downloading every 30 minutes.
    const response = await request.head('/offline/keys.json.gz');
    expect(response.status(), `/offline/keys.json.gz répond ${response.status()}`).toBe(200);
    expect(response.headers()['content-type']).toBe('application/gzip');
  });

  test('certificat HTTPS : valable encore au moins 14 jours', async () => {
    await expectValidCertificate(hostOf(mycocleApi.url));
  });
});
