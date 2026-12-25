/**
 * DATABASE TEMPLATE MODULE
 * Displays a grid with complex, multi-select filter logic (tag chips) and multi-term search.
 */
const DatabaseTemplate = {
    allEntries: [],
    availableTypes: new Set(),
    availableWorlds: new Set(),
    
    // Active Filter State (Supports multiple selections)
    activeTypes: new Set(),
    activeWorlds: new Set(),
    searchText: '',
    
    container: null,
    onSelectCallback: null,
    useGlobalTheme: false,

    async render(containerElement, options = {}) {
        this.container = containerElement;
        this.onSelectCallback = options.onSelect || null;
        this.useGlobalTheme = options.useGlobalTheme || false; 
        
        // 1. Reset State
        this.activeTypes.clear();
        this.activeWorlds.clear();
        this.searchText = '';
        this.availableTypes.clear();
        this.availableWorlds.clear();

        // 2. Map Dashboard Shortcuts to the Multi-Select Sets
        const df = (options.defaultFilter || '').toLowerCase();
        if (df === 'characters') {
            this.activeTypes.add('character');
        } else if (df === 'darksuun') {
            this.activeWorlds.add('darksuun');
        } else if (df === 'locations') {
            // FIX: This now correctly selects BOTH types natively!
            this.activeTypes.add('location');
            this.activeTypes.add('lore');
        } else if (df) {
            this.searchText = df; 
        }

        this.container.innerHTML = `<h2 style="color: var(--text-main); text-align: center; margin-top: 50px;">Scanning Database...</h2>`;

        try {
            const response = await fetch(`/api/database?t=${Date.now()}`);
            this.allEntries = await response.json();
            this.allEntries.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
            
            // 3. Auto-harvest unique Types and Worlds using folderPath
            this.allEntries.forEach(entry => {
                if (entry.raw && entry.raw.type) {
                    this.availableTypes.add(entry.raw.type.toLowerCase().trim());
                }
                const pathStr = entry.folderPath || entry.id;
                const parts = pathStr.split('/');
                if (parts[0] === 'worlds' && parts[1]) {
                    this.availableWorlds.add(parts[1].toLowerCase().trim());
                }
            });

            this.renderUI(); 
            this.renderGrid();
        } catch (error) {
            console.error(error);
            this.container.innerHTML = `<h2 style="color: #d32f2f; text-align: center;">Error connecting to the database.</h2>`;
        }
    },

    updateFilter(category, value) {
        if (category === 'text') {
            this.searchText = value;
            this.renderGrid(); // Redraw grid instantly without losing input focus
        } else {
            const targetSet = category === 'type' ? this.activeTypes : this.activeWorlds;
            if (value === 'all') {
                targetSet.clear();
            } else {
                if (targetSet.has(value)) targetSet.delete(value);
                else targetSet.add(value);
            }
            this.renderUI(); // Redraw the chips so they light up/turn off
            this.renderGrid();
        }
    },

    capitalize(str) {
        if (!str) return 'Unknown';
        return str.charAt(0).toUpperCase() + str.slice(1);
    },

    renderUI() {
        const themeClass = this.useGlobalTheme ? '' : 'theme-target';
        
        // Generate World Chips
        const worldChips = Array.from(this.availableWorlds).sort().map(w => 
            `<button class="db-chip ${this.activeWorlds.has(w) ? 'active' : ''}" onclick="DatabaseTemplate.updateFilter('world', '${w}')">${this.capitalize(w)}</button>`
        ).join('');

        // Generate Type Chips
        const typeChips = Array.from(this.availableTypes).sort().map(t => 
            `<button class="db-chip ${this.activeTypes.has(t) ? 'active' : ''}" onclick="DatabaseTemplate.updateFilter('type', '${t}')">${this.capitalize(t)}</button>`
        ).join('');

        this.container.innerHTML = `
            <style>
                .db-container { padding: 20px; max-width: 1400px; margin: 0 auto; }
                .db-header { margin-bottom: 30px; }
                .db-title { margin: 0 0 20px 0; border: none; padding: 0; }
                
                /* Advanced Search Bar */
                .db-search { width: 100%; padding: 14px 20px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg-dark); color: var(--text-main); font-size: 1.1rem; outline: none; transition: all 0.2s; box-shadow: inset 0 2px 5px rgba(0,0,0,0.2); margin-bottom: 25px; font-family: inherit; }
                .db-search:focus { border-color: var(--accent); box-shadow: inset 0 2px 5px rgba(0,0,0,0.2), 0 0 10px rgba(255,255,255,0.05); }
                
                /* Multi-Select Filter Banks */
                .db-filter-row { display: flex; align-items: flex-start; gap: 15px; margin-bottom: 15px; }
                .db-filter-label { font-weight: bold; color: var(--text-main); min-width: 80px; padding-top: 6px; text-transform: uppercase; font-size: 0.85rem; letter-spacing: 1px; opacity: 0.7; }
                .db-chip-group { display: flex; flex-wrap: wrap; gap: 8px; flex: 1; }
                
                .db-chip { background: rgba(255,255,255,0.05); border: 1px solid var(--border); color: var(--text-main); padding: 6px 14px; border-radius: 20px; cursor: pointer; font-size: 0.9rem; transition: all 0.2s; }
                .db-chip:hover { background: rgba(255,255,255,0.1); }
                .db-chip.active { background: var(--accent); color: var(--bg-panel); border-color: var(--accent); font-weight: bold; box-shadow: 0 2px 8px rgba(0,0,0,0.4); }
                
                /* Grid Layout */
                .db-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 30px 20px; margin-top: 40px; border-top: 1px solid var(--border); padding-top: 30px; }
                
                /* Tiles */
                .db-tile { cursor: pointer; display: flex; flex-direction: column; align-items: center; transition: transform 0.2s; }
                .db-tile:hover { transform: translateY(-5px); }
                .db-img-box { width: 100%; aspect-ratio: 1/1; overflow: hidden; background: #111; display: flex; justify-content: center; align-items: center; border: 2px solid transparent; transition: border-color 0.2s; border-radius: 4px; }
                .db-tile:hover .db-img-box { border-color: var(--accent, #569cd6); box-shadow: 0 8px 20px rgba(0,0,0,0.5); }
                .db-img-box img { width: 100%; height: 100%; object-fit: cover; }
                .db-placeholder { font-size: 4rem; color: #333; font-weight: bold; }
                .db-name { margin-top: 15px; font-weight: 800; font-size: 1.1rem; text-align: center; letter-spacing: 0.5px; text-shadow: 1px 1px 3px rgba(0,0,0,0.8); transition: filter 0.2s; }
                .db-tile:hover .db-name { filter: brightness(1.2); }
                
                /* Tag Chips on Tiles */
                .db-meta { display: flex; gap: 5px; margin-top: 8px; flex-wrap: wrap; justify-content: center; }
                .db-tag { font-size: 0.7rem; padding: 2px 6px; background: rgba(255,255,255,0.1); border-radius: 10px; color: #aaa; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid rgba(255,255,255,0.1); }
            </style>
            
            <div class="db-container ${themeClass}">
                <div class="db-header">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                        <h1 class="db-title" style="margin: 0;">Entity Registry</h1>
                        <button onclick="RelationWeb.open()" style="background: var(--bg-dark); border: 1px solid var(--accent); color: var(--accent); padding: 8px 15px; border-radius: 6px; cursor: pointer; font-weight: bold; transition: 0.2s; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">Relationships</button>
                    </div>
                    <input type="text" id="db-search-input" class="db-search" placeholder="Search multi-terms" value="${this.searchText}" oninput="DatabaseTemplate.updateFilter('text', this.value)">
                    
                    <div class="db-filter-row">
                        <span class="db-filter-label">Worlds</span>
                        <div class="db-chip-group">
                            <button class="db-chip ${this.activeWorlds.size === 0 ? 'active' : ''}" onclick="DatabaseTemplate.updateFilter('world', 'all')">Everything</button>
                            ${worldChips}
                        </div>
                    </div>

                    <div class="db-filter-row">
                        <span class="db-filter-label">Types</span>
                        <div class="db-chip-group">
                            <button class="db-chip ${this.activeTypes.size === 0 ? 'active' : ''}" onclick="DatabaseTemplate.updateFilter('type', 'all')">Everything</button>
                            ${typeChips}
                        </div>
                    </div>
                </div>
                
                <div id="db-live-grid" class="db-grid">
                    <!-- The JS dynamically populates this based on filters -->
                </div>
            </div>
        `;

        // Restore focus to the search bar so typing isn't interrupted
        const searchInput = this.container.querySelector('.db-search');
        if (searchInput && this.searchText !== '') {
            searchInput.focus();
            const val = searchInput.value;
            searchInput.value = '';
            searchInput.value = val;
        }
    },

    renderGrid() {
        const gridEl = this.container ? this.container.querySelector('.db-grid') : null;
        if (!gridEl) return;

        const searchTerms = this.searchText.toLowerCase().split(/\s+/).filter(t => t.length > 0);

        const filtered = this.allEntries.filter(char => {
            const charType = (char.raw && char.raw.type) ? char.raw.type.toLowerCase() : '';
            const pathStr = char.folderPath || char.id || '';
            const parts = pathStr.split('/');
            const charWorld = (parts[0] === 'worlds' && parts[1]) ? parts[1].toLowerCase() : '';

            // 1. Multi-Term Search Match
            const textMatch = searchTerms.every(term => 
                (char.name || '').toLowerCase().includes(term) || 
                (char.baseName || '').toLowerCase().includes(term) || 
                (char.id || '').toLowerCase().includes(term) ||
                pathStr.toLowerCase().includes(term) ||
                charType.includes(term) ||
                charWorld.includes(term)
            );
            
            // 2. Multi-Select Type Match
            const typeMatch = this.activeTypes.size === 0 || this.activeTypes.has(charType);
            
            // 3. Multi-Select World Match
            const worldMatch = this.activeWorlds.size === 0 || this.activeWorlds.has(charWorld);

            return textMatch && typeMatch && worldMatch;
        });

        if (filtered.length === 0) {
            gridEl.innerHTML = `<h3 style="color: #666; grid-column: 1 / -1; text-align: center; margin-top: 40px;">No entries match your current filters.</h3>`;
            return;
        }

        const tilesHTML = filtered.map(char => {
            const clickAction = this.onSelectCallback 
                ? `DatabaseTemplate.onSelectCallback('${char.id}')` 
                : `window.location.hash='${char.id}'`;

            const charType = (char.raw && char.raw.type) ? this.capitalize(char.raw.type) : 'Unknown';
            const pathStr = char.folderPath || char.id;
            const parts = pathStr.split('/');
            const charWorld = (parts[0] === 'worlds' && parts[1]) ? this.capitalize(parts[1]) : 'Unknown';

            return `
            <div class="db-tile" onclick="${clickAction}">
                <div class="db-img-box">
                    ${char.portrait 
                        ? `<img src="${char.portrait}" alt="${char.name}" loading="lazy">` 
                        : `<div class="db-placeholder">?</div>`
                    }
                </div>
                <div class="db-name" style="color: ${char.color || 'var(--text-main, #d4d4d4)'}">${char.name}</div>
                <div class="db-meta">
                    <span class="db-tag">${charWorld}</span>
                    <span class="db-tag">${charType}</span>
                </div>
            </div>
            `;
        }).join('');

        gridEl.innerHTML = tilesHTML;
    }
};