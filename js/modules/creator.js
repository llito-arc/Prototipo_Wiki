/**
 * ENTRY CREATOR MODULE
 * Handles the flow: Selection -> Physical Creation -> Image Upload -> Editor
 */
const EntryCreator = {
    currentPath: null,
    
    async openModal() {
        // 1. Fetch destination folders from the server
        let folders = [];
        try {
            const res = await fetch('/api/folders');
            if (res.ok) folders = await res.json();
        } catch (e) { console.error("Error fetching folders", e); }

        const folderOptions = folders.map(f => `<option value="${f}">${f}</option>`).join('');

        // 2. Inject Modal HTML
        const modal = document.createElement('div');
        modal.id = 'creator-modal';
        modal.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.8); z-index:9999; display:flex; justify-content:center; align-items:center; backdrop-filter:blur(5px);';
        
        modal.innerHTML = `
            <div style="background:var(--bg-panel); padding:30px; border-radius:12px; width:450px; border:1px solid var(--border); box-shadow: 0 10px 30px rgba(0,0,0,0.8);">
                
                <!-- STEP 1: DATA -->
                <div id="creator-step-1">
                    <h2 style="margin-top:0; color:var(--accent);">Create New Entry</h2>
                    
                    <label style="display:block; margin-top:15px; color:#aaa;">Template Type</label>
                    <select id="create-type" style="width:100%; padding:10px; background:var(--bg-dark); color:white; border:1px solid var(--border); border-radius:6px; margin-top:5px;">
                        <option value="character">Character</option>
                        <option value="lore">Lore / Location</option>
                    </select>

                    <label style="display:block; margin-top:15px; color:#aaa;">Destination Folder</label>
                    <select id="create-folder" style="width:100%; padding:10px; background:var(--bg-dark); color:white; border:1px solid var(--border); border-radius:6px; margin-top:5px;">
                        ${folderOptions || '<option value="worlds/darksuun/characters">worlds/darksuun/characters</option>'}
                    </select>

                    <label style="display:block; margin-top:15px; color:#aaa;">Main Name (Folder Name)</label>
                    <input type="text" id="create-folder-name" placeholder="e.g.: sunlion" style="width:100%; padding:10px; background:var(--bg-dark); color:white; border:1px solid var(--border); border-radius:6px; margin-top:5px;">

                    <div style="display:flex; justify-content:space-between; margin-top:30px;">
                        <button id="creator-cancel" style="padding:10px 20px; background:transparent; border:1px solid var(--border); color:#aaa; border-radius:6px; cursor:pointer;">Cancel</button>
                        <button id="creator-next" style="padding:10px 20px; background:var(--accent); border:none; color:white; font-weight:bold; border-radius:6px; cursor:pointer;">Create</button>
                    </div>
                </div>

                <!-- STEP 2: IMAGE TRAY (Hidden initially) -->
                <div id="creator-step-2" style="display:none; text-align:center;">
                    <h2 style="margin-top:0; color:var(--accent);">Image Upload</h2>
                    <input type="file" id="creator-file-input" multiple accept="image/*" style="display:none;">
                    <div id="creator-dropzone" style="border:2px dashed var(--border); padding:40px 20px; border-radius:8px; margin:20px 0; cursor:pointer; background:rgba(0,0,0,0.2);">
                        Click or drag photos here
                    </div>
                    <div id="creator-preview" style="display:flex; gap:10px; overflow-x:auto; margin-bottom:20px;"></div>
                    <button id="creator-finish" style="width:100%; padding:12px; background:var(--accent); border:none; color:white; font-weight:bold; border-radius:6px; cursor:pointer;">Upload & Open Editor</button>
                    <button id="creator-skip" style="width:100%; padding:10px; background:transparent; border:none; color:#888; margin-top:10px; cursor:pointer; text-decoration:underline;">Skip & Go to Editor</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        // Clean the folder name (no spaces, lowercase) to prevent system errors
        document.getElementById('create-folder-name').addEventListener('input', (e) => {
            e.target.value = e.target.value.toLowerCase().replace(/[\s\W-]+/g, '_');
        });

        // --- BUTTONS ---
        document.getElementById('creator-cancel').addEventListener('click', () => modal.remove());
        
        document.getElementById('creator-next').addEventListener('click', async () => {
            const data = {
                type: document.getElementById('create-type').value,
                parentDir: document.getElementById('create-folder').value,
                folderName: document.getElementById('create-folder-name').value
            };

            if(!data.folderName) return alert("Folder Name cannot be empty.");

            const btn = document.getElementById('creator-next');
            btn.textContent = "Creating...";
            btn.disabled = true;

            try {
                const res = await fetch('/api/create-entry', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                
                const result = await res.json();
                
                if (result.success) {
                    this.currentPath = result.path;
                    document.getElementById('creator-step-1').style.display = 'none';
                    document.getElementById('creator-step-2').style.display = 'block';
                } else {
                    alert(result.error);
                    btn.textContent = "Create";
                    btn.disabled = false;
                }
            } catch (e) { alert("Connection error"); }
        });

        // --- PHOTO LOGIC ---
        const dropzone = document.getElementById('creator-dropzone');
        const fileInput = document.getElementById('creator-file-input');
        const preview = document.getElementById('creator-preview');
        let selectedFiles = [];

        // Helper function to process files from both click and drag
        const processFiles = (files) => {
            Array.from(files).forEach(file => {
                // Ensure it is an image
                if (!file.type.startsWith('image/')) return;
                
                selectedFiles.push(file);
                const reader = new FileReader();
                reader.onload = (ev) => {
                    preview.innerHTML += `<img src="${ev.target.result}" style="height:60px; border-radius:4px; object-fit:cover;">`;
                };
                reader.readAsDataURL(file);
            });
            dropzone.innerHTML = `${selectedFiles.length} images ready.`;
            dropzone.style.borderColor = 'var(--accent)';
        };

        // 1. Click Event
        dropzone.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => processFiles(e.target.files));

        // 2. Drag & Drop Events
        dropzone.addEventListener('dragover', (e) => {
            e.preventDefault(); // Prevents the browser from opening the image in a new tab
            dropzone.style.background = 'rgba(255,255,255,0.1)';
            dropzone.style.borderColor = 'var(--accent)';
        });

        dropzone.addEventListener('dragleave', (e) => {
            e.preventDefault();
            dropzone.style.background = 'rgba(0,0,0,0.2)';
            dropzone.style.borderColor = 'var(--border)';
        });

        dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropzone.style.background = 'rgba(0,0,0,0.2)';
            dropzone.style.borderColor = 'var(--border)';
            
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                processFiles(e.dataTransfer.files);
            }
        });

        const launchEditor = () => {
            modal.remove();
            window.location.hash = this.currentPath;
            setTimeout(() => {
                const editBtn = document.getElementById('btn-edit-character') || document.getElementById('btn-edit-lore');
                if (editBtn) editBtn.dispatchEvent(new Event('click'));
            }, 500);
        };

        document.getElementById('creator-skip').addEventListener('click', launchEditor);
        document.getElementById('creator-finish').addEventListener('click', async () => {
            if (selectedFiles.length === 0) return launchEditor();
            document.getElementById('creator-finish').textContent = "Uploading...";
            
            const imagePromises = selectedFiles.map(file => new Promise(resolve => {
                const reader = new FileReader();
                reader.onload = e => resolve({ filename: file.name, data: e.target.result });
                reader.readAsDataURL(file);
            }));

            const imageDataArray = await Promise.all(imagePromises);
            await fetch('/api/upload-bulk', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ targetPath: `${this.currentPath}/images`, images: imageDataArray })
            });
            launchEditor();
        });
    }
};