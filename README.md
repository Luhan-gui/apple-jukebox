<div align="center">

# 🎵 Apple Jukebox

**Jukebox collaboratif Apple Music pour vos soirées — propulsé par Flask, AppleScript et macOS Raccourcis.**

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.x-000000?style=for-the-badge&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![macOS](https://img.shields.io/badge/macOS-Music%20%2B%20Shortcuts-FA243C?style=for-the-badge&logo=apple&logoColor=white)](https://www.apple.com/macos/)
[![Languages](https://img.shields.io/badge/i18n-FR%20%7C%20EN-30D158?style=for-the-badge)](#langue--language)

<br>

![Aperçu de l'interface Jukebox](images/imgjukebox.png)

<br>

[🇫🇷 Version Française](#version-française) · [🇬🇧 English Version](#english-version)

</div>

---

<a name="version-française"></a>
## 🇫🇷 Version Française

### À propos du projet

**Apple Jukebox** a été conçu pour les soirées et événements : vos invités recherchent et ajoutent leurs morceaux directement depuis leur téléphone, sans jamais toucher à votre Mac. Ils ne peuvent ni mettre en pause, ni passer un titre, ni modifier le volume — leur seule permission est d'ajouter des sons dans la file **« Ensuite »** d'Apple Music.

> Plus aucun mec gênant ne gâchera ta soirée !

---

### ✨ Nouveautés & Fonctionnalités

- **🔍 Recherche Apple Music en temps réel** : résultats paginés avec pochettes, durée (`m:ss`), badge explicite **`E`** et validation par la touche `Entrée`.
- **📱 QR Code réseau intégré** : généré hors-ligne en SVG vectoriel, affichable en un clic depuis le site avec l'adresse réseau locale et un bouton **Copier**.
- **⚙️ Page de configuration dédiée (`/config`)** : réglages sauvegardés côté serveur (`config.json`) et partagés avec tous les invités connectés.
- **🔒 Protection par code PIN** : verrouillage optionnel de `/config` avec hachage `PBKDF2-HMAC-SHA256`, sessions sécurisées (`HttpOnly` + `X-Admin-Token`) et protection anti-brute-force.
- **🛡️ Modération & anti-abus** :
  - **Cooldown par invité (IP)** : délai configurable entre deux ajouts par appareil.
  - **Anti-doublons** : bloque les morceaux déjà ajoutés sur une fenêtre configurable, avec bouton de remise à zéro en un clic.
  - **Durée maximale** : empêche l'ajout de mixes ou pistes trop longues (vérification serveur + indicateur visuel).
  - **Filtre contenu explicite (`E`)** : masque et bloque les titres explicites pour les événements familiaux.
  - **Liste noire personnalisable** : gestion dynamique des mots-clés / artistes interdits (pré-remplie anti-Sonic) et messages d'erreur personnalisables en FR & EN.
- **⚡ Intégration Raccourci macOS améliorée** : nom du raccourci configurable avec autocomplétion, détection automatique au démarrage et vérification en direct depuis `/config`.
- **🌍 Multilingue (FR / EN) & Thème Dark / Light** : détection automatique de la langue du navigateur, sélecteur instantané (interface + messages backend) et thème synchronisé sur toutes les pages.
- **🚀 Zéro configuration d'IP** : Flask sert directement le frontend et détecte automatiquement l'URL de l'API.

---

### 🗂️ Architecture du projet

| Fichier | Rôle |
| --- | --- |
| [app.py](app.py) | Serveur Flask : frontend statique, API Apple Music, modération, auth PIN, détection du raccourci macOS et AppleScript (`current track`). |
| [qrcode_svg.py](qrcode_svg.py) | Générateur de QR Code SVG (ISO/IEC 18004) en Python pur, sans dépendance externe. |
| [index.html](index.html) & [app.js](app.js) | Interface principale : morceau en cours, recherche paginée, badges durée/explicite et ajout à la file. |
| [config.html](config.html) & [config.js](config.js) | Page de configuration dédiée : écran PIN, raccourci macOS, sécurité, modération et liste noire. |
| [i18n.js](i18n.js) | Module partagé : traductions FR / EN, thème Dark / Light, modale QR Code et résolution automatique de l'API. |
| [style.scss](style.scss) / [style.css](style.css) | Feuilles de style Dark & Light mode inspirées d'Apple Music. |
| `config.json` | Généré automatiquement au démarrage (ignoré par Git) pour persister la configuration locale. |

---

### 🔌 Routes API

| Méthode | Route | Protection | Description |
| --- | --- | --- | --- |
| `GET` | `/` · `/config` | Public | Sert l'application web et la page de configuration. |
| `GET` | `/search?q=...` | Public | Recherche Apple Music filtrée (liste noire, explicite, métadonnées durée). |
| `POST` | `/add-to-queue` | Public | Vérifie les règles de modération puis exécute le raccourci macOS configuré. |
| `GET` | `/queue` | Public | Récupère le morceau en cours de lecture via AppleScript. |
| `GET` | `/api/network-info` · `/api/qr.svg` | Public | Retourne l'adresse réseau locale du Mac et son QR Code SVG. |
| `GET` / `POST` | `/api/auth/status`, `/login`, `/logout`, `/pin` | PIN (sur `/pin`) | Gestion du verrouillage par code PIN de la page `/config`. |
| `GET` / `POST` | `/api/config` · `/api/config/reset` | PIN (si actif) | Lecture, mise à jour et réinitialisation de `config.json`. |
| `POST` | `/api/moderation/clear-history` | PIN (si actif) | Vide l'historique anti-doublons et les cooldowns actifs. |
| `GET` | `/api/shortcut-status` | PIN (si actif) | Vérifie via `shortcuts list` si le raccourci configuré est présent. |

---

### 🍎 Configuration du Raccourci macOS

Apple n'exposant pas la file « Ensuite » dans le dictionnaire AppleScript de Musique, l'ajout silencieux repose sur un raccourci macOS nommé **`Jukebox`** (nom modifiable dans `/config`).

![Configuration du Raccourci Jukebox](images/raccourci.png)

Structure du raccourci :
1. **Recevoir** `Texte` depuis `Actions rapides`.
2. **Obtenir les URL** de `Entrée de raccourci`.
3. **Ajouter** `URL` à `Ensuite` dans la file d'attente.
4. **Arrêter et générer** (Ajouter à la file d'attente).

---

### 🚀 Installation et lancement

1. Cloner le dépôt et installer les dépendances :
   ```bash
   pip install -r requirements.txt
   ```
2. Lancer le serveur Flask :
   ```bash
   python3 app.py
   ```
3. Au démarrage, le terminal affiche directement l'adresse réseau locale (ex. `http://192.168.1.x:5001`), l'URL de configuration (`/config`) et le statut du raccourci macOS.
4. Cliquez sur l'icône **QR Code** en haut de la page pour laisser vos invités rejoindre le Jukebox depuis leur téléphone sur le même Wi-Fi.

---

### 🗺️ Idées pour la suite

- Pré-écoute audio 30 secondes sur les résultats de recherche.
- Mini-lecteur live avec pochette et barre de progression.
- Historique des derniers ajouts avec pseudos (« Ajouté par… ») et export de fin de soirée.
- Mode Écran / TV plein écran (`/screen`) avec QR Code permanent.
- Système de **Vote to Skip** et télécommande Hôte protégée par PIN.

#### Développé par GUIGGIA--MILON Luhan

---

<a name="english-version"></a>
## 🇬🇧 English Version

### About the Project

**Apple Jukebox** is built for parties and gatherings: your friends search and queue tracks from their own phones without ever touching your Mac. They cannot pause, skip, or change the volume — their only permission is appending songs to Apple Music's **"Up Next"** queue.

---

### ✨ What's New & Features

- **🔍 Real-Time Apple Music Search**: paginated results with artwork, duration (`m:ss`), Explicit **`E`** badge, and `Enter` key submission.
- **📱 Built-In Network QR Code**: generated completely offline as crisp vector SVG, accessible in one click with the local LAN URL and a **Copy** button.
- **⚙️ Dedicated Settings Page (`/config`)**: persisted server-side in `config.json` and shared across all guests.
- **🔒 PIN Protection**: optional lock screen for `/config` using `PBKDF2-HMAC-SHA256` hashing, `HttpOnly` + `X-Admin-Token` sessions, and brute-force throttling.
- **🛡️ Moderation & Anti-Abuse**:
  - **Guest Cooldown (per IP)**: configurable wait time between song requests.
  - **Anti-Duplicates**: blocks recently queued tracks within a configurable window, with one-click history reset.
  - **Max Track Duration**: blocks overly long mixes/tracks (server-enforced + visual badge).
  - **Explicit Content Filter (`E`)**: hides and blocks explicit tracks for family-friendly events.
  - **Custom Blacklist**: dynamic forbidden keyword/artist list with customizable FR & EN error messages.
- **⚡ Improved macOS Shortcut Integration**: customizable shortcut name with autocomplete, automatic startup detection, and live verification in `/config`.
- **🌍 Bilingual (FR / EN) & Dark / Light Mode**: automatic browser language detection, instant language switcher (frontend + backend messages), and synced theme.
- **🚀 Zero IP Configuration**: Flask serves the web app directly and automatically detects the API URL.

---

### 🗂️ Project Structure

| File | Purpose |
| --- | --- |
| [app.py](app.py) | Flask server: static frontend, Apple Music search, moderation, PIN auth, macOS shortcut check, and AppleScript (`current track`). |
| [qrcode_svg.py](qrcode_svg.py) | Pure-Python ISO/IEC 18004 SVG QR Code generator with zero extra dependencies. |
| [index.html](index.html) & [app.js](app.js) | Main web app: currently playing card, paginated search, duration/explicit badges, and queue addition. |
| [config.html](config.html) & [config.js](config.js) | Dedicated settings page: PIN lock screen, macOS shortcut, security, moderation, and blacklist management. |
| [i18n.js](i18n.js) | Shared module: FR / EN localization, Dark / Light theme, QR Code modal, and automatic API URL resolution. |
| [style.scss](style.scss) / [style.css](style.css) | Apple Music-inspired Dark & Light mode stylesheets. |
| `config.json` | Auto-generated on startup (Git-ignored) to store local host configuration. |

---

### 🔌 API Routes

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` · `/config` | Public | Serves the main app and the dedicated settings page. |
| `GET` | `/search?q=...` | Public | Searches Apple Music with blacklist, explicit filter, and duration metadata. |
| `POST` | `/add-to-queue` | Public | Enforces moderation rules and runs the configured macOS shortcut. |
| `GET` | `/queue` | Public | Fetches the currently playing track from Music.app via AppleScript. |
| `GET` | `/api/network-info` · `/api/qr.svg` | Public | Returns the host Mac's local network URL and SVG QR Code. |
| `GET` / `POST` | `/api/auth/status`, `/login`, `/logout`, `/pin` | PIN (for `/pin`) | PIN lock & session management for `/config`. |
| `GET` / `POST` | `/api/config` · `/api/config/reset` | PIN (if enabled) | Reads, updates, and resets `config.json`. |
| `POST` | `/api/moderation/clear-history` | PIN (if enabled) | Clears recent duplicate history and active guest cooldowns. |
| `GET` | `/api/shortcut-status` | PIN (if enabled) | Checks via `shortcuts list` whether the configured shortcut exists. |

---

### 🍎 macOS Shortcut Setup

Because Apple does not expose the "Up Next" queue in Music.app's AppleScript dictionary, silent background queuing uses a macOS shortcut named **`Jukebox`** (customizable in `/config`).

1. **Receive** `Text` from `Quick Actions`.
2. **Get URLs** from `Shortcut Input`.
3. **Add** `URL` to `Up Next` in the queue.
4. **Stop and output** (Add to queue).

---

### 🚀 Launch and Use

1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
2. Start the server:
   ```bash
   python3 app.py
   ```
3. The terminal prints your local network URL (e.g. `http://192.168.1.x:5001`), the settings URL (`/config`), and the macOS shortcut status.
4. Tap the **QR Code** button in the top bar so guests on the same Wi-Fi can scan and join immediately.

---

### 🗺️ Upcoming Ideas

- 30-second audio previews on search results.
- Live mini-player with cover art and progress bar.
- Party request history with guest nicknames ("Added by…") and end-of-night export.
- Fullscreen TV / iPad mode (`/screen`) with an always-visible QR Code.
- **Vote to Skip** and PIN-protected Host playback controls.

#### Developed by GUIGGIA--MILON Luhan
