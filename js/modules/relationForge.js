/**
 * RELATIONSHIP FORGE MODULE (Graphical Node & Split-Track Matrix)
 * Generates a visual interface with portraits. Auto-populates existing links.
 */
const RelationForge = {
    entities: [], 
    pairs: {}, 
    dbCache: {}, 

    async open(initialIds = []) {
        this.entities = [];
        this.pairs = {};
        this.renderHTML();

        // Fetch database quietly in the background to grab portraits and existing relationships
        try {
            const res = await fetch('/api/database');
            if (res.ok) {
                const db = await res.json();
                db.forEach(item => {
                    this.dbCache[item.id] = { 
                        name: item.name, 
                        portrait: item.portrait,
                        relationships: item.raw?.relationships || []
                    };
                });
                
                // If summoned with characters (e.g. from RelationWeb), add them now!
                if (initialIds && initialIds.length > 0) {
                    initialIds.forEach(id => this.addEntityToBucket(id, true));
                    this.recalculatePairs();
                }
                
                this.renderUI(); 
            }
        } catch (e) {
            console.warn("[RelationForge] Could not fetch DB.");
        }
    },

    async addEntity() {
        if (typeof EntityPicker !== 'undefined') {
            const selectedId = await EntityPicker.open({ useGlobalTheme: true });
            if (selectedId) {
                this.addEntityToBucket(selectedId, true);
                this.recalculatePairs();
                this.renderUI();
            }
        } else {
            alert("EntityPicker module is missing.");
        }
    },

    // Adds a node and automatically pulls in anyone they are already connected to
    addEntityToBucket(id, pullExistingConnections = true) {
        if (!this.entities.includes(id)) {
            this.entities.push(id);
            
            if (pullExistingConnections && this.dbCache[id]) {
                const rels = this.dbCache[id].relationships;
                rels.forEach(r => {
                    if (r.target_id && !this.entities.includes(r.target_id) && this.dbCache[r.target_id]) {
                        this.entities.push(r.target_id);
                    }
                });
            }
        }
    },

    removeEntity(index) {
        const removedId = this.entities.splice(index, 1)[0];
        for (const pairId in this.pairs) {
            if (pairId.includes(removedId)) delete this.pairs[pairId];
        }
        this.renderUI();
    },

    formatName(id) {
        if (this.dbCache[id] && this.dbCache[id].name) return this.dbCache[id].name;
        const rawName = id.split('/').pop().replace(/[-_]/g, ' ');
        return rawName.charAt(0).toUpperCase() + rawName.slice(1);
    },

    getPairId(id1, id2) {
        return [id1, id2].sort().join('|||');
    },

    // Evaluates the matrix and pre-fills existing DB relationships automatically
    recalculatePairs() {
        for (let i = 0; i < this.entities.length; i++) {
            for (let j = i + 1; j < this.entities.length; j++) {
                const id1 = this.entities[i];
                const id2 = this.entities[j];
                const pairId = this.getPairId(id1, id2);

                if (!this.pairs[pairId]) {
                    const rels1 = this.dbCache[id1]?.relationships || [];
                    const rels2 = this.dbCache[id2]?.relationships || [];
                    
                    const link1to2 = rels1.find(r => r.target_id === id2);
                    const link2to1 = rels2.find(r => r.target_id === id1);

                    let mode = 'ignored';
                    const forward = { category: '', label: '', context: '', ignored: true, existed: !!link1to2 };
                    const backward = { category: '', label: '', context: '', ignored: true, existed: !!link2to1 };
                    const reciprocal = { category: '', label: '', context: '' };

                    if (link1to2) {
                        forward.category = link1to2.category || '';
                        forward.label = link1to2.label || '';
                        forward.context = link1to2.context || '';
                        forward.ignored = false;
                    }
                    if (link2to1) {
                        backward.category = link2to1.category || '';
                        backward.label = link2to1.label || '';
                        backward.context = link2to1.context || '';
                        backward.ignored = false;
                    }

                    // Determine original shape based on existing data
                    if (link1to2 && link2to1 && 
                        link1to2.category === link2to1.category && 
                        link1to2.label === link2to1.label) {
                        mode = 'reciprocal';
                        reciprocal.category = link1to2.category || '';
                        reciprocal.label = link1to2.label || '';
                        reciprocal.context = link1to2.context || ''; 
                    } else if (link1to2 || link2to1) {
                        mode = 'split';
                    }

                    this.pairs[pairId] = {
                        id1, id2, mode,
                        reciprocal, forward, backward
                    };
                }
            }
        }
    },

    cycleMode(pairId) {
        const pair = this.pairs[pairId];
        const states = ['reciprocal', 'split', 'ignored'];
        const nextIdx = (states.indexOf(pair.mode) + 1) % states.length;
        pair.mode = states[nextIdx];
        
        // UX Enhancement: If switching from Reciprocal to Split, copy the data so they don't have to retype it
        if (pair.mode === 'split' && pair.reciprocal.category) {
            if (pair.forward.ignored && !pair.forward.category) {
                pair.forward.category = pair.reciprocal.category;
                pair.forward.label = pair.reciprocal.label;
                pair.forward.context = pair.reciprocal.context;
                pair.forward.ignored = false;
            }
            if (pair.backward.ignored && !pair.backward.category) {
                pair.backward.category = pair.reciprocal.category;
                pair.backward.label = pair.reciprocal.label;
                pair.backward.context = pair.reciprocal.context;
                pair.backward.ignored = false;
            }
        }
        this.renderUI();
    },

    toggleSplitDir(pairId, dir) {
        const pair = this.pairs[pairId];
        pair[dir].ignored = !pair[dir].ignored;
        this.renderUI();
    },

    updatePairData(pairId, section, field, value) {
        if (this.pairs[pairId]) {
            this.pairs[pairId][section][field] = value;
        }
    },

    applyGlobalSettings() {
        const globalCat = document.getElementById('rf-global-cat').value.trim();
        const globalLab = document.getElementById('rf-global-lab').value.trim();
        
        for (const pairId in this.pairs) {
            const p = this.pairs[pairId];
            if (p.mode === 'reciprocal') {
                if (globalCat) p.reciprocal.category = globalCat;
                if (globalLab) p.reciprocal.label = globalLab;
            } else if (p.mode === 'split') {
                if (!p.forward.ignored) {
                    if (globalCat) p.forward.category = globalCat;
                    if (globalLab) p.forward.label = globalLab;
                }
                if (!p.backward.ignored) {
                    if (globalCat) p.backward.category = globalCat;
                    if (globalLab) p.backward.label = globalLab;
                }
            }
        }
        this.renderUI();
    },

    getNodeHTML(id, isActive) {
        const name = this.formatName(id);
        const portrait = this.dbCache[id] ? this.dbCache[id].portrait : null;
        
        return `
            <div class="rf-node ${isActive ? 'active' : ''}">
                <div class="rf-node-portrait ${isActive ? 'active' : ''}">
                    ${portrait ? `<img src="${portrait}" loading="lazy">` : `<div class="rf-node-placeholder">?</div>`}
                </div>
                <div class="rf-node-name">${name}</div>
            </div>
        `;
    },

    renderHTML() {
        if (document.getElementById('forge-modal')) return;

        const modalHTML = `
            <style>
                .rf-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.85); z-index: 3000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(5px); }
                .rf-modal { background: var(--bg-panel, #1e1e1e); border: 1px solid var(--border, #444); border-radius: 8px; width: 95%; max-width: 1100px; max-height: 90vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.8); }
                .rf-header { padding: 20px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; background: var(--bg-dark); }
                .rf-body { display: flex; flex-direction: column; gap: 20px; padding: 20px; overflow-y: auto; flex: 1; }
                
                .rf-bucket { border: 2px dashed var(--border); border-radius: 8px; padding: 15px; min-height: 80px; background: rgba(0,0,0,0.2); display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
                .rf-entity-pill { display: inline-flex; align-items: center; gap: 8px; background: var(--bg-dark); border: 1px solid var(--accent); color: var(--text-main); padding: 8px 14px; border-radius: 20px; font-weight: bold; }
                .rf-entity-pill span.remove { color: #ff4444; cursor: pointer; padding-left: 5px; }
                
                /* Graphical Node Matrix */
                .rf-matrix { display: flex; flex-direction: column; gap: 25px; }
                .rf-pair-card { display: flex; background: rgba(0,0,0,0.2); border: 1px solid var(--border); border-radius: 12px; padding: 15px; align-items: stretch; gap: 15px; transition: 0.2s; }
                .rf-pair-card.ignored { opacity: 0.4; filter: grayscale(100%); border-color: #444; }
                
                /* The Nodes */
                .rf-node { width: 140px; display: flex; flex-direction: column; align-items: center; justify-content: center; opacity: 0.5; transition: 0.2s; }
                .rf-node.active { opacity: 1; }
                .rf-node-portrait { width: 80px; height: 80px; border-radius: 8px; overflow: hidden; border: 2px solid var(--border); background: #111; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.4); transition: 0.2s; }
                .rf-node-portrait.active { border-color: var(--accent); }
                .rf-node-portrait img { width: 100%; height: 100%; object-fit: cover; }
                .rf-node-placeholder { font-size: 2rem; color: #555; font-weight: bold; }
                .rf-node-name { margin-top: 10px; font-weight: bold; text-align: center; font-size: 1rem; color: var(--text-main); transition: 0.2s; }
                .rf-node.active .rf-node-name { color: var(--accent); }
                
                /* Connections */
                .rf-connection { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; position: relative; }
                .rf-connection-stack { flex: 1; display: flex; flex-direction: column; gap: 10px; justify-content: center; }
                
                .rf-dir-btn { background: var(--bg-dark); border: 2px solid var(--accent); color: var(--accent); font-size: 1.1rem; border-radius: 30px; padding: 6px 20px; cursor: pointer; user-select: none; transition: 0.1s; font-weight: bold; box-shadow: 0 4px 10px rgba(0,0,0,0.3); z-index: 2; display: inline-flex; align-items: center; gap: 8px; }
                .rf-dir-btn:hover { transform: scale(1.05); }
                .rf-dir-btn.ignored { border-color: #666; color: #666; }
                .rf-dir-btn.split { border-color: #e2a829; color: #e2a829; }
                
                /* Split Track Rows */
                .rf-split-row { display: flex; flex-direction: column; gap: 5px; background: rgba(0,0,0,0.3); padding: 12px; border-radius: 8px; position: relative; border: 1px solid var(--border); }
                .rf-split-row.ignored { opacity: 0.5; filter: grayscale(100%); }
                .rf-split-row.forward { border-left: 4px solid var(--accent); }
                .rf-split-row.backward { border-right: 4px solid #e2a829; }
                
                .rf-dir-badge { background: var(--bg-dark); border: 1px solid var(--accent); color: var(--accent); padding: 4px 12px; border-radius: 12px; font-size: 0.85rem; font-weight: bold; align-self: flex-start; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; transition: 0.2s; }
                .rf-dir-badge.backward { border-color: #e2a829; color: #e2a829; align-self: flex-end; }
                .rf-dir-badge.ignored { border-color: #666; color: #666; }
                .rf-dir-badge:hover { filter: brightness(1.3); }
                
                /* Inputs */
                .rf-input-row { display: flex; width: 100%; gap: 10px; }
                .rf-mini-input { flex: 1; background: var(--bg-panel); border: 1px solid var(--border); color: var(--text-main); padding: 8px 12px; border-radius: 6px; text-align: center; font-family: inherit; box-sizing: border-box; }
                .rf-mini-input:focus { border-color: var(--accent); outline: none; }
                
                .rf-line-bg { position: absolute; top: 22px; left: -20px; right: -20px; height: 4px; background: var(--accent); z-index: 1; border-radius: 2px; }
                .rf-line-bg.ignored { background: #555; }
                
                .rf-global-bar { display: flex; gap: 15px; background: var(--bg-dark); padding: 15px; border-radius: 8px; border: 1px solid var(--border); align-items: center; }
            </style>
            
            <div id="forge-modal" class="rf-overlay theme-target">
                <div class="rf-modal">
                    <div class="rf-header">
                        <h2 style="margin: 0; color: var(--accent);">🤝 Visual Relationship Management</h2>
                        <button onclick="RelationForge.close()" style="background: transparent; border: 1px solid #ff4444; color: #ff4444; padding: 6px 15px; border-radius: 6px; cursor: pointer; transition: 0.2s;">Cancel</button>
                    </div>

                    <div class="rf-body">
                        <!-- THE BUCKET -->
                        <div class="rf-bucket" id="rf-bucket"></div>
                        
                        <!-- GLOBAL FILLER -->
                        <div class="rf-global-bar">
                            <span style="font-weight: bold; color: var(--text-main); white-space: nowrap;">Auto-Fill:</span>
                            <input type="text" id="rf-global-cat" class="rf-mini-input" placeholder="Category (e.g. best, good, neutral, bad, worst)">
                            <input type="text" id="rf-global-lab" class="rf-mini-input" placeholder="Label (e.g. Ally)">
                            <button onclick="RelationForge.applyGlobalSettings()" style="background: var(--accent); color: var(--bg-panel); border: none; padding: 8px 15px; border-radius: 6px; font-weight: bold; cursor: pointer; white-space: nowrap;">Apply to Active ⬇️</button>
                        </div>

                        <!-- THE GRAPHICAL MATRIX -->
                        <div class="rf-matrix" id="rf-matrix"></div>
                    </div>

                    <div style="padding: 20px; border-top: 1px solid var(--border); background: var(--bg-dark); text-align: right;">
                        <button onclick="RelationForge.submit()" id="rf-submit-btn" style="background: var(--accent); color: var(--bg-panel); border: none; padding: 12px 25px; border-radius: 6px; font-weight: bold; cursor: pointer; font-size: 1.1rem; box-shadow: 0 4px 10px rgba(0,0,0,0.5);">Write to Files 💾</button>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        this.renderUI();
    },

    renderUI() {
        const bucket = document.getElementById('rf-bucket');
        const matrix = document.getElementById('rf-matrix');
        if (!bucket || !matrix) return;

        // Render Bucket
        bucket.innerHTML = '';
        if (this.entities.length === 0) {
            bucket.innerHTML = `<span style="color: #666; font-style: italic;">Bucket is empty.</span>`;
        }
        this.entities.forEach((id, index) => {
            bucket.insertAdjacentHTML('beforeend', `
                <div class="rf-entity-pill">
                    <span>${this.formatName(id)}</span>
                    <span class="remove" onclick="RelationForge.removeEntity(${index})">×</span>
                </div>
            `);
        });
        bucket.insertAdjacentHTML('beforeend', `<button onclick="RelationForge.addEntity()" style="padding: 6px 15px; background: transparent; border: 1px dashed var(--accent); color: var(--accent); border-radius: 20px; cursor: pointer; font-weight: bold;">➕ Add Node</button>`);

        // Sort the pairs perfectly by Character 1, then Character 2
        const sortedPairKeys = Object.keys(this.pairs).sort((a, b) => {
            const pA = this.pairs[a];
            const pB = this.pairs[b];
            const nameA1 = this.formatName(pA.id1);
            const nameA2 = this.formatName(pA.id2);
            const nameB1 = this.formatName(pB.id1);
            const nameB2 = this.formatName(pB.id2);
            
            if (nameA1 !== nameB1) return nameA1.localeCompare(nameB1);
            return nameA2.localeCompare(nameB2);
        });

        // Render Graphical Matrix
        matrix.innerHTML = '';
        if (sortedPairKeys.length === 0) {
            matrix.innerHTML = `<div style="text-align: center; color: #666; padding: 40px;">Add at least 2 entities to view or forge connections.</div>`;
            return;
        }

        sortedPairKeys.forEach(pairId => {
            const pair = this.pairs[pairId];
            const isIgnored = pair.mode === 'ignored';

            let connectionHTML = '';

            if (pair.mode === 'split') {
                // SPLIT MODE
                connectionHTML = `
                    <div class="rf-connection-stack">
                        <div style="text-align: center; margin-bottom: 5px;">
                            <button class="rf-dir-btn split" onclick="RelationForge.cycleMode('${pairId}')">🔀 Split Mode</button>
                        </div>
                        
                        <div class="rf-split-row forward ${pair.forward.ignored ? 'ignored' : ''}">
                            <button class="rf-dir-badge ${pair.forward.ignored ? 'ignored' : ''}" onclick="RelationForge.toggleSplitDir('${pairId}', 'forward')">
                                ${pair.forward.ignored ? '❌ Ignored (Will Delete)' : '➡️ One-Way Track'}
                            </button>
                            <div class="rf-input-row">
                                <input type="text" class="rf-mini-input" placeholder="Category" value="${pair.forward.category}" oninput="RelationForge.updatePairData('${pairId}', 'forward', 'category', this.value)" ${pair.forward.ignored ? 'disabled' : ''}>
                                <input type="text" class="rf-mini-input" placeholder="Label" value="${pair.forward.label}" oninput="RelationForge.updatePairData('${pairId}', 'forward', 'label', this.value)" ${pair.forward.ignored ? 'disabled' : ''}>
                            </div>
                            <input type="text" class="rf-mini-input" style="width: 100%; margin-top: 5px;" placeholder="Optional Context..." value="${pair.forward.context}" oninput="RelationForge.updatePairData('${pairId}', 'forward', 'context', this.value)" ${pair.forward.ignored ? 'disabled' : ''}>
                        </div>

                        <div class="rf-split-row backward ${pair.backward.ignored ? 'ignored' : ''}">
                            <button class="rf-dir-badge backward ${pair.backward.ignored ? 'ignored' : ''}" onclick="RelationForge.toggleSplitDir('${pairId}', 'backward')">
                                ${pair.backward.ignored ? '❌ Ignored (Will Delete)' : '⬅️ One-Way Track'}
                            </button>
                            <div class="rf-input-row">
                                <input type="text" class="rf-mini-input" placeholder="Category" value="${pair.backward.category}" oninput="RelationForge.updatePairData('${pairId}', 'backward', 'category', this.value)" ${pair.backward.ignored ? 'disabled' : ''}>
                                <input type="text" class="rf-mini-input" placeholder="Label" value="${pair.backward.label}" oninput="RelationForge.updatePairData('${pairId}', 'backward', 'label', this.value)" ${pair.backward.ignored ? 'disabled' : ''}>
                            </div>
                            <input type="text" class="rf-mini-input" style="width: 100%; margin-top: 5px;" placeholder="Optional Context..." value="${pair.backward.context}" oninput="RelationForge.updatePairData('${pairId}', 'backward', 'context', this.value)" ${pair.backward.ignored ? 'disabled' : ''}>
                        </div>
                    </div>
                `;
            } else {
                // RECIPROCAL OR IGNORED MODE
                connectionHTML = `
                    <div class="rf-connection">
                        <div class="rf-line-bg ${isIgnored ? 'ignored' : ''}"></div>
                        <button class="rf-dir-btn ${isIgnored ? 'ignored' : ''}" onclick="RelationForge.cycleMode('${pairId}')">
                            ${isIgnored ? '❌ Ignored (Will Delete)' : '↔️ Reciprocal'}
                        </button>
                        
                        <div class="rf-input-row">
                            <input type="text" class="rf-mini-input" placeholder="Category" value="${pair.reciprocal.category}" oninput="RelationForge.updatePairData('${pairId}', 'reciprocal', 'category', this.value)" ${isIgnored ? 'disabled' : ''}>
                            <input type="text" class="rf-mini-input" placeholder="Label" value="${pair.reciprocal.label}" oninput="RelationForge.updatePairData('${pairId}', 'reciprocal', 'label', this.value)" ${isIgnored ? 'disabled' : ''}>
                        </div>
                        
                        <input type="text" class="rf-mini-input" style="width: 100%; margin-top: 5px;" placeholder="Optional Context..." value="${pair.reciprocal.context}" oninput="RelationForge.updatePairData('${pairId}', 'reciprocal', 'context', this.value)" ${isIgnored ? 'disabled' : ''}>
                    </div>
                `;
            }

            const activeLeft = !isIgnored && (pair.mode === 'reciprocal' || !pair.forward.ignored || !pair.backward.ignored);
            const activeRight = !isIgnored && (pair.mode === 'reciprocal' || !pair.forward.ignored || !pair.backward.ignored);

            matrix.insertAdjacentHTML('beforeend', `
                <div class="rf-pair-card ${isIgnored ? 'ignored' : ''}">
                    ${this.getNodeHTML(pair.id1, activeLeft)}
                    ${connectionHTML}
                    ${this.getNodeHTML(pair.id2, activeRight)}
                </div>
            `);
        });
    },

    async submit() {
        if (Object.keys(this.pairs).length === 0) return alert("Nothing to forge.");

        const btn = document.getElementById('rf-submit-btn');
        btn.textContent = 'Writing...';
        btn.disabled = true;

        const updates = {}; 

        const addUpdate = (source, target, cat, lab, ctx, remove = false) => {
            if (!updates[source]) updates[source] = [];
            if (remove) {
                updates[source].push({ target_id: target, _delete: true });
            } else {
                updates[source].push({ target_id: target, category: cat, label: lab, context: ctx });
            }
        };

        for (const pairId in this.pairs) {
            const pair = this.pairs[pairId];
            
            if (pair.mode === 'ignored') {
                // If they existed before but are now ignored, send delete commands
                if (pair.forward.existed) addUpdate(pair.id1, pair.id2, '', '', '', true);
                if (pair.backward.existed) addUpdate(pair.id2, pair.id1, '', '', '', true);
                continue;
            }

            if (pair.mode === 'reciprocal') {
                const r = pair.reciprocal;
                addUpdate(pair.id1, pair.id2, r.category, r.label, r.context);
                addUpdate(pair.id2, pair.id1, r.category, r.label, r.context); 
            } else if (pair.mode === 'split') {
                if (!pair.forward.ignored) {
                    const f = pair.forward;
                    addUpdate(pair.id1, pair.id2, f.category, f.label, f.context);
                } else if (pair.forward.existed) {
                    addUpdate(pair.id1, pair.id2, '', '', '', true);
                }
                
                if (!pair.backward.ignored) {
                    const b = pair.backward;
                    addUpdate(pair.id2, pair.id1, b.category, b.label, b.context);
                } else if (pair.backward.existed) {
                    addUpdate(pair.id2, pair.id1, '', '', '', true);
                }
            }
        }

        try {
            const response = await fetch('/api/batch-relationships', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ updates, overwrite: true }) // Force overwrite natively
            });

            if (response.ok) {
                alert("Relationships successfully updated!");
                this.close();
                if (typeof handleRoute !== 'undefined') handleRoute();
            } else {
                alert("Failed to update relationships.");
            }
        } catch (error) {
            alert("Connection error.");
        } finally {
            if (btn) { btn.textContent = 'Write to Files 💾'; btn.disabled = false; }
        }
    },

    close() {
        const modal = document.getElementById('forge-modal');
        if (modal) modal.remove();
    }
};