# KOVA V2 — Configuration rapide (5 étapes)

Par défaut, **KOVA fonctionne à 100 % en mode local (`localStorage`)** sans aucune base de données.
Pour activer la synchronisation cloud Supabase quand tu le souhaites :

1. **Créer le projet Supabase** : rendez-vous sur [supabase.com](https://supabase.com), crée un projet gratuit et récupère `Project URL` + `anon public key` (*Settings → API*).
2. **Désactiver *Confirm email*** : dans *Authentication → Providers → Email*, désactive **Confirm email** (les pseudos sont mappés en interne vers `pseudo@kova-app.com`, aucun email réel n'est envoyé).
3. **Exécuter le schéma SQL** : ouvre *SQL Editor*, colle le contenu de `supabase/schema.sql` et clique sur **Run** (les 3 tables sont créées avec **RLS** actif).
4. **Ajouter les 2 GitHub Secrets** : dans *Settings → Secrets and variables → Actions* du repo GitHub, ajoute `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.
5. **Activer GitHub Pages** : dans *Settings → Pages*, choisis **Source : GitHub Actions**, puis lance un push sur `main` (ou relance le workflow `Deploy KOVA V2 to GitHub Pages`).
