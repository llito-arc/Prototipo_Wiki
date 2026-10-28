/**
 * RELATIONSHIP WEB MODULE
 * Interactive node graph with alignment colors, split tracks, hover spotlights,
 * and a right-click style context menu for filtering and editing.
 */
const RelationWeb = {
    network: null,
    nodesData: null,
    edgesData: null,
    allEntries: [],
    availableWorlds: new Set(),

    // Advanced Filtering States
    hiddenNodes: new Set(),
    isolatedNode: null,

    // The 5-Color Alignment Mapping (Now with explicit hover states!)
    colorMap: {
        'best': { color: '#ffd60a', highlight: '#ffeb3b', hover: '#ffeb3b' },
        'good': { color: '#34c759', highlight: '#30d158', hover: '#30d158' },
        'neutral': { color: '#8e8e93', highlight: '#98989d', hover: '#98989d' },
        'bad': { color: '#ff3b30', highlight: '#ff6961', hover: '#ff6961' },
        'worst': { color: '#af52de', highlight: '#bf5af2', hover: '#bf5af2' }
    },

    getEdgeColor(category) {
        if (!category) return this.colorMap.neutral;
        const normalized = category.toLowerCase().trim();
        return this.colorMap[normalized] || this.colorMap.neutral;
    },

    async open() {
        this.hiddenNodes.clear();
        this.isolatedNode = null;
        this.renderHTML();
        await this.loadData();
    },

    async loadData() {
        const container = document.getElementById('rw-canvas-container');
        if (!container) return;
        
        container.innerHTML = `<h3 style="color: var(--accent); text-align: center; margin-top: 100px;">Scanning global relationships...</h3>`;

        if (typeof vis === 'undefined') {
            container.innerHTML = `<div style="text-align: center; margin-top: 100px;">
                <h3 style="color: #ff4444;">Error: Vis.js library is missing!</h3>
            </div>`;
            return;
        }

        try {
            const res = await fetch('/api/database');
            if (!res.ok) throw new Error("Failed to load DB");
            this.allEntries = await res.json();
            
            this.availableWorlds.clear();
            this.allEntries.forEach(entry => {
                const pathStr = entry.folderPath || entry.id;
                const parts = pathStr.split('/');
                if (parts[0] === 'worlds' && parts[1]) {
                    this.availableWorlds.add(parts[1].toLowerCase().trim());
                }
            });
            this.populateWorldDropdown();

            this.buildGraphData();
            container.innerHTML = ''; 
            
            setTimeout(() => {
                this.initNetwork();
                this.populateFocusDropdown();
                this.updateFilterUI();
            }, 50);

        } catch (e) {
            console.error("[RelationWeb] Error loading network data:", e);
            container.innerHTML = `<h3 style="color: #ff4444; text-align: center; margin-top: 100px;">Error loading network data. Check console.</h3>`;
        }
    },

    formatName(id) {
        if (!id) return 'Unknown';
        const found = this.allEntries.find(e => e.id === id);
        if (found && found.name) return found.name;
        const rawName = id.split('/').pop().replace(/[-_]/g, ' ');
        return rawName.charAt(0).toUpperCase() + rawName.slice(1);
    },

    capitalize(str) {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1);
    },

    populateWorldDropdown() {
        const select = document.getElementById('rw-world-select');
        if (!select) return;
        select.innerHTML = `<option value="all">🌍 All Worlds</option>`;
        Array.from(this.availableWorlds).sort().forEach(w => {
            select.insertAdjacentHTML('beforeend', `<option value="${w}">${this.capitalize(w)}</option>`);
        });
    },

    applyWorldFilter(world) {
        this.hiddenNodes.clear();
        this.isolatedNode = null;
        this.buildGraphData(world);
        this.populateFocusDropdown();
        this.updateFilterUI();
        if (this.network) this.network.fit({ animation: { duration: 800, easingFunction: 'easeInOutQuad' } });
    },

    // Filter Actions triggered from the Context Menu
    isolateNode(nodeId) {
        this.isolatedNode = nodeId;
        this.hiddenNodes.clear();
        this.hideContextMenu();
        this.buildGraphData(document.getElementById('rw-world-select').value);
        this.updateFilterUI();
        if (this.network) this.network.fit({ animation: { duration: 800 } });
    },

    hideNode(nodeId) {
        this.hiddenNodes.add(nodeId);
        this.hideContextMenu();
        this.buildGraphData(document.getElementById('rw-world-select').value);
        this.updateFilterUI();
    },

    resetFilters() {
        this.hiddenNodes.clear();
        this.isolatedNode = null;
        this.buildGraphData(document.getElementById('rw-world-select').value);
        this.updateFilterUI();
        if (this.network) this.network.fit({ animation: { duration: 800 } });
    },

    updateFilterUI() {
        const btn = document.getElementById('rw-clear-filters-btn');
        if (!btn) return;
        if (this.isolatedNode || this.hiddenNodes.size > 0) {
            btn.classList.remove('hidden');
        } else {
            btn.classList.add('hidden');
        }
    },

    goToPage(nodeId) {
        this.close();
        window.location.hash = nodeId;
    },

    editLinks(nodeId) {
        this.close();
        if (typeof RelationForge !== 'undefined') {
            // Safely pass the character into the new initialization flow
            RelationForge.open([nodeId]);
        } else {
            alert("Relationship Forge module not found.");
        }
    },

    buildGraphData(worldFilter = 'all') {
        const directedEdges = {};
        const validIds = new Set(this.allEntries.map(e => e.id));

        // Calculate allowed nodes for "Isolate" feature
        let allowedNodes = null;
        if (this.isolatedNode) {
            allowedNodes = new Set([this.isolatedNode]);
            // Outbound neighbors
            const sourceEntry = this.allEntries.find(e => e.id === this.isolatedNode);
            if (sourceEntry && sourceEntry.raw && sourceEntry.raw.relationships) {
                sourceEntry.raw.relationships.forEach(r => allowedNodes.add(r.target_id));
            }
            // Inbound neighbors
            this.allEntries.forEach(e => {
                if (e.raw && e.raw.relationships) {
                    if (e.raw.relationships.some(r => r.target_id === this.isolatedNode)) allowedNodes.add(e.id);
                }
            });
        }

        // 1. Gather all directed connections
        this.allEntries.forEach(entry => {
            if (entry.raw && entry.raw.relationships) {
                entry.raw.relationships.forEach(rel => {
                    if (!rel.target_id || !validIds.has(rel.target_id)) return;
                    
                    const key = `${entry.id}|||${rel.target_id}`;
                    directedEdges[key] = {
                        source: entry.id,
                        target: rel.target_id,
                        category: rel.category || 'neutral',
                        label: rel.label || ''
                    };
                });
            }
        });

        const rawEdges = [];
        const handledPairs = new Set();
        let edgeCounter = 0;

        // 2. Resolve Links
        for (const [key, edge] of Object.entries(directedEdges)) {
            const reverseKey = `${edge.target}|||${edge.source}`;
            const pairId = [edge.source, edge.target].sort().join('|||');

            if (handledPairs.has(pairId)) continue;

            const revEdge = directedEdges[reverseKey];
            const edgeColor = this.getEdgeColor(edge.category);

            if (revEdge) {
                const revColor = this.getEdgeColor(revEdge.category);
                const isSym = (edge.category.toLowerCase().trim() === revEdge.category.toLowerCase().trim() && 
                               edge.label.toLowerCase().trim() === revEdge.label.toLowerCase().trim());

                if (isSym) {
                    rawEdges.push({
                        id: `edge-${edgeCounter++}`,
                        from: edge.source, to: edge.target,
                        label: edge.label,
                        color: edgeColor,
                        originalColor: edgeColor, // Saved for hover restore
                        arrows: { to: true, from: true },
                        width: 2.5,
                        font: { align: 'horizontal', color: edgeColor.color, strokeWidth: 2, strokeColor: '#111' }
                    });
                } else {
                    rawEdges.push({
                        id: `edge-${edgeCounter++}`,
                        from: edge.source, to: edge.target,
                        label: edge.label,
                        color: edgeColor,
                        originalColor: edgeColor,
                        arrows: { to: true },
                        smooth: { type: 'curvedCW', roundness: 0.15 },
                        width: 2,
                        font: { align: 'horizontal', color: edgeColor.color, strokeWidth: 2, strokeColor: '#111' }
                    });
                    rawEdges.push({
                        id: `edge-${edgeCounter++}`,
                        from: revEdge.source, to: revEdge.target,
                        label: revEdge.label,
                        color: revColor,
                        originalColor: revColor,
                        arrows: { to: true },
                        smooth: { type: 'curvedCW', roundness: 0.15 },
                        width: 2,
                        font: { align: 'horizontal', color: revColor.color, strokeWidth: 2, strokeColor: '#111' }
                    });
                }
            } else {
                rawEdges.push({
                    id: `edge-${edgeCounter++}`,
                    from: edge.source, to: edge.target,
                    label: edge.label,
                    color: edgeColor,
                    originalColor: edgeColor,
                    arrows: { to: true },
                    dashes: [5, 5],
                    width: 1.5,
                    smooth: { type: 'curvedCW', roundness: 0.1 },
                    font: { align: 'horizontal', color: edgeColor.color, strokeWidth: 2, strokeColor: '#111' }
                });
            }
            handledPairs.add(pairId);
        }

        // 3. Apply Filters (World, Hide, Isolate)
        const entryMap = {};
        this.allEntries.forEach(e => entryMap[e.id] = e);

        const filteredEdges = rawEdges.filter(e => {
            if (this.hiddenNodes.has(e.from) || this.hiddenNodes.has(e.to)) return false;
            if (allowedNodes && (!allowedNodes.has(e.from) || !allowedNodes.has(e.to))) return false;
            
            if (worldFilter !== 'all') {
                const targetStr = `worlds/${worldFilter}/`;
                const fromPath = entryMap[e.from]?.folderPath || '';
                const toPath = entryMap[e.to]?.folderPath || '';
                if (!fromPath.includes(targetStr) && !toPath.includes(targetStr)) return false;
            }
            return true;
        });

        const activeIds = new Set();
        filteredEdges.forEach(e => { activeIds.add(e.from); activeIds.add(e.to); });

        // If isolated mode is ON, make sure the center node appears even if they have 0 friends
        if (this.isolatedNode && !this.hiddenNodes.has(this.isolatedNode)) {
            activeIds.add(this.isolatedNode);
        }

        const nodes = this.allEntries.filter(e => activeIds.has(e.id)).map(entry => {
            return {
                id: entry.id,
                label: this.formatName(entry.id),
                shape: entry.portrait ? 'circularImage' : 'dot',
                image: entry.portrait || undefined,
                opacity: 1, // Native support for hover dimming
                color: { background: '#111', border: entry.color || '#569cd6', highlight: { border: '#fff' } },
                size: entry.portrait ? 35 : 15,
                font: { color: '#d4d4d4', face: 'monospace', size: 14, strokeWidth: 3, strokeColor: '#000' },
                borderWidth: 2
            };
        });

        if (this.nodesData && this.edgesData) {
            this.nodesData.clear(); this.nodesData.add(nodes);
            this.edgesData.clear(); this.edgesData.add(filteredEdges);
        } else {
            this.nodesData = new vis.DataSet(nodes);
            this.edgesData = new vis.DataSet(filteredEdges);
        }
    },

    initNetwork() {
        const container = document.getElementById('rw-canvas-container');
        if (!container) return;

        const data = { nodes: this.nodesData, edges: this.edgesData };
        
        const options = {
            physics: {
                solver: 'forceAtlas2Based',
                forceAtlas2Based: { gravitationalConstant: -100, centralGravity: 0.01, springLength: 200, springConstant: 0.05 },
                maxVelocity: 50, minVelocity: 0.1, stabilization: { iterations: 150 }
            },
            interaction: { hover: true, tooltipDelay: 200, zoomView: true, dragView: true },
            layout: { randomSeed: 42 } 
        };

        this.network = new vis.Network(container, data, options);

        // --- HOVER PHYSICS: Spotlight Mode ---
        this.network.on("hoverNode", (params) => {
            const hoveredNodeId = params.node;
            const connectedEdges = this.network.getConnectedEdges(hoveredNodeId);
            const connectedNodes = this.network.getConnectedNodes(hoveredNodeId);
            connectedNodes.push(hoveredNodeId); // Keep the hovered node visible

            // Dim unconnected nodes
            const nodeUpdates = this.nodesData.get().map(n => ({
                id: n.id,
                opacity: connectedNodes.includes(n.id) ? 1 : 0.15
            }));
            this.nodesData.update(nodeUpdates);

            // Dim unconnected edges
            const edgeUpdates = this.edgesData.get().map(e => {
                const isConnected = connectedEdges.includes(e.id);
                return {
                    id: e.id,
                    color: isConnected ? e.originalColor : { ...e.originalColor, opacity: 0.15 }
                };
            });
            this.edgesData.update(edgeUpdates);
        });

        this.network.on("blurNode", () => {
            // Restore everything to full visibility
            const nodeUpdates = this.nodesData.get().map(n => ({ id: n.id, opacity: 1 }));
            this.nodesData.update(nodeUpdates);
            
            const edgeUpdates = this.edgesData.get().map(e => ({ id: e.id, color: e.originalColor }));
            this.edgesData.update(edgeUpdates);
        });

        // --- CLICK PHYSICS: Context Menu ---
        this.network.on("click", (params) => {
            if (params.nodes.length > 0) {
                const nodeId = params.nodes[0];
                const select = document.getElementById('rw-focus-select');
                if (select) select.value = nodeId;
                
                // Show floating context menu
                const DOMCoords = this.network.canvasToDOM({x: params.pointer.canvas.x, y: params.pointer.canvas.y});
                this.showContextMenu(nodeId, DOMCoords.x, DOMCoords.y);
            } else {
                this.hideContextMenu();
            }
        });

        // Hide context menu if you start dragging the background to pan
        this.network.on("dragStart", () => this.hideContextMenu());
        this.network.on("zoom", () => this.hideContextMenu());
    },

    showContextMenu(nodeId, x, y) {
        const menu = document.getElementById('rw-context-menu');
        const nameLabel = document.getElementById('rw-ctx-name');
        if (!menu || !nameLabel) return;

        nameLabel.textContent = this.formatName(nodeId);
        
        // Offset slightly to not cover the node itself
        menu.style.left = (x + 20) + 'px';
        menu.style.top = (y - 20) + 'px';
        menu.classList.remove('hidden');

        // Bind dynamic shortcuts
        document.getElementById('rw-btn-isolate').onclick = () => this.isolateNode(nodeId);
        document.getElementById('rw-btn-hide').onclick = () => this.hideNode(nodeId);
        document.getElementById('rw-btn-page').onclick = () => this.goToPage(nodeId);
        document.getElementById('rw-btn-edit').onclick = () => this.editLinks(nodeId);
    },

    hideContextMenu() {
        const menu = document.getElementById('rw-context-menu');
        if (menu) menu.classList.add('hidden');
    },

    populateFocusDropdown() {
        const select = document.getElementById('rw-focus-select');
        if (!select || !this.nodesData) return;
        
        select.innerHTML = `<option value="none">-- Select a Character --</option>`;
        const sortedNodes = this.nodesData.get().sort((a, b) => a.label.localeCompare(b.label));
        sortedNodes.forEach(node => {
            select.insertAdjacentHTML('beforeend', `<option value="${node.id}">${node.label}</option>`);
        });
    },

    focusOnNode(nodeId) {
        if (!this.network) return;
        if (nodeId === 'none') {
            this.network.fit({ animation: { duration: 1000, easingFunction: 'easeInOutQuad' } });
            return;
        }
        this.network.focus(nodeId, {
            scale: 1.2,
            animation: { duration: 1000, easingFunction: 'easeInOutQuad' }
        });
    },

    renderHTML() {
        if (document.getElementById('rw-modal')) return;

        const modalHTML = `
            <style>
                .rw-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.95); z-index: 3000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(5px); }
                .rw-modal { background: var(--bg-panel, #1e1e1e); border: 1px solid var(--border, #444); border-radius: 8px; width: 98vw; height: 95vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.8); }
                .rw-header { padding: 15px 20px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; background: var(--bg-dark); z-index: 10; flex-wrap: wrap; gap: 15px; }
                
                .rw-controls { display: flex; gap: 15px; align-items: center; flex-wrap: wrap; }
                .rw-select { padding: 8px 12px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg-panel); color: var(--text-main); outline: none; font-size: 1rem; cursor: pointer; min-width: 180px; }
                .rw-select:focus { border-color: var(--accent); }
                
                .rw-canvas-wrapper { flex: 1; position: relative; background: #0a0a0a; min-height: 500px; display: flex; overflow: hidden; }
                #rw-canvas-container { flex: 1; width: 100%; height: 100%; outline: none; }
                
                /* Context Menu */
                .rw-context-menu { position: absolute; background: var(--bg-panel); border: 1px solid var(--accent); border-radius: 8px; padding: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.8); display: flex; flex-direction: column; gap: 8px; z-index: 100; min-width: 160px; pointer-events: auto; }
                .rw-context-menu h4 { margin: 0 0 5px 0; color: var(--accent); border-bottom: 1px solid var(--border); padding-bottom: 5px; text-transform: uppercase; font-size: 0.9rem; }
                .rw-ctx-btn { background: var(--bg-dark); border: 1px solid var(--border); color: var(--text-main); padding: 8px; border-radius: 4px; cursor: pointer; text-align: left; font-size: 0.9rem; transition: 0.2s; display: flex; gap: 8px; align-items: center; }
                .rw-ctx-btn:hover { background: var(--accent); color: var(--bg-panel); border-color: var(--accent); }
                .rw-ctx-btn.danger:hover { background: #ff4444; color: #fff; border-color: #ff4444; }
                
                .rw-legend { position: absolute; bottom: 20px; left: 20px; background: rgba(0,0,0,0.7); padding: 15px; border-radius: 8px; border: 1px solid var(--border); font-family: monospace; font-size: 0.9rem; pointer-events: none; z-index: 10; display: flex; gap: 30px; backdrop-filter: blur(4px); }
                .rw-legend-col { display: flex; flex-direction: column; gap: 8px; }
                .rw-legend-title { color: var(--accent); font-weight: bold; margin-bottom: 5px; border-bottom: 1px solid var(--border); padding-bottom: 4px; text-transform: uppercase; font-size: 0.8rem; letter-spacing: 1px; }
                .rw-legend-item { display: flex; align-items: center; gap: 10px; color: #fff; }
                .rw-color-box { width: 14px; height: 14px; border-radius: 3px; border: 1px solid #000; }
                .rw-line { width: 25px; height: 3px; }
                
                .hidden { display: none !important; }
            </style>
            
            <div id="rw-modal" class="rw-overlay">
                <div class="rw-modal">
                    <div class="rw-header">
                        <div style="display: flex; align-items: center; gap: 20px;">
                            <h2 style="margin: 0; color: var(--accent);">🕸️ Global Network Web</h2>
                        </div>
                        
                        <div class="rw-controls">
                            <button id="rw-clear-filters-btn" class="hidden" onclick="RelationWeb.resetFilters()" style="background: rgba(255, 165, 0, 0.1); border: 1px solid orange; color: orange; padding: 6px 15px; border-radius: 6px; cursor: pointer; transition: 0.2s; font-weight: bold;">⚠️ Reset Hidden/Isolated Filters</button>

                            <span style="color: var(--text-main); font-weight: bold; margin-left: 10px;">World:</span>
                            <select id="rw-world-select" class="rw-select" onchange="RelationWeb.applyWorldFilter(this.value)">
                                <option value="all">Loading...</option>
                            </select>

                            <span style="color: var(--text-main); font-weight: bold; margin-left: 10px;">Focus:</span>
                            <select id="rw-focus-select" class="rw-select" onchange="RelationWeb.focusOnNode(this.value)">
                                <option value="none">-- Select a Character --</option>
                            </select>
                            
                            <button onclick="RelationWeb.close()" style="background: transparent; border: 1px solid #ff4444; color: #ff4444; padding: 6px 15px; border-radius: 6px; cursor: pointer; transition: 0.2s; font-weight: bold; margin-left: 15px;">Close Web</button>
                        </div>
                    </div>

                    <div class="rw-canvas-wrapper">
                        <div id="rw-canvas-container"></div>
                        
                        <!-- Floating Context Menu -->
                        <div id="rw-context-menu" class="rw-context-menu hidden">
                            <h4 id="rw-ctx-name">Character Name</h4>
                            <button class="rw-ctx-btn" id="rw-btn-page">📄 Go to Personal Page</button>
                            <button class="rw-ctx-btn" id="rw-btn-isolate">🎯 Show Only This Node</button>
                            <button class="rw-ctx-btn" id="rw-btn-edit">🔗 Edit Relationships</button>
                            <button class="rw-ctx-btn danger" id="rw-btn-hide">❌ Hide from Graph</button>
                        </div>
                        
                        <div class="rw-legend">
                            <div class="rw-legend-col">
                                <div class="rw-legend-title">Alignments (Category)</div>
                                <div class="rw-legend-item"><div class="rw-color-box" style="background: #ffd60a;"></div> Best</div>
                                <div class="rw-legend-item"><div class="rw-color-box" style="background: #34c759;"></div> Good</div>
                                <div class="rw-legend-item"><div class="rw-color-box" style="background: #8e8e93;"></div> Neutral</div>
                                <div class="rw-legend-item"><div class="rw-color-box" style="background: #ff3b30;"></div> Bad</div>
                                <div class="rw-legend-item"><div class="rw-color-box" style="background: #af52de;"></div> Worst</div>
                            </div>
                            <div class="rw-legend-col">
                                <div class="rw-legend-title">Connection Types</div>
                                <div class="rw-legend-item">
                                    <div class="rw-line" style="background: #fff;"></div> Symmetrical (2-Way)
                                </div>
                                <div class="rw-legend-item">
                                    <svg width="25" height="15" viewBox="0 0 25 15" style="overflow: visible;"><path d="M0,7 Q12,-5 25,7" fill="transparent" stroke="#fff" stroke-width="2"/><path d="M0,7 Q12,19 25,7" fill="transparent" stroke="#fff" stroke-width="2"/></svg> 
                                    Asymmetrical (Split)
                                </div>
                                <div class="rw-legend-item">
                                    <div class="rw-line" style="background: #fff; border-bottom: 2px dashed #0a0a0a;"></div> One-Way Link
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    },

    close() {
        if (this.network) {
            this.network.destroy();
            this.network = null;
        }
        const modal = document.getElementById('rw-modal');
        if (modal) modal.remove();
    }
};