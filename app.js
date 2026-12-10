// Fichier : app.js
// Description : Logique frontend de recherche, pagination, ajout à la file et affichage du morceau en cours

const { t, apiFetch } = window.JukeboxI18n;

const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('addBtn');
const statusMessage = document.getElementById('statusMessage');
const resultsContainer = document.getElementById('resultsContainer');
const paginationControls = document.getElementById('paginationControls');

// Variables d'état pour la pagination et la file
let allResults = [];
let hasSearched = false;
let currentPage = 1;
const itemsPerPage = 5;
let lastQueueTracks = null;

async function performSearch(e) {
    if (e) e.preventDefault();

    const query = searchInput.value.trim();
    if (!query) return;

    statusMessage.className = '';
    statusMessage.textContent = t('searching');
    resultsContainer.innerHTML = '';
    paginationControls.innerHTML = '';
    hasSearched = false;

    try {
        const response = await apiFetch(`/search?q=${encodeURIComponent(query)}`, {
            method: 'GET',
            headers: { 'Accept': 'application/json' }
        });

        const data = await response.json();

        if (response.ok) {
            statusMessage.textContent = '';
            allResults = data;
            hasSearched = true;
            currentPage = 1;
            renderPage();
        } else {
            statusMessage.className = 'status-error';
            statusMessage.textContent = t('error_prefix', {
                message: data.error || t('server_error')
            });
        }
    } catch (error) {
        console.error("Erreur Fetch:", error);
        statusMessage.className = 'status-error';
        statusMessage.textContent = t('server_unreachable');
    }
}

searchBtn.addEventListener('click', performSearch);
searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        performSearch(e);
    }
});

function formatDuration(durationMs) {
    if (typeof durationMs !== 'number' || !Number.isFinite(durationMs) || durationMs <= 0) {
        return '';
    }
    const totalSeconds = Math.floor(durationMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

// Fonction pour afficher une page spécifique
function renderPage() {
    resultsContainer.innerHTML = '';

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageResults = allResults.slice(startIndex, endIndex);

    if (pageResults.length === 0 && allResults.length === 0) {
        if (hasSearched) {
            statusMessage.className = '';
            statusMessage.textContent = t('no_results');
        }
        paginationControls.innerHTML = '';
        return;
    }

    pageResults.forEach((track) => {
        const card = document.createElement('div');
        card.className = track.too_long ? 'track-card is-too-long' : 'track-card';

        const img = document.createElement('img');
        img.src = track.cover;
        img.alt = t('cover_alt');
        img.className = 'track-cover';

        const info = document.createElement('div');
        info.className = 'track-info';

        const titleRow = document.createElement('div');
        titleRow.className = 'track-title-row';

        const strong = document.createElement('strong');
        strong.textContent = track.title;
        titleRow.appendChild(strong);

        if (track.explicit) {
            const explicitBadge = document.createElement('span');
            explicitBadge.className = 'explicit-badge';
            explicitBadge.textContent = 'E';
            explicitBadge.title = t('explicit_badge_title');
            titleRow.appendChild(explicitBadge);
        }

        const small = document.createElement('small');
        const durationLabel = formatDuration(track.duration_ms);
        small.textContent = durationLabel ? `${track.artist} · ${durationLabel}` : track.artist;

        if (track.too_long) {
            const longBadge = document.createElement('span');
            longBadge.className = 'too-long-badge';
            longBadge.textContent = t('track_too_long_badge');
            small.appendChild(document.createTextNode(' '));
            small.appendChild(longBadge);
        }

        info.appendChild(titleRow);
        info.appendChild(small);

        const btn = document.createElement('button');
        btn.className = 'add-track-btn';
        btn.type = 'button';
        btn.textContent = '+';
        btn.title = t('add_track_title');
        btn.setAttribute('aria-label', t('add_track_title'));
        btn.addEventListener('click', () => addToQueue(track.apple_url));

        card.appendChild(img);
        card.appendChild(info);
        card.appendChild(btn);

        resultsContainer.appendChild(card);
    });

    renderPagination();
}

// Fonction pour gérer les boutons de navigation
function renderPagination() {
    const totalPages = Math.ceil(allResults.length / itemsPerPage);
    paginationControls.innerHTML = '';

    if (totalPages <= 1) return;

    const prevBtn = document.createElement('button');
    prevBtn.id = 'prevBtn';
    prevBtn.className = 'page-btn';
    prevBtn.type = 'button';
    prevBtn.textContent = t('prev_page');
    prevBtn.disabled = currentPage === 1;
    if (currentPage > 1) {
        prevBtn.addEventListener('click', () => {
            currentPage--;
            renderPage();
        });
    }

    const pageInfo = document.createElement('span');
    pageInfo.className = 'page-info';
    pageInfo.textContent = t('page_info', { current: currentPage, total: totalPages });

    const nextBtn = document.createElement('button');
    nextBtn.id = 'nextBtn';
    nextBtn.className = 'page-btn';
    nextBtn.type = 'button';
    nextBtn.textContent = t('next_page');
    nextBtn.disabled = currentPage === totalPages;
    if (currentPage < totalPages) {
        nextBtn.addEventListener('click', () => {
            currentPage++;
            renderPage();
        });
    }

    paginationControls.appendChild(prevBtn);
    paginationControls.appendChild(pageInfo);
    paginationControls.appendChild(nextBtn);
}

async function addToQueue(url) {
    statusMessage.className = '';
    statusMessage.textContent = t('adding_to_queue');
    try {
        const response = await apiFetch('/add-to-queue', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                apple_url: url
            })
        });

        const data = await response.json();
        if (response.ok) {
            statusMessage.className = 'status-success';
            statusMessage.textContent = t('added_success');
            setTimeout(() => {
                statusMessage.textContent = '';
                statusMessage.className = '';
            }, 2000);
        } else {
            statusMessage.className = 'status-error';
            statusMessage.textContent = t('error_prefix', {
                message: data.error || t('add_error_fallback')
            });
        }
    } catch (error) {
        console.error("Erreur d'ajout:", error);
        statusMessage.className = 'status-error';
        statusMessage.textContent = t('add_unreachable');
    }
}

// --- AFFICHAGE DU MORCEAU ---
function renderQueue(tracks) {
    const queueContainer = document.getElementById('queue-list');
    if (!queueContainer) return;

    queueContainer.innerHTML = '';

    if (!tracks || tracks.length === 0) {
        const li = document.createElement('li');
        li.textContent = t('nothing_playing');
        queueContainer.appendChild(li);
        return;
    }

    const li = document.createElement('li');
    li.textContent = tracks[0];
    queueContainer.appendChild(li);
}

async function loadQueue() {
    try {
        const response = await apiFetch('/queue');
        const tracks = await response.json();
        lastQueueTracks = tracks;
        renderQueue(tracks);
    } catch (error) {
        console.error("Erreur lors du chargement de la file d'attente :", error);
    }
}

// Mettre à jour les éléments dynamiques lors d'un changement de langue
window.addEventListener('jukebox:langchange', () => {
    if (lastQueueTracks !== null) {
        renderQueue(lastQueueTracks);
    }
    if (allResults.length > 0 || hasSearched) {
        renderPage();
    }
});

// Actualisation automatique de la file d'attente toutes les 5 secondes
setInterval(loadQueue, 5000);
loadQueue();
