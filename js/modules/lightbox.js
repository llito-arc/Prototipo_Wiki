/**
 * LIGHTBOX MODULE
 * Handles the interactive image viewer, zoom, free-pan navigation, and metadata editing.
 */
const Lightbox = {
    metadata: {},
    entryId: null,
    images: [],
    currentIndex: 0,
    initialState: {},
    
    // Free-pan state variables
    isDragging: false,
    dragStart: { x: 0, y: 0 },
    panX: 0,
    panY: 0,
    currentScale: 1,

    setContext(imagesArray, entryId, galleryMetadata) {
        this.images = imagesArray || [];
        this.entryId = entryId;
        this.metadata = galleryMetadata || {};
    },

    initHTML() {
        if (document.getElementById('lightbox-modal')) return;

        // INYECCIÓN DE CSS: Diseño modularizado y adaptado al ThemeManager
        const styleHTML = `
            <style>
                .lb-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.85); z-index: 1000; display: none; align-items: center; justify-content: center; backdrop-filter: blur(5px); }
                .lb-modal { background: var(--bg-panel, #1e1e1e); border: 1px solid var(--border, #444); border-radius: 8px; display: flex; width: 95%; max-width: 1400px; height: 90vh; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.8); }
                .lb-viewer { flex: 2; position: relative; background: var(--bg-dark, #0a0a0a); display: flex; align-items: center; justify-content: center; overflow: hidden; border-right: 1px solid var(--border, #333); }
                .lb-sidebar { flex: 1; min-width: 320px; max-width: 400px; padding: 25px; display: flex; flex-direction: column; gap: 15px; overflow-y: auto; color: var(--text-main, #d4d4d4); }
                
                .lb-img { width: 100%; height: 100%; object-fit: contain; transition: transform 0.1s ease-out; cursor: grab; }
                .lb-img:active { cursor: grabbing; }
                
                .lb-btn-nav { position: absolute; top: 50%; transform: translateY(-50%); background: var(--bg-panel, #252526); color: var(--text-main, #fff); border: 1px solid var(--border, #444); font-size: 24px; padding: 15px 20px; border-radius: 8px; cursor: pointer; z-index: 10; opacity: 0.6; transition: all 0.2s; }
                .lb-btn-nav:hover { opacity: 1; border-color: var(--accent, #569cd6); color: var(--accent, #569cd6); box-shadow: 0 0 15px rgba(0,0,0,0.5); }
                
                .lb-input { background: var(--bg-dark, #121212); color: var(--text-main, #fff); border: 1px solid var(--border, #444); padding: 12px; border-radius: 6px; width: 100%; box-sizing: border-box; font-family: inherit; transition: border-color 0.2s; }
                .lb-input:focus { outline: none; border-color: var(--accent, #569cd6); box-shadow: 0 0 5px rgba(255,255,255,0.1); }
                
                .lb-save-btn { background: var(--accent, #d32f2f); color: #fff; padding: 14px; border: none; border-radius: 6px; font-weight: bold; cursor: pointer; transition: filter 0.2s, transform 0.1s; text-shadow: 0 1px 2px rgba(0,0,0,0.3); }
                .lb-save-btn:hover { filter: brightness(1.15); }
                .lb-save-btn:active { transform: translateY(2px); }
            </style>
        `;

        const modalHTML = `
            ${styleHTML}
            <div id="lightbox-modal" class="theme-target lb-overlay">
                <div class="lb-modal">
                    
                    <!-- Left Column: Image Viewer -->
                    <div class="lb-viewer" id="lb-viewer-area">
                        <div id="lb-counter" style="position: absolute; top: 20px; left: 20px; color: var(--text-main); font-weight: bold; background: var(--bg-panel); border: 1px solid var(--border); padding: 6px 12px; border-radius: 6px; z-index: 10;"></div>
                        
                        <button onclick="Lightbox.navigate(-1)" class="lb-btn-nav" style="left: 20px;">◀</button>
                        
                        <div id="lb-img-container" style="width: 100%; height: 100%; display: flex; justify-content: center; align-items: center; overflow: hidden;">
                            <img id="lb-img" src="" draggable="false" title="Click to zoom, drag to pan">
                        </div>
                        
                        <button onclick="Lightbox.navigate(1)" class="lb-btn-nav" style="right: 20px;">▶</button>
                    </div>
                    
                    <!-- Right Column: Metadata Panel -->
                    <div class="lb-sidebar">
                        <h3 style="margin: 0; border-bottom: 2px solid var(--border); padding-bottom: 10px; color: var(--accent);">File Properties</h3>
                        
                        <div>
                            <label style="display:block; font-size: 0.85em; opacity: 0.8; margin-bottom: 6px;">Physical File Name:</label>
                            <input type="text" id="lb-filename" class="lb-input" style="font-weight: bold;">
                        </div>

                        <div>
                            <label style="display:block; font-size: 0.85em; opacity: 0.8; margin-bottom: 6px;">Creation Date (Lore/Art):</label>
                            <input type="date" id="lb-date" class="lb-input" style="color-scheme: dark;">
                        </div>

                        <h3 style="margin-top: 15px; margin-bottom: 0; border-bottom: 2px solid var(--border); padding-bottom: 10px; color: var(--accent);">Metadata (Lore)</h3>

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
                            <button onclick="Lightbox.saveChanges()" class="lb-save-btn" style="flex: 2;">💾 Apply Changes</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);

        // Click outside to close (only if clicking the dark overlay, not the modal itself)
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

    loadCurrentData() {
        const imgUrl = this.images[this.currentIndex];
        const filename = imgUrl.split('/').pop();
        
        // Reset Zoom & Position
        this.toggleZoom(false);
        const img = document.getElementById('lb-img');
        img.src = imgUrl;
        
        const modal = document.getElementById('lightbox-modal');
        modal.setAttribute('data-img-url', imgUrl);
        
        document.getElementById('lb-filename').value = filename;
        document.getElementById('lb-counter').textContent = `${this.currentIndex + 1} / ${this.images.length}`;
        
        const data = this.metadata[filename] || { descripcion: "", software: "", creation_date: "" };
        document.getElementById('lb-date').value = data.creation_date || ""; 
        document.getElementById('lb-desc').value = data.descripcion || "";
        document.getElementById('lb-software').value = data.software || "";
        
        this.initialState = {
            filename: filename,
            date: document.getElementById('lb-date').value,
            desc: document.getElementById('lb-desc').value,
            software: document.getElementById('lb-software').value
        };
    },

    // --- NAVEGACIÓN LIBRE (RUEDA = ZOOM, CLICK = ARRASTRAR) ---
    initDragToPan() {
        const container = document.getElementById('lb-viewer-area');
        const img = document.getElementById('lb-img');

        // 1. CLICK: Iniciar arrastre
        container.addEventListener('mousedown', (e) => {
            if (e.target.tagName === 'BUTTON') return; // Ignorar botones
            this.isDragging = true;
            img.style.transition = 'none'; // Movimiento 1:1 instantáneo
            
            this.dragStart = { 
                x: e.clientX - this.panX, 
                y: e.clientY - this.panY 
            };
        });

        // 2. ARRASTRAR: Mover la imagen
        window.addEventListener('mousemove', (e) => {
            if (!this.isDragging) return;
            e.preventDefault();
            this.panX = e.clientX - this.dragStart.x;
            this.panY = e.clientY - this.dragStart.y;
            img.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.currentScale})`;
        });

        // 3. SOLTAR: Fin del arrastre
        window.addEventListener('mouseup', (e) => {
            if (!this.isDragging) return;
            this.isDragging = false;
        });

        // 4. RUEDA DEL RATÓN: Hacer Zoom
        container.addEventListener('wheel', (e) => {
            e.preventDefault(); // Evitar que la web haga scroll por detrás
            
            const zoomSpeed = 0.15; // Velocidad del zoom
            if (e.deltaY < 0) {
                this.currentScale *= (1 + zoomSpeed); // Rueda arriba = Acercar
            } else {
                this.currentScale /= (1 + zoomSpeed); // Rueda abajo = Alejar
            }
            
            // Limitar el zoom (0.1x mínimo para no desaparecer, 10x máximo)
            this.currentScale = Math.max(0.1, Math.min(this.currentScale, 10));
            
            img.style.transition = 'transform 0.1s ease-out'; // Suavizar el salto de la rueda
            img.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.currentScale})`;
        });
    },

    // Reinicia la cámara al cambiar de foto
    resetView() {
        this.currentScale = 1;
        this.panX = 0;
        this.panY = 0;
        const img = document.getElementById('lb-img');
        if (img) {
            img.style.transition = 'transform 0.25s ease';
            img.style.transform = `translate(0px, 0px) scale(1)`;
        }
    },

    toggleZoom(zoomIn) {
        const img = document.getElementById('lb-img');

        if (zoomIn) {
            this.currentScale = 2.5;
            this.panX = 0; // Centrar
            this.panY = 0; // Centrar
            img.classList.add('zoomed');
            img.dataset.zoomed = "true";
        } else {
            this.currentScale = 1;
            this.panX = 0;
            this.panY = 0;
            img.classList.remove('zoomed');
            img.dataset.zoomed = "false";
        }
        
        // Aplicamos la posición de forma segura
        img.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.currentScale})`;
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
        this.toggleZoom(false); // Reset al cerrar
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
                alert("Success: Changes applied securely.");
                this.closeModal();
                window.location.reload(); 
            } else {
                const err = await response.json();
                alert("Server Error: " + (err.error || "Unknown error"));
            }
        } catch (error) {
            console.error("Connection Error:", error);
            alert("Could not connect to the local server.");
        }
    }
};