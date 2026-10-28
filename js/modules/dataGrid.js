/**
 * ============================================================================
 * DATA GRID MODULE
 * ============================================================================
 * Transforms a nested JSON object into an HTML grid of key-value pairs.
 * Dynamically handles objects, arrays, and relationship cards.
 */
const DataGrid = {
    
    /**
     * Recursively parses data to generate the UI grid.
     * @param {Object} data - The data object to render.
     * @param {Boolean} isTopLevel - Prevents injecting CSS multiple times during recursion.
     * @returns {String} Generated HTML.
     */
    renderHTML(data, isTopLevel = true) {
        let html = '';
        
        // Inject CSS only on the first/top-level call
        if (isTopLevel) {
            html += `
                <style>
                    .data-grid { display: grid; grid-template-columns: auto 1fr; gap: 10px 20px; background: var(--bg-panel); padding: 1.5rem; border-radius: 8px; border: 1px solid var(--border); }
                    .data-key { color: var(--accent); font-weight: bold; text-transform: capitalize; }
                    .data-value { color: var(--text-value, #ce9178); }
                    .data-group-title { grid-column: 1 / -1; margin-top: 1.5rem; padding-bottom: 0.3rem; color: var(--accent); font-weight: bold; border-bottom: 1px solid var(--border); letter-spacing: 1px; }
                    .data-list { grid-column: 1 / -1; margin: 0; padding-left: 1.5rem; color: var(--text-main); }
                    .data-list li { padding: 6px 0; border: none; list-style-type: square; }
                    .data-list li:hover { background: transparent; border: none; }
                    
                    /* Object Arrays (Relationships) */
                    .data-card-container { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 10px; margin-top: 10px; }
                    .data-card { background: rgba(0, 0, 0, 0.07); padding: 15px; border-radius: 6px; border-left: 3px solid var(--accent); }
                    .data-card-header { font-weight: bold; color: var(--accent); margin-bottom: 5px; font-size: 1.1rem; display: flex; align-items: baseline; gap: 8px; }
                    .data-card-label { color: var(--text-main); font-weight: normal; opacity: 0.8; font-size: 0.85em; text-transform: uppercase; letter-spacing: 1px; }
                    .data-card-context { color: var(--text-main); font-size: 0.95rem; line-height: 1.5; }
                </style>
            `;
        }

        for (const [key, value] of Object.entries(data)) {
            // Ignore internal fields or fields rendered by other specific UI components
            if (['id', 'type', 'stats', 'palette', 'global_style'].includes(key)) continue;
            
            // Ignore completely empty fields
            if (value === "" || value === null || value === undefined || (Array.isArray(value) && value.length === 0)) continue; 

            const formattedKey = key.replace(/_/g, ' ').toUpperCase();

            if (Array.isArray(value)) {
                // Handle Arrays of Objects (like the new 'relationships' structure)
                if (typeof value[0] === 'object') {
                    // THE FIX: Pre-filter the array to remove completely empty objects
                    const validItems = value.filter(item => {
                        if (key.toLowerCase() === 'relationships') {
                            // Only keep the item if at least ONE of its fields has actual text
                            return (item.target_id && item.target_id.trim() !== '') || 
                                   (item.label && item.label.trim() !== '') || 
                                   (item.context && item.context.trim() !== '');
                        }
                        // For other arrays, check if any value in the object is filled
                        return Object.values(item).some(v => v !== "" && v !== null && v !== undefined);
                    });

                    // If all objects inside were completely empty, skip rendering the group title entirely
                    if (validItems.length === 0) continue;

                    html += `<div class="data-group-title">${formattedKey}</div>`;
                    html += `<div class="data-card-container">`;
                    
                    validItems.forEach(item => {
                        if (key.toLowerCase() === 'relationships') {
                            let nameHTML = 'Unknown';
                            const rawTarget = item.target_id ? item.target_id.trim() : '';

                            if (rawTarget) {
                                // 1. Look up the target_id in Supervisor's dictionary to get the real character name and ID
                                const dictEntry = (typeof Supervisor !== 'undefined' && Supervisor.dictionary) 
                                    ? (Supervisor.dictionary[rawTarget] || Supervisor.dictionary[rawTarget.toLowerCase()]) 
                                    : null;

                                if (dictEntry) {
                                    const displayName = dictEntry.name || rawTarget;
                                    nameHTML = `<a href="javascript:void(0)" class="wiki-link" data-path="${dictEntry.id}" style="color: var(--accent, #4da6ff); text-decoration: none; border-bottom: 1px dotted var(--accent, #4da6ff); font-weight: bold;">${displayName}</a>`;
                                } else {
                                    // Fallback if not found in dictionary yet
                                    const rawName = rawTarget.split('/').pop().replace(/[-_]/g, ' ');
                                    const cleanName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
                                    nameHTML = typeof Supervisor !== 'undefined' ? Supervisor.parseText(cleanName) : cleanName;
                                }
                            }

                            // 2. Pass the context description through the Supervisor as well
                            let parsedContext = item.context || '';
                            if (parsedContext && typeof Supervisor !== 'undefined') {
                                parsedContext = Supervisor.parseText(parsedContext);
                            }
                            
                            // 3. Render relationship card
                            html += `
                                <div class="data-card">
                                    <div class="data-card-header">
                                        <span style="text-transform: capitalize;">${nameHTML}</span> 
                                        ${item.label ? `<span class="data-card-label">${item.label}</span>` : ''}
                                    </div>
                                    ${parsedContext ? `<div class="data-card-context">${parsedContext}</div>` : ''}
                                </div>
                            `;
                        } else {
                            html += `<div class="data-card">${this.renderHTML(item, false)}</div>`;
                        }
                    });
                    
                    html += `</div>`;
                } else {
                    // Handle standard Arrays of strings/numbers
                    const listItems = value.map(item => `<li>${item}</li>`).join('');
                    html += `<div class="data-group-title">${formattedKey}</div><ul class="data-list">${listItems}</ul>`;
                }
            } else if (typeof value === 'object') {
                // Handle standard nested groups (like 'profile' or 'appearance')
                html += `<div class="data-group-title">${formattedKey}</div>`;
                html += this.renderHTML(value, false); 
            } else {
                // Handle standard key-value string/number pairs
                let finalValue = value;
                
                // NEW: Pass string values through the Supervisor, exactly like lore.js does
                if (typeof value === 'string' && typeof Supervisor !== 'undefined') {
                    finalValue = Supervisor.parseText(value);
                    
                    // Optional: If you want character descriptions to support Markdown too,
                    // uncomment the next line assuming 'marked' is loaded globally.
                    // finalValue = marked.parse(finalValue); 
                }
                
                html += `<div class="data-key">${key.replace(/_/g, ' ')}:</div><div class="data-value">${finalValue}</div>`;
            }
        }
        return html;
    }
};