#   Fichier : app.py
#   Description : Serveur Flask pour le Jukebox Collaboratif, gérant les requêtes de recherche Apple Music, la configuration, la modération, l'i18n et l'interaction avec le raccourci macOS
#   Technologies : Python, Flask, Flask-CORS, Requests, macOS Shortcuts, Apple Music API
#   Auteur : GUIGGIA--MILON Luhan
#   Date de création : 04/08/2026


import copy
import functools
import hashlib
import hmac
import json
import math
import os
import re
import secrets
import socket
import subprocess
import time
import urllib.parse
import requests
from flask import Flask, Response, abort, jsonify, make_response, request, send_from_directory
from flask_cors import CORS
from qrcode_svg import generate_qr_svg

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_FILE = os.path.join(BASE_DIR, 'config.json')
SERVER_PORT = 5001

ADMIN_COOKIE_NAME = 'jukebox_admin_token'
ADMIN_SESSION_TTL = 12 * 3600  # 12 heures
PIN_MAX_ATTEMPTS = 5
PIN_LOCKOUT_SECONDS = 60
TRACK_CACHE_MAX_SIZE = 2000

ALLOWED_STATIC_FILES = {
    'app.js',
    'config.js',
    'i18n.js',
    'style.css',
    'style.css.map',
    'images/raccourci.png',
}

DEFAULT_CONFIG = {
    "shortcut_name": "Jukebox",
    "blacklist_enabled": True,
    "blacklist": [
        "sonic",
        "crush 40",
        "live and learn",
        "escape from the city",
        "city escape",
        "open your heart",
        "his world",
        "tomoya ohtani",
        "jun senoue",
        "reach for the stars",
        "fist bump",
        "undefeatable",
        "i'm here",
        "find your flame",
    ],
    "blacklist_message": {
        "fr": "pas de Sonic pour ce soir mdr",
        "en": "no Sonic tonight lol",
    },
    "pin_enabled": False,
    "pin_salt": "",
    "pin_hash": "",
    "moderation": {
        "cooldown_enabled": False,
        "cooldown_seconds": 120,
        "duplicate_protection_enabled": True,
        "duplicate_window_minutes": 60,
        "max_duration_enabled": True,
        "max_duration_minutes": 8,
        "block_explicit": False,
    },
}

MESSAGES = {
    "fr": {
        "empty_query": "Requête vide",
        "auth_error": "Impossible de s'authentifier auprès d'Apple Music",
        "token_expired": "Token expiré, relancez la recherche",
        "server_error": "Erreur serveur",
        "missing_url": "URL manquante",
        "shortcut_not_found": "Le raccourci macOS « {name} » est introuvable. Vérifiez la page Configuration.",
        "shortcut_failed": "Le raccourci « {name} » a échoué : {detail}",
        "shortcut_status_ok": "Raccourci « {name} » détecté et prêt.",
        "shortcut_status_missing": "Raccourci « {name} » introuvable dans l'application Raccourcis.",
        "shortcut_status_error": "Impossible de vérifier les raccourcis macOS.",
        "added": "Ajouté !",
        "unknown_title": "Titre inconnu",
        "unknown_artist": "Artiste inconnu",
        "invalid_config": "Format de configuration invalide",
        "config_saved": "Configuration enregistrée !",
        "config_reset": "Configuration réinitialisée par défaut !",
        "auth_required": "Code PIN requis pour accéder à la configuration.",
        "pin_invalid": "Code PIN incorrect.",
        "pin_too_short": "Le code PIN doit contenir entre 4 et 20 caractères.",
        "pin_too_many_attempts": "Trop de tentatives. Réessayez dans {time}.",
        "pin_unlocked": "Configuration déverrouillée !",
        "pin_locked": "Configuration verrouillée.",
        "pin_enabled_msg": "Protection par code PIN activée !",
        "pin_disabled_msg": "Protection par code PIN désactivée.",
        "explicit_blocked": "Les morceaux explicites sont désactivés pour cette soirée.",
        "track_too_long": "Morceau trop long (limite : {minutes} min).",
        "duplicate_recent_just_now": "Ce morceau vient tout juste d'être ajouté !",
        "duplicate_recent_minutes": "Ce morceau a déjà été ajouté il y a {minutes} min.",
        "cooldown_active": "Doucement ! Attends encore {time} avant d'ajouter un autre morceau.",
        "history_cleared": "Historique des ajouts et délais réinitialisés !",
    },
    "en": {
        "empty_query": "Empty search query",
        "auth_error": "Unable to authenticate with Apple Music",
        "token_expired": "Token expired, please search again",
        "server_error": "Server error",
        "missing_url": "Missing URL",
        "shortcut_not_found": "macOS shortcut \"{name}\" was not found. Check the Settings page.",
        "shortcut_failed": "Shortcut \"{name}\" failed: {detail}",
        "shortcut_status_ok": "Shortcut \"{name}\" detected and ready.",
        "shortcut_status_missing": "Shortcut \"{name}\" not found in the Shortcuts app.",
        "shortcut_status_error": "Unable to check macOS shortcuts.",
        "added": "Added!",
        "unknown_title": "Unknown title",
        "unknown_artist": "Unknown artist",
        "invalid_config": "Invalid configuration format",
        "config_saved": "Configuration saved!",
        "config_reset": "Configuration reset to defaults!",
        "auth_required": "PIN required to access settings.",
        "pin_invalid": "Incorrect PIN.",
        "pin_too_short": "PIN must be between 4 and 20 characters.",
        "pin_too_many_attempts": "Too many attempts. Try again in {time}.",
        "pin_unlocked": "Settings unlocked!",
        "pin_locked": "Settings locked.",
        "pin_enabled_msg": "PIN protection enabled!",
        "pin_disabled_msg": "PIN protection disabled.",
        "explicit_blocked": "Explicit tracks are disabled for this event.",
        "track_too_long": "Track is too long (limit: {minutes} min).",
        "duplicate_recent_just_now": "This track was just added!",
        "duplicate_recent_minutes": "This track was already added {minutes} min ago.",
        "cooldown_active": "Slow down! Please wait {time} before adding another track.",
        "history_cleared": "Recent track history and cooldowns cleared!",
    },
}

app = Flask(__name__)
CORS(app, supports_credentials=True)

APPLE_MUSIC_TOKEN = None

# État en mémoire pour la session en cours
ADMIN_SESSIONS = {}          # token -> expiry_ts
PIN_FAILED_ATTEMPTS = {}     # ip -> [timestamps]
TRACK_META_CACHE = {}        # apple_url -> {id, title, artist, duration_ms, explicit}
GUEST_LAST_ADD = {}          # ip -> last_add_ts
RECENT_ADDED_TRACKS = []     # [{track_id, apple_url, title, artist, added_at}]


def get_request_lang():
    lang = request.args.get('lang')
    if not lang and request.is_json:
        body = request.get_json(silent=True) or {}
        if isinstance(body, dict):
            lang = body.get('lang')

    if not lang:
        accept_lang = request.headers.get('Accept-Language', '')
        for part in accept_lang.split(','):
            code = part.split(';')[0].strip().lower()
            if code.startswith('en'):
                return 'en'
            if code.startswith('fr'):
                return 'fr'
        return 'fr'

    return 'en' if str(lang).strip().lower().startswith('en') else 'fr'


def t(key, lang=None, **kwargs):
    resolved_lang = lang or get_request_lang()
    template = MESSAGES.get(resolved_lang, MESSAGES['fr']).get(key, key)
    return template.format(**kwargs) if kwargs else template


def get_client_ip():
    forwarded = request.headers.get('X-Forwarded-For', '')
    if forwarded:
        first_ip = forwarded.split(',')[0].strip()
        if first_ip:
            return first_ip
    return request.remote_addr or 'unknown'


def format_remaining_time(seconds):
    total = max(1, int(math.ceil(seconds)))
    if total < 60:
        return f"{total}s"
    mins, secs = divmod(total, 60)
    if secs == 0:
        return f"{mins} min"
    return f"{mins} min {secs}s"


def clamp_int(value, default, minimum, maximum):
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        return default
    return max(minimum, min(maximum, parsed))


def hash_pin(pin, salt_hex):
    return hashlib.pbkdf2_hmac(
        'sha256',
        pin.encode('utf-8'),
        bytes.fromhex(salt_hex),
        100_000,
    ).hex()


def verify_pin(pin, cfg):
    salt = cfg.get('pin_salt') or ''
    stored_hash = cfg.get('pin_hash') or ''
    if not salt or not stored_hash:
        return False
    try:
        candidate = hash_pin(pin, salt)
    except ValueError:
        return False
    return hmac.compare_digest(candidate, stored_hash)


def prune_admin_sessions(now=None):
    current = now if now is not None else time.time()
    expired = [tok for tok, exp in ADMIN_SESSIONS.items() if exp <= current]
    for tok in expired:
        ADMIN_SESSIONS.pop(tok, None)


def create_admin_session():
    prune_admin_sessions()
    token = secrets.token_urlsafe(32)
    ADMIN_SESSIONS[token] = time.time() + ADMIN_SESSION_TTL
    return token


def get_request_admin_token():
    header_tok = request.headers.get('X-Admin-Token', '').strip()
    if header_tok:
        return header_tok
    cookie_tok = request.cookies.get(ADMIN_COOKIE_NAME, '').strip()
    return cookie_tok


def is_admin_authenticated(cfg=None):
    resolved_cfg = cfg if cfg is not None else load_config()
    if not resolved_cfg.get('pin_enabled'):
        return True
    token = get_request_admin_token()
    if not token:
        return False
    prune_admin_sessions()
    return token in ADMIN_SESSIONS


def require_admin(view_func):
    @functools.wraps(view_func)
    def wrapped(*args, **kwargs):
        cfg = load_config()
        if not is_admin_authenticated(cfg):
            lang = get_request_lang()
            return jsonify({
                "error": t("auth_required", lang),
                "auth_required": True,
            }), 401
        return view_func(*args, **kwargs)
    return wrapped


def prune_moderation_state(cfg, now=None):
    current = now if now is not None else time.time()
    mod = cfg.get('moderation', DEFAULT_CONFIG['moderation'])

    dup_window_sec = max(1, mod.get('duplicate_window_minutes', 60)) * 60
    RECENT_ADDED_TRACKS[:] = [
        entry for entry in RECENT_ADDED_TRACKS
        if (current - entry['added_at']) < dup_window_sec
    ]

    cooldown_sec = max(1, mod.get('cooldown_seconds', 120))
    expired_ips = [
        ip for ip, ts in GUEST_LAST_ADD.items()
        if (current - ts) >= cooldown_sec
    ]
    for ip in expired_ips:
        GUEST_LAST_ADD.pop(ip, None)


def get_moderation_stats(cfg):
    prune_moderation_state(cfg)
    return {
        "recent_tracks_count": len(RECENT_ADDED_TRACKS),
        "active_cooldowns_count": len(GUEST_LAST_ADD),
    }


def normalize_config(raw_config):
    cfg = copy.deepcopy(DEFAULT_CONFIG)
    if not isinstance(raw_config, dict):
        return cfg

    raw_shortcut = raw_config.get('shortcut_name')
    if isinstance(raw_shortcut, str) and raw_shortcut.strip():
        cfg['shortcut_name'] = raw_shortcut.strip()

    if isinstance(raw_config.get('blacklist_enabled'), bool):
        cfg['blacklist_enabled'] = raw_config['blacklist_enabled']

    if isinstance(raw_config.get('blacklist'), list):
        seen = set()
        cleaned = []
        for item in raw_config['blacklist']:
            if not isinstance(item, str):
                continue
            term = item.strip()
            key = term.lower()
            if term and key not in seen:
                seen.add(key)
                cleaned.append(term)
        cfg['blacklist'] = cleaned

    raw_msg = raw_config.get('blacklist_message')
    if isinstance(raw_msg, dict):
        for code in ('fr', 'en'):
            val = raw_msg.get(code)
            if isinstance(val, str) and val.strip():
                cfg['blacklist_message'][code] = val.strip()
    elif isinstance(raw_msg, str) and raw_msg.strip():
        cfg['blacklist_message']['fr'] = raw_msg.strip()
        cfg['blacklist_message']['en'] = raw_msg.strip()

    # Sécurité PIN
    if isinstance(raw_config.get('pin_salt'), str):
        cfg['pin_salt'] = raw_config['pin_salt']
    if isinstance(raw_config.get('pin_hash'), str):
        cfg['pin_hash'] = raw_config['pin_hash']
    if isinstance(raw_config.get('pin_enabled'), bool):
        cfg['pin_enabled'] = raw_config['pin_enabled'] and bool(cfg['pin_hash'] and cfg['pin_salt'])

    # Modération & anti-abus
    raw_mod = raw_config.get('moderation')
    if isinstance(raw_mod, dict):
        mod = cfg['moderation']
        if isinstance(raw_mod.get('cooldown_enabled'), bool):
            mod['cooldown_enabled'] = raw_mod['cooldown_enabled']
        mod['cooldown_seconds'] = clamp_int(
            raw_mod.get('cooldown_seconds'),
            DEFAULT_CONFIG['moderation']['cooldown_seconds'],
            5,
            3600,
        )
        if isinstance(raw_mod.get('duplicate_protection_enabled'), bool):
            mod['duplicate_protection_enabled'] = raw_mod['duplicate_protection_enabled']
        mod['duplicate_window_minutes'] = clamp_int(
            raw_mod.get('duplicate_window_minutes'),
            DEFAULT_CONFIG['moderation']['duplicate_window_minutes'],
            1,
            1440,
        )
        if isinstance(raw_mod.get('max_duration_enabled'), bool):
            mod['max_duration_enabled'] = raw_mod['max_duration_enabled']
        mod['max_duration_minutes'] = clamp_int(
            raw_mod.get('max_duration_minutes'),
            DEFAULT_CONFIG['moderation']['max_duration_minutes'],
            1,
            120,
        )
        if isinstance(raw_mod.get('block_explicit'), bool):
            mod['block_explicit'] = raw_mod['block_explicit']

    return cfg


def serialize_public_config(cfg):
    public_cfg = copy.deepcopy(cfg)
    public_cfg.pop('pin_salt', None)
    public_cfg.pop('pin_hash', None)
    public_cfg['pin_set'] = bool(cfg.get('pin_hash') and cfg.get('pin_salt'))
    public_cfg['moderation_stats'] = get_moderation_stats(cfg)
    return public_cfg


def load_config():
    if not os.path.exists(CONFIG_FILE):
        default_cfg = copy.deepcopy(DEFAULT_CONFIG)
        save_config(default_cfg)
        return default_cfg

    try:
        with open(CONFIG_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
        return normalize_config(data)
    except Exception as e:
        print(f"⚠️ Erreur lecture config.json ({e}), utilisation de la config par défaut.")
        return copy.deepcopy(DEFAULT_CONFIG)


def save_config(cfg):
    normalized = normalize_config(cfg)
    with open(CONFIG_FILE, 'w', encoding='utf-8') as f:
        json.dump(normalized, f, ensure_ascii=False, indent=2)
    return normalized


def get_blacklist_error_message(cfg, lang):
    messages = cfg.get('blacklist_message', {})
    return (
        messages.get(lang)
        or messages.get('fr')
        or DEFAULT_CONFIG['blacklist_message'][lang]
    )


def check_shortcut_status(shortcut_name=None):
    name = (shortcut_name or '').strip() or load_config().get('shortcut_name', DEFAULT_CONFIG['shortcut_name'])
    try:
        process = subprocess.run(
            ["shortcuts", "list"],
            capture_output=True,
            text=True,
            timeout=5,
        )
    except FileNotFoundError:
        return {
            "shortcut_name": name,
            "installed": False,
            "status": "error",
            "available_shortcuts": [],
            "error": "shortcuts CLI unavailable",
        }
    except Exception as e:
        return {
            "shortcut_name": name,
            "installed": False,
            "status": "error",
            "available_shortcuts": [],
            "error": str(e),
        }

    if process.returncode != 0:
        return {
            "shortcut_name": name,
            "installed": False,
            "status": "error",
            "available_shortcuts": [],
            "error": process.stderr.strip() or f"exit code {process.returncode}",
        }

    shortcuts = [line.strip() for line in process.stdout.splitlines() if line.strip()]
    installed = name in shortcuts
    return {
        "shortcut_name": name,
        "installed": installed,
        "status": "ok" if installed else "missing",
        "available_shortcuts": shortcuts,
    }


def cache_track_metadata(apple_url, meta):
    if not apple_url:
        return
    if len(TRACK_META_CACHE) >= TRACK_CACHE_MAX_SIZE and apple_url not in TRACK_META_CACHE:
        oldest_key = next(iter(TRACK_META_CACHE))
        TRACK_META_CACHE.pop(oldest_key, None)
    TRACK_META_CACHE[apple_url] = meta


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


# --- ROUTES FRONTEND ---

@app.route('/', methods=['GET'])
@app.route('/index.html', methods=['GET'])
def serve_index():
    return send_from_directory(BASE_DIR, 'index.html')


@app.route('/config', methods=['GET'])
@app.route('/config.html', methods=['GET'])
def serve_config_page():
    return send_from_directory(BASE_DIR, 'config.html')


@app.route('/<path:filename>', methods=['GET'])
def serve_frontend_asset(filename):
    if filename in ALLOWED_STATIC_FILES:
        return send_from_directory(BASE_DIR, filename)
    abort(404)


# --- ROUTES API AUTHENTIFICATION PIN ---

@app.route('/api/auth/status', methods=['GET'])
def auth_status():
    cfg = load_config()
    return jsonify({
        "pin_enabled": bool(cfg.get('pin_enabled')),
        "authenticated": is_admin_authenticated(cfg),
    }), 200


@app.route('/api/auth/login', methods=['POST'])
def auth_login():
    lang = get_request_lang()
    cfg = load_config()

    if not cfg.get('pin_enabled'):
        return jsonify({"authenticated": True, "message": t("pin_unlocked", lang)}), 200

    client_ip = get_client_ip()
    now = time.time()
    recent_attempts = [
        ts for ts in PIN_FAILED_ATTEMPTS.get(client_ip, [])
        if (now - ts) < PIN_LOCKOUT_SECONDS
    ]
    PIN_FAILED_ATTEMPTS[client_ip] = recent_attempts

    if len(recent_attempts) >= PIN_MAX_ATTEMPTS:
        remaining = PIN_LOCKOUT_SECONDS - (now - recent_attempts[0])
        return jsonify({
            "error": t("pin_too_many_attempts", lang, time=format_remaining_time(remaining)),
        }), 429

    data = request.get_json(silent=True) or {}
    pin = str(data.get('pin') or '').strip()

    if not verify_pin(pin, cfg):
        recent_attempts.append(now)
        PIN_FAILED_ATTEMPTS[client_ip] = recent_attempts
        return jsonify({"error": t("pin_invalid", lang)}), 401

    PIN_FAILED_ATTEMPTS.pop(client_ip, None)
    token = create_admin_session()
    resp = make_response(jsonify({
        "authenticated": True,
        "token": token,
        "message": t("pin_unlocked", lang),
    }), 200)
    resp.set_cookie(
        ADMIN_COOKIE_NAME,
        token,
        max_age=ADMIN_SESSION_TTL,
        httponly=True,
        samesite='Lax',
    )
    return resp


@app.route('/api/auth/logout', methods=['POST'])
def auth_logout():
    lang = get_request_lang()
    token = get_request_admin_token()
    if token:
        ADMIN_SESSIONS.pop(token, None)
    resp = make_response(jsonify({
        "authenticated": False,
        "message": t("pin_locked", lang),
    }), 200)
    resp.delete_cookie(ADMIN_COOKIE_NAME)
    return resp


@app.route('/api/auth/pin', methods=['POST'])
@require_admin
def update_pin():
    lang = get_request_lang()
    data = request.get_json(silent=True) or {}
    if not isinstance(data, dict) or not isinstance(data.get('enabled'), bool):
        return jsonify({"error": t("invalid_config", lang)}), 400

    cfg = load_config()
    enabled = data['enabled']
    new_pin = str(data.get('new_pin') or '').strip()

    if enabled:
        if new_pin:
            if len(new_pin) < 4 or len(new_pin) > 20:
                return jsonify({"error": t("pin_too_short", lang)}), 400
            salt = secrets.token_hex(16)
            cfg['pin_salt'] = salt
            cfg['pin_hash'] = hash_pin(new_pin, salt)
        elif not (cfg.get('pin_salt') and cfg.get('pin_hash')):
            return jsonify({"error": t("pin_too_short", lang)}), 400

        cfg['pin_enabled'] = True
        saved = save_config(cfg)
        token = create_admin_session()
        resp = make_response(jsonify({
            "message": t("pin_enabled_msg", lang),
            "pin_enabled": True,
            "token": token,
            "config": serialize_public_config(saved),
        }), 200)
        resp.set_cookie(
            ADMIN_COOKIE_NAME,
            token,
            max_age=ADMIN_SESSION_TTL,
            httponly=True,
            samesite='Lax',
        )
        return resp

    # Désactivation du PIN
    cfg['pin_enabled'] = False
    cfg['pin_salt'] = ''
    cfg['pin_hash'] = ''
    saved = save_config(cfg)
    ADMIN_SESSIONS.clear()
    resp = make_response(jsonify({
        "message": t("pin_disabled_msg", lang),
        "pin_enabled": False,
        "config": serialize_public_config(saved),
    }), 200)
    resp.delete_cookie(ADMIN_COOKIE_NAME)
    return resp


# --- ROUTES API CONFIGURATION, MODÉRATION & RACCOURCI ---

@app.route('/api/config', methods=['GET'])
@require_admin
def get_config():
    return jsonify(serialize_public_config(load_config())), 200


@app.route('/api/config', methods=['POST', 'PUT'])
@require_admin
def update_config():
    lang = get_request_lang()
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": t("invalid_config", lang)}), 400

    try:
        current = load_config()
        merged = copy.deepcopy(current)
        for key in ('shortcut_name', 'blacklist_enabled', 'blacklist', 'blacklist_message', 'moderation'):
            if key in data:
                merged[key] = data[key]
        saved = save_config(merged)
        return jsonify({
            "message": t("config_saved", lang),
            "config": serialize_public_config(saved),
        }), 200
    except Exception as e:
        print(f"❌ Erreur sauvegarde /api/config : {e}")
        return jsonify({"error": t("server_error", lang)}), 500


@app.route('/api/config/reset', methods=['POST'])
@require_admin
def reset_config():
    lang = get_request_lang()
    try:
        current = load_config()
        reset_payload = copy.deepcopy(DEFAULT_CONFIG)
        # Conserver la protection PIN actuelle lors d'une réinitialisation des réglages
        reset_payload['pin_enabled'] = current.get('pin_enabled', False)
        reset_payload['pin_salt'] = current.get('pin_salt', '')
        reset_payload['pin_hash'] = current.get('pin_hash', '')
        reset_cfg = save_config(reset_payload)
        return jsonify({
            "message": t("config_reset", lang),
            "config": serialize_public_config(reset_cfg),
        }), 200
    except Exception as e:
        print(f"❌ Erreur réinitialisation /api/config/reset : {e}")
        return jsonify({"error": t("server_error", lang)}), 500


@app.route('/api/moderation/clear-history', methods=['POST'])
@require_admin
def clear_moderation_history():
    lang = get_request_lang()
    RECENT_ADDED_TRACKS.clear()
    GUEST_LAST_ADD.clear()
    return jsonify({
        "message": t("history_cleared", lang),
        "moderation_stats": {
            "recent_tracks_count": 0,
            "active_cooldowns_count": 0,
        },
    }), 200


@app.route('/api/shortcut-status', methods=['GET'])
@require_admin
def shortcut_status():
    lang = get_request_lang()
    requested_name = request.args.get('name')
    result = check_shortcut_status(requested_name)
    status = result['status']

    if status == 'ok':
        result['message'] = t('shortcut_status_ok', lang, name=result['shortcut_name'])
    elif status == 'missing':
        result['message'] = t('shortcut_status_missing', lang, name=result['shortcut_name'])
    else:
        result['message'] = t('shortcut_status_error', lang)

    return jsonify(result), 200


@app.route('/api/network-info', methods=['GET'])
def network_info():
    info = get_network_info()
    return jsonify({
        **info,
        "qr_svg": generate_qr_svg(info["url"]),
    }), 200


@app.route('/api/qr.svg', methods=['GET'])
def qr_svg():
    info = get_network_info()
    svg = generate_qr_svg(info["url"])
    return Response(
        svg,
        mimetype='image/svg+xml',
        headers={'Cache-Control': 'no-store'},
    )


# --- ROUTES API JUKEBOX ---

@app.route('/search', methods=['GET'])
def search():
    lang = get_request_lang()
    query = request.args.get('q')
    if not query or not query.strip():
        return jsonify({"error": t("empty_query", lang)}), 400

    cfg = load_config()
    blacklist_enabled = cfg.get('blacklist_enabled', True)
    blacklist = [term.lower() for term in cfg.get('blacklist', []) if term.strip()]
    blacklist_msg = get_blacklist_error_message(cfg, lang)
    mod = cfg.get('moderation', DEFAULT_CONFIG['moderation'])

    query_lower = query.lower()

    if blacklist_enabled and any(mot_interdit in query_lower for mot_interdit in blacklist):
        return jsonify({"error": blacklist_msg}), 403

    token = get_apple_music_token()
    if not token:
        return jsonify({"error": t("auth_error", lang)}), 500

    print(f"🔍 Recherche Apple Music pour : {query}")

    search_url = "https://api.music.apple.com/v1/catalog/fr/search"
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
            return jsonify({"error": t("token_expired", lang)}), 500

        response.raise_for_status()
        data = response.json()

        results = []
        songs = data.get('results', {}).get('songs', {}).get('data', [])
        explicit_filtered = 0
        max_duration_ms = mod['max_duration_minutes'] * 60 * 1000

        for track in songs:
            attrs = track.get('attributes', {})
            title = attrs.get('name', t("unknown_title", lang))
            artist = attrs.get('artistName', t("unknown_artist", lang))
            album = attrs.get('albumName', '')
            apple_url = attrs.get('url')
            duration_ms = attrs.get('durationInMillis')
            is_explicit = (attrs.get('contentRating') or '').lower() == 'explicit'

            if blacklist_enabled and blacklist:
                is_forbidden = any(
                    mot_interdit in text.lower()
                    for text in [title, artist, album]
                    for mot_interdit in blacklist
                )
                if is_forbidden:
                    print(f"🚫 Tentative de contrebande bloquée : {title} par {artist}")
                    return jsonify({"error": blacklist_msg}), 403

            if mod.get('block_explicit') and is_explicit:
                explicit_filtered += 1
                continue

            too_long = bool(
                mod.get('max_duration_enabled')
                and isinstance(duration_ms, (int, float))
                and duration_ms > max_duration_ms
            )

            cache_track_metadata(apple_url, {
                "id": track.get('id'),
                "title": title,
                "artist": artist,
                "duration_ms": duration_ms,
                "explicit": is_explicit,
            })

            cover_url = attrs.get('artwork', {}).get('url', '').replace('{w}', '300').replace('{h}', '300')

            results.append({
                "id": track['id'],
                "title": title,
                "artist": artist,
                "cover": cover_url,
                "apple_url": apple_url,
                "duration_ms": duration_ms,
                "explicit": is_explicit,
                "too_long": too_long,
            })

        if songs and not results and explicit_filtered > 0:
            return jsonify({"error": t("explicit_blocked", lang)}), 403

        return jsonify(results), 200

    except Exception as e:
        print(f"❌ Erreur de recherche : {e}")
        return jsonify({"error": t("server_error", lang)}), 500


@app.route('/add-to-queue', methods=['POST'])
def add_to_queue():
    lang = get_request_lang()
    data = request.get_json(silent=True) or {}
    apple_url = data.get('apple_url')

    if not apple_url:
        return jsonify({"error": t("missing_url", lang)}), 400

    cfg = load_config()
    mod = cfg.get('moderation', DEFAULT_CONFIG['moderation'])
    now = time.time()
    client_ip = get_client_ip()
    prune_moderation_state(cfg, now)

    meta = TRACK_META_CACHE.get(apple_url, {})

    # 1. Filtre contenu explicite
    if mod.get('block_explicit') and meta.get('explicit'):
        return jsonify({"error": t("explicit_blocked", lang)}), 403

    # 2. Durée maximale
    if mod.get('max_duration_enabled'):
        duration_ms = meta.get('duration_ms')
        max_minutes = mod.get('max_duration_minutes', 8)
        if isinstance(duration_ms, (int, float)) and duration_ms > max_minutes * 60 * 1000:
            return jsonify({"error": t("track_too_long", lang, minutes=max_minutes)}), 403

    # 3. Anti-doublons
    if mod.get('duplicate_protection_enabled'):
        track_id = meta.get('id')
        for entry in RECENT_ADDED_TRACKS:
            same_url = entry['apple_url'] == apple_url
            same_id = bool(track_id and entry.get('track_id') == track_id)
            if same_url or same_id:
                elapsed_min = int((now - entry['added_at']) // 60)
                if elapsed_min < 1:
                    msg = t("duplicate_recent_just_now", lang)
                else:
                    msg = t("duplicate_recent_minutes", lang, minutes=elapsed_min)
                return jsonify({"error": msg}), 409

    # 4. Cooldown par invité (IP)
    if mod.get('cooldown_enabled'):
        last_ts = GUEST_LAST_ADD.get(client_ip)
        cooldown_sec = mod.get('cooldown_seconds', 120)
        if last_ts is not None:
            remaining = cooldown_sec - (now - last_ts)
            if remaining > 0:
                return jsonify({
                    "error": t("cooldown_active", lang, time=format_remaining_time(remaining)),
                    "retry_after": int(math.ceil(remaining)),
                }), 429

    shortcut_name = cfg.get('shortcut_name', DEFAULT_CONFIG['shortcut_name'])
    print(f"\n🚀 Ajout via le raccourci « {shortcut_name} » : {apple_url}")

    try:
        process = subprocess.run(
            ["shortcuts", "run", shortcut_name],
            input=apple_url,
            text=True,
            capture_output=True
        )

        if process.returncode != 0:
            detail = process.stderr.strip()
            print(f"❌ Erreur macOS : {detail}")
            status = check_shortcut_status(shortcut_name)
            if status['status'] == 'missing':
                return jsonify({"error": t("shortcut_not_found", lang, name=shortcut_name)}), 500
            return jsonify({"error": t("shortcut_failed", lang, name=shortcut_name, detail=detail)}), 500

        # Enregistrer l'ajout réussi pour le cooldown et l'anti-doublons
        GUEST_LAST_ADD[client_ip] = now
        RECENT_ADDED_TRACKS.append({
            "track_id": meta.get('id'),
            "apple_url": apple_url,
            "title": meta.get('title', ''),
            "artist": meta.get('artist', ''),
            "added_at": now,
        })

        return jsonify({"message": t("added", lang)}), 200

    except Exception as e:
        print(f"❌ Erreur serveur /add-to-queue: {e}")
        return jsonify({"error": t("server_error", lang)}), 500


@app.route('/queue', methods=['GET'])
def get_queue():
    lang = get_request_lang()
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
        return jsonify({"error": t("server_error", lang)}), 500


def get_local_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            if ip and not ip.startswith("127."):
                return ip
    except Exception:
        pass

    for iface in ("en0", "en1"):
        try:
            proc = subprocess.run(
                ["ipconfig", "getifaddr", iface],
                capture_output=True,
                text=True,
                timeout=2,
            )
            ip = proc.stdout.strip()
            if proc.returncode == 0 and ip and not ip.startswith("127."):
                return ip
        except Exception:
            continue

    try:
        ip = socket.gethostbyname(socket.gethostname())
        if ip and not ip.startswith("127."):
            return ip
    except Exception:
        pass

    return "127.0.0.1"


def get_network_info():
    ip = get_local_ip()
    port = SERVER_PORT

    req_host = (request.host or "").strip() if request else ""
    if req_host:
        host_part, _, port_part = req_host.partition(":")
        if port_part.isdigit():
            port = int(port_part)
        if ip == "127.0.0.1" and host_part and host_part not in ("127.0.0.1", "localhost"):
            ip = host_part

    url = f"http://{ip}" if port == 80 else f"http://{ip}:{port}"
    return {"ip": ip, "port": port, "url": url}


if __name__ == '__main__':
    cfg = load_config()
    local_ip = get_local_ip()
    sc_status = check_shortcut_status(cfg['shortcut_name'])

    print("🚀 Serveur Jukebox démarré...")
    print(f"🌐 Local   : http://127.0.0.1:{SERVER_PORT}")
    print(f"📱 Réseau  : http://{local_ip}:{SERVER_PORT}")
    print(f"⚙️  Config  : http://{local_ip}:{SERVER_PORT}/config")
    if cfg.get('pin_enabled'):
        print("🔒 Protection PIN activée sur /config.")

    if sc_status['installed']:
        print(f"✅ Raccourci macOS « {sc_status['shortcut_name']} » détecté et prêt.")
    elif sc_status['status'] == 'missing':
        print(f"⚠️  Raccourci macOS « {sc_status['shortcut_name']} » introuvable ! Créez-le dans l'app Raccourcis (aide sur /config).")
    else:
        print(f"⚠️  Impossible de vérifier le raccourci macOS « {sc_status['shortcut_name']} » ({sc_status.get('error', 'erreur inconnue')}).")

    app.run(host='0.0.0.0', port=SERVER_PORT, debug=True)
