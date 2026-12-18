# Audit SEO Rassma Tours : rapport avant/après (17 novembre 2026)

Périmètre : dépôt `rassmatours/` (frontend Vite + React prérendu, nginx) et site en production `https://rassmatours.com/`, vérifié par requêtes HTTP le 17/11/2026 vers 19:00.

## 0. Pourquoi `site:rassmatours.com` ne renvoie encore rien

Diagnostic, sans rien supposer sur un classement :

- Search Console indique que la page d'accueil a été **explorée et indexée le 17/11/2026 à 18:31**, soit moins d'une heure avant cet audit. Il faut souvent plusieurs jours entre « Page indexée » dans l'outil d'inspection et l'apparition dans les résultats. L'opérateur `site:` est aussi un échantillon incomplet. **Le délai seul suffit à expliquer le résultat vide.**
- Aucun blocage technique n'a été trouvé en production : HTTP 200, `index, follow`, canonical auto-référent, contenu complet dans le HTML prérendu (lisible sans JavaScript), robots.txt ouvert, sitemap valide de 18 URL.
- Sur « Rassma Tours Tangier », le domaine est **neuf**, sans lien entrant, sans fiche Google Business Profile et sans profil social. Surtout, **l'ancien site de la même entreprise, tangierbyguide.com, est toujours en ligne** (HTTP 200, titre « Tangier By Guide – Private Tours & Day Trips from Spain », même téléphone). Google voit donc deux sites concurrents pour une même activité, et c'est l'ancien qui a l'historique. Ce n'est pas un problème de code : c'est le principal levier d'autorité (§5).

À suivre dans Search Console : Pages → « Indexées » (le nombre doit passer de 1 à environ 20 en 1 à 3 semaines) et Performances → requêtes contenant « rassma ».

## 1. Audit technique

| Point | Avant (production) | Constat | Action |
|---|---|---|---|
| Rendu JS | HTML prérendu complet, environ 500 à 1 300 mots par page | ✅ Google lit tout sans exécuter le JS | — |
| Title / meta description | Uniques sur les 18 pages, 48 à 64 caractères | ✅, mais la marque n'est **qu'en fin** de titre sur la page d'accueil | Accueil : la marque passe en tête (§2) |
| H1 / H2 / H3 | Un H1 par page, H2 descriptifs | ✅, mais le H1 de l'accueil ne contient pas la marque | « Rassma Tours · … » dans le H1 de l'accueil et de la page About |
| Canonical | Auto-référent, apex https | ✅ | — |
| Robots | `index, follow` ; `/privacy/` et `/admin/` en noindex | ✅ | — |
| robots.txt | `Allow: /` + Sitemap | ✅ | — |
| Sitemap | 18 URL, toutes en 200, sans `lastmod` (volontaire) | ✅ | 20 URL désormais (Marbella, Malaga) |
| **www** | `https://www.rassmatours.com/` répond **200** (site dupliqué) | ❌ Doublon de l'hôte | **301 → apex** (nginx) |
| **/index.html** | `/index.html` et `/tours/index.html` répondent **200** | ❌ Doublons d'URL | **301 → URL à slash final** (nginx) |
| http → https | 301 | ✅ | — |
| Sans slash final | `/tours` → 301 `/tours/` | ✅ | — |
| 404 | Vraie 404 avec page dédiée | ✅ | — |
| Anciennes URL | `/experiences/*` → 301 | ✅ | — |
| Liens internes | 0 lien cassé sur 904 | ✅ | — |
| Images | alt + width/height partout | ✅ (CLS maîtrisé) | — |
| Performance / mobile | Rapports Lighthouse dans `docs/lighthouse/`, LCP préchargé, polices locales, images WebP/srcset | ✅ Pas de régression introduite | — |
| JSON-LD | TravelAgency + WebSite + WebPage + BreadcrumbList, et TouristTrip, FAQPage, TouristDestination selon la page | ⚠️ Entité de marque pauvre, `sameAs: []` vide publié | Enrichi (§3) |
| Cohérence URL déclarées / accessibles | 18/18 URL du sitemap en 200 avec canonical identique | ✅ | — |

## 2. Mots-clés : page cible par intention

Le **problème de cannibalisation** principal : l'accueil et `/day-trips-from-spain/` visaient tous les deux « Tangier day trips from Spain ». L'accueil vise désormais la marque et « private tours in Tangier », et le hub garde l'intention Espagne.

| Requête | Page cible | Avant | Après |
|---|---|---|---|
| Rassma Tours, Rassma Tours Tangier | `/` (+ `/about/`) | Marque en fin de titre, absente du H1 | Title « **Rassma Tours \| Private Tours in Tangier, Morocco** », marque dans le H1, `alternateName` « Rassma Tours Tangier » |
| Tangier private tours, Private tours in Tangier Morocco | `/` | Secondaire | Principale |
| Tangier excursions | `/tours/` | Absent du title | « Tangier Tours & **Excursions** with Local Guides » |
| Tangier day trips from Spain | `/day-trips-from-spain/` | En concurrence avec l'accueil | Seule cible : « Tangier Day Trip from Spain with a Private Guide » |
| Tangier day trip with ferry | `/tangier-ferry-guide/` | ✅ | inchangé |
| Tangier day trip from Tarifa / Algeciras | `/day-trips-from-spain/tarifa/`, `/algeciras/` | ✅ | inchangé |
| **Tangier day trip from Marbella** | — | **Aucune page** (simple section du hub) | **Nouvelle page** `/day-trips-from-spain/marbella/` |
| **Tangier day trip from Malaga** | — | **Aucune page** | **Nouvelle page** `/day-trips-from-spain/malaga/` |
| Tangier to Chefchaouen day trip | `/tours/chefchaouen-day-trip/` | « Chefchaouen Day Trip from Tangier, Private » | « **Tangier to Chefchaouen Day Trip**: Private Tour » |
| Tangier to Asilah day trip | `/tours/asilah-day-trip/` | « Asilah Day Trip from Tangier, Private Tour » | « **Tangier to Asilah Day Trip**: Private Tour » |

Les pages `/destinations/chefchaouen/` et `/destinations/asilah/` gardent l'intention informationnelle (« que voir »), ce qui évite la cannibalisation avec les pages de tours (intention commerciale).

Nouvelles pages Marbella et Malaga : contenu propre à chaque ville (route vers Tarifa ou Algeciras, transfert depuis l'hôtel, horaires réalistes, 4 FAQ chacune). Pour éviter tout doublon, le hub n'affiche plus pour ces deux villes que le résumé, les durées et un lien. Séville reste une section du hub (hors liste de mots-clés).

## 3. Marque et confiance

- **TravelAgency** : ajout de `description`, `slogan`, `alternateName`, `knowsLanguage`, `knowsAbout`, `contactPoint` (réservations, téléphone, e-mail, langues, zones MA/ES) et `openingHoursSpecification` (horaires déjà publiés sur la page Contact).
- **WebSite** : `alternateName` [« Rassma Tours Tangier », « rassmatours.com »] et `description`, pour aider Google à afficher le bon nom de site.
- **Types de page** : `AboutPage` pour `/about/` et `ContactPage` pour `/contact/`.
- **sameAs** : le projet ne contient **aucun profil social vérifié**. La propriété est donc omise au lieu de publier un tableau vide. Elle se remplit automatiquement dès que `site.ts` reçoit `social`, `tripadvisorUrl` ou `googleBusinessProfileUrl`.
- Aucune adresse postale, aucun avis et aucun profil n'ont été inventés. Il n'y a toujours pas de balisage `Review`/`AggregateRating`, et les témoignages restent à faire confirmer par le client (`testimonials.ts`).
- **Incohérence corrigée** : la FAQ fournie par le client dit que l'agence organise les transferts entre l'hébergement en Espagne et le port de Tarifa, avec des transporteurs partenaires. Le hub affirmait l'inverse (« The Spanish leg… is yours to arrange »). Le texte est maintenant aligné sur la FAQ du client. **À reconfirmer avec lui**, car c'est sur ce service que reposent les pages Marbella et Malaga.

## 4. Contenu

- Hero de l'accueil réécrit : la phrase générique « We provide the best possible service and tours » (reprise de l'ancien site) est remplacée par le positionnement réel : agence basée à Tanger, guides locaux sympathiques, voiture privée climatisée avec chauffeur, aide au ferry depuis l'Espagne, 100 % privé.
- Les autres textes sont déjà spécifiques et utiles. Aucun ajout de mots-clés artificiel n'a été fait.

## 5. Autorité et visibilité externe (à faire par le client, rien n'a été inscrit)

Par ordre d'impact :

1. **tangierbyguide.com → rassmatours.com** : redirection 301 page par page (`/` → `/`, `/tours` → `/tours/`, `/about` → `/about/`, `/contact` → `/contact/`), puis Search Console → Paramètres → **Changement d'adresse** sur l'ancienne propriété. C'est le seul moyen de transmettre l'historique de l'ancien site et de supprimer le doublon de marque.
2. **Google Business Profile** « Rassma Tours » (catégorie « Agence de voyages » ou « Organisateur de visites guidées »), avec le site rassmatours.com, le même téléphone et les mêmes horaires. C'est le signal le plus fort pour « Rassma Tours Tangier ». Ensuite, renseigner `googleBusinessProfileUrl` dans `site.ts`.
3. **TripAdvisor** : la fiche « Tangier Discovery Tours » existe déjà avec ses avis. La renommer ou la rattacher à Rassma Tours avec le lien vers le site, puis renseigner `tripadvisorUrl`.
4. **Réseaux sociaux** : pages Facebook et Instagram « Rassma Tours » avec le lien vers le site, puis renseigner `social` dans `site.ts` (ils alimentent `sameAs`).
5. **Places de marché** déjà présentes dans les résultats sur ces requêtes : GetYourGuide, Viator, Civitatis, ToursByLocals, GoWithGuide. Une fiche opérateur au nom de Rassma Tours donne de la visibilité et des mentions de marque.
6. **Annuaires** : Bing Places, Apple Business Connect, et l'annuaire des agences agréées du ministère du Tourisme marocain si l'agence dispose d'une licence.
7. **Partenaires locaux** : riads et hôtels de Tanger, hôtels et écoles de surf de Tarifa, transporteurs partenaires en Espagne. Ils peuvent ajouter une page « excursions » avec un lien naturel.
8. **Contenus éditoriaux** : blogs de voyage qui couvrent « Tangier day trip from Tarifa » et peuvent citer le guide du ferry, qui est une ressource utile en soi.

Ne pas acheter de liens ni d'avis, et ne pas créer de profils sans les gérer : garder partout exactement le même nom, téléphone et site.

## 6. Fichiers modifiés

| Fichier | Changement |
|---|---|
| `frontend/nginx.conf.template` | 301 www → apex ; 301 `*/index.html` → `*/` (testés dans un conteneur nginx 1.27) |
| `frontend/src/lib/head.ts` | TravelAgency et WebSite enrichis, `sameAs` omis si vide, `pageType` |
| `frontend/src/data/site.ts` | `brand.description`, `brand.alternateNames`, `contact.hoursSpec` |
| `frontend/src/pages/Home.tsx` | Title et description de marque, H1 avec la marque, hero réécrit, cartes Espagne limitées aux ports |
| `frontend/src/pages/About.tsx` | H1 « About Rassma Tours », `AboutPage` |
| `frontend/src/pages/Contact.tsx` | `ContactPage` |
| `frontend/src/pages/Tours.tsx` | Title et description « excursions » |
| `frontend/src/pages/SpainDayTrips.tsx` | Title du hub, transferts alignés sur la FAQ, liens vers Marbella et Malaga sans contenu dupliqué |
| `frontend/src/pages/SpainCity.tsx` | Libellés adaptés aux villes sans ferry, ligne transfert, lien hub |
| `frontend/src/data/spain.ts` | Pages Marbella et Malaga activées et rédigées (logistique, FAQ, SEO) |
| `frontend/src/data/tours.ts` | Titles « Tangier to Asilah / Chefchaouen Day Trip » |
| `frontend/src/components/PageHero.tsx` | Espace entre l'accroche et le titre du H1 (texte du H1 propre) |
| `frontend/scripts/seo-keywords.json`, `docs/seo-keyword-map.md` | Carte des mots-clés mise à jour (régénérée) |

## 7. Vérifications effectuées

- `npm run build` : 22 pages et 20 URL dans le sitemap, sans erreur TypeScript.
- `scripts/seo-audit.mjs` : 23 pages, 904 liens internes (0 cassé), 268 images (toutes avec alt et dimensions), JSON-LD valide, « No issues ».
- `scripts/seo-keywords-check.mjs` : chaque mot-clé principal est présent dans le title, le H1 et le corps de sa page.
- nginx (conteneur local) : www → 301 apex, `/index.html` → 301 `/`, `/tours/index.html?x=2` → 301 `/tours/?x=2`, `/` 200 sans boucle, `/nope/` 404, anciennes URL 301.
- Navigateur (serveur de dev) : pages Marbella, hub et accueil affichées correctement, aucune erreur console.

## 8. Après le déploiement

1. Reconstruire et redéployer l'image frontend (Dokploy).
2. Vérifier : `curl -I https://www.rassmatours.com/` doit renvoyer 301. Si Cloudflare ou Traefik répondent avant nginx, ajouter la même règle à ce niveau.
3. Search Console : resoumettre le sitemap, puis demander l'indexation de `/`, `/day-trips-from-spain/marbella/` et `/day-trips-from-spain/malaga/`.
4. Ajouter aussi la propriété de domaine (DNS) si ce n'est pas déjà fait, pour couvrir www et apex.
