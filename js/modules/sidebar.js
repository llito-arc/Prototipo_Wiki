/**
 * SIDEBAR MODULE
 * Flexbox layout: Sticky tool cards at the top, scrollable folder tree at the bottom.
 */
const Sidebar = {
    isInitialized: false,
    width: 280, // Default width

    render(entries) {
        if (!this.isInitialized) {
            this.initUI();
            this.isInitialized = true;
        }

        const list = document.getElementById('fileList');
        if (!list) return;
        list.innerHTML = ''; 

        // --- FOLDER TREE GENERATION ---
        const ignoredFolders = ['resources', 'config', 'utilidades'];
        const tree = { folders: {}, items: [] };

        entries.forEach(entry => {
            const pathStr = entry.path || entry.folderPath || entry.id;
            const parts = pathStr.split('/'); 
            const folderPath = parts.slice(0, -1);
            
            if (folderPath.length === 0) folderPath.push('general');
            if (folderPath.some(f => ignoredFolders.includes(f.toLowerCase()))) return;

            let currentNode = tree;
            folderPath.forEach(folder => {
                if (!currentNode.folders[folder]) {
                    currentNode.folders[folder] = { folders: {}, items: [] };
                }
                currentNode = currentNode.folders[folder];
            });

            currentNode.items.push(entry);
        });

        function renderNode(node, container) {
            const sortedFolders = Object.keys(node.folders).sort((a, b) => a.localeCompare(b));
            
            sortedFolders.forEach(folderName => {
                const subNode = node.folders[folderName];
                const folderTitle = folderName.charAt(0).toUpperCase() + folderName.slice(1).replace(/[-_]/g, ' ');

                const matchingItemIndex = node.items.findIndex(item => {
                    const itemName = (item.path || item.folderPath || item.id).split('/').pop();
                    return itemName.toLowerCase() === folderName.toLowerCase();
                });
                
                let matchingEntry = null;
                if (matchingItemIndex !== -1) {
                    matchingEntry = node.items.splice(matchingItemIndex, 1)[0];
                }

                const details = document.createElement('details');
                details.open = true; 
                details.style.marginBottom = '2px';

                const summary = document.createElement('summary');
                summary.style.cursor = 'pointer';
                summary.style.fontWeight = 'bold';
                summary.style.padding = '4px 0';
                // Folders are blue
                summary.style.color = 'var(--accent, #569cd6)'; 
                
                if (matchingEntry) {
                    summary.innerHTML = `<span class="folder-link" style="transition: all 0.2s; border-bottom: 1px dashed transparent;">${folderTitle}</span>`;
                    const textSpan = summary.querySelector('.folder-link');
                    
                    textSpan.onmouseover = () => {
                        textSpan.style.filter = 'brightness(1.3)';
                        textSpan.style.borderBottomColor = 'var(--accent, #569cd6)';
                    };
                    textSpan.onmouseout = () => {
                        textSpan.style.filter = 'none';
                        textSpan.style.borderBottomColor = 'transparent';
                    };
                    
                    textSpan.onclick = (e) => {
                        e.preventDefault(); 
                        window.location.hash = matchingEntry.id;
                    };
                } else {
                    summary.textContent = folderTitle;
                    summary.style.transition = 'filter 0.2s';
                    summary.onmouseover = () => summary.style.filter = 'brightness(1.3)';
                    summary.onmouseout = () => summary.style.filter = 'none';
                }

                details.appendChild(summary);

                const childrenContainer = document.createElement('div');
                childrenContainer.style.paddingLeft = '15px'; 
                
                renderNode(subNode, childrenContainer);
                
                details.appendChild(childrenContainer);
                container.appendChild(details);
            });

            if (node.items.length > 0) {
                const ul = document.createElement('ul');
                ul.style.listStyleType = 'none';
                ul.style.padding = '0';
                ul.style.margin = '0';

                node.items.sort((a, b) => {
                    const folderA = (a.path || a.folderPath || a.id).split('/').pop().toLowerCase();
                    const folderB = (b.path || b.folderPath || b.id).split('/').pop().toLowerCase();
                    return folderA.localeCompare(folderB);
                });

                node.items.forEach(entry => {
                    const li = document.createElement('li');
                    const folderName = (entry.path || entry.folderPath || entry.id).split('/').pop();
                    const displayName = folderName.charAt(0).toUpperCase() + folderName.slice(1).replace(/[-_]/g, ' ');
                    
                    li.textContent = displayName;
                    li.style.cursor = 'pointer';
                    li.style.padding = '4px 8px';
                    li.style.margin = '2px 0';
                    li.style.borderRadius = '4px';
                    li.style.fontSize = '0.95rem';
                    // Entry-only pages are white
                    li.style.color = '#ffffff'; 
                    li.style.transition = 'background 0.2s, color 0.2s';
                    
                    li.onmouseover = () => {
                        li.style.background = 'rgba(255,255,255,0.06)';
                        li.style.color = 'var(--accent, #569cd6)';
                    };
                    li.onmouseout = () => {
                        li.style.background = 'transparent';
                        li.style.color = '#ffffff';
                    };
                    
                    li.onclick = () => window.location.hash = entry.id;
                    ul.appendChild(li);
                });
                container.appendChild(ul);
            }
        }

        renderNode(tree, list);
    },

    initUI() {
        const renderIcon = (filename) => {
            const path = `/resources/images/${filename}`; 
            if (filename.toLowerCase().endsWith('.svg')) {
                return `<div class="sb-icon" style="-webkit-mask-image: url('${path}'); mask-image: url('${path}');"></div>`;
            } else {
                return `<img class="sb-icon-img" src="${path}" alt="${filename}" onerror="this.style.display='none'">`;
            }
        };

        const headerH3 = document.querySelector('.sidebar-header h3');
        if (headerH3) {
            headerH3.textContent = 'SYSTEM ARCHIVE';
            headerH3.style.letterSpacing = '1px';
            headerH3.style.fontSize = '1.1rem';
            headerH3.style.marginBottom = '15px';
        }

        // Clean up old HTML buttons from the header
        const oldButtons = document.querySelectorAll('.sidebar-header button');
        oldButtons.forEach(btn => btn.remove());

        const sidebar = document.getElementById('sidebar');
        const content = document.getElementById('content');
        if (!sidebar || !content) return;

        // Force Flexbox Layout on Sidebar
        sidebar.style.display = 'flex';
        sidebar.style.flexDirection = 'column';
        sidebar.style.padding = '0'; // Reset padding so children can control it

        // --- INJECT FIXED TOOLS SECTION ---
        if (!document.getElementById('sb-tools')) {
            const toolsContainer = document.createElement('div');
            toolsContainer.id = 'sb-tools';
            
            toolsContainer.innerHTML = `
                <!-- Distinct Home Button -->
                <button class="sb-card home-card" onclick="window.location.hash='home'">
                    <div class="sb-icon-wrapper">${renderIcon('icon-home.svg')}</div>
                    <div class="sb-text"><h4>Home Dashboard</h4></div>
                </button>

                <div class="sb-divider"></div>

                <!-- Database Tools -->
                <button class="sb-card" onclick="window.location.hash='database'">
                    <div class="sb-icon-wrapper">${renderIcon('icon-archive.svg')}</div>
                    <div class="sb-text"><h4>Full Archive</h4></div>
                </button>
                <button class="sb-card" onclick="RelationForge.open()">
                    <div class="sb-icon-wrapper">${renderIcon('icon-forge.svg')}</div>
                    <div class="sb-text"><h4>Relationship Forge</h4></div>
                </button>
                <button class="sb-card" onclick="EntryCreator.openModal()">
                    <div class="sb-icon-wrapper">${renderIcon('icon-create.svg')}</div>
                    <div class="sb-text"><h4>Create Entry</h4></div>
                </button>
                <button class="sb-card" onclick="if(typeof BatchUploader !== 'undefined') BatchUploader.open(); else alert('Not available.');">
                    <div class="sb-icon-wrapper">${renderIcon('icon-upload.svg')}</div>
                    <div class="sb-text"><h4>Batch Uploader</h4></div>
                </button>
            `;
            
            const header = document.querySelector('.sidebar-header');
            header.style.padding = '20px 15px 5px 15px';
            header.insertAdjacentElement('afterend', toolsContainer);
        }

        document.documentElement.style.setProperty('--sidebar-width', `${this.width}px`);
        
        const style = document.createElement('style');
        style.innerHTML = `
            :root { --sidebar-width: 280px; }
            #sidebar {
                width: var(--sidebar-width) !important;
                position: fixed;
                left: 0;
                top: 0;
                bottom: 0;
                z-index: 1000;
                transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                background: var(--bg-dark, #111);
                border-right: 1px solid var(--border, #333);
                box-sizing: border-box;
                overflow: hidden; /* Hide main scrollbar, let fileList scroll */
            }
            #sidebar.collapsed { transform: translateX(-100%); }
            #content {
                margin-left: var(--sidebar-width) !important;
                transition: margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            }
            #content.collapsed { margin-left: 0 !important; }
            
            /* Structural Separations */
            .sidebar-header { flex-shrink: 0; }
            
            #sb-tools { 
                flex-shrink: 0; 
                padding: 0 15px 15px 15px; 
                border-bottom: 1px solid var(--border, #333); 
                box-shadow: 0 4px 15px -5px rgba(0,0,0,0.5); 
                z-index: 10; 
                display: flex; 
                flex-direction: column; 
                gap: 6px; 
            }
            
            #fileList { 
                flex-grow: 1; 
                overflow-y: auto; 
                padding: 15px; 
                margin: 0; 
            }
            
            /* Custom Scrollbar for Folder Tree */
            #fileList::-webkit-scrollbar { width: 6px; }
            #fileList::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 3px; }

            /* Navigation Cards */
            .sb-card {
                background: var(--bg-panel, #1e1e1e);
                border: 1px solid var(--border, #333);
                padding: 8px 10px;
                border-radius: 8px;
                cursor: pointer;
                display: flex;
                align-items: center;
                gap: 12px;
                transition: all 0.2s ease;
                text-align: left;
                width: 100%;
                box-sizing: border-box;
            }
            .sb-card:hover {
                border-color: var(--accent);
                background: rgba(255,255,255,0.03);
                transform: translateX(3px);
            }
            
            /* Separated Home Card */
            .sb-card.home-card {
                border-color: var(--accent);
                background: rgba(255,255,255,0.03);
                margin-bottom: 5px;
            }
            .sb-card.home-card:hover {
                background: var(--accent);
            }
            .sb-card.home-card:hover .sb-icon { background-color: var(--bg-dark); }
            .sb-card.home-card:hover .sb-text h4 { color: var(--bg-dark); }
            
            .sb-divider { height: 1px; background: var(--border, #333); margin: 5px 0; }

            /* Icons & Text */
            .sb-icon-wrapper {
                width: 28px;
                height: 28px;
                flex-shrink: 0;
                border-radius: 6px;
                background: rgba(255,255,255,0.03);
                display: flex;
                justify-content: center;
                align-items: center;
                padding: 4px;
            }
            .sb-icon {
                width: 100%;
                height: 100%;
                background-color: var(--text-main, #fff);
                -webkit-mask-size: contain;
                -webkit-mask-repeat: no-repeat;
                -webkit-mask-position: center;
                mask-size: contain;
                mask-repeat: no-repeat;
                mask-position: center;
                transition: background-color 0.2s;
            }
            .sb-card:hover .sb-icon { background-color: var(--accent); }
            .sb-icon-img { width: 100%; height: 100%; object-fit: contain; }
            .sb-text h4 {
                margin: 0;
                font-size: 0.85rem;
                color: var(--text-main, #d4d4d4);
                font-weight: 600;
                transition: color 0.2s;
            }
            .sb-card:hover .sb-text h4 { color: var(--accent); }
            
            /* Resizer & Toggle */
            #sidebar-resizer {
                position: absolute; top: 0; right: -3px; width: 6px; height: 100%;
                cursor: ew-resize; background: transparent; z-index: 1001; transition: background 0.2s;
            }
            #sidebar-resizer:hover, #sidebar-resizer.resizing { background: var(--accent); }
            
            #sidebar-toggle {
                position: fixed; top: 15px; left: calc(var(--sidebar-width) + 15px);
                z-index: 999; background: var(--bg-panel, #1e1e1e); border: 1px solid var(--border, #444);
                color: var(--text-main, #d4d4d4); padding: 8px 12px; border-radius: 6px; cursor: pointer;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); box-shadow: 0 2px 5px rgba(0,0,0,0.5);
                display: flex; align-items: center; justify-content: center;
            }
            #sidebar-toggle:hover { border-color: var(--accent); color: var(--accent); }
            #sidebar-toggle.collapsed { left: 15px; }
        `;
        document.head.appendChild(style);

        const resizer = document.createElement('div');
        resizer.id = 'sidebar-resizer';
        sidebar.appendChild(resizer);

        const toggleBtn = document.createElement('button');
        toggleBtn.id = 'sidebar-toggle';
        toggleBtn.innerHTML = '☰';
        toggleBtn.title = "Toggle Sidebar";
        document.body.appendChild(toggleBtn);

        toggleBtn.addEventListener('click', () => {
            sidebar.classList.toggle('collapsed');
            content.classList.toggle('collapsed');
            toggleBtn.classList.toggle('collapsed');
        });

        let isResizing = false;
        resizer.addEventListener('mousedown', () => {
            isResizing = true;
            resizer.classList.add('resizing');
            document.body.style.cursor = 'ew-resize';
            document.body.style.userSelect = 'none';
        });

        document.addEventListener('mousemove', (e) => {
            if (!isResizing) return;
            let newWidth = e.clientX;
            if (newWidth < 200) newWidth = 200;
            if (newWidth > 600) newWidth = 600;
            document.documentElement.style.setProperty('--sidebar-width', `${newWidth}px`);
        });

        document.addEventListener('mouseup', () => {
            if (isResizing) {
                isResizing = false;
                resizer.classList.remove('resizing');
                document.body.style.cursor = 'default';
                document.body.style.userSelect = '';
            }
        });
    }
};