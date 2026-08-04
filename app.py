#   Fichier : app.py
#   Description : Serveur Flask pour le Jukebox Collaboratif, gérant les requêtes de recherche Apple Music et l'interaction avec le raccourci macOS "Jukebox"
#   Technologies : Python, Flask, Flask-CORS, Requests, macOS Shortcuts, Apple Music API
#   Auteur : GUIGGIA--MILON Luhan
#   Date de création : 04/08/2026


import urllib.parse
import re
import requests
import subprocess
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

APPLE_MUSIC_TOKEN = None

def get_apple_music_token():
    global APPLE_MUSIC_TOKEN
    if APPLE_MUSIC_TOKEN:
        return APPLE_MUSIC_TOKEN
    
    print("Récupération du token Apple Music...")
    headers = {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
    
    try:
        response = requests.get("https://music.apple.com/fr/browse", headers=headers)
        text = urllib.parse.unquote(response.text)
        
        jwt_pattern = r'(eyJ[a-zA-Z0-9_-]{15,}\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+)'
        
        html_match = re.search(jwt_pattern, text)
        if html_match:
            APPLE_MUSIC_TOKEN = html_match.group(1)
            print("Token trouvé directement dans le HTML !")
            return APPLE_MUSIC_TOKEN

        print("⚠️ Token absent du HTML. Analyse de TOUS les fichiers JavaScript...")
        script_urls = re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', text)
        
        for script_url in script_urls:
            if script_url.startswith('/'):
                full_url = f"https://music.apple.com{script_url}"
            elif script_url.startswith('http'):
                full_url = script_url
            else:
                continue
                
            if "analytics" in full_url or "metrics" in full_url:
                continue

            try:
                js_resp = requests.get(full_url, headers=headers, timeout=5)
                js_match = re.search(jwt_pattern, js_resp.text)
                
                if js_match:
                    APPLE_MUSIC_TOKEN = js_match.group(1)
                    return APPLE_MUSIC_TOKEN
            except Exception:
                continue

        return None
        
    except Exception as e:
        print(f"❌ Erreur critique token : {e}")
        return None

@app.route('/search', methods=['GET'])
def search():
    query = request.args.get('q')
    if not query:
        return jsonify({"error": "Requête vide"}), 400

    token = get_apple_music_token()
    if not token:
        return jsonify({"error": "Impossible de s'authentifier auprès d'Apple Music"}), 500

    print(f"🔍 Recherche Apple Music pour : {query}")
    search_url = f"https://api.music.apple.com/v1/catalog/fr/search"
    headers = {
        "Authorization": f"Bearer {token}",
        "Origin": "https://music.apple.com"
    }
    params = {
        "term": query,
        "types": "songs",
        "limit": 20
    }

    try:
        response = requests.get(search_url, headers=headers, params=params)
        
        if response.status_code in [401, 403]:
            global APPLE_MUSIC_TOKEN
            APPLE_MUSIC_TOKEN = None
            return jsonify({"error": "Token expiré, relancez la recherche"}), 500
            
        response.raise_for_status()
        data = response.json()
        
        results = []
        songs = data.get('results', {}).get('songs', {}).get('data', [])
        
        for track in songs:
            attrs = track.get('attributes', {})
            cover_url = attrs.get('artwork', {}).get('url', '').replace('{w}', '300').replace('{h}', '300')
            
            results.append({
                "id": track['id'],
                "title": attrs.get('name', 'Titre inconnu'),
                "artist": attrs.get('artistName', 'Artiste inconnu'),
                "cover": cover_url,
                "apple_url": attrs.get('url')
            })
            
        return jsonify(results), 200
        
    except Exception as e:
        print(f"❌ Erreur de recherche : {e}")
        return jsonify({"error": "Erreur serveur"}), 500


@app.route('/add-to-queue', methods=['POST'])
def add_to_queue():
    data = request.get_json()
    apple_url = data.get('apple_url') 

    if not apple_url:
        return jsonify({"error": "URL manquante"}), 400

    print(f"\n🚀 Ajout via le raccourci Jukebox : {apple_url}")

    try:
        process = subprocess.run(
            ["shortcuts", "run", "Jukebox"], 
            input=apple_url, 
            text=True, 
            capture_output=True
        )

        if process.returncode != 0:
            print(f"❌ Erreur macOS : {process.stderr.strip()}")
            return jsonify({"error": f"Le raccourci a échoué: {process.stderr.strip()}"}), 500
        
        return jsonify({"message": "Ajouté !"}), 200

    except Exception as e:
        print(f"❌ Erreur serveur /add-to-queue: {e}")
        return jsonify({"error": "Erreur serveur"}), 500


@app.route('/queue', methods=['GET'])
def get_queue():
    print("\n📋 Demande de récupération du morceau en cours...")
    try:
        script = '''
        tell application "Music"
            if player state is playing then
                set trackName to name of current track
                set artistName to artist of current track
                return trackName & " - " & artistName
            else
                return ""
            end if
        end tell
        '''
        
        process = subprocess.run(
            ["osascript", "-e", script], 
            capture_output=True, 
            text=True
        )

        current_track = process.stdout.strip()
        tracks = [current_track] if current_track else []

        return jsonify(tracks), 200

    except Exception as e:
        print(f"❌ Erreur interne /queue: {e}")
        return jsonify({"error": "Erreur serveur"}), 500


if __name__ == '__main__':
    print("🚀 Serveur Jukebox démarré...")
    app.run(host='0.0.0.0', port=5001, debug=True)