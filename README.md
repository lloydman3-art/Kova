# KOVA V2

Web-app mobile-first de gestion de **reste à vivre** et d'**épargne étudiante multi-comptes**, pensée pour iPhone (`390×844`) et desktop.

## Points forts V2
- **Double Direction Artistique** : Mode Sombre *Obsidian OLED & Liquid Glass Néon* (8 thèmes néon, intensité réglable) + Mode Clair *Ceramic Porcelain & Jet-Black Obsidian* (Split Hero sans néon).
- **Pavé numérique universel `KovaNumpad`** : 100 % des saisies de montants sans clavier natif iOS (`+5 / +10 / +20 / +50`, virgule, appui long effacer, support clavier physique PC).
- **Multi-comptes cloisonnés** : `Bourse` et `Perso` par défaut, import/export JSON par compte **100 % rétro-compatible KOVA v1**.
- **Mode local par défaut + Supabase dormant** : fonctionne immédiatement en `localStorage` avec un bandeau discret « Mode local ». Voir [README_SETUP.md](./README_SETUP.md) pour brancher Supabase plus tard.
- **6 nouveautés V2** : Archives multi-mois & Comparateur, Météo de fin de cycle, Audit charges fixes (« Tester sans »), Recherche instantanée & `#tags`, Budgets Événements / Parenthèses, Bilan **Wrapped** en 4 cartes animées.

## Développement local
```bash
npm install
npm run dev
npm run build
```