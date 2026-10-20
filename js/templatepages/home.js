/**
 * HOME TEMPLATE MODULE
 * Creator Dashboard with quick-filters and system tools.
 */
const HomeTemplate = {
    render(container) {
        container.innerHTML = `
            <style>
                .dashboard-container { max-width: 1200px; margin: 0 auto; padding: 40px 20px; }
                .dash-header { text-align: center; margin-bottom: 50px; }
                .dash-header h1 { color: var(--accent); font-size: 2.5rem; text-transform: uppercase; letter-spacing: 2px; margin: 0 0 10px 0; }
                .dash-header p { color: var(--text-main); opacity: 0.8; font-size: 1.1rem; }
                
                .dash-section { margin-bottom: 40px; }
                .dash-section h2 { margin-top: 0; color: var(--text-main); border-bottom: 2px solid var(--border); padding-bottom: 10px; margin-bottom: 25px; display: flex; align-items: center; gap: 10px; font-size: 1.4rem; }
                
                .dash-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; }
                
                .dash-btn { background: var(--bg-panel); border: 1px solid var(--border); color: var(--text-main); padding: 25px 20px; border-radius: 8px; cursor: pointer; text-align: left; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); display: flex; flex-direction: column; gap: 12px; position: relative; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.3); }
                .dash-btn::before { content: ''; position: absolute; top: 0; left: 0; width: 4px; height: 100%; background: transparent; transition: 0.2s; }
                .dash-btn:hover { transform: translateY(-4px); box-shadow: 0 10px 20px rgba(0,0,0,0.4); border-color: var(--accent); }
                .dash-btn:hover::before { background: var(--accent); }
                
                .dash-btn.admin:hover { border-color: #ff4444; }
                .dash-btn.admin:hover::before { background: #ff4444; }
                
                .dash-btn.action:hover { border-color: #4caf50; }
                .dash-btn.action:hover::before { background: #4caf50; }
                
                .dash-btn h3 { margin: 0; font-size: 1.25rem; display: flex; align-items: center; gap: 10px; color: var(--text-main); transition: 0.2s; }
                .dash-btn:hover h3 { color: var(--accent); }
                .dash-btn.admin:hover h3 { color: #ff4444; }
                .dash-btn.action:hover h3 { color: #4caf50; }
                
                .dash-btn p { margin: 0; font-size: 0.95rem; opacity: 0.7; line-height: 1.5; }
            </style>
            
            <div class="dashboard-container">
                <header class="dash-header">
                    <h1>Creator Dashboard</h1>
                    <p>Central management for the Darksuun universe and system configuration.</p>
                </header>

                <!-- CREATION & UPLOADS -->
                <div class="dash-section">
                    <h2><span>⚡</span> Quick Actions</h2>
                    <div class="dash-grid">
                        <button class="dash-btn action" onclick="EntryCreator.openModal()">
                            <h3>➕ Create New Entry</h3>
                            <p>Generate a new blank character, lore, or location folder instantly.</p>
                        </button>
                        <button class="dash-btn action" onclick="BatchUploader.open()">
                            <h3>🎨 Batch Uploader</h3>
                            <p>Distribute multiple artworks to different galleries and inject EXIF data.</p>
                        </button>
                        <button class="dash-btn action" onclick="RelationForge.open()">
                            <h3>🤝 Relationship Forge</h3>
                            <p>Batch-link multiple entities together using mutual, reciprocal, or one-way logic.</p>
                        </button>
                    </div>
                </div>

                <!-- QUICK NAVIGATION -->
                <div class="dash-section">
                    <h2><span>🧭</span> Database Portals</h2>
                    <div class="dash-grid">
                        <button class="dash-btn" onclick="window.location.hash='database'">
                            <h3>🌍 Full Archive</h3>
                            <p>Browse all entities, characters, and lore across every directory.</p>
                        </button>
                        <button class="dash-btn" onclick="window.location.hash='database?filter=characters'">
                            <h3>👤 Characters Only</h3>
                            <p>Filter the database to show only entity profiles.</p>
                        </button>
                        <button class="dash-btn" onclick="window.location.hash='database?filter=darksuun'">
                            <h3>🏜️ Darksuun Universe</h3>
                            <p>Isolate all entries specifically located within the Darksuun crater.</p>
                        </button>
                        <button class="dash-btn" onclick="window.location.hash='database?filter=locations'">
                            <h3>🗺️ Locations & Lore</h3>
                            <p>Browse territories, historical artifacts, and worldbuilding notes.</p>
                        </button>
                    </div>
                </div>
                
                <!-- SYSTEM TOOLS -->
                <div class="dash-section">
                    <h2><span>⚙️</span> Admin Tools</h2>
                    <div class="dash-grid">
                        <button class="dash-btn admin" onclick="HomeTemplate.rebuildDictionary()">
                            <h3>🔄 Rebuild Dictionary</h3>
                            <p>Rescan all folders and update global Supervisor references.</p>
                        </button>
                        <button class="dash-btn admin" onclick="window.restartServer()">
                            <h3>🔌 Restart Server</h3>
                            <p>Reboot the Node.js backend to apply deep system-level changes.</p>
                        </button>
                    </div>
                </div>
            </div>
        `;
    },
    
    async rebuildDictionary() {
        if (!confirm("Are you sure you want to rebuild the global dictionary? This will rescan all files.")) return;
        try {
            // FIXED: Pointing strictly to your pre-existing system.js GET endpoint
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