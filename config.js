// Fichier : config.js
// Description : Logique frontend de la page de configuration (PIN, modération, raccourci, liste noire)

const { t, apiFetch, setAdminToken, clearAdminToken } = window.JukeboxI18n;

// Vues & verrouillage PIN
const pinLockViewEl = document.getElementById('pinLockView');
const configContentViewEl = document.getElementById('configContentView');
const lockConfigBtn = document.getElementById('lockConfigBtn');
const pinUnlockForm = document.getElementById('pinUnlockForm');
const pinUnlockInput = document.getElementById('pinUnlockInput');
const pinUnlockBtn = document.getElementById('pinUnlockBtn');
const pinLockErrorEl = document.getElementById('pinLockError');

// Raccourci macOS
const shortcutNameInputEl = document.getElementById('shortcutNameInput');
const availableShortcutsListEl = document.getElementById('availableShortcutsList');
const checkShortcutBtn = document.getElementById('checkShortcutBtn');
const shortcutStatusPillEl = document.getElementById('shortcutStatusPill');
const shortcutStatusDetailEl = document.getElementById('shortcutStatusDetail');
const shortcutGuideEl = document.getElementById('shortcutGuide');

// Sécurité PIN
const securityStatusPillEl = document.getElementById('securityStatusPill');
const newPinInputEl = document.getElementById('newPinInput');
const savePinBtn = document.getElementById('savePinBtn');
const disablePinRowEl = document.getElementById('disablePinRow');
const disablePinBtn = document.getElementById('disablePinBtn');

// Modération & anti-abus
const modCooldownEnabledEl = document.getElementById('modCooldownEnabled');
const modCooldownSecondsEl = document.getElementById('modCooldownSeconds');
const modCooldownRowEl = document.getElementById('modCooldownRow');
const modDuplicateEnabledEl = document.getElementById('modDuplicateEnabled');
const modDuplicateMinutesEl = document.getElementById('modDuplicateMinutes');
const modDuplicateRowEl = document.getElementById('modDuplicateRow');
const modDurationEnabledEl = document.getElementById('modDurationEnabled');
const modDurationMinutesEl = document.getElementById('modDurationMinutes');
const modDurationRowEl = document.getElementById('modDurationRow');
const modBlockExplicitEl = document.getElementById('modBlockExplicit');
const modStatsTextEl = document.getElementById('modStatsText');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');

// Liste noire & messages
const blacklistEnabledEl = document.getElementById('blacklistEnabled');
const blacklistInputEl = document.getElementById('blacklistInput');
const addBlacklistBtn = document.getElementById('addBlacklistBtn');
const blacklistTagsEl = document.getElementById('blacklistTags');
const blacklistCountEl = document.getElementById('blacklistCount');
const blacklistMsgFrEl = document.getElementById('blacklistMsgFr');
const blacklistMsgEnEl = document.getElementById('blacklistMsgEn');
const saveConfigBtn = document.getElementById('saveConfigBtn');
const resetConfigBtn = document.getElementById('resetConfigBtn');
const configStatusEl = document.getElementById('configStatus');

let configState = {
    shortcut_name: 'Jukebox',
    pin_enabled: false,
    blacklist_enabled: true,
    blacklist: [],
    blacklist_message: { fr: '', en: '' },
    moderation: {
        cooldown_enabled: false,
        cooldown_seconds: 120,
        duplicate_protection_enabled: true,
        duplicate_window_minutes: 60,
        max_duration_enabled: true,
        max_duration_minutes: 8,
        block_explicit: false
    },
    moderation_stats: {
        recent_tracks_count: 0,
        active_cooldowns_count: 0
    }
};

let isUnlocked = false;
let isDirty = false;
let statusTimeout = null;

function setStatus(message, type = '', autoClearMs = 0) {
    if (statusTimeout) {
        clearTimeout(statusTimeout);
        statusTimeout = null;
    }
    configStatusEl.textContent = message;
    configStatusEl.className = 'status-message';
    if (type) {
        configStatusEl.classList.add(`status-${type}`);
    }
    if (autoClearMs > 0) {
        statusTimeout = setTimeout(() => {
            if (!isDirty) {
                configStatusEl.textContent = '';
                configStatusEl.className = 'status-message';
            }
        }, autoClearMs);
    }
}

function markDirty() {
    isDirty = true;
    setStatus(t('config_unsaved'), 'muted');
}

function showLockView(errorMsg = '') {
    isUnlocked = false;
    pinLockViewEl.hidden = false;
    configContentViewEl.hidden = true;
    lockConfigBtn.hidden = true;
    pinLockErrorEl.textContent = errorMsg;
    pinUnlockInput.value = '';
    pinUnlockInput.focus();
}

function showConfigView() {
    isUnlocked = true;
    pinLockViewEl.hidden = true;
    configContentViewEl.hidden = false;
    pinLockErrorEl.textContent = '';
    lockConfigBtn.hidden = !configState.pin_enabled;
}

function renderSecurity() {
    const enabled = Boolean(configState.pin_enabled);
    securityStatusPillEl.className = enabled ? 'status-pill pill-ok' : 'status-pill pill-muted';
    securityStatusPillEl.textContent = t(enabled ? 'security_pill_on' : 'security_pill_off');
    savePinBtn.textContent = t(enabled ? 'security_update_btn' : 'security_enable_btn');
    disablePinRowEl.hidden = !enabled;
    lockConfigBtn.hidden = !(isUnlocked && enabled);
}

function renderModerationStats() {
    const stats = configState.moderation_stats || { recent_tracks_count: 0, active_cooldowns_count: 0 };
    modStatsTextEl.textContent = t('mod_stats_text', {
        tracks: stats.recent_tracks_count ?? 0,
        cooldowns: stats.active_cooldowns_count ?? 0
    });
}

function syncModerationRowStates() {
    modCooldownRowEl.classList.toggle('is-disabled', !modCooldownEnabledEl.checked);
    modCooldownSecondsEl.disabled = !modCooldownEnabledEl.checked;

    modDuplicateRowEl.classList.toggle('is-disabled', !modDuplicateEnabledEl.checked);
    modDuplicateMinutesEl.disabled = !modDuplicateEnabledEl.checked;

    modDurationRowEl.classList.toggle('is-disabled', !modDurationEnabledEl.checked);
    modDurationMinutesEl.disabled = !modDurationEnabledEl.checked;
}

function renderModeration() {
    const mod = configState.moderation || {};
    modCooldownEnabledEl.checked = Boolean(mod.cooldown_enabled);
    modCooldownSecondsEl.value = mod.cooldown_seconds ?? 120;
    modDuplicateEnabledEl.checked = Boolean(mod.duplicate_protection_enabled);
    modDuplicateMinutesEl.value = mod.duplicate_window_minutes ?? 60;
    modDurationEnabledEl.checked = Boolean(mod.max_duration_enabled);
    modDurationMinutesEl.value = mod.max_duration_minutes ?? 8;
    modBlockExplicitEl.checked = Boolean(mod.block_explicit);
    syncModerationRowStates();
    renderModerationStats();
}

function renderShortcutStatus(data) {
    if (!data) {
        shortcutStatusPillEl.className = 'status-pill pill-muted';
        shortcutStatusPillEl.textContent = t('shortcut_pill_checking');
        shortcutStatusDetailEl.textContent = '';
        shortcutStatusDetailEl.className = 'shortcut-status-detail';
        return;
    }

    if (data.status === 'ok') {
        shortcutStatusPillEl.className = 'status-pill pill-ok';
        shortcutStatusPillEl.textContent = t('shortcut_pill_ok');
        shortcutStatusDetailEl.className = 'shortcut-status-detail detail-ok';
        shortcutStatusDetailEl.textContent = `✅ ${data.message || ''}`.trim();
        shortcutGuideEl.open = false;
    } else if (data.status === 'missing') {
        shortcutStatusPillEl.className = 'status-pill pill-missing';
        shortcutStatusPillEl.textContent = t('shortcut_pill_missing');
        shortcutStatusDetailEl.className = 'shortcut-status-detail detail-missing';
        shortcutStatusDetailEl.textContent = `⚠️ ${data.message || ''}`.trim();
        shortcutGuideEl.open = true;
    } else {
        shortcutStatusPillEl.className = 'status-pill pill-muted';
        shortcutStatusPillEl.textContent = t('shortcut_pill_error');
        shortcutStatusDetailEl.className = 'shortcut-status-detail detail-muted';
        shortcutStatusDetailEl.textContent = data.message || '';
    }

    if (Array.isArray(data.available_shortcuts)) {
        availableShortcutsListEl.innerHTML = '';
        data.available_shortcuts.forEach((name) => {
            const option = document.createElement('option');
            option.value = name;
            availableShortcutsListEl.appendChild(option);
        });
    }
}

async function checkShortcutStatus(nameOverride = null) {
    if (!isUnlocked) return;
    const targetName = (nameOverride !== null ? nameOverride : shortcutNameInputEl.value).trim();
    checkShortcutBtn.disabled = true;
    renderShortcutStatus(null);

    try {
        const query = targetName ? `?name=${encodeURIComponent(targetName)}` : '';
        const response = await apiFetch(`/api/shortcut-status${query}`, {
            method: 'GET',
            headers: { 'Accept': 'application/json' }
        });
        if (response.status === 401) {
            clearAdminToken();
            showLockView();
            return;
        }
        const data = await response.json();
        renderShortcutStatus(data);
    } catch (error) {
        console.error('Erreur vérification raccourci:', error);
        renderShortcutStatus({ status: 'error', message: '' });
    } finally {
        checkShortcutBtn.disabled = false;
    }
}

function renderBlacklistCount() {
    const count = configState.blacklist.length;
    if (count === 0) {
        blacklistCountEl.textContent = t('blacklist_count_zero');
    } else if (count === 1) {
        blacklistCountEl.textContent = t('blacklist_count_one');
    } else {
        blacklistCountEl.textContent = t('blacklist_count_many', { count });
    }
}

function renderBlacklist() {
    renderBlacklistCount();
    blacklistTagsEl.innerHTML = '';
    blacklistTagsEl.classList.toggle('is-disabled', !configState.blacklist_enabled);

    if (configState.blacklist.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'blacklist-empty';
        empty.textContent = t('blacklist_empty');
        blacklistTagsEl.appendChild(empty);
        return;
    }

    configState.blacklist.forEach((term, index) => {
        const chip = document.createElement('span');
        chip.className = 'blacklist-tag';

        const label = document.createElement('span');
        label.textContent = term;

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'tag-remove-btn';
        removeBtn.textContent = '×';
        removeBtn.title = t('blacklist_remove_title');
        removeBtn.setAttribute('aria-label', `${t('blacklist_remove_title')} ${term}`);
        removeBtn.addEventListener('click', () => {
            configState.blacklist.splice(index, 1);
            markDirty();
            renderBlacklist();
        });

        chip.appendChild(label);
        chip.appendChild(removeBtn);
        blacklistTagsEl.appendChild(chip);
    });
}

function applyConfigData(data) {
    configState = {
        shortcut_name: data.shortcut_name || 'Jukebox',
        pin_enabled: Boolean(data.pin_enabled),
        blacklist_enabled: Boolean(data.blacklist_enabled),
        blacklist: Array.isArray(data.blacklist) ? [...data.blacklist] : [],
        blacklist_message: {
            fr: data.blacklist_message?.fr || '',
            en: data.blacklist_message?.en || ''
        },
        moderation: {
            cooldown_enabled: Boolean(data.moderation?.cooldown_enabled),
            cooldown_seconds: data.moderation?.cooldown_seconds ?? 120,
            duplicate_protection_enabled: data.moderation?.duplicate_protection_enabled ?? true,
            duplicate_window_minutes: data.moderation?.duplicate_window_minutes ?? 60,
            max_duration_enabled: data.moderation?.max_duration_enabled ?? true,
            max_duration_minutes: data.moderation?.max_duration_minutes ?? 8,
            block_explicit: Boolean(data.moderation?.block_explicit)
        },
        moderation_stats: data.moderation_stats || { recent_tracks_count: 0, active_cooldowns_count: 0 }
    };

    shortcutNameInputEl.value = configState.shortcut_name;
    blacklistEnabledEl.checked = configState.blacklist_enabled;
    blacklistMsgFrEl.value = configState.blacklist_message.fr;
    blacklistMsgEnEl.value = configState.blacklist_message.en;
    renderSecurity();
    renderModeration();
    renderBlacklist();
}

function addBlacklistTerm() {
    const raw = blacklistInputEl.value.trim();
    if (!raw) return;

    const exists = configState.blacklist.some(
        (item) => item.toLowerCase() === raw.toLowerCase()
    );
    if (exists) {
        setStatus(t('blacklist_duplicate'), 'error', 2500);
        blacklistInputEl.select();
        return;
    }

    configState.blacklist.push(raw);
    blacklistInputEl.value = '';
    markDirty();
    renderBlacklist();
    blacklistInputEl.focus();
}

async function loadConfig() {
    try {
        const response = await apiFetch('/api/config', {
            method: 'GET',
            headers: { 'Accept': 'application/json' }
        });
        if (response.status === 401) {
            clearAdminToken();
            showLockView();
            return;
        }
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        showConfigView();
        applyConfigData(data);
        isDirty = false;
        checkShortcutStatus(configState.shortcut_name);
    } catch (error) {
        console.error('Erreur chargement config:', error);
        showConfigView();
        setStatus(t('config_load_error'), 'error');
    }
}

async function initAuthAndLoad() {
    try {
        const response = await apiFetch('/api/auth/status', {
            method: 'GET',
            headers: { 'Accept': 'application/json' }
        });
        if (!response.ok) {
            await loadConfig();
            return;
        }
        const auth = await response.json();
        if (auth.pin_enabled && !auth.authenticated) {
            showLockView();
        } else {
            await loadConfig();
        }
    } catch (error) {
        console.error('Erreur vérification auth:', error);
        showConfigView();
        setStatus(t('config_load_error'), 'error');
    }
}

async function handleUnlock(e) {
    e.preventDefault();
    const pin = pinUnlockInput.value.trim();
    if (!pin) return;

    pinUnlockBtn.disabled = true;
    pinLockErrorEl.textContent = '';

    try {
        const response = await apiFetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pin })
        });
        const data = await response.json();
        if (!response.ok) {
            pinLockErrorEl.textContent = data.error || t('server_error');
            pinUnlockInput.select();
            return;
        }
        if (data.token) {
            setAdminToken(data.token);
        }
        await loadConfig();
    } catch (error) {
        console.error('Erreur unlock PIN:', error);
        pinLockErrorEl.textContent = t('server_unreachable');
    } finally {
        pinUnlockBtn.disabled = false;
    }
}

async function handleLock() {
    try {
        await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch (error) {
        console.error('Erreur logout:', error);
    } finally {
        clearAdminToken();
        showLockView();
    }
}

async function handleSavePin() {
    const newPin = newPinInputEl.value.trim();
    savePinBtn.disabled = true;

    try {
        const response = await apiFetch('/api/auth/pin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ enabled: true, new_pin: newPin })
        });
        const data = await response.json();
        if (response.status === 401) {
            clearAdminToken();
            showLockView(data.error || '');
            return;
        }
        if (!response.ok) {
            setStatus(t('error_prefix', { message: data.error || t('server_error') }), 'error');
            return;
        }
        if (data.token) {
            setAdminToken(data.token);
        }
        newPinInputEl.value = '';
        if (data.config) {
            configState.pin_enabled = Boolean(data.config.pin_enabled);
            renderSecurity();
        }
        setStatus(`✅ ${data.message || ''}`.trim(), 'success', 3000);
    } catch (error) {
        console.error('Erreur sauvegarde PIN:', error);
        setStatus(t('config_save_error'), 'error');
    } finally {
        savePinBtn.disabled = false;
    }
}

async function handleDisablePin() {
    if (!window.confirm(t('security_disable_confirm'))) {
        return;
    }
    disablePinBtn.disabled = true;

    try {
        const response = await apiFetch('/api/auth/pin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ enabled: false })
        });
        const data = await response.json();
        if (response.status === 401) {
            clearAdminToken();
            showLockView(data.error || '');
            return;
        }
        if (!response.ok) {
            setStatus(t('error_prefix', { message: data.error || t('server_error') }), 'error');
            return;
        }
        clearAdminToken();
        configState.pin_enabled = false;
        newPinInputEl.value = '';
        renderSecurity();
        setStatus(`✅ ${data.message || ''}`.trim(), 'success', 3000);
    } catch (error) {
        console.error('Erreur désactivation PIN:', error);
        setStatus(t('config_save_error'), 'error');
    } finally {
        disablePinBtn.disabled = false;
    }
}

async function handleClearHistory() {
    if (!window.confirm(t('mod_clear_confirm'))) {
        return;
    }
    clearHistoryBtn.disabled = true;

    try {
        const response = await apiFetch('/api/moderation/clear-history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        if (response.status === 401) {
            clearAdminToken();
            showLockView(data.error || '');
            return;
        }
        if (!response.ok) {
            setStatus(t('error_prefix', { message: data.error || t('server_error') }), 'error');
            return;
        }
        if (data.moderation_stats) {
            configState.moderation_stats = data.moderation_stats;
            renderModerationStats();
        }
        setStatus(`✅ ${data.message || ''}`.trim(), 'success', 3000);
    } catch (error) {
        console.error('Erreur clear history:', error);
        setStatus(t('config_save_error'), 'error');
    } finally {
        clearHistoryBtn.disabled = false;
    }
}

async function saveConfig() {
    saveConfigBtn.disabled = true;
    setStatus(t('saving'), 'muted');

    const payload = {
        shortcut_name: shortcutNameInputEl.value.trim() || 'Jukebox',
        blacklist_enabled: blacklistEnabledEl.checked,
        blacklist: configState.blacklist,
        blacklist_message: {
            fr: blacklistMsgFrEl.value.trim(),
            en: blacklistMsgEnEl.value.trim()
        },
        moderation: {
            cooldown_enabled: modCooldownEnabledEl.checked,
            cooldown_seconds: parseInt(modCooldownSecondsEl.value, 10) || 120,
            duplicate_protection_enabled: modDuplicateEnabledEl.checked,
            duplicate_window_minutes: parseInt(modDuplicateMinutesEl.value, 10) || 60,
            max_duration_enabled: modDurationEnabledEl.checked,
            max_duration_minutes: parseInt(modDurationMinutesEl.value, 10) || 8,
            block_explicit: modBlockExplicitEl.checked
        }
    };

    try {
        const response = await apiFetch('/api/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await response.json();

        if (response.status === 401) {
            clearAdminToken();
            showLockView(data.error || '');
            return;
        }

        if (!response.ok) {
            setStatus(t('error_prefix', { message: data.error || t('server_error') }), 'error');
            return;
        }

        if (data.config) {
            applyConfigData(data.config);
        }
        isDirty = false;
        setStatus(`✅ ${data.message || ''}`.trim(), 'success', 3000);
        checkShortcutStatus(configState.shortcut_name);
    } catch (error) {
        console.error('Erreur sauvegarde config:', error);
        setStatus(t('config_save_error'), 'error');
    } finally {
        saveConfigBtn.disabled = false;
    }
}

async function resetConfig() {
    if (!window.confirm(t('reset_confirm'))) {
        return;
    }

    resetConfigBtn.disabled = true;
    try {
        const response = await apiFetch('/api/config/reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();

        if (response.status === 401) {
            clearAdminToken();
            showLockView(data.error || '');
            return;
        }

        if (!response.ok) {
            setStatus(t('error_prefix', { message: data.error || t('server_error') }), 'error');
            return;
        }

        if (data.config) {
            applyConfigData(data.config);
        }
        isDirty = false;
        setStatus(`✅ ${data.message || ''}`.trim(), 'success', 3000);
        checkShortcutStatus(configState.shortcut_name);
    } catch (error) {
        console.error('Erreur réinitialisation config:', error);
        setStatus(t('config_save_error'), 'error');
    } finally {
        resetConfigBtn.disabled = false;
    }
}

// --- ÉVÉNEMENTS ---
pinUnlockForm.addEventListener('submit', handleUnlock);
lockConfigBtn.addEventListener('click', handleLock);
savePinBtn.addEventListener('click', handleSavePin);
newPinInputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        handleSavePin();
    }
});
disablePinBtn.addEventListener('click', handleDisablePin);

shortcutNameInputEl.addEventListener('input', () => {
    configState.shortcut_name = shortcutNameInputEl.value;
    markDirty();
});

checkShortcutBtn.addEventListener('click', () => {
    checkShortcutStatus(shortcutNameInputEl.value);
});

[modCooldownEnabledEl, modDuplicateEnabledEl, modDurationEnabledEl, modBlockExplicitEl].forEach((el) => {
    el.addEventListener('change', () => {
        syncModerationRowStates();
        markDirty();
    });
});

[modCooldownSecondsEl, modDuplicateMinutesEl, modDurationMinutesEl].forEach((el) => {
    el.addEventListener('input', markDirty);
});

clearHistoryBtn.addEventListener('click', handleClearHistory);

addBlacklistBtn.addEventListener('click', addBlacklistTerm);
blacklistInputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        addBlacklistTerm();
    }
});

blacklistEnabledEl.addEventListener('change', () => {
    configState.blacklist_enabled = blacklistEnabledEl.checked;
    markDirty();
    renderBlacklist();
});

blacklistMsgFrEl.addEventListener('input', () => {
    configState.blacklist_message.fr = blacklistMsgFrEl.value;
    markDirty();
});

blacklistMsgEnEl.addEventListener('input', () => {
    configState.blacklist_message.en = blacklistMsgEnEl.value;
    markDirty();
});

saveConfigBtn.addEventListener('click', saveConfig);
resetConfigBtn.addEventListener('click', resetConfig);

window.addEventListener('jukebox:langchange', () => {
    if (!isUnlocked) return;
    renderSecurity();
    renderModerationStats();
    renderBlacklist();
    checkShortcutStatus(shortcutNameInputEl.value);
    if (isDirty) {
        setStatus(t('config_unsaved'), 'muted');
    }
});

initAuthAndLoad();
