# Conventions Git

Ce projet suit les spécifications [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/).

---

## Commits

### Format

```text
<type>(<périmètre>): <description>

[corps du message]
```

### Types

| Type | Usage |
|---|---|
| `feat` | Ajout d'une nouvelle fonctionnalité |
| `fix` | Correction d'un bug |
| `docs` | Modifications de la documentation |
| `style` | Changements de formatage sans impact sur le code |
| `refactor` | Modification sans correction ni fonctionnalité |
| `perf` | Amélioration de la performance |
| `test` | Ajout ou correction de tests |
| `chore` | Maintenance, dépendances, configuration build |

### Périmètre (Scope)

Optionnel mais recommandé. Représente une partie spécifique du code : `ui`, `auth`, `api`, `utils`, etc.

### Description

Courte, claire, au présent de l'impératif — `ajoute` plutôt que `ajouté` ou `ajout`.

### Exemples

```bash
feat(ui): ajoute le support du mode sombre
fix(api): corrige l'erreur 500 lors de l'inscription
docs(readme): met à jour les instructions d'installation
```

```text
refactor(auth): simplifie la logique de connexion

- Déplacement de la validation dans un middleware
- Suppression des logs inutiles
```

### Règles d'or

1. **Atomicité** — un commit = un sujet.
2. **Fréquence** — commitez souvent, mais proprement.
3. **Langue** — messages en français.

---

## Branches

### Format

```
type/périmètre-description-courte
```

| Segment | Obligatoire | Description |
|---|---|---|
| `type` | Oui | Identique aux types de commits |
| `périmètre` | Recommandé | Zone du code concernée |
| `description-courte` | Oui | 2 à 4 mots slugifiés |

### Exemples par type

```bash
# Fonctionnalité
feat/ui-mode-sombre
feat/auth-connexion-google

# Correction de bug
fix/api-erreur-500-inscription
fix/ui-scroll-infini-mobile

# Refactorisation
refactor/auth-logique-connexion
refactor/utils-helpers-factorises

# Maintenance
chore/maj-dependances-q2
chore/config-eslint-mise-a-jour

# Documentation
docs/readme-installation
docs/api-endpoints-swagger

# Avec numéro de ticket (en suffixe)
feat/ui-mode-sombre-PROJ-42
fix/api-erreur-500-inscription-PROJ-87
```

### Règles de formatage

- **Minuscules uniquement** — jamais de majuscules.
- **Tiret `-` comme séparateur** — pas d'underscores `_`, pas d'espaces.
- **Pas d'accents ni de caractères spéciaux** — `mode-sombre` et non `mode_sombré`.
- **Pas de noms génériques** — `fix/bug`, `feat/wip` sont interdits.
- **Description courte** — 2 à 4 mots. Au-delà, la branche couvre probablement trop de choses.

### Règles d'or

1. **Lisibilité** — le nom de la branche doit se suffire à lui-même dans une liste.
2. **Atomicité** — une branche = un sujet.
3. **Cohérence** — le message du commit de merge (ou de la PR) doit pouvoir être dérivé directement du nom de la branche.
4. **Langue** — descriptions en français, sans accents.
