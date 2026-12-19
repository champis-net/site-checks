import { connect } from 'node:tls';
import { expect, type APIRequestContext, type Page } from '@playwright/test';

// Days before the HTTPS certificate of `host` expires. Alert below 14:
// Let's Encrypt certificates (all of these sites) renew 30 days ahead, so
// under 14 left means the renewal has failed at least twice.
export const MIN_CERTIFICATE_DAYS = 14;

export function certificateDaysLeft(host: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const socket = connect({ host, port: 443, servername: host, timeout: 15_000 }, () => {
      const { valid_to } = socket.getPeerCertificate();
      socket.end();
      resolve((new Date(valid_to).getTime() - Date.now()) / 86_400_000);
    });
    socket.on('timeout', () => socket.destroy(new Error(`${host}: pas de réponse TLS en 15 s`)));
    socket.on('error', reject);
  });
}

export async function expectValidCertificate(host: string) {
  const days = await certificateDaysLeft(host);
  expect(days, `le certificat HTTPS de ${host} expire dans ${Math.floor(days)} jours`)
    .toBeGreaterThan(MIN_CERTIFICATE_DAYS);
}

// Uncaught JavaScript errors on the page: a site that loads but whose
// scripts crash (a white Flarum page, for instance) still answers 200.
export function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

// Opens `url` and checks the answer came quickly enough; returns the time
// taken to get the page (headers + HTML), in ms.
export async function openPage(page: Page, url: string, maxMs = 5_000) {
  const start = Date.now();
  const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
  const ms = Date.now() - start;
  expect(response?.status(), `${url} répond ${response?.status()}`).toBe(200);
  expect(ms, `${url} a mis ${(ms / 1000).toFixed(1)} s à répondre`).toBeLessThan(maxMs);
  return ms;
}

// What hides the site at `url` from search engines, if anything: a noindex
// in the X-Robots-Tag header or the robots meta tag of its home page (as
// WordPress's "Discourage search engines" option, easily left on by a
// migration or a pre-launch), or a robots.txt that shuts every robot out.
// Empty when nothing does.
export async function searchEngineBlocks(request: APIRequestContext, url: string): Promise<string[]> {
  const blocks: string[] = [];
  const noindex = /\b(noindex|none)\b/i;

  const page = await request.get(url);
  const header = page.headers()['x-robots-tag'] ?? '';
  if (noindex.test(header)) blocks.push(`en-tête X-Robots-Tag : ${header}`);
  for (const tag of (await page.text()).match(/<meta\b[^>]*>/gi) ?? []) {
    const isRobots = /\bname\s*=\s*["']?(robots|googlebot)\b/i.test(tag);
    const content = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i)?.slice(1).join('') ?? '';
    if (isRobots && noindex.test(content)) blocks.push(tag);
  }

  const robotsTxt = await request.get(new URL('/robots.txt', url).href);
  if (robotsTxt.ok() && disallowsEveryRobot(await robotsTxt.text())) blocks.push('robots.txt : « Disallow: / » pour tous les robots');
  return blocks;
}

// Whether a robots.txt has "Disallow: /" in the group of "User-agent: *".
function disallowsEveryRobot(robotsTxt: string): boolean {
  let agents: string[] = [];
  let inRules = false;
  for (const line of robotsTxt.split(/\r?\n/)) {
    const [, field, value] = line.replace(/#.*/, '').trim().match(/^([\w-]+)\s*:\s*(.*)$/) ?? [];
    if (!field) continue;
    if (field.toLowerCase() === 'user-agent') {
      // A User-agent line after rules starts the next group.
      if (inRules) [agents, inRules] = [[], false];
      agents.push(value);
    } else {
      inRules = true;
      if (field.toLowerCase() === 'disallow' && value === '/' && agents.includes('*')) return true;
    }
  }
  return false;
}
