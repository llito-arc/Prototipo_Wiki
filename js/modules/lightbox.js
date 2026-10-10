/**
 * LIGHTBOX MODULE
 * Handles the interactive image viewer, cursor-anchored zoom, free-pan navigation, and EXIF metadata editing.
 */
const Lightbox = {
    entryId: null,
    images: [],
    currentIndex: 0,
    initialState: {},
    
    isDragging: false,
    dragStart: { x: 0, y: 0 },
    panX: 0,
    panY: 0,
    currentScale: 1,

    setContext(imagesArray, entryId) {
        this.images = imagesArray || [];
        this.entryId = entryId;
    },

    initHTML() {
        if (document.getElementById('lightbox-modal')) return;

        const styleHTML = `
            <style>
                .lb-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.85); z-index: 1000; display: none; align-items: center; justify-content: center; backdrop-filter: blur(5px); }
                .lb-modal { background: var(--bg-panel, #1e1e1e); border: 1px solid var(--border, #444); border-radius: 8px; display: flex; width: 95%; max-width: 1400px; height: 90vh; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.8); }
                .lb-viewer { flex: 2; position: relative; background: var(--bg-dark, #0a0a0a); display: flex; align-items: center; justify-content: center; overflow: hidden; border-right: 1px solid var(--border, #333); }
                .lb-sidebar { flex: 1; min-width: 320px; max-width: 400px; padding: 25px; display: flex; flex-direction: column; gap: 15px; overflow-y: auto; color: var(--text-main, #d4d4d4); }
                
                .lb-img { width: 100%; height: 100%; object-fit: contain; transform-origin: center center; cursor: grab; }
                .lb-img:active { cursor: grabbing; }
                
                .lb-btn-nav { position: absolute; top: 50%; transform: translateY(-50%); background: var(--bg-panel, #252526); color: var(--text-main, #fff); border: 1px solid var(--border, #444); font-size: 24px; padding: 15px 20px; border-radius: 8px; cursor: pointer; z-index: 10; opacity: 0.6; transition: all 0.2s; }
                .lb-btn-nav:hover { opacity: 1; border-color: var(--accent, #569cd6); color: var(--accent, #569cd6); box-shadow: 0 0 15px rgba(0,0,0,0.5); }
                
                .lb-input { background: var(--bg-dark, #121212); color: var(--text-main, #fff); border: 1px solid var(--border, #444); padding: 12px; border-radius: 6px; width: 100%; box-sizing: border-box; font-family: inherit; transition: border-color 0.2s; }
                .lb-input:focus { outline: none; border-color: var(--accent, #569cd6); box-shadow: 0 0 5px rgba(255,255,255,0.1); }
                .lb-input:disabled { opacity: 0.5; cursor: not-allowed; }
                
                .lb-save-btn { background: var(--accent, #d32f2f); color: #fff; padding: 14px; border: none; border-radius: 6px; font-weight: bold; cursor: pointer; transition: filter 0.2s, transform 0.1s; text-shadow: 0 1px 2px rgba(0,0,0,0.3); }
                .lb-save-btn:hover { filter: brightness(1.15); }
                .lb-save-btn:active { transform: translateY(2px); }
                .lb-save-btn:disabled { background: var(--border, #444); cursor: not-allowed; filter: none; transform: none; }
            </style>
        `;

        const modalHTML = `
            ${styleHTML}
            <div id="lightbox-modal" class="theme-target lb-overlay">
                <div class="lb-modal">
                    
                    <div class="lb-viewer" id="lb-viewer-area">
                        <div id="lb-counter" style="position: absolute; top: 20px; left: 20px; color: var(--text-main); font-weight: bold; background: var(--bg-panel); border: 1px solid var(--border); padding: 6px 12px; border-radius: 6px; z-index: 10;"></div>
                        <button onclick="Lightbox.navigate(-1)" class="lb-btn-nav" style="left: 20px;">◀</button>
                        
                        <div id="lb-img-container" style="width: 100%; height: 100%; display: flex; justify-content: center; align-items: center; overflow: hidden;">
                            <img id="lb-img" class="lb-img" src="" draggable="false" title="Click to zoom, drag to pan">
                        </div>
                        
                        <button onclick="Lightbox.navigate(1)" class="lb-btn-nav" style="right: 20px;">▶</button>
                    </div>
                    
                    <div class="lb-sidebar">
                        <h3 style="margin: 0; border-bottom: 2px solid var(--border); padding-bottom: 10px; color: var(--accent);">File Properties</h3>
                        <div>
                            <label style="display:block; font-size: 0.85em; opacity: 0.8; margin-bottom: 6px;">Physical File Name:</label>
                            <input type="text" id="lb-filename" class="lb-input" style="font-weight: bold;">
                        </div>
                        <div>
                            <label style="display:block; font-size: 0.85em; opacity: 0.8; margin-bottom: 6px;">Creation Date (EXIF):</label>
                            <input type="date" id="lb-date" class="lb-input" style="color-scheme: dark;">
                        </div>

                        <h3 style="margin-top: 15px; margin-bottom: 0; border-bottom: 2px solid var(--border); padding-bottom: 10px; color: var(--accent);">Metadata (EXIF)</h3>
                        <div>
                            <label style="display:block; font-size: 0.85em; opacity: 0.8; margin-bottom: 6px;">Description / Context:</label>
                            <textarea id="lb-desc" class="lb-input" style="min-height: 140px; resize: vertical; line-height: 1.5;"></textarea>
                        </div>
                        <div>
                            <label style="display:block; font-size: 0.85em; opacity: 0.8; margin-bottom: 6px;">Tools / Software:</label>
                            <input type="text" id="lb-software" class="lb-input">
                        </div>

                        <div style="display: flex; gap: 10px; margin-top: auto; padding-top: 20px;">
                            <button onclick="Lightbox.closeModal()" style="flex: 1; padding: 14px; background: var(--bg-dark); border: 1px solid var(--border); color: var(--text-main); cursor: pointer; border-radius: 6px; font-weight: bold; transition: background 0.2s;">Cancel</button>
                            <button onclick="Lightbox.saveChanges()" id="lb-save-btn" class="lb-save-btn" style="flex: 2;">💾 Apply EXIF Changes</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);

        document.getElementById('lightbox-modal').addEventListener('mousedown', (e) => {
            if (e.target.id === 'lightbox-modal') Lightbox.closeModal();
        });

        this.initDragToPan();
    },

    openModal(index) {
        this.initHTML();
        this.currentIndex = index;
        
        const modal = document.getElementById('lightbox-modal');
        modal.style.display = 'flex';

        this.loadCurrentData();
        document.addEventListener('keydown', this.handleKeydown);
    },

    async loadCurrentData() {
        const imgUrl = this.images[this.currentIndex];
        const filename = imgUrl.split('/').pop();
        
        this.resetView();
        
        const img = document.getElementById('lb-img');
        img.src = imgUrl;
        
        const modal = document.getElementById('lightbox-modal');
        modal.setAttribute('data-img-url', imgUrl);
        
        document.getElementById('lb-filename').value = filename;
        document.getElementById('lb-counter').textContent = `${this.currentIndex + 1} / ${this.images.length}`;
        
        // --- LIVE EXIF FETCHING ---
        const dateInput = document.getElementById('lb-date');
        const descInput = document.getElementById('lb-desc');
        const softInput = document.getElementById('lb-software');
        const saveBtn = document.getElementById('lb-save-btn');

        // Disable inputs while reading EXIF
        [dateInput, descInput, softInput, saveBtn].forEach(el => el.disabled = true);
        descInput.value = "Reading EXIF metadata from file...";
        dateInput.value = "";
        softInput.value = "";

        try {
            // Ping the new backend route we are about to build
            const response = await fetch(`/api/read-exif?path=${encodeURIComponent(imgUrl)}`);
            if (response.ok) {
                const exifData = await response.json();
                
                dateInput.value = exifData.creation_date || ""; 
                descInput.value = exifData.descripcion || "";
                softInput.value = exifData.software || "";

                this.initialState = {
                    filename: filename,
                    date: dateInput.value,
                    desc: descInput.value,
                    software: softInput.value
                };
            }
        } catch (error) {
            console.error("Failed to read EXIF data:", error);
            descInput.value = "Error reading metadata.";
        } finally {
            // Re-enable inputs
            [dateInput, descInput, softInput, saveBtn].forEach(el => el.disabled = false);
        }
    },

    resetView() {
        this.currentScale = 1;
        this.panX = 0;
        this.panY = 0;
        const img = document.getElementById('lb-img');
        if (img) {
            img.style.transition = 'none'; 
            img.style.transform = `translate(0px, 0px) scale(1)`;
        }
    },

    initDragToPan() {
        const container = document.getElementById('lb-viewer-area');
        const img = document.getElementById('lb-img');

        container.addEventListener('mousedown', (e) => {
            if (e.target.tagName === 'BUTTON') return; 
            this.isDragging = true;
            img.style.transition = 'none'; 
            
            this.dragStart = { 
                x: e.clientX - this.panX, 
                y: e.clientY - this.panY 
            };
        });

        window.addEventListener('mousemove', (e) => {
            if (!this.isDragging) return;
            e.preventDefault();
            this.panX = e.clientX - this.dragStart.x;
            this.panY = e.clientY - this.dragStart.y;
            img.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.currentScale})`;
        });

        window.addEventListener('mouseup', () => {
            this.isDragging = false;
        });

        container.addEventListener('wheel', (e) => {
            e.preventDefault(); 
            
            const zoomSpeed = 0.15; 
            const oldScale = this.currentScale;
            
            if (e.deltaY < 0) {
                this.currentScale *= (1 + zoomSpeed); 
            } else {
                this.currentScale /= (1 + zoomSpeed); 
            }
            
            this.currentScale = Math.max(0.1, Math.min(this.currentScale, 15));
            
            const rect = container.getBoundingClientRect();
            const mouseX = e.clientX - rect.left - (rect.width / 2);
            const mouseY = e.clientY - rect.top - (rect.height / 2);
            
            const ratio = this.currentScale / oldScale;
            
            this.panX -= (mouseX - this.panX) * (ratio - 1);
            this.panY -= (mouseY - this.panY) * (ratio - 1);
            
            img.style.transition = 'transform 0.1s ease-out'; 
            img.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.currentScale})`;
        }, { passive: false });
    },

    navigate(direction) {
        this.currentIndex += direction;
        if (this.currentIndex < 0) this.currentIndex = this.images.length - 1;
        if (this.currentIndex >= this.images.length) this.currentIndex = 0;
        this.loadCurrentData();
    },

    handleKeydown: (e) => {
        if (document.activeElement.tagName === 'TEXTAREA' || document.activeElement.tagName === 'INPUT') return;
        if (e.key === 'ArrowRight') Lightbox.navigate(1);
        if (e.key === 'ArrowLeft') Lightbox.navigate(-1);
        if (e.key === 'Escape') Lightbox.closeModal();
    },

    closeModal() {
        const modal = document.getElementById('lightbox-modal');
        if (modal) modal.style.display = 'none';
        document.removeEventListener('keydown', this.handleKeydown);
        this.resetView(); 
    },

    async saveChanges() {
        const modal = document.getElementById('lightbox-modal');
        const imgUrl = modal.getAttribute('data-img-url');
        
        const newFilename = document.getElementById('lb-filename').value.trim();
        const newDate = document.getElementById('lb-date').value;
        const desc = document.getElementById('lb-desc').value.trim();
        const software = document.getElementById('lb-software').value.trim();

        if (
            this.initialState.filename === newFilename &&
            this.initialState.date === newDate &&
            this.initialState.desc === desc &&
            this.initialState.software === software
        ) {
            alert("No changes to save.");
            return;
        }

        if (!newFilename) {
            alert("Error: File name cannot be empty.");
            return;
        }

        const oldExt = this.initialState.filename.split('.').pop().toLowerCase();
        const newExt = newFilename.split('.').pop().toLowerCase();
        if (oldExt !== newExt) {
            alert(`Security Error: You cannot change the file extension (from .${oldExt} to .${newExt}). This would corrupt the file.`);
            return;
        }

        if (this.initialState.filename !== newFilename) {
            const confirmed = confirm(`WARNING: You are about to physically rename this file on your hard drive.\n\nFrom: "${this.initialState.filename}"\nTo: "${newFilename}"\n\nDo you want to proceed?`);
            if (!confirmed) return;
        }

        const saveBtn = document.getElementById('lb-save-btn');
        saveBtn.disabled = true;
        saveBtn.textContent = "Writing EXIF Data...";

        const payload = {
            entryId: this.entryId,
            oldImgUrl: imgUrl,
            newFilename: newFilename,
            metadata: { descripcion: desc, software: software, creation_date: newDate }
        };

        try {
            const response = await fetch('/api/save-physical-gallery', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                alert("Success: EXIF Metadata permanently written to file.");
                this.closeModal();
                window.location.reload(); 
            } else {
                const err = await response.json();
                alert("Server Error: " + (err.error || "Unknown error"));
                saveBtn.disabled = false;
                saveBtn.textContent = "💾 Apply EXIF Changes";
            }
        } catch (error) {
            console.error("Connection Error:", error);
            alert("Could not connect to the local server.");
            saveBtn.disabled = false;
            saveBtn.textContent = "💾 Apply EXIF Changes";
        }
    }
};