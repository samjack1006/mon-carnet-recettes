# Mon Carnet de Recettes — première version

Application web progressive (PWA), gratuite, sans abonnement, avec stockage local dans le navigateur.

## Fonctions présentes
- Ajouter et modifier une recette manuellement.
- Importer une ou plusieurs photos dans une fiche.
- Conserver les recettes et photos dans IndexedDB sur l'appareil.
- Rechercher dans les titres, ingrédients, catégories, préparation et mots-clés.
- Filtrer par catégorie.
- Sélectionner des recettes et préparer une liste de courses.
- Partager le texte de la liste via la feuille de partage iOS, le copier ou l'exporter en .txt.
- Mise en cache pour utilisation hors connexion après première visite.

## Limites de cette première version
- Les photos manuscrites sont conservées, mais leur transcription OCR automatique n'est pas encore intégrée.
- La liste est partagée comme texte. Selon la version d'iOS, Rappels peut ne pas apparaître directement dans la feuille de partage; dans ce cas, copiez la liste et collez-la dans une nouvelle liste Rappels.
- Les données sont propres à chaque appareil/navigateur. Il n'y a pas de synchronisation iCloud automatique.
- Effacer les données du site dans Safari peut supprimer les recettes. Faites régulièrement un export/sauvegarde (fonction à ajouter dans la prochaine version).

## Mise en ligne gratuite avec GitHub Pages
1. Créez un compte GitHub si nécessaire.
2. Créez un dépôt public nommé `mon-carnet-recettes`.
3. Téléversez tous les fichiers de ce dossier à la racine du dépôt.
4. Dans le dépôt, ouvrez **Settings → Pages**.
5. Dans **Build and deployment**, choisissez **Deploy from a branch**, puis `main` et `/ (root)`, et enregistrez.
6. GitHub fournit une adresse HTTPS. Ouvrez-la dans Safari sur iPad et iPhone.
7. Dans Safari : bouton Partager → **Sur l’écran d’accueil** (ou **Ajouter à l’écran d’accueil**) → Ajouter.

## Important
- L'installation PWA exige HTTPS (GitHub Pages fournit HTTPS).
- Ne supprimez pas les données du site sans avoir sauvegardé vos recettes.
- Pour mettre à jour l'application, remplacez les fichiers sur GitHub. Si une ancienne version reste affichée, fermez puis rouvrez l'application.
