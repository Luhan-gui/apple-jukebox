const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('addBtn'); 
const statusMessage = document.getElementById('statusMessage');
const resultsContainer = document.getElementById('resultsContainer');
const paginationControls = document.getElementById('paginationControls');

const API_URL = 'http://192.168.1.104:5001';

// Variables d'état pour la pagination
let allResults = [];
let currentPage = 1;
const itemsPerPage = 5;

searchBtn.addEventListener('click', async (e) => {
    e.preventDefault(); 

    const query = searchInput.value.trim();
    if (!query) return;

    statusMessage.textContent = "Recherche en cours...";
    resultsContainer.innerHTML = '';
    paginationControls.innerHTML = '';

    try {
        const response = await fetch(`${API_URL}/search?q=${encodeURIComponent(query)}`, {
            method: 'GET',
            headers: { 'Accept': 'application/json' }
        });

        const data = await response.json();

        if (response.ok) {
            statusMessage.textContent = "";
            allResults = data; 
            currentPage = 1; 
            renderPage();
        } else {
            statusMessage.textContent = `❌ Erreur : ${data.error || 'Erreur serveur'}`;
        }
    } catch (error) {
        console.error("Erreur Fetch:", error);
        statusMessage.textContent = "❌ Impossible de contacter le serveur Flask.";
    }
});

// Fonction pour afficher une page spécifique
function renderPage() {
    resultsContainer.innerHTML = '';

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageResults = allResults.slice(startIndex, endIndex);

    if (pageResults.length === 0 && allResults.length === 0) {
        statusMessage.textContent = "Aucun résultat trouvé.";
        return;
    }

    pageResults.forEach(track => {
        const card = document.createElement('div');
        card.className = 'track-card';
        card.innerHTML = `
            <img src="${track.cover}" alt="Pochette" class="track-cover">
            <div class="track-info">
                <strong>${track.title}</strong>
                <small>${track.artist}</small>
            </div>
            <button class="add-track-btn" data-url="${track.apple_url}">+</button>
        `;
        resultsContainer.appendChild(card);
    });

    // Récupération de l'URL Apple Music et envoi à addToQueue
    document.querySelectorAll('.add-track-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const url = e.target.getAttribute('data-url');
            addToQueue(url);
        });
    });

    renderPagination();
}

// Fonction pour gérer les boutons de navigation
function renderPagination() {
    const totalPages = Math.ceil(allResults.length / itemsPerPage);
    paginationControls.innerHTML = '';

    if (totalPages <= 1) return; 

    const prevDisabled = currentPage === 1 ? 'disabled' : '';
    const nextDisabled = currentPage === totalPages ? 'disabled' : '';

    paginationControls.innerHTML = `
        <button id="prevBtn" class="page-btn" ${prevDisabled}>Précédent</button>
        <span class="page-info">Page ${currentPage} / ${totalPages}</span>
        <button id="nextBtn" class="page-btn" ${nextDisabled}>Suivant</button>
    `;

    if (currentPage > 1) {
        document.getElementById('prevBtn').addEventListener('click', () => {
            currentPage--;
            renderPage();
        });
    }

    if (currentPage < totalPages) {
        document.getElementById('nextBtn').addEventListener('click', () => {
            currentPage++;
            renderPage();
        });
    }
}

async function addToQueue(url) {
    statusMessage.textContent = "Ajout à la file d'attente...";
    try {
        const response = await fetch(`${API_URL}/add-to-queue`, {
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
            statusMessage.textContent = `✅ Ajouté !`;
            setTimeout(() => statusMessage.textContent = '', 2000); 
        } else {
            statusMessage.textContent = `❌ Erreur : ${data.error || 'Erreur lors de l\'ajout'}`;
        }
    } catch (error) {
        console.error("Erreur d'ajout:", error);
        statusMessage.textContent = "❌ Impossible d'ajouter le morceau.";
    }
}

// --- GESTION DU THÈME (DARK / LIGHT) ---
const toggleSwitch = document.querySelector('#checkbox');
const currentTheme = localStorage.getItem('theme');

if (currentTheme) {
    document.body.classList.add(currentTheme);
    if (currentTheme === 'light-mode' && toggleSwitch) {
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

// --- AFFICHAGE DU MORCEAU ---
async function loadQueue() {
    try {
        const response = await fetch(`${API_URL}/queue`);
        const tracks = await response.json();
        
        const queueContainer = document.getElementById('queue-list');
        if (!queueContainer) return;
        
        queueContainer.innerHTML = ''; 
        
        if (!tracks || tracks.length === 0) {
            queueContainer.innerHTML = '<li>Aucun morceau n\'est joué.</li>';
            return;
        }

        // On prend uniquement le premier élément du tableau
        const li = document.createElement('li');
        li.textContent = tracks[0];
        queueContainer.appendChild(li);

    } catch (error) {
        console.error("Erreur lors du chargement de la file d'attente :", error);
    }
}

// Actualisation automatique de la file d'attente toutes les 5 secondes
setInterval(loadQueue, 5000);
loadQueue(); // Charger au démarrage