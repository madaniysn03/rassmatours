# Blog (/blog/)

Articles écrits et publiés depuis l'admin (`/admin/` > **Blog**), stockés par l'API (`backend-api/`), affichés sur
`/blog/` (liste) et `/blog/<adresse>/` (article). Objectif : du contenu utile pour les voyageurs (SEO longue traîne) qui
renvoie vers les circuits et le formulaire de contact.

## Écrire un article (admin)

- **Titre**, **adresse** (`/blog/<adresse>/`, calculée depuis le titre ; ne plus la changer une fois publié),
  **titre Google** (50 caractères max, vide = titre de l'article), **description Google** (50 à 160 caractères ; elle
  sert aussi d'introduction sous le titre).
- **Texte** en Markdown simple, avec barre d'outils et aperçu : `## titre`, `### sous-titre`, `**gras**`, `*italique*`,
  `[lien](/tours/tangier-walking-tour/)`, listes `- ` et `1. `, citation `> `, photo (bouton **Photo** : envoi,
  redimensionnement dans le navigateur, insertion `![description](/api/gallery-image/blog-… "1200x800")`).
  Pas de HTML : le texte est rendu en éléments React, rien n'est injecté tel quel.
- **Couverture** : une photo du site (liste) ou une photo envoyée. **Circuits à suggérer** : 3 au plus, en fin d'article.
- **Publier** / **Enregistrer en brouillon** / **Dépublier**. La publication vérifie les règles de l'audit SEO du build
  (titre Google ≤ 50, description 50–160, titres et descriptions uniques, texte suffisant) : un article ne peut pas faire
  échouer la mise en ligne du site. Les liens internes vers une page inexistante sont signalés dans l'éditeur (et en
  avertissement dans l'audit, sans bloquer).

Deux articles d'exemple sont ajoutés **en brouillon** au premier démarrage de l'API (`backend-api/src/blog-seed.ts`) :
« Is Tangier worth visiting from southern Spain? » et « Hiring a guide in Tangier ». Ils reprennent les faits du site
(ferry, durées des circuits, paiement, langues) : à relire par le client avant de les publier. Supprimés, ils ne
reviennent pas (drapeau `blog-seeded`).

## Comment Google voit les articles

Le site est prérendu en HTML au build. `frontend/scripts/prerender.mjs` lit les articles publiés dans l'API
(`/api/blog`, puis `/api/blog/<adresse>`) et produit pour chacun une page HTML complète (titre, description, canonical,
données structurées `BlogPosting`, fil d'Ariane), plus `/blog/` et les entrées du sitemap (avec `lastmod` = date de
dernière modification de l'article). `/blog/` est en noindex et hors sitemap tant qu'aucun article n'est publié.

Entre deux builds :

- un article **publié ou modifié** est visible tout de suite : les pages relisent l'API dans le navigateur ;
- un **nouvel** article n'a pas encore sa page HTML : nginx (ou `backend-api` avec `FRONTEND_DIR`) sert
  `blog/article-fallback.html`, qui charge l'article depuis l'API (Google sait l'afficher, mais la page HTML complète
  arrive avec le build suivant) ; une adresse inconnue affiche « page introuvable » en noindex ;
- un article **dépublié ou supprimé** affiche « page introuvable » dès que l'API répond.

### Reconstruction automatique du site

Si `SITE_REBUILD_URL` est défini dans l'API, chaque changement visible (publication, modification d'un article publié,
dépublication, suppression) programme une reconstruction du site, `SITE_REBUILD_DELAY` secondes (120 par défaut) après
le dernier changement : plusieurs modifications rapprochées = un seul build. L'admin affiche l'état et un bouton
**Update the website now**.

Dokploy (API de déploiement ; créer une clé dans Dokploy > Settings > Profile > API/CLI, et relever l'identifiant du
service `frontend` dans son URL ou via l'API) :

```
SITE_REBUILD_URL=https://dash.bpxdev.me/api/application.deploy
SITE_REBUILD_HEADERS=x-api-key: <clé API Dokploy>
SITE_REBUILD_BODY={"applicationId":"<id du service frontend>"}
```

À vérifier après configuration : publier un article, attendre 2 minutes, contrôler qu'un déploiement du service
`frontend` démarre dans Dokploy. Sans ces variables : redéployer le service `frontend` à la main après avoir publié.

## Build et déploiement

- Le build du site lit les articles dans `BLOG_API_URL` ou, à défaut, `VITE_API_URL` (en production :
  `https://api.rassmatours.com`). Si cette API ne répond pas, **le build échoue** (on ne met pas en ligne un site sans
  ses articles ; l'ancienne version reste en ligne). Une API sans blog (404) ou un build local sans adresse configurée
  (essai sur `http://localhost:3001`) continuent sans articles, avec un avertissement.
- **Ordre de déploiement** de cette fonctionnalité : `backend-api` d'abord (tables `blog_posts` et `app_flags` créées au
  démarrage), puis `frontend`.
- `docker compose` : l'API n'est pas joignable pendant le build de l'image `web` ; les articles s'affichent alors via la
  page générique. Pour les prérendre, passer `BLOG_API_URL` (build arg) vers une API publique.

## Données

- PostgreSQL : tables `blog_posts` (un article par ligne, JSON dans `data`) et `app_flags`.
- Fichiers : `backend-api/data/blog/<id>.json` et `backend-api/data/flags.json`.
- Photos : mêmes tables / dossiers que la galerie (clés `blog-…`), supprimées avec l'article.

## API

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/api/blog` | articles publiés, sans le texte (cache 60 s) |
| GET | `/api/blog/:slug` | un article publié, avec son texte |
| GET / POST | `/api/admin/blog` | tous les articles (et état de la reconstruction) / créer |
| PUT / DELETE | `/api/admin/blog/:id` | modifier (champs partiels, `status`) / supprimer |
| POST | `/api/admin/blog/image` | photo d'article (multipart `file`, `small`, `width`, `height`) |
| GET / POST | `/api/admin/site-rebuild` | état / reconstruire maintenant |
