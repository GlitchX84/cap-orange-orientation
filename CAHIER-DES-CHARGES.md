# Cap Orange — cahier des charges

## Objectif

Créer une application de course d’orientation à Orange (Vaucluse) pour un événement de 40 élèves, répartis en 4 équipes de 10.

## Utilisation par les équipes

- Une équipe joue depuis un téléphone.
- Les quatre équipes rejoignent la même course avec un code partagé.
- La progression de chaque équipe est enregistrée et synchronisée par un serveur commun.
- Chaque équipe reçoit un ordre de visite différent pour les monuments. Les équipes partent et reviennent toutes au stade du Rugby Club Orangeois, avenue de Nogent, 84100 Orange.
- Le stade sert uniquement de départ et d’arrivée : aucune question n’y est posée.
- La position GPS est demandée pour vérifier l’approche des balises. La précision GPS doit être affichée et le rayon de validation doit être réglable.
- Une réponse correcte débloque la prochaine balise de l’équipe.

## Monuments et questions

Le parcours comporte huit monuments :

1. Le théâtre antique
2. La cathédrale Notre-Dame
3. La colline Saint-Eutrope
4. L’arc de triomphe
5. La statue de Raimbaut d’Orange
6. La mairie d’Orange
7. Le musée d’Art et d’Histoire
8. L’église Saint-Florent

Prévoir quatre questions à choix multiple différentes par monument afin que chacune des quatre équipes puisse recevoir une variante distincte. Cela représente 32 questions, avec quatre réponses proposées et une bonne réponse par question.

## Espace enseignant

- Créer et gérer la course et son code d’accès.
- Ajouter, modifier, déplacer et supprimer les balises.
- Préparer les quatre variantes de question par monument et choisir leurs bonnes réponses.
- Définir le rayon GPS de validation.
- Consulter la progression des équipes.

## Hébergement nécessaire

La version utilisée par les équipes doit être publiée en HTTPS et reliée à un service partagé pour enregistrer les équipes, les parcours attribués, les questions et les réponses. La solution envisagée est une interface hébergée sur Cloudflare Pages et un backend Supabase.

## État actuel

Le prototype de démonstration comprend une carte, un mode enseignant, des questions de démonstration et un suivi GPS en direct. Les données sont encore conservées dans le navigateur : le code de course commun, les parcours différents garantis, les variantes de questions par équipe et leur synchronisation ne sont pas encore connectés à un serveur.
