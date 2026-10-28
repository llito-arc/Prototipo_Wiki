/**
 * CHARACTER TEMPLATE MODULE
 */
const CharacterTemplate = {
    
    render(entry, container) {
        // 1. Main Title = Character Name (or fallback to Folder Name)
        const pathStr = entry.folderPath || entry.id;
        const folderName = pathStr.split('/').pop();
        const title = entry.data.name || (folderName.charAt(0).toUpperCase() + folderName.slice(1));
        
        // 2. Prepare Images
        const bannerHTML = entry.banner 
            ? `<div class="char-banner" style="background-image: url('${entry.banner}');"></div>` 
            : `<div class="char-banner-placeholder">No Banner</div>`;

        const portraitHTML = entry.portrait 
            ? `<img src="${entry.portrait}" class="char-portrait" alt="Portrait">` 
            : `<div class="char-portrait-placeholder">No Portrait</div>`;
            
        const referenceHTML = typeof ReferenceViewer !== 'undefined' ? ReferenceViewer.renderHTML(entry.references) : '';
        const dataRows = typeof DataGrid !== 'undefined' ? DataGrid.renderHTML(entry.data) : '';

        // Ensure base container inherits global text color
        container.style.color = 'var(--text-main, #eeeeee)';

        // 3. HTML Structure (Wiki-style Layout)
        container.innerHTML = `
            <style>
                /* Header (Banner + Portrait) */
                .char-header-layout {
                    position: relative;
                    margin-bottom: 70px;
                }
                .char-banner {
                    width: 100%;
                    height: 250px;
                    border-radius: 12px;
                    background-size: cover;
                    background-position: center;
                    background-color: var(--bg-panel, #2a2a2a);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: var(--text-main);
                }

                .char-banner-placeholder {
                    width: 100%;
                    height: 250px;
                    border-radius: 12px;
                    background-size: cover;
                    background-position: center;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: transparent;
                    background-color: transparent;
                }

                .char-portrait, .char-portrait-placeholder {
                    position: absolute;
                    bottom: -60px;
                    left: 50%;
                    transform: translateX(-50%);
                    width: 140px;
                    height: 140px;
                    border-radius: 50%;
                    /* Wide border using bg-dark to blend with the general background */
                    border: 8px solid var(--bg-dark, #0a0a0a);
                    object-fit: cover;
                    background-color: var(--bg-panel, #1e1e1e);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: var(--text-main);
                    z-index: 2;
                }
                
                /* Title Row */
                .char-title-row {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    position: relative;
                    margin-bottom: 30px;
                }
                
                /* Apply accent color to main title for character personality */
                .char-title-row h1 {
                    margin: 0; 
                    font-size: 2.5em; 
                    letter-spacing: 2px;
                    color: var(--accent, #ffffff);
                    text-shadow: 0 2px 10px rgba(0,0,0,0.5);
                }

                /* Central Grid (2-Column Layout) */
                .char-body-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 20px;
                    margin-bottom: 20px;
                }
                .char-left-col {
                    display: flex;
                    flex-direction: column;
                    gap: 20px;
                }

                /* Generic Boxes: Now use bg-panel and border from ThemeManager */
                .char-module-box {
                    background-color: var(--bg-panel, rgba(255, 255, 255, 0.03));
                    border: 1px solid var(--border, #444);
                    border-radius: 12px;
                    padding: 20px;
                    box-shadow: 0 4px 15px rgba(0,0,0,0.3);
                }
                
                @media (max-width: 850px) {
                    .char-body-grid { grid-template-columns: 1fr; }
                    .char-title-row { flex-direction: column; gap: 15px; }
                }
            </style>

            <!-- BLOCK 1: BANNER AND PORTRAIT -->
            <div class="char-header-layout">
                ${bannerHTML}
                ${portraitHTML}
            </div>

            <!-- BLOCK 2: TITLE AND TOP BUTTONS -->
            <div style="position: absolute; top: 20px; right: 30px; z-index: 100; display: flex; gap: 10px;">
                <button id="btn-open-char-folder" style="background: rgba(0,0,0,0.4); border: 1px solid var(--border, #555); color: var(--text-main, #aaa); padding: 6px 12px; border-radius: 6px; cursor: pointer; backdrop-filter: blur(4px); font-size: 0.85rem; transition: all 0.3s; font-family: sans-serif;">
                    📁 Folder
                </button>
                <button id="btn-edit-character" style="background: rgba(0,0,0,0.4); border: 1px solid var(--border, #555); color: var(--text-main, #aaa); padding: 6px 12px; border-radius: 6px; cursor: pointer; backdrop-filter: blur(4px); font-size: 0.85rem; transition: all 0.3s; font-family: sans-serif;">
                    Edit
                </button>
            </div>
            
            <div class="char-title-row">
                <h1>${title}</h1>
            </div>

            <!-- BLOCK 3: BODY (Reference, Stats, and Data) -->
            <div class="char-body-grid">
                
                <!-- Left Column -->
                <div class="char-left-col">
                    <div class="char-module-box">
                        ${referenceHTML}
                    </div>
                    
                    <div class="char-module-box" id="radar-injection-point" style="display: flex; justify-content: center; align-items: center;">
                        <!-- RadarChart will be injected here -->
                    </div>
                </div>

                <!-- Right Column -->
                <div class="char-module-box" style="padding-top: 10px;">
                    <!-- Subtitle linked to palette -->
                    <h3 style="color: var(--accent, #ccc); border-bottom: 2px solid var(--border, #444); padding-bottom: 10px;">Data</h3>
                    <div class="data-grid">${dataRows}</div>
                </div>
            </div>
            
            <!-- BLOCK 4: GALLERY -->
            <div class="char-module-box">
                ${typeof GalleryTemplate !== 'undefined' ? GalleryTemplate.renderHTML(entry.images, entry.folderPath || entry.id) : ''}
            </div>
        `;

        // 4. Conditional Radar Chart Injection
        if (entry.data.stats && typeof RadarChart !== 'undefined') {
            const radarContainer = document.getElementById('radar-injection-point');
            RadarChart.render(entry.data.stats, radarContainer);
        } else {
            const radarContainer = document.getElementById('radar-injection-point');
            if (radarContainer) radarContainer.style.display = 'none';
        }

        // 5. Top Buttons Events (Hover effects matching palette)
        const setupButtonEvent = (btnId, isFolderBtn = false) => {
            const btn = document.getElementById(btnId);
            if (!btn) return;

            btn.addEventListener('mouseover', () => {
                btn.style.background = 'var(--bg-panel, rgba(255,255,255,0.1))';
                btn.style.color = 'var(--text-value, #fff)';
                btn.style.borderColor = 'var(--accent, #fff)';
            });
            btn.addEventListener('mouseout', () => {
                btn.style.background = 'rgba(0,0,0,0.4)';
                btn.style.color = 'var(--text-main, #aaa)';
                btn.style.borderColor = 'var(--border, #555)';
            });

            btn.addEventListener('click', async () => {
                if (isFolderBtn) {
                    try {
                        await fetch('/api/open-folder', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            // FIX: Pass the physical folderPath so the OS knows which directory to open
                            body: JSON.stringify({ targetPath: entry.folderPath || entry.id }) 
                        });
                    } catch (error) {
                        console.error("[Character Template] Error opening folder:", error);
                    }
                } else {
                    if (typeof CharacterEditor !== 'undefined') {
                        CharacterEditor.open(entry, container);
                    }
                }
            });
        };

        setupButtonEvent('btn-open-char-folder', true);
        setupButtonEvent('btn-edit-character', false);
    }
};