/**
 * ENTRY CREATOR MODULE
 * Premium 4-Step Visual Wizard for Entity Creation & Asset Assignment.
 */
const EntryCreator = {
    state: {
        type: '',
        parentDir: '',
        folderName: '',
        createdId: '',
        files: [],
        portraitIdx: -1,
        bannerIdx: -1
    },

    async openModal() {
        // Reset State
        this.state = { type: '', parentDir: '', folderName: '', createdId: '', files: [], portraitIdx: -1, bannerIdx: -1 };
        
        let folders = [];
        try {
            const res = await fetch('/api/folders');
            if (res.ok) folders = await res.json();
        } catch (e) { console.error("Error fetching folders", e); }

        // Inject Base Modal HTML
        if (document.getElementById('creator-modal')) document.getElementById('creator-modal').remove();
        
        const modal = document.createElement('div');
        modal.id = 'creator-modal';
        modal.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.85); z-index:9999; display:flex; justify-content:center; align-items:center; backdrop-filter:blur(8px); font-family: sans-serif;';
        
        modal.innerHTML = `
            <style>
                .ec-box { background: var(--bg-panel, #1e1e1e); padding: 40px; border-radius: 12px; width: 90%; max-width: 600px; border: 1px solid var(--border, #444); box-shadow: 0 15px 40px rgba(0,0,0,0.8); max-height: 85vh; overflow-y: auto; position: relative; }
                .ec-header { text-align: center; margin-bottom: 30px; }
                .ec-header h2 { margin: 0; color: var(--accent, #569cd6); font-size: 1.8rem; text-transform: uppercase; letter-spacing: 1px; }
                .ec-steps { display: flex; justify-content: center; gap: 10px; margin-top: 15px; }
                .ec-step-dot { width: 12px; height: 12px; border-radius: 50%; background: var(--border, #444); transition: 0.3s; }
                .ec-step-dot.active { background: var(--accent, #569cd6); box-shadow: 0 0 10px var(--accent, #569cd6); }
                
                /* Step 1: Cards */
                .ec-card-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 15px; }
                .ec-type-card { background: rgba(0,0,0,0.2); border: 2px solid var(--border, #333); border-radius: 10px; padding: 25px 15px; text-align: center; cursor: pointer; transition: 0.2s; }
                .ec-type-card:hover { border-color: var(--accent); background: rgba(255,255,255,0.05); transform: translateY(-3px); }
                .ec-type-icon { width: 50px; height: 50px; margin: 0 auto 12px auto; background-color: var(--text-main, #eee); -webkit-mask-size: contain; -webkit-mask-repeat: no-repeat; -webkit-mask-position: center; mask-size: contain; mask-repeat: no-repeat; mask-position: center; transition: background-color 0.2s; }
                .ec-type-card:hover .ec-type-icon { background-color: var(--accent); }
                .ec-type-title { font-weight: bold; color: var(--text-main, #eee); font-size: 1.1rem; }
                
                /* Step 2: Folder Chips */
                .ec-search { width: 100%; padding: 12px 15px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg-dark); color: var(--text-main); margin-bottom: 15px; font-size: 1rem; outline: none; box-sizing: border-box; }
                .ec-search:focus { border-color: var(--accent); }
                .ec-folder-list { display: flex; flex-direction: column; gap: 8px; max-height: 300px; overflow-y: auto; padding-right: 5px; }
                .ec-folder-chip { background: rgba(0,0,0,0.3); border: 1px solid var(--border); padding: 12px 15px; border-radius: 8px; cursor: pointer; text-align: left; transition: 0.2s; display: flex; align-items: center; gap: 10px; color: var(--text-main); font-size: 0.95rem; }
                .ec-folder-chip:hover { border-color: var(--accent); background: rgba(255,255,255,0.05); }
                .ec-breadcrumb { opacity: 0.6; font-size: 0.85em; margin-right: 5px; }
                
                /* Input & Buttons */
                .ec-input { width: 100%; padding: 15px; background: var(--bg-dark); color: var(--text-main); border: 1px solid var(--border); border-radius: 8px; font-size: 1.2rem; outline: none; text-align: center; font-weight: bold; box-sizing: border-box; }
                .ec-input:focus { border-color: var(--accent); }
                .ec-btn-row { display: flex; justify-content: space-between; margin-top: 30px; gap: 15px; }
                .ec-btn { flex: 1; padding: 12px; border-radius: 8px; font-weight: bold; font-size: 1.1rem; cursor: pointer; transition: 0.2s; border: none; }
                .ec-btn-cancel { background: transparent; border: 1px solid #ff4444; color: #ff4444; }
                .ec-btn-cancel:hover { background: rgba(255,0,0,0.1); }
                .ec-btn-primary { background: var(--accent); color: var(--bg-dark, #000); }
                .ec-btn-primary:hover { filter: brightness(1.2); }
                
                /* Image Roles Gallery */
                .ec-dropzone { border: 2px dashed var(--accent); padding: 40px 20px; border-radius: 8px; text-align: center; cursor: pointer; background: rgba(0,0,0,0.2); transition: 0.2s; font-size: 1.1rem; color: var(--accent); }
                .ec-dropzone:hover { background: rgba(255,255,255,0.05); }
                .ec-gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 15px; margin-top: 20px; }
                .ec-img-card { position: relative; border-radius: 8px; overflow: hidden; border: 2px solid var(--border); background: #000; aspect-ratio: 1/1; }
                .ec-img-card img { width: 100%; height: 100%; object-fit: cover; opacity: 0.8; transition: 0.2s; }
                .ec-img-card:hover img { opacity: 1; }
                .ec-role-bar { position: absolute; bottom: 0; left: 0; width: 100%; background: rgba(0,0,0,0.8); display: flex; justify-content: space-around; padding: 5px 0; backdrop-filter: blur(2px); }
                .ec-role-btn { background: transparent; border: none; color: #888; cursor: pointer; font-size: 1.2rem; transition: 0.2s; padding: 2px; }
                .ec-role-btn:hover { transform: scale(1.2); }
                .ec-role-btn.active-portrait { color: #4caf50; filter: drop-shadow(0 0 5px #4caf50); }
                .ec-role-btn.active-banner { color: #2196f3; filter: drop-shadow(0 0 5px #2196f3); }
                
                /* Custom Scrollbar */
                .ec-folder-list::-webkit-scrollbar { width: 6px; }
                .ec-folder-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 3px; }
            </style>
            <div class="ec-box">
                <button id="ec-close-modal" style="position: absolute; top: 15px; right: 20px; background: transparent; border: none; color: #888; font-size: 1.5rem; cursor: pointer;">&times;</button>
                
                <div class="ec-header">
                    <h2 id="ec-title">New Entry</h2>
                    <div class="ec-steps">
                        <div class="ec-step-dot active" id="dot-1"></div>
                        <div class="ec-step-dot" id="dot-2"></div>
                        <div class="ec-step-dot" id="dot-3"></div>
                        <div class="ec-step-dot" id="dot-4"></div>
                    </div>
                </div>

                <!-- VIEWS CONTAINER -->
                <div id="ec-view-container"></div>
            </div>
        `;
        document.body.appendChild(modal);

        document.getElementById('ec-close-modal').onclick = () => modal.remove();
        
        // Expose folders array to the views
        this.availableFolders = folders.length > 0 ? folders : ['worlds/general'];
        
        this.renderStep1();
    },

    // ------------------------------------------------------------------------
    // STEP 1: SELECT TYPE (SVG Icons Applied)
    // ------------------------------------------------------------------------
    renderStep1() {
        this.updateDots(1);
        document.getElementById('ec-title').innerText = "Select Template";
        const container = document.getElementById('ec-view-container');
        
        container.innerHTML = `
            <div class="ec-card-grid">
                <div class="ec-type-card" data-type="character">
                    <div style="width:50px; height:50px; margin:0 auto 12px auto; background-color:var(--text-main, #eee); -webkit-mask:url('/resources/images/icon-characters.svg') center/contain no-repeat; mask:url('/resources/images/icon-characters.svg') center/contain no-repeat; transition:0.2s;"></div>
                    <div class="ec-type-title">Character</div>
                </div>
                <div class="ec-type-card" data-type="lore">
                    <div style="width:50px; height:50px; margin:0 auto 12px auto; background-color:var(--text-main, #eee); -webkit-mask:url('/resources/images/icon-dictionary.svg') center/contain no-repeat; mask:url('/resources/images/icon-dictionary.svg') center/contain no-repeat; transition:0.2s;"></div>
                    <div class="ec-type-title">Lore</div>
                </div>
                <div class="ec-type-card" data-type="location">
                    <div style="width:50px; height:50px; margin:0 auto 12px auto; background-color:var(--text-main, #eee); -webkit-mask:url('/resources/images/icon-home.svg') center/contain no-repeat; mask:url('/resources/images/icon-home.svg') center/contain no-repeat; transition:0.2s;"></div>
                    <div class="ec-type-title">Location</div>
                </div>
            </div>
        `;

        // Apply hover color logic
        container.querySelectorAll('.ec-type-card').forEach(card => {
            const icon = card.querySelector('div');
            card.onmouseover = () => icon.style.backgroundColor = 'var(--accent)';
            card.onmouseout = () => icon.style.backgroundColor = 'var(--text-main, #eee)';
            
            card.onclick = () => {
                this.state.type = card.getAttribute('data-type') === 'location' ? 'lore' : card.getAttribute('data-type');
                this.renderStep2();
            };
        });
    },

    // ------------------------------------------------------------------------
    // STEP 2: SELECT PARENT FOLDER (Quick Access + Sidebar Tree + Search)
    // ------------------------------------------------------------------------
    async renderStep2() {
        this.updateDots(2);
        document.getElementById('ec-title').innerText = "Select Destination";
        const container = document.getElementById('ec-view-container');

        // Loading state
        container.innerHTML = `<div style="text-align:center; padding:40px; color:#888; font-weight:bold;">Loading Archive...</div>`;

        try {
            // 1. Fetch live world data
            const res = await fetch(`/api/wiki-index?t=${Date.now()}`);
            if (!res.ok) throw new Error("Failed to load index");
            const entries = await res.json();

            // 2. Build Quick Access
            const validFolders = this.availableFolders.filter(f => !f.split('/').includes('images'));
            const targetType = this.state.type === 'lore' ? 'lore' : (this.state.type === 'location' ? 'locations' : 'characters');
            const quickPicks = validFolders.filter(f => f.endsWith(targetType) || f.endsWith('locations')).slice(0, 3);
            
            let quickPicksHtml = '';
            if (quickPicks.length > 0) {
                quickPicksHtml = `
                    <div style="margin-bottom: 25px;">
                        <div style="font-size: 0.85rem; color: #888; margin-bottom: 10px; text-transform: uppercase; font-weight: bold;">Quick Access</div>
                        <div style="display: flex; flex-direction: column; gap: 8px;">
                            ${quickPicks.map(f => {
                                // Format from 'worlds/darksuun/characters' to 'Darksuun / Characters'
                                const p = f.split('/');
                                const world = (p[1] || 'General').charAt(0).toUpperCase() + (p[1] || 'General').slice(1);
                                // Capitalize each word in the subfolder path
                                const sub = p.slice(2).join(' / ').replace(/[-_]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                                
                                return `
                                <button class="ec-target-link" data-path="${f}" style="background: rgba(0,0,0,0.2); border: 1px solid var(--accent); padding: 12px 15px; border-radius: 6px; cursor: pointer; text-align: center; transition: 0.2s; color: var(--accent); font-weight: bold; font-size: 1rem;">
                                    ${world} / ${sub}
                                </button>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `;
            }

            // 3. Build the exact tree structure from the Sidebar
            const ignoredFolders = ['resources', 'config', 'utilidades'];
            const tree = { folders: {}, items: [], path: '' };
            const flatTargets = new Set([...validFolders]); // Used for the search bar

            entries.forEach(entry => {
                const pathStr = entry.path || entry.folderPath || entry.id;
                flatTargets.add(pathStr); // Track all valid destinations for the search

                const parts = pathStr.split('/');
                const folderPath = parts.slice(0, -1);
                
                if (folderPath.length === 0) folderPath.push('general');
                if (folderPath.some(f => ignoredFolders.includes(f.toLowerCase()))) return;

                let currentNode = tree;
                let buildPath = '';
                
                folderPath.forEach((folder, index) => {
                    buildPath += (index === 0 ? folder : '/' + folder);
                    if (!currentNode.folders[folder]) {
                        currentNode.folders[folder] = { folders: {}, items: [], path: buildPath };
                    }
                    currentNode = currentNode.folders[folder];
                });

                currentNode.items.push(entry);
            });

            // 4. Render the Tree
            function renderTree(node) {
                let html = '';
                const sortedFolders = Object.keys(node.folders).sort((a, b) => a.localeCompare(b));
                
                sortedFolders.forEach(folderName => {
                    const subNode = node.folders[folderName];
                    const folderTitle = folderName.charAt(0).toUpperCase() + folderName.slice(1).replace(/[-_]/g, ' ');

                    const matchIdx = node.items.findIndex(item => {
                        const itemName = (item.path || item.folderPath || item.id).split('/').pop();
                        return itemName.toLowerCase() === folderName.toLowerCase();
                    });
                    
                    let matchingEntry = null;
                    if (matchIdx !== -1) {
                        matchingEntry = node.items.splice(matchIdx, 1)[0];
                    }

                    const targetPath = matchingEntry ? (matchingEntry.path || matchingEntry.folderPath || matchingEntry.id) : subNode.path;

                    html += `
                    <details open style="margin-bottom: 2px;">
                        <summary style="cursor:pointer; font-weight:bold; padding:4px 0; color:var(--accent, #569cd6); display:flex; align-items:center; user-select:none;">
                            <span class="ec-target-link" data-path="${targetPath}" style="flex-grow:1; transition:filter 0.2s;">${folderTitle}</span>
                        </summary>
                        <div style="padding-left:15px; border-left:1px solid rgba(255,255,255,0.1); margin-left:6px;">
                            ${renderTree(subNode)}
                        </div>
                    </details>`;
                });

                if (node.items.length > 0) {
                    html += `<ul style="list-style-type:none; padding:0; margin:0;">`;
                    node.items.sort((a, b) => {
                        const fa = (a.path || a.folderPath || a.id).split('/').pop().toLowerCase();
                        const fb = (b.path || b.folderPath || b.id).split('/').pop().toLowerCase();
                        return fa.localeCompare(fb);
                    });

                    node.items.forEach(entry => {
                        const itemName = (entry.path || entry.folderPath || entry.id).split('/').pop();
                        const displayName = itemName.charAt(0).toUpperCase() + itemName.slice(1).replace(/[-_]/g, ' ');
                        const targetPath = entry.path || entry.folderPath || entry.id;
                        
                        html += `
                        <li style="margin:2px 0;">
                            <span class="ec-target-link-item" data-path="${targetPath}" style="cursor:pointer; padding:4px 8px; border-radius:4px; display:block; color:#ffffff; font-size:0.95rem; transition:background 0.2s, color 0.2s;">
                                ${displayName}
                            </span>
                        </li>`;
                    });
                    html += `</ul>`;
                }
                return html;
            }

            // Inject the complete View with Search Input
            container.innerHTML = `
                ${quickPicksHtml}
                <div style="font-size: 0.85rem; color: #888; margin-bottom: 10px; text-transform: uppercase; font-weight: bold;">Full Directory</div>
                <input type="text" id="ec-folder-search" class="ec-search" placeholder="Search folders or pages (e.g., 'city')..." style="width: 100%; padding: 12px; margin-bottom: 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg-dark); color: var(--text-main); outline: none; box-sizing: border-box;">
                
                <div id="ec-tree-view" class="ec-folder-list" style="max-height: 250px; background: rgba(0,0,0,0.2); padding: 15px; border-radius: 8px; border: 1px solid var(--border); overflow-y: auto;">
                    ${renderTree(tree)}
                </div>

                <div id="ec-search-view" class="ec-folder-list" style="display:none; max-height: 250px; background: rgba(0,0,0,0.2); padding: 15px; border-radius: 8px; border: 1px solid var(--border); overflow-y: auto; flex-direction: column; gap: 5px;">
                </div>

                <div class="ec-btn-row">
                    <button class="ec-btn ec-btn-cancel" id="ec-back-1">Back</button>
                </div>
            `;

            document.getElementById('ec-back-1').onclick = () => this.renderStep1();

            // Universal Binding Logic for Tree and Search results
            const bindClick = (el) => {
                el.onclick = (e) => {
                    e.preventDefault();
                    this.state.parentDir = el.getAttribute('data-path');
                    this.renderStep3();
                };
            };

            // Bind Hover & Click for Tree
            container.querySelectorAll('.ec-target-link').forEach(el => {
                if (el.tagName === 'BUTTON') { // Quick Picks hover
                    el.onmouseover = () => el.style.background = 'rgba(255,255,255,0.05)';
                    el.onmouseout = () => el.style.background = 'rgba(0,0,0,0.2)';
                } else { // Tree folders hover
                    el.onmouseover = () => el.style.filter = 'brightness(1.3)';
                    el.onmouseout = () => el.style.filter = 'none';
                }
                bindClick(el);
            });

            container.querySelectorAll('.ec-target-link-item').forEach(el => {
                el.onmouseover = () => {
                    el.style.background = 'rgba(255,255,255,0.06)';
                    el.style.color = 'var(--accent, #569cd6)';
                };
                el.onmouseout = () => {
                    el.style.background = 'transparent';
                    el.style.color = '#ffffff';
                };
                bindClick(el);
            });

            // Search Bar Logic
            const searchInput = document.getElementById('ec-folder-search');
            const treeView = document.getElementById('ec-tree-view');
            const searchView = document.getElementById('ec-search-view');
            const flatTargetsArr = Array.from(flatTargets);

            searchInput.addEventListener('input', (e) => {
                const term = e.target.value.toLowerCase().trim();
                if (!term) {
                    treeView.style.display = 'block';
                    searchView.style.display = 'none';
                    return;
                }
                
                treeView.style.display = 'none';
                searchView.style.display = 'flex';
                
                const matches = flatTargetsArr.filter(f => f.toLowerCase().includes(term));
                
                if (matches.length === 0) {
                    searchView.innerHTML = `<div style="color: #888; text-align: center; padding: 20px;">No paths found.</div>`;
                } else {
                    searchView.innerHTML = matches.map(m => {
                        const name = m.split('/').pop().replace(/[-_]/g, ' ');
                        const nameCap = name.charAt(0).toUpperCase() + name.slice(1);
                        return `
                        <div class="ec-search-result" data-path="${m}" style="cursor:pointer; padding:10px 12px; background:rgba(0,0,0,0.3); border:1px solid var(--border); border-radius:6px; display:flex; justify-content:space-between; align-items:center; transition:0.2s;">
                            <span style="color:var(--text-main); font-weight:bold;">${nameCap}</span>
                            <span style="color:#888; font-size:0.75rem; max-width:60%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${m}</span>
                        </div>
                    `}).join('');

                    searchView.querySelectorAll('.ec-search-result').forEach(el => {
                        el.onmouseover = () => { el.style.borderColor = 'var(--accent)'; el.style.background = 'rgba(255,255,255,0.05)'; };
                        el.onmouseout = () => { el.style.borderColor = 'var(--border)'; el.style.background = 'rgba(0,0,0,0.3)'; };
                        bindClick(el);
                    });
                }
            });

        } catch (error) {
            console.error(error);
            container.innerHTML = `
                <div style="text-align:center; color:#ff4444; margin-bottom: 20px;">Error loading directory.</div>
                <button class="ec-btn ec-btn-cancel" id="ec-back-1">Back</button>
            `;
            document.getElementById('ec-back-1').onclick = () => this.renderStep1();
        }
    },

    // ------------------------------------------------------------------------
    // STEP 3: NAME & CREATE
    // ------------------------------------------------------------------------
    renderStep3() {
        this.updateDots(3);
        document.getElementById('ec-title').innerText = "Name the Entry";
        const container = document.getElementById('ec-view-container');

        container.innerHTML = `
            <div style="text-align: center; margin-bottom: 20px; color: #888; font-size: 0.95rem;">
                Target: <span style="color: var(--accent);">${this.state.parentDir}</span>
            </div>
            <input type="text" id="ec-name-input" class="ec-input" placeholder="Entity Name (e.g. 'King Rufus')" autocomplete="off">
            <p style="text-align: center; color: #666; font-size: 0.85rem; margin-top: 10px;">The folder will be automatically formatted for the system.</p>
            
            <div class="ec-btn-row">
                <button class="ec-btn ec-btn-cancel" id="ec-back-2">Back</button>
                <button class="ec-btn ec-btn-primary" id="ec-create-btn">Create</button>
            </div>
        `;

        document.getElementById('ec-back-2').onclick = () => this.renderStep2();
        
        const inputEl = document.getElementById('ec-name-input');
        inputEl.focus();

        document.getElementById('ec-create-btn').onclick = async () => {
            const rawName = inputEl.value.trim();
            if (!rawName) return alert("Please enter a name.");

            // Convert "King Rufus" to "king_rufus" for the physical folder
            this.state.folderName = rawName.toLowerCase().replace(/[\s\W-]+/g, '_');
            
            const btn = document.getElementById('ec-create-btn');
            btn.textContent = "Forging...";
            btn.disabled = true;

            try {
                const res = await fetch('/api/create-entry', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        type: this.state.type,
                        parentDir: this.state.parentDir,
                        folderName: this.state.folderName
                    })
                });
                
                const result = await res.json();
                
                if (result.success) {
                    this.state.createdId = result.id; // Store the new hash ID
                    this.renderStep4();
                } else {
                    alert(result.error);
                    btn.textContent = "Create";
                    btn.disabled = false;
                }
            } catch (e) { 
                alert("Connection error"); 
                btn.textContent = "Create";
                btn.disabled = false;
            }
        };
    },

    // ------------------------------------------------------------------------
    // STEP 4: ASSETS & SMART ROLES
    // ------------------------------------------------------------------------
    renderStep4() {
        this.updateDots(4);
        document.getElementById('ec-title').innerText = "Assign Assets";
        const container = document.getElementById('ec-view-container');

        container.innerHTML = `
            <div style="text-align: center; margin-bottom: 15px; color: #aaa; font-size: 0.95rem;">
                Entry Created! Add images now, or skip to the Editor.
            </div>
            
            <input type="file" id="ec-file-input" multiple accept="image/*" style="display:none;">
            <div id="ec-dropzone" class="ec-dropzone">
                Click or Drag Images Here
            </div>
            
            <div id="ec-gallery" class="ec-gallery"></div>
            
            <div class="ec-btn-row">
                <button class="ec-btn ec-btn-cancel" id="ec-skip-btn" style="border-color: #666; color: #aaa;">Skip to Editor</button>
                <button class="ec-btn ec-btn-primary" id="ec-upload-btn" style="display: none;">Upload & Open</button>
            </div>
        `;

        const dropzone = document.getElementById('ec-dropzone');
        const fileInput = document.getElementById('ec-file-input');
        const gallery = document.getElementById('ec-gallery');
        const uploadBtn = document.getElementById('ec-upload-btn');

        const processFiles = (fileList) => {
            Array.from(fileList).forEach(file => {
                if (!file.type.startsWith('image/')) return;
                
                const reader = new FileReader();
                reader.onload = (ev) => {
                    const idx = this.state.files.length;
                    
                    // Store the raw file and base64 data
                    this.state.files.push({ name: file.name, data: ev.target.result });
                    
                    const card = document.createElement('div');
                    card.className = 'ec-img-card';
                    card.innerHTML = `
                        <img src="${ev.target.result}">
                        <div class="ec-role-bar">
                            <button class="ec-role-btn portrait-btn" data-idx="${idx}" title="Set as Portrait">👤</button>
                            <button class="ec-role-btn banner-btn" data-idx="${idx}" title="Set as Banner">🖼️</button>
                        </div>
                    `;
                    gallery.appendChild(card);
                    
                    // Role Toggling Logic
                    const pBtn = card.querySelector('.portrait-btn');
                    const bBtn = card.querySelector('.banner-btn');
                    
                    pBtn.onclick = () => {
                        if (this.state.portraitIdx === idx) {
                            this.state.portraitIdx = -1;
                            pBtn.classList.remove('active-portrait');
                        } else {
                            // Clear previous portrait
                            if(this.state.portraitIdx !== -1) {
                                const oldBtn = gallery.querySelector(`.portrait-btn[data-idx="${this.state.portraitIdx}"]`);
                                if(oldBtn) oldBtn.classList.remove('active-portrait');
                            }
                            this.state.portraitIdx = idx;
                            pBtn.classList.add('active-portrait');
                            // Ensure it's not also the banner
                            if(this.state.bannerIdx === idx) {
                                this.state.bannerIdx = -1;
                                bBtn.classList.remove('active-banner');
                            }
                        }
                    };

                    bBtn.onclick = () => {
                        if (this.state.bannerIdx === idx) {
                            this.state.bannerIdx = -1;
                            bBtn.classList.remove('active-banner');
                        } else {
                            if(this.state.bannerIdx !== -1) {
                                const oldBtn = gallery.querySelector(`.banner-btn[data-idx="${this.state.bannerIdx}"]`);
                                if(oldBtn) oldBtn.classList.remove('active-banner');
                            }
                            this.state.bannerIdx = idx;
                            bBtn.classList.add('active-banner');
                            if(this.state.portraitIdx === idx) {
                                this.state.portraitIdx = -1;
                                pBtn.classList.remove('active-portrait');
                            }
                        }
                    };
                };
                reader.readAsDataURL(file);
            });
            
            dropzone.style.display = 'none';
            uploadBtn.style.display = 'block';
        };

        // File Selection Events
        dropzone.onclick = () => fileInput.click();
        fileInput.onchange = (e) => processFiles(e.target.files);

        dropzone.ondragover = (e) => { e.preventDefault(); dropzone.style.background = 'rgba(255,255,255,0.1)'; };
        dropzone.ondragleave = (e) => { e.preventDefault(); dropzone.style.background = 'rgba(0,0,0,0.2)'; };
        dropzone.ondrop = (e) => {
            e.preventDefault();
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) processFiles(e.dataTransfer.files);
        };

        const finalize = () => {
            document.getElementById('creator-modal').remove();
            window.location.hash = this.state.createdId; // Route by Hash ID
            // Small delay to let the page load before triggering the edit button
            setTimeout(() => {
                const editBtn = document.getElementById('btn-edit-character') || document.getElementById('btn-edit-lore');
                if (editBtn) editBtn.dispatchEvent(new Event('click'));
            }, 800);
        };

        document.getElementById('ec-skip-btn').onclick = finalize;
        
        uploadBtn.onclick = async () => {
            uploadBtn.textContent = "Uploading...";
            uploadBtn.disabled = true;

            // Upload files concurrently using Promise.all and the new endpoint
            const uploadPromises = this.state.files.map((fileObj, index) => {
                let finalName = fileObj.name;
                
                // Smart Renaming for Portrait / Banner
                if (index === this.state.portraitIdx) finalName = 'portrait_' + finalName;
                if (index === this.state.bannerIdx) finalName = 'banner_' + finalName;

                return fetch('/api/upload-image', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        id: this.state.createdId, 
                        filename: finalName, 
                        base64Data: fileObj.data 
                    })
                });
            });

            await Promise.all(uploadPromises);
            finalize();
        };
    },

    updateDots(step) {
        for(let i=1; i<=4; i++) {
            const dot = document.getElementById(`dot-${i}`);
            if(dot) {
                if (i <= step) dot.classList.add('active');
                else dot.classList.remove('active');
            }
        }
    }
};