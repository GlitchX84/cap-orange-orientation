# Configurer Cap Orange avec Supabase

L’application utilise déjà ton URL Supabase publique et ta clé publishable.

## 1. Créer les tables

Dans le tableau de bord Supabase :

1. Ouvre **SQL Editor**.
2. Clique sur **New query**.
3. Copie le contenu de [`supabase-setup.sql`](./supabase-setup.sql).
4. Lance la requête avec **Run**.

Le script crée le parcours `ORANGE84`, huit balises et les quatre ordres de parcours.

## 2. Utiliser l’application

Dans le mode parcours :

1. Renseigne le nom de l’équipe.
2. Garde le code `ORANGE84`.
3. Choisis l’équipe 1, 2, 3 ou 4.
4. Au clic sur une balise, l’équipe rejoint Supabase et récupère son propre ordre.

Les progressions sont enregistrées dans Supabase selon la table `teams`.

À la fin du parcours, l’application affiche aussi le temps total, la distance GPS, la vitesse moyenne et le détail des réponses bonnes ou mauvaises. Ces informations sont enregistrées dans `teams.started_at`, `teams.finished_at`, `teams.distance_meters`, `teams.speed_kmh` et `teams.answer_results`.

## Sécurité

Ne mets jamais la clé `service_role` dans ce site. La clé publishable est prévue pour être visible côté navigateur. Les règles actuelles sont volontairement simples pour un prototype ; pour l’événement réel, ajoute une authentification et des politiques RLS plus strictes.
