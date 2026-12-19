# Gestion Intelligente des Déchets (Smart Waste Monitor)

Prototype IoT de suivi de poubelles connectées. Des capteurs mesurent le niveau
de remplissage, le gaz et les odeurs de chaque poubelle. Les mesures sont
enregistrées puis affichées sur un tableau de bord avec une carte et un ordre de
collecte.

**Objectif :** aider à collecter d'abord les poubelles les plus remplies, au lieu
de suivre des tournées fixes.

> **État du projet :** prototype de démonstration, prévu pour fonctionner sur un
> seul PC. Une partie de l'interface React est encore une maquette : voir
> [Fonctionnalités](#fonctionnalités).

![Vue d'ensemble de l'interface React](docs/react-overview.png)

## Architecture

```mermaid
flowchart LR
    A["Capteurs + PIC16F887<br/>(simulés sous Proteus)"] -->|port série| B[bridge.py]
    B -->|POST /api/telemetry| C["app.py<br/>API Python"]
    C <--> D[("SQLite<br/>readings.db")]
    C --> E["Page HTML<br/>127.0.0.1:8000"]
    C -->|proxy Vite| F["Interface React<br/>localhost:5173"]
```

Matériel prévu : PIC16F887, capteur à ultrasons, capteur de gaz (MQ-2 ou MQ136,
à confirmer) et GPS en option. Le projet Proteus et le code du microcontrôleur ne
sont pas dans ce dépôt.

## Arborescence

```text
.
├── Gestion-Intelligent-D-chets-main/
│   ├── app.py             # serveur HTTP, API et base SQLite
│   ├── bridge.py          # lit le port série et envoie les trames à l'API
│   ├── index.html         # tableau de bord HTML
│   ├── vendor/            # Leaflet en local
│   ├── design-figma.png   # maquette de référence
│   └── README.md          # notes Proteus et matériel (en anglais)
├── web/                   # interface React
│   └── src/
│       ├── pages/         # Overview, LiveMap, Bins, Routes, Notifications, Reports
│       ├── components/    # carte, menu, formulaire, etc.
│       └── api.js         # appels à l'API
├── docs/                  # captures d'écran
└── requirements.txt       # dépendance Python du pont série
```

## Technologies et prérequis

| Partie | Technologies |
|---|---|
| Backend | Python 3 (bibliothèque standard), SQLite |
| Pont série | pyserial |
| Frontend | React 19, React Router 7, Leaflet, Vite 8 |

À installer : [Python 3](https://www.python.org/downloads/) et
[Node.js](https://nodejs.org/) (version récente, avec npm). Une connexion Internet
est nécessaire pour afficher le fond de carte.

## Installation et lancement (Windows, PowerShell)

### 1. Récupérer le projet

```powershell
git clone https://github.com/Radouane-Zanda/Gestion-Intelligent-D-chets.git
cd Gestion-Intelligent-D-chets
```

### 2. Lancer le backend

```powershell
cd Gestion-Intelligent-D-chets-main
py app.py
```

Le tableau de bord HTML est sur <http://127.0.0.1:8000>. La base `readings.db` est
créée au premier lancement. Pour changer de port : `py app.py --port 8001` (il
faut alors adapter le proxy dans `web/vite.config.js`).

### 3. Lancer l'interface React

Dans une deuxième fenêtre, depuis la racine du projet :

```powershell
cd web
npm install
npm run dev
```

Ouvrir ensuite <http://localhost:5173>. Si PowerShell bloque `npm`, utiliser
`npm.cmd` à la place.

### 4. Ajouter des données

**Sans matériel :** cliquer sur « Demo readings » (React) ou « Lectures démo »
(page HTML). Quatre lectures de test sont ajoutées à la base.

**Avec Proteus ou un montage réel :** dans une troisième fenêtre, depuis la racine :

```powershell
py -m pip install -r requirements.txt
cd Gestion-Intelligent-D-chets-main
py bridge.py COM7 --baud 9600
```

Remplacer `COM7` par le port à lire. Avec Proteus, c'est l'autre extrémité de la
paire de ports virtuels reliée à COMPIM.

| Argument de `bridge.py` | Rôle | Valeur par défaut |
|---|---|---|
| `port` (obligatoire) | Port COM, ou `DEMO` pour envoyer une trame de test | – |
| `--baud` | Vitesse du port série | `9600` |
| `--url` | Adresse de l'API | `http://127.0.0.1:8000/api/telemetry` |

## Format des trames

Une trame par ligne, terminée par LF ou CRLF :

```text
BIN_ID=1;DIST=21;FILL=87;GAS=890;ODOR=1;
BIN_ID=2;DIST=96;FILL=54;GAS=512;ODOR=0;GPS=1;LAT=33.2355;LON=-8.5060;
```

| Champ | Signification | Valeurs |
|---|---|---|
| `BIN_ID` | Numéro de la poubelle | 1 à 65535 |
| `DIST` | Distance mesurée (cm) | 0 à 65535 |
| `FILL` | Remplissage (%) | 0 à 100 |
| `GAS` | Valeur brute du capteur de gaz (ADC, pas des ppm) | 0 à 1023 |
| `ODOR` | Alerte odeur | 0 ou 1 |
| `GPS` | Position disponible (facultatif) | 0 ou 1 |
| `LAT`, `LON` | Coordonnées, obligatoires si `GPS=1` | degrés décimaux |

## API

| Méthode | Route | Rôle | Succès |
|---|---|---|---|
| GET | `/api/readings` | 100 dernières lectures, toutes poubelles confondues | 200 |
| POST | `/api/telemetry` | Enregistrer une trame | 201 |
| GET | `/api/bins` | Lister les fiches des poubelles | 200 |
| POST | `/api/bins` | Créer une fiche | 201 |
| PUT | `/api/bins/{id}` | Modifier une fiche | 200 |
| DELETE | `/api/bins/{id}` | Supprimer une fiche | 200 |

Corps de `POST /api/telemetry` (`source` vaut `demo` ou `serial`) :

```json
{"source": "demo", "frame": "BIN_ID=1;DIST=21;FILL=87;GAS=890;ODOR=1;"}
```

Corps de `POST` et `PUT /api/bins` :

```json
{"number": 1, "address": "Rue Exemple", "lat": 33.23, "lon": -8.50}
```

`id` est l'identifiant de la fiche en base. Il est différent de `number`, le
numéro de la poubelle, qui correspond à `BIN_ID`.

Les erreurs ont la forme `{"error": "..."}` :

| Code | Cause |
|---|---|
| 400 | JSON, champ ou identifiant invalide, ou corps de plus de 2048 octets |
| 404 | Poubelle ou route inexistante |
| 409 | Numéro de poubelle déjà utilisé |

## Fonctionnalités

| Fonction | Page HTML | Interface React |
|---|---|---|
| Carte des poubelles et niveaux de remplissage | ✅ | ✅ |
| Ordre de collecte, des plus remplies aux moins remplies | ✅ | ✅ |
| Ajout, modification et suppression de poubelles | – | ✅ |
| Tableau et graphique des niveaux (Reports) | – | ✅ |
| Indicateurs calculés sur les lectures | ✅ | 🚧 chiffres fixes sur Overview |
| Filtre aujourd'hui / 7 jours / 30 jours | ✅ sur les 100 dernières lectures | 🚧 sans effet |
| Actualisation automatique | ✅ toutes les 3 s | 🚧 recharger la page |
| Notifications | ✅ compteur d'alertes | 🚧 activité récente fictive |
| Tournées, camions et distances (Routes) | – | 🚧 données fictives |

✅ fonctionne avec les données enregistrées · 🚧 maquette ou incomplet · – absent

Dans React, plusieurs boutons n'ont pas encore d'action : recherche du bandeau,
« New collection », « Plan route », « View optimized route », « View all » et
« Settings ».

## Captures d'écran

**Gestion des poubelles (React)**

![Page Bins](docs/react-bins.png)

**Tableau de bord HTML**

![Tableau de bord HTML](docs/page-html.png)

**Maquette de référence** (données d'exemple)

![Maquette de référence](Gestion-Intelligent-D-chets-main/design-figma.png)

## Limites connues

- **Sécurité :** aucune authentification. Le serveur n'écoute que sur `127.0.0.1`
  et ne doit pas être exposé sur Internet en l'état.
- L'ordre de collecte trie les poubelles par remplissage. Il ne calcule ni les
  distances ni les trajets routiers.
- L'API renvoie seulement les 100 dernières lectures, ce qui limite l'historique.
- Les seuils ne sont pas uniformes : 80 % pour les alertes, 85 % pour le rouge et
  le statut « Collection due ».
- Les textes citent Fort Portal et Rabat, alors que les coordonnées de démo sont à
  El Jadida.
- Le fond de carte de la page HTML (CARTO) demande maintenant une clé d'API. La
  carte React, basée sur OpenStreetMap, n'est pas concernée.
- Il n'y a pas encore de tests automatisés dans le dépôt.

## Pistes d'amélioration

1. Remplacer les données fictives de l'interface React par de vrais calculs.
2. Ajouter l'actualisation automatique et un historique complet par poubelle.
3. Uniformiser les seuils, la ville et la langue.
4. Ajouter des tests et une authentification.
5. Calculer de vraies tournées et envoyer des alertes par e-mail ou SMS.

## Crédits

Le code de départ vient du dépôt
[ahmed-id-machiche/Gestion-Intelligent-D-chets](https://github.com/ahmed-id-machiche/Gestion-Intelligent-D-chets).

Cartes : [Leaflet](https://leafletjs.com/) et
[OpenStreetMap](https://www.openstreetmap.org/copyright).
