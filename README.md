# Jukebox

[Serveur de contrôle de file d'attente Apple Music via Flask et AppleScript](https://github.com/luhan-gui/apple-jukebox) pour macOS.

![Jukebox](images/img_jukebox.png)

## Langue / Language

- [Français](#version-française)
- [English](#english-version)

---

<a name="version-française"></a>
## Version Française

## À propos du projet

Ce projet a été conçu spécifiquement pour des événements ou des soirées : il permet à vos amis d'ajouter leur musique à la file d'attente depuis leur propre téléphone, sans avoir besoin d'accéder physiquement à votre Mac. De plus, cela évite qu'ils n'aient le contrôle total sur le logiciel de musique (pas de possibilité de mettre en pause, de passer un titre ou de modifier le volume), leur seule permission étant l'ajout de morceaux à la liste "Ensuite". Plus aucun mec gênant ne gâchera ta soirée !

## Documentation 

Utilisation du framework Python [Flask](https://flask.palletsprojects.com/) et de l'application native macOS **Raccourcis** (Shortcuts).

### Définition des fichiers Python et Frontend

- [app.py](app.py) : Programme principal gérant le serveur web Flask. Il traite les requêtes de l'utilisateur pour la recherche via l'API Apple Music, l'extraction du token d'authentification (scraping) et l'exécution du raccourci macOS via `subprocess`.

- [app.js](static/js/app.js) : Script JavaScript frontend gérant l'interface utilisateur, l'affichage des résultats de recherche et l'envoi des requêtes d'ajout à la file d'attente vers le backend.

- [style.scss](static/css/style.scss) : Fichier de feuilles de style SCSS définissant la mise en page et l'aspect visuel de l'interface du Jukebox.

### Routes API et Logique

- [/search](app.py) : Route GET agissant comme moteur de recherche. Elle génère dynamiquement le token JWT depuis l'interface web d'Apple Music et retourne les résultats (titre, artiste, pochette, URL).

- [/add-to-queue](app.py) : Route POST exécutant le raccourci macOS "Jukebox" en lui passant l'URL du morceau pour l'ajouter à la file d'attente.

- [/queue](app.py) : Route GET interrogeant directement l'application Musique en AppleScript pour récupérer les métadonnées (Titre - Artiste) du morceau en cours de lecture.

### Configuration du Raccourci Apple

Pour que l'ajout à la file d'attente fonctionne, un raccourci macOS nommé **Jukebox** doit être configuré sur la machine hôte.

![Configuration du Raccourci Jukebox](images/raccourci.png)

Ce raccourci doit respecter la structure suivante :
1. **Recevoir** `Texte` depuis `Actions rapides`.
2. **Obtenir les URL** de `Entrée de raccourci`.
3. **Ajouter** `URL` à `Ensuite` dans la file d'attente.
4. **Arrêter et générer** (Ajouter à la file d'attente).

## Configuration

- [.gitignore](.gitignore) : Fichier d'exclusion pour bloquer l'envoi des dossiers d'environnement virtuel Python (`venv/`, `__pycache__/`, `.env`) sur le dépôt Git.

- [requirements.txt](requirements.txt) : Fichier listant les dépendances nécessaires au fonctionnement du serveur (Flask, Flask-CORS, requests).

## Lancement et utilisation

1. **Configuration de l'IP :** Avant de lancer le projet, ouvrez le fichier `app.js` et modifiez la constante contenant l'adresse IP pour y renseigner l'adresse IP locale de votre Mac (par exemple `192.168.1.x`). Cela est indispensable pour que les autres appareils sur le réseau puissent communiquer avec le serveur Flask.
2. Ouvrir un terminal et naviguer vers le dossier du projet.
3. Installer les dépendances nécessaires en exécutant `pip install -r requirements.txt`.
4. Lancer le serveur backend en exécutant la commande `python app.py`.
5. Le serveur Jukebox démarre en local sur le port 5001.

Pour commencer, l'utilisateur est invité à ouvrir l'application web dans son navigateur via l'adresse IP configurée.
L'interface front-end s'affiche et permet d'entrer une requête de recherche textuelle.
En validant, le backend scrape un token valide et interroge le catalogue Apple Music en temps réel.
Les morceaux apparaissent sous forme de liste avec leurs pochettes.
En cliquant sur un titre, l'URL est envoyée à la route `/add-to-queue`.
Le serveur Flask exécute alors silencieusement le raccourci macOS en arrière-plan.
Le morceau s'ajoute automatiquement à la file d'attente "Ensuite" de l'application Musique, sans ouvrir de nouvelles fenêtres ni interrompre la lecture en cours.

## À venir

La prochaine version de Jukebox inclura :
*   Une page de configuration dédiée pour l'application web.
*   Un système de gestion des langues.

#### Développé par GUIGGIA--MILON Luhan

---

<a name="english-version"></a>
## English Version

## About the Project

This project was specifically designed for parties or gatherings: it allows your friends to add their music to the queue from their own phones, without needing physical access to your Mac. Furthermore, it prevents them from having full control over the music software (no ability to pause, skip a track, or change the volume), their only permission being to add songs to the "Up Next" list.

## Documentation 

Utilization of the Python [Flask](https://flask.palletsprojects.com/) framework and the native macOS **Shortcuts** application.

### Definition of Python and Frontend Files

- [app.py](app.py) : Main script managing the Flask web server. Handles user requests for Apple Music API searches, authentication token extraction (scraping), and macOS shortcut execution via `subprocess`.

- [app.js](app.js) : Frontend JavaScript file managing the user interface, rendering search results, and sending queue addition requests to the backend.

- [style.scss](static/css/style.scss) : SCSS stylesheet defining the layout and visual appearance of the Jukebox interface.

### API Routes and Logic

- [/search](app.py) : GET route acting as a search engine. Dynamically generates the JWT token from the Apple Music web interface and returns results (title, artist, cover, URL).

- [/add-to-queue](app.py) : POST route executing the "Jukebox" macOS shortcut, passing the track URL to append it to the Up Next queue.

- [/queue](app.py) : GET route querying the Music app directly via AppleScript to retrieve metadata (Title - Artist) for the currently playing track.

### Apple Shortcut Configuration

For the queue addition to function properly, a macOS shortcut named **Jukebox** must be configured on the host machine.

This shortcut must follow this structure:
1. **Receive** `Text` from `Quick Actions`.
2. **Get URLs** from `Shortcut Input`.
3. **Add** `URL` to `Up Next` in the queue.
4. **Stop and output** (Add to queue).

## Configuration

- [.gitignore](.gitignore) : Exclusion file blocking Python virtual environment folders (`venv/`, `__pycache__/`, `.env`) from being tracked in Git.

- [requirements.txt](requirements.txt) : File listing the dependencies required to run the server (Flask, Flask-CORS, requests).

## Launch and Use

1. **IP Configuration:** Before launching the project, open the `app.js` file and change the constant containing the IP address to your Mac's local IP address (e.g., `192.168.1.x`). This is necessary so other devices on the network can communicate with the Flask server.
2. Open a terminal and navigate to the project folder.
3. Install the required dependencies by running `pip install -r requirements.txt`.
4. Start the backend server by executing the command `python app.py`.
5. The Jukebox server starts locally on port 5001.

To start, the user is invited to open the web application in their browser via the configured IP address.
The frontend interface is displayed, allowing for text-based search queries.
Upon submitting, the backend scrapes a valid token and queries the Apple Music catalog in real-time.
Songs appear as a list with their cover art.
By clicking on a track, the URL is sent to the `/add-to-queue` route.
The Flask server then silently executes the macOS shortcut in the background.
The track is automatically added to the "Up Next" queue in the Music app, without opening any new windows or interrupting the current playback.

## Upcoming Features

The next version of Jukebox will include:
*   A dedicated configuration page for the web application.
*   A localization/language system.

#### Developed by GUIGGIA--MILON Luhan
