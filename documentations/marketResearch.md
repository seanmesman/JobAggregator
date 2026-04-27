# Job Aggregator — Étude de Marché & Analyse Marketing

---

## 1. Contexte du Marché

### Le marché de l'emploi en France (2024-2025)

- **10,1 millions** d'offres d'emploi diffusées en France en 2025 (source : Jobfeed)
- **2 782 000** projets de recrutement en 2024, soit **-8,5%** par rapport à 2023 (source : France Travail)
- **7,4%** de taux de chômage en 2024 (source : INSEE)
- **57,4%** des recrutements sont jugés difficiles par les entreprises (source : BMO France Travail)
- **76%** des recruteurs citent le décalage entre candidatures et profils recherchés comme difficulté majeure (source : France Travail 2024)
- **47 jours** : délai médian d'un recrutement en France
- **80 000** postes dans le numérique non pourvus en France — le secteur tech reste le plus en tension
- **73%** des entreprises utilisent au moins 2 canaux de diffusion pour leurs offres en 2024 (vs 60% en 2019)

### Pourquoi ce marché justifie notre produit

Le marché de l'emploi est fragmenté : les offres sont dispersées sur de nombreuses plateformes, les candidats passent un temps considérable à trier des offres non pertinentes, et les recruteurs peinent à trouver des profils qualifiés. Un agrégateur avec scoring de compatibilité répond directement à ces deux douleurs.

---

## 2. Analyse des Concurrents

### Tableau comparatif

| Critère | LinkedIn | Indeed | Welcome to the Jungle | WeLoveDevs | Notre plateforme |
|---|---|---|---|---|---|
| **Cible principale** | Tous profils | Tous profils | Jeunes actifs / startups | Profils tech uniquement | Profils tech (via WeLoveDevs) |
| **Agrégation multi-sources** | ❌ | ✅ (agrégateur) | ❌ | ❌ | ✅ (WeLoveDevs + source 2) |
| **Score de compatibilité** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Filtre par pertinence profil** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Alertes offres** | ✅ | ✅ | ✅ | ✅ | ✅ (>90%) |
| **Saisie des compétences** | ✅ (profil) | ❌ | ✅ (profil) | ✅ (profil) | ✅ (manuel) |
| **Transparence salaire** | Partielle | Partielle | ✅ (souvent affiché) | ✅ (obligatoire) | ✅ (selon source) |
| **Spécialisation tech** | ❌ | ❌ | Partielle | ✅ | ✅ |
| **API publique** | ❌ | ❌ | ❌ | ✅ (Epitech) | — |
| **Modèle freemium** | ✅ | ✅ | ✅ | Payant recruteurs | Gratuit candidat |

### Analyse détaillée par acteur

#### LinkedIn
- **Trafic** : leader mondial, plusieurs dizaines de millions d'utilisateurs en France
- **Points forts** : réseau professionnel, visibilité, recommandations basées sur le réseau
- **Limites** : pas de score de compatibilité, suggestions génériques, offres non triées par pertinence profil, bruit informationnel élevé
- **Positionnement** : généraliste réseau social RH

#### Indeed
- **Trafic** : 2e jobboard en France avec plusieurs millions de visites/mois (source : Semrush jan. 2025)
- **Points forts** : agrégateur multi-sources, volume d'offres très large, gratuit candidat
- **Limites** : aucun matching basé sur le profil, pas de scoring, qualité des offres variable, pas de spécialisation tech
- **Positionnement** : agrégateur généraliste à fort volume

#### Welcome to the Jungle
- **Trafic** : ~655 000 visites/mois organiques (source : Semrush jan. 2025)
- **Points forts** : présentation soignée des entreprises, forte culture marque employeur, bonne UX
- **Limites** : pas de scoring de compatibilité, pas d'agrégation, cible plutôt jeunes actifs startups, 40% des utilisateurs filtrent mais uniquement par type de contrat et télétravail
- **Positionnement** : jobboard qualitatif orienté marque employeur

#### WeLoveDevs
- **Trafic** : ~300 000 visiteurs/mois, ~20 000 profils tech actifs/mois
- **Points forts** : spécialisé tech, salaires affichés, QCMs techniques, communauté développeurs, API disponible
- **Limites** : pas de score de compatibilité côté candidat, pas d'agrégation externe, pas d'application mobile, pas d'alertes email sur matching profil
- **Positionnement** : jobboard communautaire tech de référence en France

---

## 3. Analyse des Besoins Utilisateurs

### Enquête Marketing (24 répondants, majorité juniors)

#### Attractivité des plateformes

*"Parmi ces sites, lequel trouvez-vous le plus attrayant ?"*

| Site/Plateforme | Nombre de votes | Pourcentage |
|-----------------|-----------------|-------------|
| LinkedIn        | 8               | 33,3%       |
| Indeed          | 11              | 45,8%       |
| WeLoveDevs      | 3               | 12,5%       |
| Monster         | 1               | 4,2%        |
| APEC            | 1               | 4,2%        |

**Indeed** domine (45,8%) pour sa simplicité et sa notoriété. **LinkedIn** suit (33,3%) pour le réseautage. **WeLoveDevs** reste peu connu malgré sa spécialisation tech.

#### Facilité de recherche

*"Avez-vous du mal à trouver ce que vous recherchez, ou ce que vous valez ?"*

| Réponse | Nombre | Pourcentage |
|---------|--------|-------------|
| Oui     | 17     | 70,8%       |
| Non     | 7      | 29,2%       |

**70,8%** des répondants déclarent avoir des difficultés, dues au manque d'expérience, aux attentes floues sur les compétences valorisées, et à une méconnaissance des outils de recherche.

#### Pertinence d'une fonctionnalité IA

*"Pensez-vous qu'une fonctionnalité d'IA permettant de connaître les offres les plus compatibles serait pertinente ?"*

| Réponse | Nombre | Pourcentage |
|---------|--------|-------------|
| Oui     | 20     | 83,3%       |
| Non     | 4      | 16,7%       |

**Pour (83,3%)** : gain de temps, clarté des offres, moins de tri manuel.  
**Contre (16,7%)** : préférence pour le contrôle manuel, méfiance envers les algorithmes.

### Douleurs identifiées côté candidat

1. **Temps perdu** : lecture de nombreuses offres non pertinentes avant d'en trouver une adaptée
2. **Manque de visibilité sur la pertinence** : aucune plateforme existante n'affiche un score de compatibilité basé sur les compétences déclarées
3. **Fragmentation** : offres dispersées sur plusieurs plateformes, obligeant à des recherches multiples
4. **Absence de priorisation** : impossible de filtrer les offres par niveau de correspondance avec son profil
5. **Veille passive difficile** : sans alerte ciblée sur la compatibilité, le candidat doit revenir régulièrement sur les plateformes

### Douleurs identifiées côté recruteur

1. **Volume de candidatures non qualifiées** : 76% des recruteurs citent le décalage profil/annonce comme problème majeur
2. **Délais longs** : 47 jours en médiane pour un recrutement
3. **Manque d'outils de pré-sélection automatisée** basés sur les compétences réelles

---

## 4. Notre Solution : Score de Compatibilité des Offres

### Problème résolu

- **70,8%** des utilisateurs ont du mal à trouver des offres adaptées à leur profil
- Les plateformes actuelles ne fournissent pas d'indication claire sur la pertinence des offres pour chaque utilisateur
- Les utilisateurs, en particulier les juniors, manquent de repères pour évaluer leur adéquation avec une offre

### Solution proposée

Un **score de compatibilité** (ex : **"85% de compatibilité"**) est calculé et affiché pour chaque offre d'emploi, stage ou alternance. Ce score permet aux utilisateurs de :
- Identifier rapidement les offres les plus adaptées à leur profil
- Gagner du temps en évitant de postuler à des offres peu pertinentes
- Comprendre les critères de compatibilité pour améliorer leur profil

### Fonctionnement

1. **Profil utilisateur** : l'utilisateur renseigne ses compétences, technologies et préférences. Ces informations sont analysées par notre moteur IA.

2. **Ingestion automatique des offres** : les offres WeLoveDevs sont récupérées et analysées automatiquement en arrière-plan, à intervalle régulier.

3. **Calcul du score** : notre système compare le profil de l'utilisateur avec chaque offre et calcule un score de compatibilité (affiché en %).

4. **Affichage et filtrage** : les offres sont triées par score décroissant. L'utilisateur peut filtrer en dessous d'un seuil et recevoir des alertes sur les meilleures correspondances.

---

## 5. Proposition de Valeur

### Avantages différenciants

| Avantage | Description |
|---|---|
| **Score de compatibilité** | Chaque offre reçoit un score IA calculé à partir du profil de l'utilisateur — fonctionnalité absente chez tous les concurrents directs |
| **Filtre par score** | Le candidat peut n'afficher que les offres au-dessus d'un seuil défini (ex : >70%), réduisant drastiquement le temps de tri |
| **Agrégation ciblée tech** | Contrairement à Indeed (généraliste), notre agrégation est focalisée sur la tech via WeLoveDevs |
| **Alertes sur compatibilité** | Alertes déclenchées sur un seuil de score (>90%), pas sur des mots-clés génériques — unique sur le marché |
| **Page d'offres recommandées** | Vue personnalisée centralisée, triée par pertinence profil plutôt que par date de publication |

### Avantages clés pour l'utilisateur

- **Personnalisation** : chaque utilisateur voit un score adapté à son profil unique
- **Gain de temps** : réduction du temps passé à trier les offres non pertinentes
- **Confiance** : les utilisateurs savent pourquoi une offre est recommandée
- **Apprentissage** : identification des compétences ou critères manquants pour améliorer sa compatibilité

### Limites assumées (V1)

| Limitation | Justification |
|---|---|
| Pas d'explication du score | Simplification V1 — le candidat peut consulter l'offre manuellement |
| Pas de tracker de candidatures | Hors scope V1, priorité donnée au matching |
| Pas de parsing automatique du CV | Saisie manuelle des compétences pour garantir la fiabilité du scoring |
| Pas de comparaison côte à côte | Fonctionnalité identifiée pour une V2 |

### Public cible

- **Étudiants et juniors** : en recherche de stage ou premier emploi, souvent perdus face à la multitude d'offres
- **Utilisateurs expérimentés** : qui souhaitent optimiser leur recherche et cibler les offres les plus adaptées
- **Personnes en reconversion** : qui ont besoin d'outils clairs pour identifier les offres adaptées à leurs nouvelles compétences

---

## 6. Tendances du Marché

| Tendance | Impact sur notre produit |
|---|---|
| **Montée de l'IA dans le recrutement** | Valide notre approche de scoring automatisé basé sur les compétences |
| **Fragmentation des canaux** (73% des entreprises sur 2+ canaux) | Justifie l'agrégation multi-sources |
| **80 000 postes tech non pourvus en France** | Confirme la taille du marché cible |
| **57,4% des recrutements difficiles** | Le problème de matching est réel et non résolu par les outils existants |
| **Baisse de 8,5% des intentions d'embauche en 2024** | Marché plus sélectif = le scoring de pertinence devient encore plus stratégique pour les candidats |

---

## 7. Conclusion

Le marché des jobboards en France est dominé par des acteurs généralistes (Pôle Emploi, Indeed, LinkedIn) qui proposent du volume mais pas de personnalisation réelle, et par des acteurs spécialisés tech (WeLoveDevs, Welcome to the Jungle) qui proposent de la qualité mais sans scoring de compatibilité.

Notre plateforme se positionne sur le segment non couvert : **un agrégateur tech avec scoring de compatibilité basé sur le profil**, en s'appuyant sur l'API WeLoveDevs comme source de données de qualité.

La valeur principale est le **gain de temps pour le candidat** dans un marché où les offres sont nombreuses mais le matching reste manuel et chronophage — une douleur confirmée par **70,8%** des répondants à notre enquête et **83,3%** favorables à une solution IA.