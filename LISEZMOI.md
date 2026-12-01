# Site BIMtoolbox

Site statique (HTML + CSS + JavaScript, sans framework ni étape de compilation).
Tout le contenu qui change souvent (boutons, version, liens des formulaires, parcours) est lu depuis `donnees/`.

```
site/
├── index.html            la page (textes fixes : installation, licence, FAQ, lexique, mentions)
├── assets/styles.css     la mise en forme (thème clair / sombre compris ; palette dans :root en tête de fichier)
├── assets/app.js         ruban, catalogue, parcours, fiches : générés depuis les JSON
├── donnees/boutons.json  ★ boutons, panneaux, version de l'add-in, liens des formulaires
├── donnees/parcours.json ★ parcours « Par où commencer »
├── images/icones/        icônes des boutons (PNG 64 × 64)
├── images/logo/          logo et favicon
└── _headers              en-têtes HTTP pour Cloudflare (cache, sécurité)
```

## Lancer en local

Les données sont chargées avec `fetch`. Ouvrir `index.html` en double-cliquant ne suffit donc pas : il faut un petit serveur.

```bash
cd site
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000.

## Ajouter ou modifier un bouton

1. Déposer l'icône (PNG 64 × 64, fond transparent) dans `images/icones/`.
2. Ajouter une entrée dans `donnees/boutons.json`, à la place voulue dans la liste `boutons` (l'ordre du fichier est l'ordre d'affichage) :

   ```json
   {
     "id": "MonBouton",
     "nom": "Mon bouton",
     "panneau": "CVC-PLB",
     "icone": "images/icones/mon_bouton.png",
     "description": "Ce que fait le bouton. Phrases séparées par des points ; les « : » et « ; » deviennent des puces dans la fiche."
   }
   ```

   `panneau` doit reprendre exactement le `nom` d'un panneau de la liste `panneaux`.
3. Redéployer.

Le nombre de boutons (accroche, chiffres clés, encadré d'installation) est recalculé tout seul.

Pour ajouter un panneau : une entrée dans `panneaux` avec `nom`, `ordre`, `couleur` (couleur claire, comme celle du ruban Revit) et `description` (phrase de la carte « Quatre panneaux »).

## Changer la version de l'add-in

Modifier `version_addin` dans `donnees/boutons.json`, puis redéployer.

## Modifier les parcours « Par où commencer »

`donnees/parcours.json` : chaque parcours a un métier, un titre, une introduction et une liste d'étapes `["IdDuBouton", "Pourquoi l'utiliser à ce moment-là."]`.
Une étape dont l'id n'existe plus dans `boutons.json` est ignorée.

## Lien direct vers une fiche

`https://<adresse du site>/#outil-DetectionClash` ouvre directement la fiche du bouton (pratique pour répondre à une question sur WhatsApp).

## Déployer sur Cloudflare

Le dossier `site/` se déploie tel quel, sans compilation.

**Par dépôt de fichiers (Cloudflare Pages)** : tableau de bord Cloudflare → *Workers & Pages* → le projet → *Create deployment* → glisser le dossier `site/`.

**En ligne de commande** (avec un compte membre, pas les identifiants du propriétaire) :

```bash
npx wrangler pages deploy site --project-name=<nom-du-projet>
```

Si le site actuel est un *Worker* à assets statiques (adresse en `workers.dev`), pointer le répertoire `assets` du `wrangler.toml` sur `site/`, puis :

```bash
npx wrangler deploy
```

Après un déploiement, les JSON sont rafraîchis en 5 minutes au plus (voir `_headers`).

## Confidentialité

- Aucun cookie, aucune mesure d'audience. Le choix clair / sombre est gardé dans le `localStorage` du navigateur, sans rien envoyer.
- Les polices Geist et Geist Mono viennent de Google Fonts (mentionné dans les mentions légales).
  Pour éviter tout appel à Google, télécharger les fichiers `.woff2` dans `assets/fonts/`, les déclarer avec `@font-face` en tête de `styles.css`, et retirer les deux balises `fonts.googleapis.com` de `index.html` (et la phrase correspondante des mentions).
- Si une mesure d'audience est ajoutée un jour : préférer Cloudflare Web Analytics (sans cookie), sinon un bandeau de consentement devient obligatoire.
- Le site ne propose aucun téléchargement de l'add-in : le lien est envoyé par e-mail avec le code.
