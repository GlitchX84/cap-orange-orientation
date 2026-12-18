# Cap Orange

Application web autonome pour créer et parcourir une course d’orientation à Orange (Vaucluse).

## Lancer l’application

Ouvrir `index.html` dans un navigateur moderne, ou servir le dossier avec un serveur HTTP local. La carte et ses tuiles nécessitent une connexion Internet. La géolocalisation du navigateur nécessite généralement HTTPS ou `localhost`.

## Utilisation

- **Parcours** : entrez un nom d’équipe, puis sélectionnez la balise disponible. Le navigateur demande l’accès à la localisation ; la question s’ouvre si l’appareil se trouve dans le rayon autorisé. Une bonne réponse débloque la balise suivante.
- **Suivi GPS** : le bouton de localisation active ou arrête le suivi en direct. Le point bleu indique la position rapportée par l’appareil, le cercle bleu la précision estimée ; la carte suit les déplacements tant que le suivi est actif.
- **Enseignant** : cliquez sur « Ajouter une balise », puis sur la carte pour la placer. Renseignez le nom, la question, quatre réponses, la bonne réponse et le rayon de validation. Les balises peuvent être modifiées, supprimées ou déplacées en faisant glisser leur repère sur la carte.
- **Importer / exporter** : utilisez les boutons du mode enseignant pour partager un fichier JSON du parcours entre appareils.
- **Supabase** : renseignez le code de course `ORANGE84`, le nom de l’équipe et son numéro 1 à 4. Consultez `SUPABASE-CONFIGURATION.md`, puis exécutez `supabase-setup.sql` dans SQL Editor pour créer les données et les quatre parcours.

## Limites du prototype

Les parcours et les scores sont stockés dans le navigateur (`localStorage`). L’import/export permet de transférer un parcours, mais il n’y a pas de synchronisation des scores entre les appareils. La vérification de position se fait dans le navigateur et n’est pas une protection anti-fraude garantie. Un serveur serait nécessaire pour authentifier les équipes, synchroniser les résultats et renforcer le contrôle.

Carte © OpenStreetMap contributors. Bibliothèque Leaflet, distribuée via unpkg.
