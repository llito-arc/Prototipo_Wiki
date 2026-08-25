/**
 * DATA GRID MODULE
 * Transforma un objeto JSON anidado en una cuadrícula HTML de pares clave-valor.
 */
const DataGrid = {
    // Añadimos isTopLevel para controlar la inyección del CSS en la recursividad
    renderHTML(data, isTopLevel = true) {
        let html = '';
        
        // Solo inyectamos la hoja de estilos en la llamada principal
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
                </style>
            `;
        }

        for (const [key, value] of Object.entries(data)) {
            // Ignoramos campos internos o que se pintan en otras partes de la UI
            if (['id', 'type', 'stats', 'palette'].includes(key)) continue;
            
            // Ignoramos campos vacíos
            if (value === "" || value === null || value === undefined || (Array.isArray(value) && value.length === 0)) continue; 

            const formattedKey = key.replace(/_/g, ' ').toUpperCase();

            if (Array.isArray(value)) {
                const listItems = value.map(item => `<li>${item}</li>`).join('');
                html += `<div class="data-group-title">${formattedKey}</div><ul class="data-list">${listItems}</ul>`;
            } else if (typeof value === 'object') {
                html += `<div class="data-group-title">${formattedKey}</div>`;
                // Llamada recursiva con isTopLevel en false para no duplicar el CSS
                html += this.renderHTML(value, false); 
            } else {
                html += `<div class="data-key">${key.replace(/_/g, ' ')}:</div><div class="data-value">${value}</div>`;
            }
        }
        return html;
    }
};