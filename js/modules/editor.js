/**
 * CORE EDITOR ENGINE
 * Strictly orchestrates layouts, saves data, and delegates rendering to plugins.
 */
const CoreEditor = {
    layouts: {},
    handlers: {},
    currentTemplate: null,

    registerLayout(type, layoutGroups) { this.layouts[type.toLowerCase()] = layoutGroups; },
    registerHandler(key, renderFn) { this.handlers[key.toLowerCase()] = renderFn; },

    async open(entry, container) {
        let mergedData = entry.data;
        this.currentTemplate = null; 
        const tpl = (entry.data.type === 'lore' || entry.data.type === 'location') ? '/resources/blanklog/data.json' : '/resources/blankchar/data.json';

        try {
            const res = await fetch(tpl);
            if (res.ok) {
                this.currentTemplate = await res.json();
                mergedData = SharedEditor.deepMerge(JSON.parse(JSON.stringify(this.currentTemplate)), entry.data);
            }
        } catch (e) { console.warn(`[CoreEditor] Blank template missing.`); }

        this.renderForm(entry, mergedData, container);
    },

    renderForm(entry, data, container) {
        const entryType = (data.type || 'unknown').toLowerCase();
        const inputsHTML = this.buildFormHTML(data, entryType);

        container.innerHTML = `
            <input type="file" id="hidden-file-picker" style="display: none;">
            <div class="editor-header" style="position: sticky; top: 0; background: var(--bg-dark); padding: 15px 20px; z-index: 100; border-bottom: 2px solid var(--accent); display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; box-shadow: 0 4px 15px rgba(0,0,0,0.5);">
                <h1 style="margin: 0; font-size: 1.5rem; color: var(--text-main);">Edit: <span style="color: var(--accent);">${entry.data.name || entry.id}</span></h1>
                <div>
                    <button id="btn-cancel-edit" style="background: transparent; border: 1px solid var(--border); color: var(--text-main); padding: 10px 15px; border-radius: 4px; cursor:pointer; font-weight: bold;">Cancel</button>
                    <button id="btn-save-edit" style="background: var(--accent); color: var(--bg-dark); padding: 10px 15px; border: none; border-radius: 4px; cursor:pointer; margin-left: 10px; font-weight: bold;">Save Changes</button>
                </div>
            </div>
            <div id="form-container" style="padding: 0 20px 40px 20px; max-width: 1200px; margin: 0 auto;">
                ${SharedEditor.getSharedCSS()}
                ${inputsHTML}
            </div>
        `;

        document.getElementById('btn-cancel-edit').onclick = () => handleRoute();
        document.getElementById('btn-save-edit').onclick = async () => {
            SharedEditor.updateDataFromDOM(data); 
            await this.saveToServer(entry.id, data);
        };

        SharedEditor.bindEvents(entry, data, container, this);
    },

    buildFormHTML(data, type) {
        let html = '';
        const processedKeys = new Set();
        const layoutGroups = this.layouts[type];

        if (layoutGroups) {
            layoutGroups.forEach(group => {
                let groupHtml = '';
                group.keys.forEach(key => {
                    if (data[key] !== undefined) {
                        groupHtml += this.renderField(key, data[key], key, 0);
                        processedKeys.add(key);
                    }
                });
                if (groupHtml) html += SharedEditor.wrapGroup(group.title, group.icon, groupHtml);
            });
        }

        let orphanHtml = '';
        for (const [key, value] of Object.entries(data)) {
            if (!processedKeys.has(key)) orphanHtml += this.renderField(key, value, key, 0);
        }
        if (orphanHtml) html += SharedEditor.wrapGroup(layoutGroups ? 'Other Data' : 'Raw Data', '📦', orphanHtml);

        return html;
    },

    renderField(key, value, path, level) {
        const lowerKey = key.toLowerCase();
        if (this.handlers[lowerKey]) return this.handlers[lowerKey](key, value, path, level, this);
        return SharedEditor.renderGenericField(key, value, path, level, this);
    },

    async saveToServer(id, data) {
        try {
            const res = await fetch('/api/save-entry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, data }) });
            if (res.ok) handleRoute(); else alert("Error saving.");
        } catch (error) { console.error(error); }
    }
};

window.CharacterEditor = CoreEditor; // Temporary Alias to prevent app.js breaking