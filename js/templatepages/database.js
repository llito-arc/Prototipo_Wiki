/**
 * DATABASE TEMPLATE MODULE
 * Muestra una cuadrícula con todos los personajes y permite filtrarlos.
 */
const DatabaseTemplate = {
    allEntries: [],
    container: null,
    onSelectCallback: null, // NEW: Stores what happens when a tile is clicked

    async render(containerElement, options = {}) {
        this.container = containerElement;
        this.onSelectCallback = options.onSelect || null; // Capture the callback if provided
        this.container.innerHTML = `<h2 style="color: var(--text-main); text-align: center; margin-top: 50px;">Loading records...</h2>`;

        try {
            const response = await fetch('/api/database');
            this.allEntries = await response.json();

            // Ordenamos alfabéticamente por ID de forma predeterminada
            this.allEntries.sort((a, b) => a.id.localeCompare(b.id));

            this.renderUI(''); // Renderizamos por primera vez sin filtros
        } catch (error) {
            console.error(error);
            this.container.innerHTML = `<h2 style="color: #d32f2f; text-align: center;">Error de conexión con la base de datos.</h2>`;
        }
    },

    renderUI(filterText) {
        // Filtrar por ID, Nombre o Directorio base
        const lowerFilter = filterText.toLowerCase();
        const filtered = this.allEntries.filter(entry =>
            entry.name.toLowerCase().includes(lowerFilter) ||
            entry.baseName.toLowerCase().includes(lowerFilter) ||
            entry.id.toLowerCase().includes(lowerFilter)
        );

        // Generate the HTML for each tile based on the filtered results
        const tilesHTML = filtered.map(char => {
            // If in Picker mode, fire the callback with the UID. Otherwise, route the page.
            const identifier = char.id; 
            const clickAction = this.onSelectCallback 
                ? `DatabaseTemplate.onSelectCallback('${identifier}')` 
                : `window.location.hash='${char.id}'`;

            return `
            <div class="db-tile" onclick="${clickAction}">
                <div class="db-img-box">
                    ${char.portrait 
                        ? `<img src="${char.portrait}" alt="${char.name}">` 
                        : `<div class="db-placeholder">?</div>`
                    }
                </div>
                <div class="db-name" style="color: ${char.color || 'var(--text-main, #d4d4d4)'}">${char.name}</div>
            </div>
            `;
        }).join('');

        // Inyectamos el CSS y el HTML (CSS-in-JS)
        this.container.innerHTML = `
            <style>
                .db-container { padding: 20px; max-width: 1400px; margin: 0 auto; }
                .db-header { display: flex; flex-wrap: wrap; gap: 20px; justify-content: space-between; align-items: center; margin-bottom: 40px; border-bottom: 1px solid var(--border); padding-bottom: 20px; }
                
                .db-search { padding: 12px 20px; border-radius: 30px; border: 1px solid var(--border); background: var(--bg-panel); color: var(--text-main); width: 100%; max-width: 400px; font-size: 1.1rem; outline: none; transition: border-color 0.2s; }
                .db-search:focus { border-color: var(--accent); box-shadow: 0 0 10px rgba(255,255,255,0.05); }
                
                /* Grid adaptable automático */
                .db-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 30px 20px; }
                
                .db-tile { cursor: pointer; display: flex; flex-direction: column; align-items: center; transition: transform 0.2s; }
                .db-tile:hover { transform: translateY(-5px); }
                
                .db-img-box { width: 100%; aspect-ratio: 1/1; overflow: hidden; background: #111; display: flex; justify-content: center; align-items: center; border: 2px solid transparent; transition: border-color 0.2s; }
                .db-tile:hover .db-img-box { border-color: var(--accent, #569cd6); box-shadow: 0 8px 20px rgba(0,0,0,0.5); }
                .db-img-box img { width: 100%; height: 100%; object-fit: cover; }
                .db-placeholder { font-size: 4rem; color: #333; font-weight: bold; }
                
                .db-name { margin-top: 15px; font-weight: 800; font-size: 1.1rem; text-align: center; letter-spacing: 0.5px; text-shadow: 1px 1px 3px rgba(0,0,0,0.8); transition: filter 0.2s; }
                .db-tile:hover .db-name { filter: brightness(1.2); }
            </style>
            
            <div class="db-container theme-target">
                <div class="db-header">
                    <h1 style="border: none; margin: 0; padding: 0;">Entity Registry</h1>
                    <input type="text" id="db-search-input" class="db-search" placeholder="🔍 Search Name or ID..." value="${filterText}" onkeyup="DatabaseTemplate.renderUI(this.value)">
                </div>
                
                <div class="db-grid">
                    ${tilesHTML.length > 0 ? tilesHTML : '<h3 style="color: #666; width: 100%; text-align: center;">No matches found in the files.</h3>'}
                </div>
            </div>
        `;

        // Recuperar el foco del input para que puedas seguir escribiendo sin interrupciones
        const searchInput = document.getElementById('db-search-input');
        if (searchInput && filterText !== '') {
            searchInput.focus();
            const val = searchInput.value;
            searchInput.value = '';
            searchInput.value = val;
        }
    }
};