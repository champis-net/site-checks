// The monitored sites. Each test group (test.describe) is named after its
// site's host, and that name is also the title of the GitHub issue opened
// when it breaks (scripts/alert.mjs) - renaming one closes the old issue
// and opens a new one.

// The Flarum forum, champis.net since the 2026-10-10 launch. CHAMPIS_URL
// (environment, or the repository variable of the same name) points the
// tests at another instance, e.g. the local ddev one.
export const champis = {
  url: process.env.CHAMPIS_URL || 'https://champis.net',
  // A frequently determined species, for the species pages.
  species: { id: 2525710, name: 'Hygrophoropsis aurantiaca' },
  searchTerm: 'bolet',
  // Old phpBB addresses still linked from other sites, bookmarks and search
  // engines (champis-forum's Legacy*RedirectController), and the path each
  // must 301 to. Public content only: topic 22457 "Définition" in forum 62
  // (Articles), 215533 one of its posts, 65978 a public attachment.
  legacyRedirects: [
    { from: '/viewtopic.php?t=22457', to: /^\/d\/1022457(-|$)/ },
    { from: '/viewtopic.php?f=62&t=22457', to: /^\/d\/1022457(-|$)/ },
    { from: '/viewtopic.php?p=215533', to: /^\/d\/1022457(-|\/|$)/ },
    { from: '/viewforum.php?f=62', to: /^\/t\/articles$/ },
    { from: '/download/file.php?id=65978', to: /^\/assets\/files\/./ },
    { from: '/index.php', to: /^\/$/ },
  ],
};

// The photo recognition service (champis-recognition).
export const recognition = {
  url: 'https://ia.champis.net',
};

// The Mycoclé keys API (mycocle-api), read by champis.net (its /keys page
// and the species pages, from the visitor's browser), the Champis app and
// the WordPress plugin.
export const mycocleApi = {
  url: 'https://api.mycolim.fr',
  // A key with steps to follow (readable), linked to the genus Russula
  // (GBIF 2551169) for the species pages.
  key: { id: 'russula-d-europe-sarnari', gbifId: 2551169 },
  // A site that reads the API from the browser, which CORS must let in.
  clientOrigin: 'https://champis.net',
};

// `name`: the site name /wp-json/ returns, HTML entities decoded.
// A site can also have a tests/<site>.spec.ts of its own (mycolim.fr): a
// test.describe of the same name adds its tests to the same issue.
export const wordpressSites = [
  { url: 'https://smajoie.ch', name: "Société mycologique d'Ajoie" },
  { url: 'https://mycotra.org', name: 'Société mycologique de Tramelan' },
  { url: 'https://champignons-geneve.ch', name: 'Société mycologique de Genève' },
  { url: 'https://mycolim.fr', name: 'Mycolim' },
];

// Mycolim (mycocle-website), on mycolim.fr since 2026-11-19 - its WordPress
// part is tested with the others above.
export const mycolim = {
  url: 'https://mycolim.fr',
  // Single-file web apps served next to WordPress, and the title of their
  // page. They keep their users' data (inventories, keys) in the browser,
  // tied to the domain.
  apps: [
    { name: 'MycoNav Mobile', path: '/myconav/', title: /MycoNav Mobile/ },
    { name: 'Mycoclé Mobile', path: '/mycocle/', title: /Lecteur de clés/ },
  ],
  // Other addresses of the site, which must 301 to the same path on
  // mycolim.fr. mycolim.champis.net, the provisional domain, is kept at
  // least until 2027-11-19.
  redirects: [
    { from: 'https://mycolim.champis.net/logiciels/mycocle/', to: 'https://mycolim.fr/logiciels/mycocle/' },
    { from: 'https://www.mycolim.fr/logiciels/mycocle/', to: 'https://mycolim.fr/logiciels/mycocle/' },
    { from: 'http://mycolim.fr/logiciels/mycocle/', to: 'https://mycolim.fr/logiciels/mycocle/' },
  ],
  // MycoNav Mobile's addresses on the provisional domain don't redirect:
  // they serve myconav/transfert.html, which moves the users' inventories to
  // the page `reception` on mycolim.fr, then opens the app. Same deadline.
  inventoryTransfer: {
    from: ['https://mycolim.champis.net/', 'https://mycolim.champis.net/myconav/'],
    reception: 'https://mycolim.fr/myconav/reception.html',
  },
};

export const hostOf = (url: string) => new URL(url).host;
