/**
 * BATCH UPLOADER MODULE
 * Handles uploading multiple images to multiple character galleries simultaneously.
 */
const BatchUploader = {
    selectedFiles: [],
    targetIds: [], // Array of selected character paths

    open() {
        this.selectedFiles = [];
        this.targetIds = [];
        this.renderHTML();
    },

    renderHTML() {
        if (document.getElementById('batch-upload-modal')) return;

        const modalHTML = `
            <div id="batch-upload-modal" style="position: fixed; inset: 0; background: rgba(0,0,0,0.85); z-index: 2000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(5px);">
                <div style="background: var(--bg-panel, #1e1e1e); border: 1px solid var(--border, #444); border-radius: 8px; width: 90%; max-width: 900px; max-height: 90vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.8);">
                    
                    <div style="padding: 20px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; background: var(--bg-dark);">
                        <h2 style="margin: 0; color: var(--accent);">Batch Artwork Ingestion</h2>
                        <button onclick="BatchUploader.close()" style="background: transparent; border: 1px solid #ff4444; color: #ff4444; padding: 5px 15px; border-radius: 6px; cursor: pointer;">Cancel</button>
                    </div>

                    <div style="display: flex; flex: 1; overflow: hidden;">
                        
                        <!-- Left: File Dropzone -->
                        <div style="flex: 1; padding: 20px; border-right: 1px solid var(--border); display: flex; flex-direction: column;">
                            <div id="bu-dropzone" style="flex: 1; border: 2px dashed var(--accent); border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-direction: column; cursor: pointer; transition: 0.2s; background: rgba(255,255,255,0.02);">
                                <div style="font-size: 3rem;">📥</div>
                                <div>Click, Drag & Drop (Files, Folders, Web Images), or Press Ctrl+V</div>
                                <input type="file" id="bu-file-input" multiple style="display: none;">
                            </div>
                            <div id="bu-preview-list" style="margin-top: 15px; max-height: 200px; overflow-y: auto; display: flex; flex-wrap: wrap; gap: 10px;"></div>
                        </div>

                        <!-- Right: Metadata & Routing -->
                        <div style="flex: 1; padding: 20px; overflow-y: auto; color: var(--text-main);">
                            <h3 style="margin-top: 0;">Destinations</h3>
                            <div id="bu-target-list" style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 15px;"></div>
                            <button onclick="BatchUploader.addDestination()" style="width: 100%; padding: 10px; background: rgba(255,255,255,0.05); border: 1px dashed var(--accent); color: var(--accent); border-radius: 6px; cursor: pointer; margin-bottom: 25px;">➕ Add Target Character</button>

                            <h3>Shared Metadata</h3>
                            <label style="display:block; margin-bottom: 5px;">Description / Context:</label>
                            <textarea id="bu-desc" style="width: 100%; background: var(--bg-dark); color: var(--text-main); border: 1px solid var(--border); border-radius: 6px; padding: 10px; min-height: 80px; margin-bottom: 15px; box-sizing: border-box;"></textarea>

                            <label style="display:block; margin-bottom: 5px;">Creation Date:</label>
                            <input type="date" id="bu-date" style="width: 100%; background: var(--bg-dark); color: var(--text-main); border: 1px solid var(--border); border-radius: 6px; padding: 10px; margin-bottom: 15px; box-sizing: border-box; color-scheme: dark;">
                            <label style="display:block; margin-bottom: 5px;">Tools / Software:</label>
                            <input type="text" id="bu-software" style="width: 100%; background: var(--bg-dark); color: var(--text-main); border: 1px solid var(--border); border-radius: 6px; padding: 10px; margin-bottom: 15px; box-sizing: border-box;">

                            <!-- AI Background Removal Checkbox -->
                            <div style="background: rgba(86, 156, 214, 0.1); border: 1px solid var(--accent); padding: 12px; border-radius: 6px; display: flex; align-items: center; gap: 10px; margin-bottom: 25px;">
                                <input type="checkbox" id="bu-ai-bg" style="width: 20px; height: 20px; cursor: pointer;">
                                <label for="bu-ai-bg" style="cursor: pointer; font-weight: bold; color: var(--accent);">🪄 Remove background</label>
                            </div>
                        </div>
                    </div>

                    <div style="padding: 20px; border-top: 1px solid var(--border); background: var(--bg-dark); text-align: right;">
                        <button onclick="BatchUploader.submitFiles()" id="bu-submit-btn" style="background: var(--accent); color: #fff; border: none; padding: 12px 25px; border-radius: 6px; font-weight: bold; cursor: pointer; font-size: 1.1rem;">Distribute Artwork 🚀</button>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        this.bindEvents();
    },

    bindEvents() {
        const dropzone = document.getElementById('bu-dropzone');
        const fileInput = document.getElementById('bu-file-input');

        dropzone.onclick = () => fileInput.click();

        dropzone.ondragover = (e) => {
            e.preventDefault();
            dropzone.style.background = 'rgba(255,255,255,0.1)';
        };
        dropzone.ondragleave = () => dropzone.style.background = 'rgba(255,255,255,0.02)';

        dropzone.ondrop = async (e) => {
            e.preventDefault();
            dropzone.style.background = 'rgba(255,255,255,0.02)';
            await this.handleDrop(e.dataTransfer);
        };

        fileInput.onchange = (e) => {
            this.handleFiles(e.target.files);
            fileInput.value = ''; // Allow re-selecting the same file
        };

        // Global Ctrl+V listener while modal is open
        this._pasteHandler = (e) => this.handlePaste(e);
        window.addEventListener('paste', this._pasteHandler);
    },

    handleFiles(files) {
        const list = Array.from(files);
        list.forEach((file, idx) => {
            // Give unique names to raw clipboard screenshots (which browsers name "image.png")
            if (!file.name || file.name === 'image.png' || file.name === 'blob') {
                const ext = (file.type.split('/')[1] || 'png').split('+')[0];
                const uniqueName = `pasted_${Date.now()}_${idx}.${ext}`;
                file = new File([file], uniqueName, { type: file.type, lastModified: Date.now() });
            }
            this.selectedFiles.push(file);
        });
        this.renderPreviews();
    },

    async handleDrop(dt) {
        // 1. Check for dropped files or folders
        if (dt.items && dt.items.length > 0) {
            const entries = Array.from(dt.items)
                .map(item => item.webkitGetAsEntry ? item.webkitGetAsEntry() : null)
                .filter(Boolean);

            if (entries.length > 0) {
                const collected = [];
                for (const entry of entries) {
                    await this.traverseFileTree(entry, collected);
                }
                if (collected.length > 0) {
                    this.handleFiles(collected);
                    return;
                }
            }
        }

        // 2. Fallback to standard file list
        if (dt.files && dt.files.length > 0) {
            this.handleFiles(dt.files);
            return;
        }

        // 3. Check for images dragged directly from another browser tab
        const html = dt.getData('text/html');
        const imgMatch = html && html.match(/<img[^>]+src=["']([^"']+)["']/i);
        const uri = (imgMatch && imgMatch[1]) || dt.getData('text/uri-list') || dt.getData('text/plain');

        if (uri && (uri.startsWith('http') || uri.startsWith('data:'))) {
            await this.ingestUrl(uri.split('\n')[0].trim());
        }
    },

    async handlePaste(e) {
        const cd = e.clipboardData;
        if (!cd) return;

        // 1. Check for pasted files or raw screenshots
        const pastedFiles = [];
        for (const item of cd.items) {
            if (item.kind === 'file') {
                const file = item.getAsFile();
                if (file) pastedFiles.push(file);
            }
        }

        if (pastedFiles.length > 0) {
            e.preventDefault();
            this.handleFiles(pastedFiles);
            return;
        }

        // 2. Do not hijack normal text paste if typing inside an input/textarea
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

        // 3. Check for pasted URLs or Data URIs
        const text = cd.getData('text/plain')?.trim();
        if (text && (text.startsWith('http://') || text.startsWith('https://') || text.startsWith('data:'))) {
            e.preventDefault();
            await this.ingestUrl(text);
        }
    },

    async traverseFileTree(entry, outputArray) {
        if (entry.isFile) {
            await new Promise((resolve) => {
                entry.file(file => {
                    outputArray.push(file);
                    resolve();
                }, () => resolve());
            });
        } else if (entry.isDirectory) {
            const reader = entry.createReader();
            const readBatch = () => new Promise((resolve) => {
                reader.readEntries(async (entries) => {
                    if (!entries.length) return resolve();
                    for (const child of entries) {
                        await this.traverseFileTree(child, outputArray);
                    }
                    await readBatch(); // Continue until directory is exhausted
                    resolve();
                }, () => resolve());
            });
            await readBatch();
        }
    },

    async ingestUrl(url) {
        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const blob = await res.blob();

            const ext = (blob.type.split('/')[1] || 'bin').split('+')[0];
            let name = url.startsWith('data:')
                ? `pasted_${Date.now()}.${ext}`
                : decodeURIComponent(url.split('/').pop().split('?')[0]) || `web_${Date.now()}.${ext}`;

            if (!name.includes('.')) name += `.${ext}`;

            const file = new File([blob], name, { type: blob.type });
            this.handleFiles([file]);
        } catch (err) {
            console.error("Failed to fetch URL directly:", err);
            alert("Could not grab that web file directly (likely blocked by CORS). Right-click -> 'Copy Image' and press Ctrl+V instead.");
        }
    },

    

    renderPreviews() {
        const container = document.getElementById('bu-preview-list');
        container.innerHTML = '';

        this.selectedFiles.forEach((file, index) => {
            const item = document.createElement('div');
            item.title = file.name;
            item.style.cssText = 'position: relative; width: 64px; height: 64px; border-radius: 6px; overflow: hidden; border: 1px solid var(--border); background: var(--bg-dark); display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 4px; box-sizing: border-box;';

            const removeBtn = `<div onclick="BatchUploader.removeFile(${index})" style="position: absolute; top: 0; right: 0; background: #cc3333; color: white; cursor: pointer; width: 18px; height: 18px; text-align: center; line-height: 18px; font-weight: bold; font-size: 12px; z-index: 2;">×</div>`;

            if (file.type && file.type.startsWith('image/')) {
                item.innerHTML = removeBtn;
                const img = document.createElement('img');
                img.style.cssText = 'position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;';
                item.appendChild(img);

                const reader = new FileReader();
                reader.onload = (e) => { img.src = e.target.result; };
                reader.readAsDataURL(file);
            } else {
                const ext = file.name.includes('.') ? file.name.split('.').pop().toUpperCase().slice(0, 5) : 'FILE';
                item.innerHTML = `
                    ${removeBtn}
                    <span style="color: var(--accent); font-weight: bold; font-size: 0.75rem;">.${ext}</span>
                    <span style="color: #888; font-size: 0.6rem; width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${file.name}</span>
                `;
            }

            container.appendChild(item);
        });
    },

    removeFile(index) {
        this.selectedFiles.splice(index, 1);
        this.renderPreviews();
    },

    async addDestination() {
        if (typeof EntityPicker !== 'undefined') {
            // Pass the useGlobalTheme flag here so it ignores the active page's colors
            const selectedId = await EntityPicker.open({ type: 'character', useGlobalTheme: true });
            
            if (selectedId && !this.targetIds.includes(selectedId)) {
                this.targetIds.push(selectedId);
                this.renderTargets();
            }
        } else {
            alert("EntityPicker module is missing.");
        }
    },

    renderTargets() {
        const container = document.getElementById('bu-target-list');
        container.innerHTML = '';
        this.targetIds.forEach((id, index) => {
            let cleanName = id;
            if (typeof DatabaseTemplate !== 'undefined' && DatabaseTemplate.allEntries) {
                const match = DatabaseTemplate.allEntries.find(e => e.id === id);
                if (match && match.name) cleanName = match.name;
            }

            const pill = document.createElement('div');
            pill.style.cssText = 'background: rgba(255,255,255,0.1); border: 1px solid var(--accent); padding: 5px 10px; border-radius: 15px; font-size: 0.85rem; display: flex; align-items: center; gap: 8px;';
            pill.innerHTML = `
                <span>${cleanName}</span>
                <span onclick="BatchUploader.removeTarget(${index})" style="color: #ff4444; cursor: pointer; font-weight: bold;">×</span>
            `;
            container.appendChild(pill);
        });
    },

    removeTarget(index) {
        this.targetIds.splice(index, 1);
        this.renderTargets();
    },

    async applyMagicWand(base64Image) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const w = img.width;
                const h = img.height;
                canvas.width = w;
                canvas.height = h;
                
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                
                const imgData = ctx.getImageData(0, 0, w, h);
                const data = imgData.data;
                
                const qX = new Int32Array(w * h);
                const qY = new Int32Array(w * h);
                const visited = new Uint8Array(w * h);
                let head = 0, tail = 0;

                // 1. Seed borders
                for (let x = 0; x < w; x++) {
                    qX[tail] = x; qY[tail] = 0; visited[x] = 1; tail++;
                    qX[tail] = x; qY[tail] = h - 1; visited[(h - 1) * w + x] = 1; tail++;
                }
                for (let y = 0; y < h; y++) {
                    qX[tail] = 0; qY[tail] = y; visited[y * w] = 1; tail++;
                    qX[tail] = w - 1; qY[tail] = y; visited[y * w + (w - 1)] = 1; tail++;
                }

                // PASS 1: Aggressive Flood Fill (Lowered from 240 to 180 to eat more light gray)
                while (head < tail) {
                    const x = qX[head]; const y = qY[head]; head++;
                    const idx = (y * w + x) * 4;
                    
                    if (data[idx] >= 180 && data[idx + 1] >= 180 && data[idx + 2] >= 180) {
                        data[idx + 3] = 0; 
                        
                        if (x + 1 < w && !visited[y * w + (x + 1)]) { visited[y * w + (x + 1)] = 1; qX[tail] = x + 1; qY[tail] = y; tail++; }
                        if (x - 1 >= 0 && !visited[y * w + (x - 1)]) { visited[y * w + (x - 1)] = 1; qX[tail] = x - 1; qY[tail] = y; tail++; }
                        if (y + 1 < h && !visited[(y + 1) * w + x]) { visited[(y + 1) * w + x] = 1; qX[tail] = x; qY[tail] = y + 1; tail++; }
                        if (y - 1 >= 0 && !visited[(y - 1) * w + x]) { visited[(y - 1) * w + x] = 1; qX[tail] = x; qY[tail] = y - 1; tail++; }
                    }
                }

                // PASS 2: Morphological Edge Defringing (Halo Removal)
                const toErase = [];
                const toSoften = [];
                
                // Scan inner pixels to find edges touching transparency
                for (let y = 1; y < h - 1; y++) {
                    for (let x = 1; x < w - 1; x++) {
                        const idx = (y * w + x) * 4;
                        
                        // If current pixel is visible
                        if (data[idx + 3] > 0) {
                            // Check if any of its 4 neighbors are completely transparent
                            if (data[idx - 4 + 3] === 0 || data[idx + 4 + 3] === 0 || 
                                data[((y - 1) * w + x) * 4 + 3] === 0 || data[((y + 1) * w + x) * 4 + 3] === 0) {
                                
                                // Calculate pixel brightness
                                const brightness = (data[idx] + data[idx+1] + data[idx+2]) / 3;
                                
                                // If the edge is lighter than mid-gray, it's a halo pixel. Erase it.
                                if (brightness > 140) {
                                    toErase.push(idx);
                                } else {
                                    // If it's a dark lineart edge, soften it slightly for smooth anti-aliasing
                                    toSoften.push(idx);
                                }
                            }
                        }
                    }
                }

                // Apply the calculated erosion and softening
                for (let i = 0; i < toErase.length; i++) data[toErase[i] + 3] = 0;
                for (let i = 0; i < toSoften.length; i++) data[toSoften[i] + 3] = 160; 
                
                ctx.putImageData(imgData, 0, 0);
                resolve(canvas.toDataURL('image/png'));
            };
            img.src = base64Image;
        });
    },

    async submitFiles() {
        if (this.selectedFiles.length === 0) return alert("Please select at least one file.");
        if (this.targetIds.length === 0) return alert("Please select at least one destination character.");

        const btn = document.getElementById('bu-submit-btn');
        btn.textContent = 'Processing...';
        btn.disabled = true;

        const useWand = document.getElementById('bu-ai-bg') ? document.getElementById('bu-ai-bg').checked : false;

        const metadata = {
            descripcion: document.getElementById('bu-desc').value.trim(),
            creation_date: document.getElementById('bu-date').value,
            software: document.getElementById('bu-software').value.trim()
        };

        const base64Files = await Promise.all(this.selectedFiles.map(file => {
            return new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = async (e) => {
                    let finalData = e.target.result;
                    let finalName = file.name;

                    // Only apply background removal to static images (skip videos, GIFs, PSDs, etc.)
                    const isStaticImage = file.type && file.type.startsWith('image/') && file.type !== 'image/gif';
                    if (useWand && isStaticImage) {
                        finalData = await this.applyMagicWand(finalData);
                        finalName = finalName.replace(/\.[^/.]+$/, "") + ".png";
                    }
                    resolve({ filename: finalName, data: finalData });
                };
                reader.readAsDataURL(file);
            });
        }));

        try {
            const response = await fetch('/api/distribute-artwork', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ targets: this.targetIds, images: base64Files, metadata: metadata })
            });

            if (response.ok) {
                alert("Files successfully distributed!");
                this.close();
            } else {
                const err = await response.json();
                alert("Upload failed: " + (err.error || "Unknown error"));
                btn.textContent = 'Distribute Artwork';
                btn.disabled = false;
            }
        } catch (error) {
            console.error("Upload error:", error);
            alert("Connection error.");
            btn.textContent = 'Distribute Artwork';
            btn.disabled = false;
        }
    },

    close() {
        if (this._pasteHandler) {
            window.removeEventListener('paste', this._pasteHandler);
            this._pasteHandler = null;
        }
        const modal = document.getElementById('batch-upload-modal');
        if (modal) modal.remove();
    }
};