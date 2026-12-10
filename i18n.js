// Fichier : i18n.js
// Description : Gestion des langues (FR / EN), du thème (Dark / Light) et de l'URL API pour le Jukebox Collaboratif

(function () {
    const TRANSLATIONS = {
        fr: {
            page_title: "Jukebox Collaboratif",
            app_heading: "Apple Jukebox",
            now_playing: "En cours de lecture",
            loading: "Chargement...",
            nothing_playing: "Aucun morceau n'est joué.",
            search_placeholder: "Rechercher un morceau...",
            search_btn: "Rechercher",
            searching: "Recherche en cours...",
            no_results: "Aucun résultat trouvé.",
            error_prefix: "❌ Erreur : {message}",
            server_error: "Erreur serveur",
            server_unreachable: "❌ Impossible de contacter le serveur Flask.",
            adding_to_queue: "Ajout à la file d'attente...",
            added_success: "✅ Ajouté !",
            add_error_fallback: "Erreur lors de l'ajout",
            add_unreachable: "❌ Impossible d'ajouter le morceau.",
            prev_page: "Précédent",
            next_page: "Suivant",
            page_info: "Page {current} / {total}",
            cover_alt: "Pochette",
            add_track_title: "Ajouter à la file d'attente",
            config_link_title: "Configuration",
            theme_switch_title: "Changer le thème",

            config_page_title: "Configuration — Jukebox",
            config_heading: "Configuration",
            config_subtitle: "Les réglages sont enregistrés sur le serveur et partagés avec tous les invités.",
            back_to_jukebox: "← Jukebox",
            blacklist_title: "Liste noire",
            blacklist_desc: "Bloque la recherche de mots-clés, artistes, titres ou albums interdits.",
            blacklist_enabled_label: "Activer la liste noire",
            blacklist_input_placeholder: "Ajouter un mot, titre ou artiste...",
            blacklist_add_btn: "Ajouter",
            blacklist_empty: "Aucun terme dans la liste noire.",
            blacklist_count_zero: "0 terme bloqué",
            blacklist_count_one: "1 terme bloqué",
            blacklist_count_many: "{count} termes bloqués",
            blacklist_duplicate: "Ce terme est déjà dans la liste noire.",
            blacklist_remove_title: "Supprimer",
            blacklist_msg_title: "Message d'erreur",
            blacklist_msg_desc: "Message affiché lorsqu'un invité recherche un terme interdit.",
            blacklist_msg_fr_label: "Message en français (FR)",
            blacklist_msg_en_label: "Message en anglais (EN)",
            blacklist_msg_fr_placeholder: "Ex : pas de Sonic pour ce soir mdr",
            blacklist_msg_en_placeholder: "Ex : no Sonic tonight lol",
            save_btn: "Enregistrer",
            saving: "Enregistrement...",
            reset_btn: "Réinitialiser",
            reset_confirm: "Réinitialiser la liste noire et les messages par défaut ?",
            config_load_error: "❌ Impossible de charger la configuration.",
            config_save_error: "❌ Impossible d'enregistrer la configuration.",
            config_unsaved: "Modifications non enregistrées.",

            shortcut_title: "Raccourci macOS",
            shortcut_desc: "Utilisé pour ajouter silencieusement les morceaux à la file « Ensuite » d'Apple Music.",
            shortcut_name_label: "Nom du raccourci",
            shortcut_name_placeholder: "Ex : Jukebox",
            shortcut_check_btn: "Vérifier",
            shortcut_pill_checking: "Vérification...",
            shortcut_pill_ok: "Installé",
            shortcut_pill_missing: "Introuvable",
            shortcut_pill_error: "Indisponible",
            shortcut_guide_summary: "Comment configurer le raccourci dans macOS",
            shortcut_step_1: "Recevoir « Texte » depuis « Actions rapides ».",
            shortcut_step_2: "Obtenir les URL de « Entrée de raccourci ».",
            shortcut_step_3: "Ajouter « URL » à « Ensuite » dans la file d'attente.",
            shortcut_step_4: "Arrêter et générer (Ajouter à la file d'attente).",
            shortcut_img_alt: "Configuration du raccourci macOS Jukebox",

            qr_btn_title: "Afficher le QR Code",
            qr_modal_title: "Rejoindre le Jukebox",
            qr_modal_subtitle: "Scanne ce QR code depuis un téléphone connecté au même Wi-Fi.",
            qr_network_label: "Adresse réseau",
            qr_copy_btn: "Copier",
            qr_copied: "Copié !",
            qr_close_title: "Fermer",
            qr_load_error: "Impossible de charger le QR code.",

            explicit_badge_title: "Contenu explicite",
            track_too_long_badge: "Trop long",

            pin_lock_title: "Configuration protégée",
            pin_lock_desc: "Saisis le code PIN de l'hôte pour accéder aux réglages de la soirée.",
            pin_input_placeholder: "Code PIN...",
            pin_unlock_btn: "Déverrouiller",
            pin_lock_btn_title: "Verrouiller la configuration",

            security_title: "Sécurité — Code PIN",
            security_desc: "Protège la page de configuration pour éviter que les invités modifient la liste noire ou les réglages.",
            security_pill_on: "Protégé",
            security_pill_off: "Ouvert",
            security_new_pin_label: "Définir ou modifier le code PIN (4 à 20 caractères)",
            security_new_pin_placeholder: "Ex : 1234",
            security_enable_btn: "Activer le PIN",
            security_update_btn: "Modifier le PIN",
            security_disable_btn: "Désactiver le PIN",
            security_disable_confirm: "Désactiver la protection par code PIN sur la page de configuration ?",

            moderation_title: "Modération & anti-abus",
            moderation_desc: "Limite les abus pendant la soirée : délai par invité, doublons, durée maximale et contenu explicite.",
            mod_cooldown_label: "Cooldown par invité",
            mod_cooldown_unit: "secondes",
            mod_duplicate_label: "Anti-doublons",
            mod_duplicate_unit: "minutes",
            mod_duration_label: "Durée maximale d'un morceau",
            mod_duration_unit: "minutes",
            mod_explicit_label: "Bloquer les morceaux explicites (E)",
            mod_clear_history_btn: "Vider l'historique & délais",
            mod_clear_confirm: "Réinitialiser l'historique des doublons et tous les délais en cours ?",
            mod_stats_text: "{tracks} titre(s) mémorisé(s) · {cooldowns} délai(s) actif(s)"
        },
        en: {
            page_title: "Collaborative Jukebox",
            app_heading: "Apple Jukebox",
            now_playing: "Now playing",
            loading: "Loading...",
            nothing_playing: "No track is currently playing.",
            search_placeholder: "Search for a track...",
            search_btn: "Search",
            searching: "Searching...",
            no_results: "No results found.",
            error_prefix: "❌ Error: {message}",
            server_error: "Server error",
            server_unreachable: "❌ Unable to reach the Flask server.",
            adding_to_queue: "Adding to queue...",
            added_success: "✅ Added!",
            add_error_fallback: "Error while adding track",
            add_unreachable: "❌ Unable to add track.",
            prev_page: "Previous",
            next_page: "Next",
            page_info: "Page {current} / {total}",
            cover_alt: "Album cover",
            add_track_title: "Add to queue",
            config_link_title: "Settings",
            theme_switch_title: "Toggle theme",

            config_page_title: "Settings — Jukebox",
            config_heading: "Settings",
            config_subtitle: "Settings are saved on the server and shared with all connected guests.",
            back_to_jukebox: "← Jukebox",
            blacklist_title: "Blacklist",
            blacklist_desc: "Block searches matching forbidden keywords, artists, titles, or albums.",
            blacklist_enabled_label: "Enable blacklist",
            blacklist_input_placeholder: "Add a keyword, title, or artist...",
            blacklist_add_btn: "Add",
            blacklist_empty: "No terms in the blacklist.",
            blacklist_count_zero: "0 blocked terms",
            blacklist_count_one: "1 blocked term",
            blacklist_count_many: "{count} blocked terms",
            blacklist_duplicate: "This term is already in the blacklist.",
            blacklist_remove_title: "Remove",
            blacklist_msg_title: "Error message",
            blacklist_msg_desc: "Message displayed when a guest searches for a blocked term.",
            blacklist_msg_fr_label: "French message (FR)",
            blacklist_msg_en_label: "English message (EN)",
            blacklist_msg_fr_placeholder: "e.g. pas de Sonic pour ce soir mdr",
            blacklist_msg_en_placeholder: "e.g. no Sonic tonight lol",
            save_btn: "Save",
            saving: "Saving...",
            reset_btn: "Reset defaults",
            reset_confirm: "Reset the blacklist and messages to defaults?",
            config_load_error: "❌ Unable to load configuration.",
            config_save_error: "❌ Unable to save configuration.",
            config_unsaved: "Unsaved changes.",

            shortcut_title: "macOS Shortcut",
            shortcut_desc: "Used to silently add tracks to Apple Music's \"Up Next\" queue.",
            shortcut_name_label: "Shortcut name",
            shortcut_name_placeholder: "e.g. Jukebox",
            shortcut_check_btn: "Check",
            shortcut_pill_checking: "Checking...",
            shortcut_pill_ok: "Installed",
            shortcut_pill_missing: "Missing",
            shortcut_pill_error: "Unavailable",
            shortcut_guide_summary: "How to set up the shortcut on macOS",
            shortcut_step_1: "Receive \"Text\" from \"Quick Actions\".",
            shortcut_step_2: "Get URLs from \"Shortcut Input\".",
            shortcut_step_3: "Add \"URL\" to \"Up Next\" in the queue.",
            shortcut_step_4: "Stop and output (Add to queue).",
            shortcut_img_alt: "macOS Jukebox shortcut setup",

            qr_btn_title: "Show QR Code",
            qr_modal_title: "Join the Jukebox",
            qr_modal_subtitle: "Scan this QR code from a phone connected to the same Wi-Fi.",
            qr_network_label: "Network address",
            qr_copy_btn: "Copy",
            qr_copied: "Copied!",
            qr_close_title: "Close",
            qr_load_error: "Unable to load the QR code.",

            explicit_badge_title: "Explicit content",
            track_too_long_badge: "Too long",

            pin_lock_title: "Protected Settings",
            pin_lock_desc: "Enter the host PIN to access party settings.",
            pin_input_placeholder: "Enter PIN...",
            pin_unlock_btn: "Unlock",
            pin_lock_btn_title: "Lock settings",

            security_title: "Security — PIN Code",
            security_desc: "Protect the settings page so guests cannot change the blacklist or moderation rules.",
            security_pill_on: "Protected",
            security_pill_off: "Open",
            security_new_pin_label: "Set or change PIN (4 to 20 characters)",
            security_new_pin_placeholder: "e.g. 1234",
            security_enable_btn: "Enable PIN",
            security_update_btn: "Update PIN",
            security_disable_btn: "Disable PIN",
            security_disable_confirm: "Disable PIN protection on the settings page?",

            moderation_title: "Moderation & Anti-Abuse",
            moderation_desc: "Keep the party queue fair: guest cooldown, duplicate prevention, max track duration, and explicit filter.",
            mod_cooldown_label: "Guest cooldown",
            mod_cooldown_unit: "seconds",
            mod_duplicate_label: "Anti-duplicates",
            mod_duplicate_unit: "minutes",
            mod_duration_label: "Max track duration",
            mod_duration_unit: "minutes",
            mod_explicit_label: "Block explicit tracks (E)",
            mod_clear_history_btn: "Clear history & cooldowns",
            mod_clear_confirm: "Reset recent track history and all active cooldowns?",
            mod_stats_text: "{tracks} tracked song(s) · {cooldowns} active cooldown(s)"
        }
    };

    function resolveApiUrl() {
        if (window.location.protocol === 'file:') {
            return 'http://127.0.0.1:5001';
        }
        if (['5500', '5501'].includes(window.location.port)) {
            return `http://${window.location.hostname || '127.0.0.1'}:5001`;
        }
        return window.location.origin;
    }

    const API_URL = resolveApiUrl();

    function detectInitialLang() {
        const saved = localStorage.getItem('lang');
        if (saved === 'fr' || saved === 'en') {
            return saved;
        }
        const browserLang = (navigator.language || navigator.userLanguage || 'fr').toLowerCase();
        return browserLang.startsWith('fr') ? 'fr' : 'en';
    }

    let currentLang = detectInitialLang();

    function getLang() {
        return currentLang;
    }

    function t(key, vars = {}) {
        const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.fr;
        let text = dict[key] !== undefined ? dict[key] : (TRANSLATIONS.fr[key] || key);
        Object.keys(vars).forEach((varKey) => {
            text = text.replace(new RegExp(`\\{${varKey}\\}`, 'g'), vars[varKey]);
        });
        return text;
    }

    function applyTranslations() {
        document.documentElement.lang = currentLang;

        const pageTitleKey = document.body?.dataset?.pageTitleKey;
        if (pageTitleKey) {
            document.title = t(pageTitleKey);
        }

        document.querySelectorAll('[data-i18n]').forEach((el) => {
            el.textContent = t(el.dataset.i18n);
        });

        document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
            el.placeholder = t(el.dataset.i18nPlaceholder);
        });

        document.querySelectorAll('[data-i18n-title]').forEach((el) => {
            const label = t(el.dataset.i18nTitle);
            el.title = label;
            el.setAttribute('aria-label', label);
        });

        document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
            const isActive = btn.dataset.lang === currentLang;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-pressed', String(isActive));
        });
    }

    function setLang(lang) {
        if (lang !== 'fr' && lang !== 'en') return;
        if (lang === currentLang) return;
        currentLang = lang;
        localStorage.setItem('lang', lang);
        applyTranslations();
        window.dispatchEvent(new CustomEvent('jukebox:langchange', { detail: { lang } }));
    }

    function initTheme() {
        const toggleSwitch = document.querySelector('#checkbox');
        const currentTheme = localStorage.getItem('theme');

        if (currentTheme === 'light-mode') {
            document.body.classList.add('light-mode');
            if (toggleSwitch) {
                toggleSwitch.checked = true;
            }
        }

        if (toggleSwitch) {
            toggleSwitch.addEventListener('change', (e) => {
                if (e.target.checked) {
                    document.body.classList.add('light-mode');
                    localStorage.setItem('theme', 'light-mode');
                } else {
                    document.body.classList.remove('light-mode');
                    localStorage.setItem('theme', 'dark-mode');
                }
            });
        }
    }

    function initLangSwitcher() {
        document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
            btn.addEventListener('click', () => {
                setLang(btn.dataset.lang);
            });
        });
    }

    function copyTextToClipboard(text) {
        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(text);
        }
        return new Promise((resolve, reject) => {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.focus();
            textarea.select();
            try {
                document.execCommand('copy');
                resolve();
            } catch (err) {
                reject(err);
            } finally {
                document.body.removeChild(textarea);
            }
        });
    }

    function initQrModal() {
        const triggers = document.querySelectorAll('.qr-trigger-btn');
        if (triggers.length === 0) return;

        const overlay = document.createElement('div');
        overlay.id = 'qrModalOverlay';
        overlay.className = 'qr-modal-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        overlay.innerHTML = `
            <div class="qr-modal" role="dialog" aria-modal="true" aria-labelledby="qrModalTitle">
                <button type="button" class="qr-close-btn" id="qrCloseBtn" data-i18n-title="qr_close_title" title="Fermer" aria-label="Fermer">&times;</button>
                <h2 id="qrModalTitle" data-i18n="qr_modal_title">Rejoindre le Jukebox</h2>
                <p class="qr-modal-subtitle" data-i18n="qr_modal_subtitle">Scanne ce QR code depuis un téléphone connecté au même Wi-Fi.</p>
                <div class="qr-code-box" id="qrCodeBox">
                    <span class="qr-loading" data-i18n="loading">Chargement...</span>
                </div>
                <div class="qr-network-block">
                    <span class="qr-network-label" data-i18n="qr_network_label">Adresse réseau</span>
                    <div class="qr-url-row">
                        <code id="qrNetworkUrl" class="qr-url-text">...</code>
                        <button type="button" id="qrCopyBtn" class="btn-primary btn-compact qr-copy-btn" data-i18n="qr_copy_btn">Copier</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        const closeBtn = overlay.querySelector('#qrCloseBtn');
        const qrCodeBox = overlay.querySelector('#qrCodeBox');
        const qrNetworkUrl = overlay.querySelector('#qrNetworkUrl');
        const qrCopyBtn = overlay.querySelector('#qrCopyBtn');

        let currentNetworkUrl = '';
        let copyTimeout = null;

        function closeModal() {
            overlay.classList.remove('is-open');
            overlay.setAttribute('aria-hidden', 'true');
        }

        async function openModal() {
            overlay.classList.add('is-open');
            overlay.setAttribute('aria-hidden', 'false');
            qrCodeBox.innerHTML = `<span class="qr-loading">${t('loading')}</span>`;
            qrNetworkUrl.textContent = '...';
            qrCopyBtn.disabled = true;

            try {
                const response = await apiFetch('/api/network-info', {
                    method: 'GET',
                    headers: { 'Accept': 'application/json' }
                });
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                const data = await response.json();
                currentNetworkUrl = data.url || '';
                qrCodeBox.innerHTML = data.qr_svg || '';
                qrNetworkUrl.textContent = currentNetworkUrl;
                qrCopyBtn.disabled = !currentNetworkUrl;
            } catch (error) {
                console.error('Erreur chargement QR Code:', error);
                qrCodeBox.innerHTML = `<span class="qr-error">${t('qr_load_error')}</span>`;
                qrNetworkUrl.textContent = API_URL;
                currentNetworkUrl = API_URL;
                qrCopyBtn.disabled = false;
            }
        }

        triggers.forEach((btn) => btn.addEventListener('click', openModal));
        closeBtn.addEventListener('click', closeModal);
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                closeModal();
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && overlay.classList.contains('is-open')) {
                closeModal();
            }
        });

        qrCopyBtn.addEventListener('click', async () => {
            if (!currentNetworkUrl) return;
            try {
                await copyTextToClipboard(currentNetworkUrl);
                if (copyTimeout) clearTimeout(copyTimeout);
                qrCopyBtn.textContent = t('qr_copied');
                qrCopyBtn.classList.add('is-copied');
                copyTimeout = setTimeout(() => {
                    qrCopyBtn.textContent = t('qr_copy_btn');
                    qrCopyBtn.classList.remove('is-copied');
                }, 2000);
            } catch (err) {
                console.error('Erreur copie URL:', err);
            }
        });
    }

    const ADMIN_TOKEN_KEY = 'jukebox_admin_token';

    function getAdminToken() {
        return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
    }

    function setAdminToken(token) {
        if (token) {
            sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
        }
    }

    function clearAdminToken() {
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    }

    function apiFetch(path, options = {}) {
        const headers = new Headers(options.headers || {});
        headers.set('Accept-Language', currentLang);
        const adminToken = getAdminToken();
        if (adminToken) {
            headers.set('X-Admin-Token', adminToken);
        }
        return fetch(`${API_URL}${path}`, {
            credentials: 'include',
            ...options,
            headers
        });
    }

    window.JukeboxI18n = {
        API_URL,
        getLang,
        setLang,
        t,
        applyTranslations,
        apiFetch,
        getAdminToken,
        setAdminToken,
        clearAdminToken
    };

    document.addEventListener('DOMContentLoaded', () => {
        initTheme();
        initLangSwitcher();
        initQrModal();
        applyTranslations();
    });
})();
