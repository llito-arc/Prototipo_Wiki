/**
 * HOME TEMPLATE MODULE
 * Premium Creator Dashboard with smart icon rendering (SVG masks + standard images).
 */
const HomeTemplate = {
    render(container) {
        
        // SMART HELPER: Automatically decides how to render the image based on its extension
        const renderIcon = (filename) => {
            const path = `/resources/images/${filename}`; 
            if (filename.toLowerCase().endsWith('.svg')) {
                return `<div class="dash-icon" style="-webkit-mask-image: url('${path}'); mask-image: url('${path}');"></div>`;
            } else {
                // Restored the onerror trap to keep the UI clean if an image is ever missing
                return `<img class="dash-icon-img" src="${path}" alt="${filename}" onerror="this.style.display='none'">`;
            }
        };

        container.innerHTML = `
            <style>
                .dashboard-container { max-width: 1200px; margin: 0 auto; padding: 40px 20px; }
                
                /* Header Styling (Forced absolute center via Flexbox) */
                .dash-header { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; margin-bottom: 50px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 30px; }
                .dash-header h1 { color: var(--text-main); font-size: 2.8rem; font-weight: 800; letter-spacing: -0.5px; margin: 0 0 10px 0; text-align: center; }
                .dash-header p { color: #888; font-size: 1.15rem; margin: 0; text-align: center; max-width: 800px; }
                
                .dash-section { margin-bottom: 50px; }
                .dash-section h2 { margin-top: 0; color: var(--text-main); font-size: 1.2rem; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 25px; opacity: 0.6; }
                
                /* Grid Layout */
                .dash-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 20px; }
                
                /* Premium Card Button Styling */
                .dash-btn { 
                    background: var(--bg-panel); 
                    border: 1px solid var(--border); 
                    padding: 20px; 
                    border-radius: 12px; 
                    cursor: pointer; 
                    text-align: left; 
                    transition: all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1); 
                    display: flex; 
                    align-items: center; 
                    gap: 20px; 
                    box-shadow: 0 4px 15px rgba(0,0,0,0.2); 
                    position: relative; 
                    overflow: hidden;
                }
                
                .dash-btn:hover { 
                    transform: translateY(-4px); 
                    box-shadow: 0 12px 25px rgba(0,0,0,0.4); 
                    border-color: var(--accent); 
                    background: var(--bg-dark);
                }
                
                /* Universal Icon Housing */
                .dash-icon-wrapper { 
                    width: 64px; 
                    height: 64px; 
                    flex-shrink: 0; 
                    border-radius: 12px; 
                    background: rgba(255,255,255,0.03); 
                    border: 1px solid rgba(255,255,255,0.05);
                    display: flex; 
                    justify-content: center; 
                    align-items: center; 
                    padding: 12px; 
                    transition: all 0.3s ease; 
                }
                
                .dash-btn:hover .dash-icon-wrapper { 
                    transform: scale(1.05) rotate(-2deg); 
                    background: rgba(255,255,255,0.08); 
                }
                
                /* MODE A: SVG Dynamic Masking */
                .dash-icon { 
                    width: 100%; 
                    height: 100%; 
                    background-color: var(--text-main, #ffffff); /* Base text color */
                    -webkit-mask-size: contain;
                    -webkit-mask-repeat: no-repeat;
                    -webkit-mask-position: center;
                    mask-size: contain;
                    mask-repeat: no-repeat;
                    mask-position: center;
                    transition: background-color 0.2s;
                }

                /* MODE B: Standard PNG/JPG Image */
                .dash-icon-img {
                    width: 100%; 
                    height: 100%; 
                    object-fit: contain; 
                    filter: drop-shadow(0 4px 6px rgba(0,0,0,0.5));
                    transition: filter 0.2s;
                }

                /* Thematic Hover Colors (SVGs get colored, PNGs get brighter) */
                .dash-btn:hover .dash-icon { background-color: var(--accent); }
                .dash-btn:hover .dash-icon-img { filter: drop-shadow(0 6px 8px rgba(0,0,0,0.7)) brightness(1.2); }
                
                .dash-btn.action:hover .dash-icon { background-color: #4caf50; }
                .dash-btn.admin:hover .dash-icon { background-color: #ff4444; }
                
                /* Text Block Styling */
                .dash-text { display: flex; flex-direction: column; gap: 6px; }
                .dash-text h3 { margin: 0; font-size: 1.25rem; color: var(--text-main); font-weight: 700; transition: color 0.2s; }
                .dash-text p { margin: 0; font-size: 0.9rem; color: #888; line-height: 1.5; }
                
                /* Thematic Hover Colors for Text */
                .dash-btn:hover .dash-text h3 { color: var(--accent); }
                .dash-btn.action:hover { border-color: #4caf50; }
                .dash-btn.action:hover .dash-text h3 { color: #4caf50; }
                .dash-btn.admin:hover { border-color: #ff4444; }
                .dash-btn.admin:hover .dash-text h3 { color: #ff4444; }
            </style>
            
            <div class="dashboard-container">
                <header class="dash-header">
                    <h1>System Archive</h1>
                    <p>Central management dashboard and universe configuration.</p>
                </header>

                <!-- CREATION & UPLOADS -->
                <div class="dash-section">
                    <h2>Quick Actions</h2>
                    <div class="dash-grid">
                        <button class="dash-btn action" onclick="EntryCreator.openModal()">
                            <div class="dash-icon-wrapper">
                                ${renderIcon('icon-create.svg')}
                            </div>
                            <div class="dash-text">
                                <h3>Create New Entry</h3>
                                <p>Generate a new blank character, lore, or location folder instantly.</p>
                            </div>
                        </button>
                        
                        <button class="dash-btn action" onclick="BatchUploader.open()">
                            <div class="dash-icon-wrapper">
                                ${renderIcon('icon-upload.svg')}
                            </div>
                            <div class="dash-text">
                                <h3>Batch Uploader</h3>
                                <p>Distribute multiple artworks to different galleries and inject EXIF data.</p>
                            </div>
                        </button>
                        
                        <button class="dash-btn action" onclick="RelationForge.open()">
                            <div class="dash-icon-wrapper">
                                ${renderIcon('icon-forge.svg')}
                            </div>
                            <div class="dash-text">
                                <h3>Relationship Forge</h3>
                                <p>Batch-link multiple entities together using mutual, reciprocal, or one-way logic.</p>
                            </div>
                        </button>
                    </div>
                </div>

                <!-- QUICK NAVIGATION -->
                <div class="dash-section">
                    <h2>Database Portals</h2>
                    <div class="dash-grid">
                        <button class="dash-btn" onclick="window.location.hash='database'">
                            <div class="dash-icon-wrapper">
                                ${renderIcon('icon-archive.svg')}
                            </div>
                            <div class="dash-text">
                                <h3>Full Archive</h3>
                                <p>Browse all entities, characters, and lore across every directory.</p>
                            </div>
                        </button>
                        
                        <button class="dash-btn" onclick="window.location.hash='database?filter=characters'">
                            <div class="dash-icon-wrapper">
                                ${renderIcon('icon-characters.svg')}
                            </div>
                            <div class="dash-text">
                                <h3>Characters Only</h3>
                                <p>Filter the database to show only entity profiles.</p>
                            </div>
                        </button>
                        
                        <button class="dash-btn" onclick="window.location.hash='database?filter=darksuun'">
                            <div class="dash-icon-wrapper">
                                ${renderIcon('icon-darksuun.png')} <!-- Specifically requested PNG here -->
                            </div>
                            <div class="dash-text">
                                <h3>Darksuun Universe</h3>
                                <p>Isolate all entries specifically located within the Darksuun crater.</p>
                            </div>
                        </button>
                        
                        <button class="dash-btn" onclick="window.location.hash='database?filter=locations'">
                            <div class="dash-icon-wrapper">
                                ${renderIcon('icon-lore.svg')}
                            </div>
                            <div class="dash-text">
                                <h3>Locations & Lore</h3>
                                <p>Browse territories, historical artifacts, and worldbuilding notes.</p>
                            </div>
                        </button>
                    </div>
                </div>
                
                <!-- SYSTEM TOOLS -->
                <div class="dash-section">
                    <h2>Admin Tools</h2>
                    <div class="dash-grid">
                        <button class="dash-btn admin" onclick="HomeTemplate.rebuildDictionary()">
                            <div class="dash-icon-wrapper">
                                ${renderIcon('icon-dictionary.svg')}
                            </div>
                            <div class="dash-text">
                                <h3>Rebuild Dictionary</h3>
                                <p>Rescan all folders and update global Supervisor references.</p>
                            </div>
                        </button>
                        
                        <button class="dash-btn admin" onclick="window.restartServer()">
                            <div class="dash-icon-wrapper">
                                ${renderIcon('icon-server.svg')}
                            </div>
                            <div class="dash-text">
                                <h3>Restart Server</h3>
                                <p>Reboot the Node.js backend to apply deep system-level changes.</p>
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        `;
    },
    
    async rebuildDictionary() {
        if (!confirm("Are you sure you want to rebuild the global dictionary? This will rescan all files.")) return;
        try {
            const response = await fetch('/api/build-dictionary');
            if (response.ok) {
                const data = await response.json();
                alert(`Dictionary rebuilt successfully! (${data.entries || 0} entries updated). Refreshing...`);
                window.location.reload();
            } else {
                alert("Failed to rebuild dictionary. Server responded with an error.");
            }
        } catch (error) {
            console.error("Connection error:", error);
            alert("Connection error while rebuilding dictionary.");
        }
    }
};