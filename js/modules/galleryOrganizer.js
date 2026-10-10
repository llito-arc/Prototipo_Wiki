/**
 * GALLERY ORGANIZER MODULE (PROPORTIONAL TIMELINE)
 * A literal, visual timeline interface for dragging and arranging artwork.
 * Supports cursor-anchored scroll-wheel zoom and background panning.
 */
const GalleryOrganizer = {
    images: [],
    startDate: null,
    endDate: null,
    draggedId: null,
    
    // Pan State
    panActive: false,
    panStartX: 0,
    panStartStart: 0,
    panStartEnd: 0,

    open(imagesDataArray) {
        this.images = imagesDataArray.map((img, i) => {
            let ts = img.realTimestamp;
            if (!ts || isNaN(ts)) ts = new Date().getTime();
            return { ...img, id: i, currentTimestamp: ts };
        });
        this.autoSetDateRange();
        this.renderHTML();
        this.renderTimeline();
    },

    autoSetDateRange() {
        if (this.images.length === 0) {
            this.startDate = new Date('2020-01-01').getTime();
            this.endDate = new Date().getTime();
            return;
        }
        const times = this.images.map(img => img.currentTimestamp);
        const minTime = Math.min(...times);
        const dMin = new Date(minTime);
        dMin.setFullYear(dMin.getFullYear() - 1); 
        
        this.startDate = dMin.getTime();
        this.endDate = new Date().getTime(); 
        
        if (Math.max(...times) > this.endDate) this.endDate = Math.max(...times) + (86400000 * 30);
    },

    renderHTML() {
        if (document.getElementById('go-modal')) return;
        
        const startStr = new Date(this.startDate).toISOString().split('T')[0];
        const endStr = new Date(this.endDate).toISOString().split('T')[0];

        const modalHTML = `
            <style>
                .go-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.85); z-index: 3000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(5px); }
                .go-modal { background: var(--bg-panel); border: 1px solid var(--border); border-radius: 8px; width: 95vw; max-width: 1600px; height: 90vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.8); }
                .go-header { padding: 15px 20px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; background: var(--bg-dark); }
                
                .go-controls { display: flex; justify-content: space-between; align-items: center; background: var(--bg-dark); padding: 15px 20px; border-bottom: 1px solid var(--border); }
                .go-date-input { background: var(--bg-panel); color: var(--accent); border: 1px solid var(--accent); padding: 6px 12px; border-radius: 4px; color-scheme: dark; font-family: monospace; font-size: 1.1rem; font-weight: bold; }
                
                /* The Timeline Canvas */
                .go-board { flex: 1; position: relative; background: var(--bg-dark); overflow: hidden; user-select: none; cursor: grab; }
                .go-board:active { cursor: grabbing; }
                .go-timeline-line { position: absolute; bottom: 100px; left: 40px; right: 40px; height: 4px; background: var(--accent); border-radius: 2px; box-shadow: 0 0 10px var(--accent); pointer-events: none; opacity: 0.8; }
                
                /* Ticks & Labels */
                .go-tick { position: absolute; width: 2px; height: 18px; background: var(--accent); bottom: -7px; transform: translateX(-50%); pointer-events: none; opacity: 0.8; }
                .go-tick-label { position: absolute; top: 25px; transform: translateX(-50%); color: var(--accent); font-family: monospace; font-size: 1.2rem; font-weight: bold; opacity: 0.8; }
                
                /* Images/Pins */
                .go-pin { position: absolute; bottom: 104px; display: flex; flex-direction: column; align-items: center; transform: translateX(-50%); transition: left 0.1s ease-out; z-index: 10; }
                .go-pin:hover { z-index: 100 !important; }
                .go-thumbnail { width: 55px; height: 55px; border: 2px solid var(--accent); border-radius: 4px; background: var(--bg-panel); cursor: grab; object-fit: cover; box-shadow: 0 4px 10px rgba(0,0,0,0.8); transition: transform 0.1s; pointer-events: auto; }
                .go-pin:active .go-thumbnail { cursor: grabbing; transform: scale(1.15); border-color: var(--text-main); }
                .go-stem { width: 3px; background: var(--accent); }
                
                .go-tooltip { position: absolute; top: -35px; background: var(--bg-panel); color: var(--text-main); padding: 6px 10px; border-radius: 4px; font-size: 0.8rem; font-family: monospace; font-weight: bold; white-space: nowrap; pointer-events: none; opacity: 0; transition: opacity 0.2s; border: 1px solid var(--border); z-index: 200; }
                .go-pin:hover .go-tooltip { opacity: 1; }
                
                /* Drag preview guide */
                .go-ghost-line { position: absolute; top: 0; bottom: 100px; width: 2px; background: rgba(255, 255, 255, 0.1); border-left: 2px dashed var(--text-main); display: none; pointer-events: none; z-index: 5; }
                .go-ghost-date { position: absolute; bottom: 20px; transform: translateX(-50%); background: var(--bg-panel); color: var(--text-main); border: 1px solid var(--border); padding: 4px 8px; font-weight: bold; font-family: monospace; border-radius: 4px; }
            </style>
            
            <!-- ADDED 'theme-target' CLASS HERE TO INHERIT THEME MANAGER STYLES -->
            <div id="go-modal" class="go-overlay theme-target">
                <div class="go-modal">
                    <div class="go-header">
                        <h2 style="margin: 0; color: var(--accent);">Visual Timeline Organizer</h2>
                        <div style="display: flex; gap: 10px;">
                            <button onclick="GalleryOrganizer.close()" style="background: var(--bg-dark); border: 1px solid var(--border); color: var(--text-main); padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: bold; transition: filter 0.2s;">Cancel</button>
                            <button onclick="GalleryOrganizer.saveTimeline()" id="go-save-btn" style="background: var(--accent); color: var(--bg-dark); border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: bold; transition: filter 0.2s;">💾 Apply & Save</button>
                        </div>
                    </div>
                    
                    <div class="go-controls">
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <span style="color: var(--accent); font-weight: bold; font-size: 1.2rem;">◀</span>
                            <input type="date" id="go-start-date" class="go-date-input" value="${startStr}" onchange="GalleryOrganizer.updateRangeFromInputs()">
                        </div>
                        <div style="color: var(--text-main); opacity: 0.7; font-size: 0.9rem; font-style: italic;">
                            Scroll to Zoom | Drag background to Pan | Drag images to organize
                        </div>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <input type="date" id="go-end-date" class="go-date-input" value="${endStr}" onchange="GalleryOrganizer.updateRangeFromInputs()">
                            <span style="color: var(--accent); font-weight: bold; font-size: 1.2rem;">▶</span>
                        </div>
                    </div>
                    
                    <div class="go-board" id="go-board" 
                         ondragover="GalleryOrganizer.handleDragOver(event)" 
                         ondrop="GalleryOrganizer.handleDrop(event)"
                         ondragleave="GalleryOrganizer.handleDragLeave(event)"
                         onwheel="GalleryOrganizer.handleWheelZoom(event)"
                         onmousedown="GalleryOrganizer.handlePanStart(event)"
                         onmousemove="GalleryOrganizer.handlePanMove(event)"
                         onmouseup="GalleryOrganizer.handlePanEnd(event)"
                         onmouseleave="GalleryOrganizer.handlePanEnd(event)">
                        
                        <div class="go-ghost-line" id="go-ghost">
                            <div class="go-ghost-date" id="go-ghost-date"></div>
                        </div>
                        
                        <div class="go-timeline-line" id="go-line"></div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    },

    syncInputs() {
        try {
            document.getElementById('go-start-date').value = new Date(this.startDate).toISOString().split('T')[0];
            document.getElementById('go-end-date').value = new Date(this.endDate).toISOString().split('T')[0];
        } catch(e) {}
    },

    updateRangeFromInputs() {
        const s = new Date(document.getElementById('go-start-date').value).getTime();
        const e = new Date(document.getElementById('go-end-date').value).getTime();
        if (s && e && s < e) {
            this.startDate = s;
            this.endDate = e;
            this.renderTimeline();
        }
    },

    // --- CURSOR-ANCHORED ZOOM ---
    handleWheelZoom(e) {
        e.preventDefault();
        const board = document.getElementById('go-board');
        const rect = board.getBoundingClientRect();
        
        let x = e.clientX - rect.left;
        if (x < 40) x = 40;
        if (x > rect.width - 40) x = rect.width - 40;
        
        const percent = (x - 40) / (rect.width - 80);
        const span = this.endDate - this.startDate;
        if (span <= 0) return;
        
        const pivotTime = this.startDate + (percent * span);
        
        // e.deltaY < 0 is scrolling up (Zoom In). > 0 is scrolling down (Zoom Out)
        const zoomFactor = e.deltaY < 0 ? 0.8 : 1.25;
        let newSpan = span * zoomFactor;
        
        // Limits: Max zoom out = 1000 years, Max zoom in = 1 day
        const maxSpan = 1000 * 365 * 24 * 60 * 60 * 1000;
        const minSpan = 24 * 60 * 60 * 1000;
        if (newSpan > maxSpan) newSpan = maxSpan;
        if (newSpan < minSpan) newSpan = minSpan;
        
        this.startDate = pivotTime - (percent * newSpan);
        this.endDate = pivotTime + ((1 - percent) * newSpan);
        
        this.syncInputs();
        this.renderTimeline();
    },

    // --- BACKGROUND PANNING ---
    handlePanStart(e) {
        if (e.target.closest('.go-pin')) return; 
        this.panActive = true;
        this.panStartX = e.clientX;
        this.panStartStart = this.startDate;
        this.panStartEnd = this.endDate;
    },

    handlePanMove(e) {
        if (!this.panActive) return;
        e.preventDefault();
        
        const board = document.getElementById('go-board');
        const usableWidth = board.getBoundingClientRect().width - 80;
        const dx = e.clientX - this.panStartX;
        
        const span = this.panStartEnd - this.panStartStart;
        const timeShift = (dx / usableWidth) * span;
        
        this.startDate = this.panStartStart - timeShift;
        this.endDate = this.panStartEnd - timeShift;
        
        this.syncInputs();
        this.renderTimeline();
    },

    handlePanEnd() {
        this.panActive = false;
    },

    renderTimeline() {
        const line = document.getElementById('go-line');
        if (!line) return;
        line.innerHTML = '';
        
        const span = this.endDate - this.startDate;
        if (span <= 0) return;

        // 1. Draw Year Tick Marks
        const startYear = new Date(this.startDate).getFullYear();
        const endYear = new Date(this.endDate).getFullYear();
        
        for (let y = startYear; y <= endYear; y++) {
            const tickTime = new Date(`${y}-01-01T00:00:00`).getTime();
            if (tickTime >= this.startDate && tickTime <= this.endDate) {
                const percent = ((tickTime - this.startDate) / span) * 100;
                line.insertAdjacentHTML('beforeend', `
                    <div class="go-tick" style="left: ${percent}%;">
                        <div class="go-tick-label">${String(y).slice(-2)}</div>
                    </div>
                `);
            }
        }

        // 2. Render Images & Calculate 8-Level Stacking
        const sortedImages = [...this.images].sort((a, b) => a.currentTimestamp - b.currentTimestamp);
        
        let lastPercent = -100;
        let stackLevel = 0;
        const stemBaseHeight = 10;
        const stemIncrement = 65; 

        sortedImages.forEach(img => {
            let percent = ((img.currentTimestamp - this.startDate) / span) * 100;
            if (percent < -5 || percent > 105) return; // Cull images completely off-screen

            // Collision Detection is now based strictly on visual proximity (percentage)
            // Stacks up to 8 levels high now
            if (Math.abs(percent - lastPercent) < 4.0) {
                stackLevel = (stackLevel + 1) % 8; 
            } else {
                stackLevel = 0;
            }
            lastPercent = percent;

            const stemHeight = stemBaseHeight + (stackLevel * stemIncrement);
            const safeUrl = encodeURI(img.fullPath.replace(/\\/g, '/'));
            const dateObj = new Date(img.currentTimestamp);
            const dateStr = dateObj.toISOString().split('T')[0];

            line.insertAdjacentHTML('beforeend', `
                <div class="go-pin" style="left: ${percent}%; padding-bottom: ${stemHeight}px; z-index: ${Math.floor(percent)};">
                    <div class="go-tooltip">${dateStr}</div>
                    <img src="${safeUrl}" class="go-thumbnail" draggable="true" ondragstart="GalleryOrganizer.handleDragStart(event, ${img.id})">
                    <div class="go-stem" style="height: ${stemHeight}px; position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);"></div>
                </div>
            `);
        });
    },

    // --- NATIVE HTML5 DRAG & DROP ---
    handleDragStart(e, id) {
        this.draggedId = id;
        const blank = new Image();
        blank.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
        e.dataTransfer.setDragImage(blank, 0, 0);
    },

    handleDragOver(e) {
        e.preventDefault(); 
        if (this.panActive) return;

        const board = document.getElementById('go-board');
        const ghost = document.getElementById('go-ghost');
        const ghostDate = document.getElementById('go-ghost-date');
        
        const rect = board.getBoundingClientRect();
        let x = e.clientX - rect.left;
        
        if (x < 40) x = 40;
        if (x > rect.width - 40) x = rect.width - 40;

        const percent = (x - 40) / (rect.width - 80);
        const hoverTime = this.startDate + (percent * (this.endDate - this.startDate));
        const dateObj = new Date(hoverTime);
        
        ghostDate.textContent = dateObj.toISOString().split('T')[0];
        ghost.style.display = 'block';
        ghost.style.left = `${x}px`;
    },

    handleDragLeave() {
        document.getElementById('go-ghost').style.display = 'none';
    },

    handleDrop(e) {
        e.preventDefault();
        document.getElementById('go-ghost').style.display = 'none';
        if (this.draggedId === null) return;

        const board = document.getElementById('go-board');
        const rect = board.getBoundingClientRect();
        
        let x = e.clientX - rect.left;
        if (x < 40) x = 40;
        if (x > rect.width - 40) x = rect.width - 40;

        const percent = (x - 40) / (rect.width - 80);
        const newTime = this.startDate + (percent * (this.endDate - this.startDate));

        const img = this.images.find(i => i.id === this.draggedId);
        if (img) img.currentTimestamp = newTime;

        this.draggedId = null;
        this.renderTimeline(); 
    },

    async saveTimeline() {
        const btn = document.getElementById('go-save-btn');
        btn.disabled = true;
        btn.textContent = "Saving Timeline...";

        const updates = [];
        this.images.forEach(img => {
            if (img.currentTimestamp !== img.realTimestamp) {
                const d = new Date(img.currentTimestamp);
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                const h = String(d.getHours()).padStart(2, '0');
                const min = String(d.getMinutes()).padStart(2, '0');
                const sec = String(d.getSeconds()).padStart(2, '0');
                
                updates.push({ 
                    filePath: img.fullPath, 
                    exactTime: `${y}-${m}-${day} ${h}:${min}:${sec}` 
                });
            }
        });

        if (updates.length === 0) {
            alert("No images were moved.");
            this.close();
            return;
        }

        try {
            const response = await fetch('/api/bulk-update-dates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ updates })
            });

            if (response.ok) {
                this.close();
                window.location.reload();
            } else {
                alert("Failed to update timeline.");
                btn.disabled = false;
                btn.textContent = "💾 Apply & Save";
            }
        } catch (error) {
            alert("Connection error.");
            btn.disabled = false;
            btn.textContent = "💾 Apply & Save";
        }
    },

    close() {
        const modal = document.getElementById('go-modal');
        if (modal) modal.remove();
    }
};