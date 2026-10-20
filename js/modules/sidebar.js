/**
 * SIDEBAR MODULE
 * Handles the generation of the navigation list, grouping by nested folders.
 * Includes resizable and collapsible UI functionality.
 */
const Sidebar = {
    isInitialized: false,
    width: 280, // Default starting width

    render(entries) {
        // Run UI setup once
        if (!this.isInitialized) {
            this.initUI();
            this.isInitialized = true;
        }

        const list = document.getElementById('fileList');
        if (!list) return;
        list.innerHTML = ''; 
        
        // 1. Permanent Home Button
        const homeLi = document.createElement('li');
        homeLi.innerHTML = `<strong>🏠 Home</strong>`;
        homeLi.style.cursor = 'pointer';
        homeLi.style.padding = '8px 10px';
        homeLi.style.borderRadius = '6px';
        homeLi.style.transition = 'background 0.2s';
        homeLi.onmouseover = () => homeLi.style.background = 'rgba(255,255,255,0.1)';
        homeLi.onmouseout = () => homeLi.style.background = 'transparent';
        homeLi.onclick = () => window.location.hash = 'home';
        list.appendChild(homeLi);

        const separator = document.createElement('div');
        separator.style.borderBottom = '1px solid var(--border, #444)';
        separator.style.margin = '10px 0';
        list.appendChild(separator);

        // 2. Folders to ignore
        const ignoredFolders = ['resources', 'config', 'utilidades'];

        // 3. Create a Tree structure in memory
        const tree = { folders: {}, items: [] };

        entries.forEach(entry => {
            const parts = entry.id.split('/'); 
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

        // 4. Recursive function to render the HTML tree
        function renderNode(node, container) {
            // A) Sort folders alphabetically before rendering
            const sortedFolders = Object.keys(node.folders).sort((a, b) => a.localeCompare(b));
            
            sortedFolders.forEach(folderName => {
                const subNode = node.folders[folderName];
                const folderTitle = folderName.charAt(0).toUpperCase() + folderName.slice(1);

                const details = document.createElement('details');
                details.open = true; 
                details.style.marginBottom = '5px';

                const summary = document.createElement('summary');
                summary.textContent = `📁 ${folderTitle}`;
                summary.style.cursor = 'pointer';
                summary.style.fontWeight = 'bold';
                summary.style.color = 'var(--accent, #ccc)';
                summary.style.padding = '4px 0';
                details.appendChild(summary);

                const childrenContainer = document.createElement('div');
                childrenContainer.style.paddingLeft = '15px'; 
                childrenContainer.style.marginTop = '5px';
                
                // Recursive call for nested folders
                renderNode(subNode, childrenContainer);
                
                details.appendChild(childrenContainer);
                container.appendChild(details);
            });

            // B) Sort and render items belonging to this level
            if (node.items.length > 0) {
                const ul = document.createElement('ul');
                ul.style.listStyleType = 'none';
                ul.style.padding = '0';
                ul.style.margin = '0';

                // Sort items alphabetically by name
                node.items.sort((a, b) => {
                    const nameA = (a.name || a.id.split('/').pop()).toLowerCase();
                    const nameB = (b.name || b.id.split('/').pop()).toLowerCase();
                    return nameA.localeCompare(nameB);
                });

                node.items.forEach(entry => {
                    const li = document.createElement('li');
                    
                    const folderName = entry.id.split('/').pop();
                    const displayName = folderName.charAt(0).toUpperCase() + folderName.slice(1);
                    
                    li.textContent = displayName;
                    li.style.cursor = 'pointer';
                    li.style.padding = '4px 8px';
                    li.style.margin = '2px 0';
                    li.style.borderRadius = '4px';
                    li.style.transition = 'background 0.2s';
                    
                    li.onmouseover = () => li.style.background = 'rgba(255,255,255,0.05)';
                    li.onmouseout = () => li.style.background = 'transparent';
                    
                    li.onclick = () => window.location.hash = entry.id;
                    ul.appendChild(li);
                });
                container.appendChild(ul);
            }
        }

        renderNode(tree, list);
    },

    initUI() {
        // Change the hardcoded Darksuun header text automatically
        const headerH3 = document.querySelector('.sidebar-header h3');
        if (headerH3 && headerH3.textContent.includes('DARKSUN')) {
            headerH3.textContent = 'SYSTEM ARCHIVE';
            headerH3.style.letterSpacing = '1px';
        }

        const sidebar = document.getElementById('sidebar');
        const content = document.getElementById('content');
        if (!sidebar || !content) return;

        // Set up CSS variables for dynamic resizing
        document.documentElement.style.setProperty('--sidebar-width', `${this.width}px`);
        
        // Inject styles for the resizer and toggle
        const style = document.createElement('style');
        style.innerHTML = `
            :root {
                --sidebar-width: 280px;
            }
            #sidebar {
                width: var(--sidebar-width) !important;
                position: fixed;
                left: 0;
                top: 0;
                bottom: 0;
                z-index: 1000;
                transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            }
            #sidebar.collapsed {
                transform: translateX(-100%);
            }
            #content {
                margin-left: var(--sidebar-width) !important;
                transition: margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            }
            #content.collapsed {
                margin-left: 0 !important;
            }
            #sidebar-resizer {
                position: absolute;
                top: 0;
                right: -3px;
                width: 6px;
                height: 100%;
                cursor: ew-resize;
                background: transparent;
                z-index: 1001;
                transition: background 0.2s;
            }
            #sidebar-resizer:hover, #sidebar-resizer.resizing {
                background: var(--accent);
            }
            #sidebar-toggle {
                position: fixed;
                top: 15px;
                left: calc(var(--sidebar-width) + 15px);
                z-index: 999;
                background: var(--bg-panel, #1e1e1e);
                border: 1px solid var(--border, #444);
                color: var(--text-main, #d4d4d4);
                padding: 8px 12px;
                border-radius: 6px;
                cursor: pointer;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                box-shadow: 0 2px 5px rgba(0,0,0,0.5);
                display: flex;
                align-items: center;
                justify-content: center;
            }
            #sidebar-toggle:hover {
                border-color: var(--accent);
                color: var(--accent);
            }
            #sidebar-toggle.collapsed {
                left: 15px;
            }
        `;
        document.head.appendChild(style);

        // 1. Inject Drag Resizer
        const resizer = document.createElement('div');
        resizer.id = 'sidebar-resizer';
        sidebar.appendChild(resizer);

        // 2. Inject Toggle Button
        const toggleBtn = document.createElement('button');
        toggleBtn.id = 'sidebar-toggle';
        toggleBtn.innerHTML = '☰';
        toggleBtn.title = "Toggle Sidebar";
        document.body.appendChild(toggleBtn);

        // Toggle Logic
        toggleBtn.addEventListener('click', () => {
            sidebar.classList.toggle('collapsed');
            content.classList.toggle('collapsed');
            toggleBtn.classList.toggle('collapsed');
        });

        // Resize Logic
        let isResizing = false;

        resizer.addEventListener('mousedown', (e) => {
            isResizing = true;
            resizer.classList.add('resizing');
            document.body.style.cursor = 'ew-resize';
            document.body.style.userSelect = 'none'; // Prevent text highlighting while dragging
        });

        document.addEventListener('mousemove', (e) => {
            if (!isResizing) return;
            let newWidth = e.clientX;
            if (newWidth < 200) newWidth = 200; // Minimum width
            if (newWidth > 600) newWidth = 600; // Maximum width
            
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