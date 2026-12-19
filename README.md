# site-checks

Surveillance de champis.net, des sites des sociétés mycologiques et de Mycolim :
toutes les 30 minutes, GitHub Actions ouvre les sites dans un vrai
navigateur (Playwright) et vérifie qu'ils fonctionnent. En cas de panne, une
issue GitHub « Panne : <site> » est ouverte (d'où un e-mail), commentée si
la panne change, puis fermée toute seule au retour.

## Ce qui est vérifié

| Site | Tests |
|---|---|
| champis.net, le forum Flarum | l'accueil s'affiche avec les dernières discussions, sans erreur JavaScript ; la discussion la plus récente s'ouvre avec ses messages ; la recherche trouve des discussions ; une fiche espèce s'affiche ; la page des clés de détermination affiche les clés Mycoclé et en ouvre une (lues sur api.mycolim.fr) ; une photo envoyée s'affiche ; les anciennes adresses phpBB (`viewtopic.php`, `viewforum.php`, `download/file.php`, `index.php`) redirigent en 301 vers la bonne page (liste dans `sites.ts`, `legacyRedirects`) |
| ia.champis.net | le service de reconnaissance est prêt (`/health`) |
| smajoie.ch, mycotra.org, champignons-geneve.ch, mycolim.fr | l'accueil s'affiche, sans message d'erreur WordPress ; `/wp-json/` répond avec le nom du site ; le site n'est pas caché aux moteurs de recherche (pas de `noindex`, pas de `Disallow: /` dans `robots.txt`) |
| mycolim.fr, en plus | les applis MycoNav Mobile (`/myconav/`) et Mycoclé Mobile (`/mycocle/`) s'ouvrent, sans erreur JavaScript ; `www.mycolim.fr`, `http://` et l'ancien domaine `mycolim.champis.net` redirigent en 301 vers mycolim.fr ; les anciennes adresses de MycoNav Mobile sur `mycolim.champis.net` servent la page qui transfère les inventaires (à garder jusqu'au 19/11/2027 au moins) |
| api.mycolim.fr, l'API des clés Mycoclé | la liste des clés répond avec des clés à parcourir ; une clé donne ses étapes et son fichier ; les clés d'un taxon GBIF sont trouvées (fiches espèces) ; champis.net a le droit de lire l'API depuis le navigateur (CORS) ; le paquet hors-ligne de l'application est disponible |

Partout : chaque page (et la liste des clés Mycoclé) s'ouvre en moins de 5 s et le certificat HTTPS est
valable encore au moins 14 jours. Un test raté est relancé une fois avant de compter comme
une panne.

## Mise en place

1. Créer le dépôt **public** `champis-net/site-checks` sur GitHub et y
   pousser ce dossier (public : les minutes GitHub Actions y sont
   illimitées ; aucun mot de passe n'est dans le code).
2. Settings > General > Features : **Issues** coché - les alertes sont des
   issues ; sans elles, l'étape « Issues » échoue (« Issues has been
   disabled in this repository »).
3. Actions > « Surveillance des sites » > **Run workflow**, pour un premier
   passage sans attendre la demi-heure.
4. Recevoir les alertes : les issues ouvertes par la surveillance arrivent
   par e-mail si le dépôt est suivi (« Watch » > All activity, ou au moins
   Issues) et que les notifications e-mail sont activées dans les réglages
   GitHub.

Les passages planifiés de GitHub peuvent avoir quelques minutes de retard.

Le forum testé est `https://champis.net` ; la variable de dépôt
`CHAMPIS_URL` (Settings > Secrets and variables > Actions > Variables) en
désigne un autre au besoin. Une issue encore ouverte pour un site qui n'est
plus testé se ferme toute seule au passage suivant.

## Ajouter un site

Un site WordPress : une ligne dans `wordpressSites` (`sites.ts`), avec le
nom que renvoie son `/wp-json/`. Un autre type de site : un fichier
`tests/<site>.spec.ts` dont le `test.describe` porte le nom du site (c'est
aussi le titre de son issue). Un site WordPress qui a d'autres choses à
vérifier (mycolim.fr) : les deux, avec le même nom - ses tests vont dans la
même issue.

## Mises à jour

Une fois par mois, Dependabot propose une pull request pour Playwright
et une pour les actions du workflow (`.github/dependabot.yml`), une
semaine au moins après leur sortie. Le workflow lance alors les tests sur
la pull request, sans ouvrir d'issue : verte, elle peut être fusionnée.

## En local

    npm ci
    npx playwright install chromium --only-shell
    npx playwright test                                   # champis.net
    CHAMPIS_URL=https://champis.ddev.site npx playwright test   # Flarum local (ddev)
    npx playwright show-report results/report
    node scripts/alert.mjs                                # sans GITHUB_TOKEN : affiche seulement ce qu'il ferait

Le rapport d'un passage en échec (captures d'écran, traces) est aussi
téléchargeable depuis la page du passage sur GitHub (artefact « rapport »).
