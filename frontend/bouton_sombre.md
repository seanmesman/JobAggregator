# Bouton sombre

Ce fichier explique l'implémentation du mode sombre dans le frontend.

## Structure

- `src/context/ThemeContext.tsx`
  - Fournit un contexte React qui expose `isDark` et `toggleTheme`.
  - Sauvegarde la préférence dans `localStorage`.
  - Ajoute ou retire la classe CSS `dark-mode` sur l'élément root (`document.documentElement`).

- `src/components/Layout.tsx`
  - Affiche le bouton de bascule dans la barre de navigation principale.
  - Le bouton utilise `useTheme()` pour changer le thème.

- `src/pages/LoginPage.tsx` et `src/pages/RegisterPage.tsx`
  - Affichent aussi un bouton de bascule sur les pages d'authentification.
  - Exécutent la même logique de changement de thème via `toggleTheme`.

- `src/index.css`
  - Définit les variables CSS pour le thème clair dans `:root`.
  - Définit les variables CSS sombres dans `:root.dark-mode`.
  - Le style du bouton est simple et uniforme entre les pages.

## Fonctionnement

1. L'utilisateur clique sur le bouton.
2. `toggleTheme()` inverse l'état `isDark`.
3. Le `useEffect` dans `ThemeProvider` met à jour `localStorage` et la classe CSS.
4. Les couleurs de l'application changent grâce aux variables CSS.

## Résultat

- Fonctionne sur toutes les pages protégées via le layout.
- Fonctionne sur les pages de connexion et d'inscription.
- La préférence est mémorisée entre les visites.
