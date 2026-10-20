/**
 * ============================================================================
 * CATEGORIZED SMART EDITOR MODULE
 * ============================================================================
 * Generates an organized, top-to-bottom UI based on predefined JSON layout groups.
 * Handles nested objects, dynamic arrays, local files, and relationship picking.
 */
const CharacterEditor = {
    
    async open(entry, container) {
        try {
            let mergedData = entry.data;
            this.currentTemplate = null; 

            // Load the blank template to ensure we have all fields, even if empty
            const templatePath = (entry.data.type === 'lore' || entry.data.type === 'location') 
                ? '/resources/blanklog/data.json' 
                : '/resources/blankchar/data.json';

            try {
                const response = await fetch(templatePath);
                if (response.ok) {
                    this.currentTemplate = await response.json();
                    mergedData = this.deepMerge(JSON.parse(JSON.stringify(this.currentTemplate)), entry.data);
                }
            } catch (e) {
                console.warn(`[Editor] Blank template missing. Editing raw data.`);
            }

            this.renderForm(entry, mergedData, container);
        } catch (error) {
            console.error("[Editor] Error opening editor:", error);
            alert("Failed to initialize the editor.");
        }
    },

    renderForm(entry, data, container) {
        // Generate HTML using the new categorized layout engine
        const inputsHTML = this.generateCategorizedForm(data);

        container.innerHTML = `
            <style>
                .btn-pick-file { background: var(--bg-panel); color: var(--text-main); border: 1px solid var(--border); padding: 0 15px; border-radius: 6px; cursor: pointer; font-size: 1.2rem; transition: 0.2s; display: flex; align-items: center; justify-content: center; }
                .btn-pick-file:hover { background: var(--accent); border-color: var(--accent); color: var(--bg-dark); }
                
                /* Layout & Margin Fixes */
                .editor-field { margin-bottom: 15px; }
                .editor-field input, .editor-field textarea { box-sizing: border-box; font-family: system-ui, sans-serif; }
                .editor-field input:focus, .editor-field textarea:focus { border-color: var(--accent) !important; outline: none; box-shadow: 0 0 5px var(--accent); }
                
                /* Organized Section Blocks */
                .editor-section-group { margin-bottom: 40px; background: var(--bg-panel); padding: 25px; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 10px 20px rgba(0,0,0,0.2); }
                .editor-section-title { color: var(--accent); margin-top: 0; border-bottom: 2px solid var(--border); padding-bottom: 10px; margin-bottom: 25px; display: flex; align-items: center; gap: 10px; font-size: 1.4rem; letter-spacing: 0.5px; }
                
                /* Custom Range Slider Styling for Opacity */
                .palette-alpha-picker { -webkit-appearance: none; background: transparent; }
                .palette-alpha-picker::-webkit-slider-runnable-track { width: 100%; height: 6px; background: var(--border); border-radius: 3px; }
                .palette-alpha-picker::-webkit-slider-thumb { -webkit-appearance: none; height: 14px; width: 14px; border-radius: 50%; background: var(--accent); margin-top: -4px; cursor: pointer; }
            </style>
            
            <input type="file" id="hidden-file-picker" style="display: none;">

            <div class="editor-header" style="position: sticky; top: 0; background: var(--bg-dark); padding: 15px 20px; z-index: 100; border-bottom: 2px solid var(--accent); display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; box-shadow: 0 4px 15px rgba(0,0,0,0.5);">
                <h1 style="margin: 0; font-size: 1.5rem; color: var(--text-main);">Edit mode: <span style="color: var(--accent);">${entry.id}</span></h1>
                <div>
                    <button id="btn-cancel-edit" style="background: transparent; border: 1px solid var(--border); color: var(--text-main); padding: 10px 15px; border-radius: 4px; cursor:pointer; font-weight: bold; transition: 0.2s;">Cancel</button>
                    <button id="btn-save-edit" style="background: var(--accent); color: var(--bg-dark); padding: 10px 15px; border: none; border-radius: 4px; cursor:pointer; margin-left: 10px; font-weight: bold; transition: 0.2s; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">Save Changes</button>
                </div>
            </div>
            
            <div id="form-container" style="padding: 0 20px 40px 20px; max-width: 1200px; margin: 0 auto;">
                ${inputsHTML}
            </div>
        `;

        // 1. HEADER BUTTONS
        document.getElementById('btn-cancel-edit').addEventListener('click', () => handleRoute());
        document.getElementById('btn-save-edit').addEventListener('click', async () => {
            this.updateDataFromDOM(data); 
            await this.saveToServer(entry.id, data);
        });

        // 2. LOCAL FILE PICKER EVENTS
        const filePicker = document.getElementById('hidden-file-picker');
        let currentTargetInput = null;

        container.querySelectorAll('.btn-pick-file').forEach(btn => {
            btn.addEventListener('click', (e) => {
                currentTargetInput = container.querySelector(`[data-path="${e.currentTarget.getAttribute('data-target')}"]`);
                filePicker.click(); 
            });
        });

        filePicker.addEventListener('change', (e) => {
            if (e.target.files.length > 0 && currentTargetInput) {
                const fileName = e.target.files[0].name; 
                const dataType = currentTargetInput.getAttribute('data-type');
                
                if (dataType === 'array') {
                    const currentVal = currentTargetInput.value.trim();
                    currentTargetInput.value = currentVal ? currentVal + '\n' + fileName : fileName;
                } else {
                    currentTargetInput.value = fileName;
                }
            }
            filePicker.value = ''; 
        });

        // 3. ENTITY PICKER EVENTS 
        container.querySelectorAll('.btn-pick-entity').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const targetPath = btn.getAttribute('data-target');
                const targetKey = btn.getAttribute('data-key').toLowerCase();
                const inputElement = container.querySelector(`[data-path="${targetPath}"]`);
                
                if (!inputElement) return;

                let queryType = null;
                if (targetKey.includes('character') || targetKey.includes('target_id')) queryType = 'character';
                if (targetKey.includes('location')) queryType = 'location';

                const worldPath = entry.id.split('/').slice(0, 2).join('/');
                
                const selectedId = await EntityPicker.open({ type: queryType, worldPath: worldPath });

                if (selectedId) {
                    inputElement.value = selectedId;
                    const originalBg = inputElement.style.background;
                    inputElement.style.background = 'rgba(76, 175, 80, 0.3)';
                    setTimeout(() => inputElement.style.background = originalBg, 500);
                }
            });
        });

        // 4. DYNAMIC ARRAY EVENTS
        container.querySelectorAll('.btn-add-array-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const path = e.target.getAttribute('data-path');
                this.updateDataFromDOM(data); 
                
                const targetArray = this.getValueByPath(data, path);
                let newItem = {};

                const templateArray = this.getValueByPath(this.currentTemplate || {}, path);
                
                // Clone from template to ensure proper object structure
                if (templateArray && templateArray.length > 0) {
                    newItem = JSON.parse(JSON.stringify(templateArray[0]));
                    for (const key in newItem) {
                        if (Array.isArray(newItem[key])) newItem[key] = [];
                        else if (key === 'text' || key === 'title' || key === 'background') newItem[key] = '';
                    }
                } else if (targetArray && targetArray.length > 0) {
                    // Fallback to cloning the first item in the existing array
                    newItem = JSON.parse(JSON.stringify(targetArray[0]));
                    for (const key in newItem) {
                        if (Array.isArray(newItem[key])) newItem[key] = [];
                        else if (typeof newItem[key] === 'string') newItem[key] = '';
                        else if (typeof newItem[key] === 'number') newItem[key] = 0;
                        else if (typeof newItem[key] === 'boolean') newItem[key] = false;
                        else newItem[key] = null;
                    }
                }
                
                if (targetArray) {
                    targetArray.push(newItem);
                    this.renderForm(entry, data, container);
                }
            });
        });

        container.querySelectorAll('.btn-remove-array-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if(!confirm("Are you sure you want to delete this section?")) return;
                
                // Path targets the array itself, Index targets the item to remove
                const path = e.currentTarget.getAttribute('data-path');
                const index = parseInt(e.currentTarget.getAttribute('data-index'));
                
                this.updateDataFromDOM(data); 
                const targetArray = this.getValueByPath(data, path);
                
                if (targetArray && targetArray.length > index) {
                    targetArray.splice(index, 1); 
                    this.renderForm(entry, data, container); 
                }
            });
        });

       // 5. LIVE PREVIEW FOR PALETTE (UNIFIED UI UPDATE)
        const hiddenPaletteData = container.querySelector('#hidden-palette-data');
        const colorPickers = container.querySelectorAll('.palette-color-picker');
        const alphaPickers = container.querySelectorAll('.palette-alpha-picker');
        
        if (colorPickers.length > 0 && alphaPickers.length > 0) {
            const updatePalette = (e) => {
                const index = e.target.getAttribute('data-index');
                
                // Update the specific swatch being dragged
                if (index !== null) {
                    const cPicker = container.querySelector(`.palette-color-picker[data-index="${index}"]`);
                    const aPicker = container.querySelector(`.palette-alpha-picker[data-index="${index}"]`);
                    const previewBox = container.querySelector(`.palette-preview[data-index="${index}"]`);
                    const alphaLabel = container.querySelector(`.alpha-display[data-index="${index}"]`);
                    
                    if (cPicker && aPicker && previewBox) {
                        const baseHex = cPicker.value;
                        const alphaValue = parseInt(aPicker.value);
                        const alphaHex = alphaValue.toString(16).padStart(2, '0');
                        
                        // Update visual preview swatch and percentage label instantly
                        previewBox.style.backgroundColor = baseHex + alphaHex;
                        if (alphaLabel) alphaLabel.textContent = Math.round((alphaValue / 255) * 100) + '%';
                    }
                }

                // Gather all colors to save and push to the live theme
                const newPalette = [];
                for (let i = 0; i < 6; i++) {
                    const c = container.querySelector(`.palette-color-picker[data-index="${i}"]`);
                    const a = container.querySelector(`.palette-alpha-picker[data-index="${i}"]`);
                    if (c && a) {
                        const alphaVal = parseInt(a.value);
                        const aHex = alphaVal.toString(16).padStart(2, '0');
                        // Only save the alpha hex if it's less than 100% opaque to keep data clean
                        newPalette.push(c.value + (alphaVal === 255 ? '' : aHex));
                    } else {
                        newPalette.push('#000000');
                    }
                }
                
                if (hiddenPaletteData) hiddenPaletteData.value = newPalette.join('\n');
                if (typeof ThemeManager !== 'undefined') ThemeManager.applySimplePalette(newPalette);
            };

            colorPickers.forEach(picker => picker.addEventListener('input', updatePalette));
            alphaPickers.forEach(picker => picker.addEventListener('input', updatePalette));
        }
    },

    generateCategorizedForm(data) {
        // Explicit layout definition. Keys dictate where properties render.
        const layoutGroups = [
            { title: "Core Identity", icon: "👤", keys: ['id', 'type', 'name', 'title', 'aliases'] },
            { title: "Biography & Traits", icon: "📖", keys: ['profile', 'appearance', 'psychology'] },
            { title: "Combat & Mechanics", icon: "⚔️", keys: ['combat', 'stats'] },
            { title: "Relationships", icon: "🤝", keys: ['relationships'] },
            { title: "Lore & Notes", icon: "📜", keys: ['extra_trivia', 'notes', 'developer_comments'] },
            { title: "System Themes", icon: "🎨", keys: ['global_style', 'palette'] }
        ];

        let html = '';
        const processedKeys = new Set();

        layoutGroups.forEach(group => {
            let groupHtml = '';
            
            group.keys.forEach(key => {
                if (data[key] !== undefined) {
                    groupHtml += this.renderField(key, data[key], key, 0);
                    processedKeys.add(key);
                }
            });

            // Only draw the section box if it has content
            if (groupHtml) {
                html += `
                    <div class="editor-section-group">
                        <h2 class="editor-section-title"><span>${group.icon}</span> ${group.title}</h2>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 15px;">
                            ${groupHtml}
                        </div>
                    </div>
                `;
            }
        });

        // Safety Catch: Render any JSON keys that aren't defined in the layout configuration above
        let orphanHtml = '';
        for (const [key, value] of Object.entries(data)) {
            if (!processedKeys.has(key)) {
                orphanHtml += this.renderField(key, value, key, 0);
            }
        }
        if (orphanHtml) {
            html += `
                <div class="editor-section-group">
                    <h2 class="editor-section-title">📦 Other Data</h2>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 15px;">
                        ${orphanHtml}
                    </div>
                </div>`;
        }

        return html;
    },

    /**
     * Recursive engine that renders an individual field, object, or array.
     */
    renderField(key, value, path, level) {
        let html = '';
        const currentPath = path;
        const formattedKey = key.replace(/_/g, ' ').toUpperCase();

        const isImageField = key.toLowerCase().includes('image') || key.toLowerCase().includes('portrait') || key.toLowerCase().includes('banner');
        const isRelation = key.toLowerCase().endsWith('_id') || key.toLowerCase() === 'reference';

        // Hide structural fields that the user shouldn't edit directly
        if (level === 0 && (key === 'type' || key === 'id')) {
            return `<input type="hidden" data-path="${currentPath}" data-type="string" value="${value}">`;
        }

        // --- INTERCEPT PALETTE RENDERING (UNIFIED COLOR + OPACITY UI) ---
        if (key === 'palette') {
            // THE FIX: Define a safe default Darksuun palette
            const defaultPalette = ['#111111', '#1e1e1e', '#569cd6', '#d4d4d4', '#333333', '#ffffff'];
            
            // If the array is missing or empty, use the defaults instead of black
            const valArray = (Array.isArray(value) && value.length > 0) ? value : defaultPalette;
            const labels = ['Base Bg', 'Panel Bg', 'Accent', 'Text Main', 'Border', 'Highlight'];
            const currentPalette = [...valArray];
            
            while (currentPalette.length < 6) {
                // Fill missing colors with the default palette equivalents, not pure black
                currentPalette.push(defaultPalette[currentPalette.length] || '#000000');
            }

            let colorInputsHtml = currentPalette.map((hex, index) => {
                let safeHex = '#000000';
                let alphaDecimal = 255;
                let alphaPercent = 100;
                let originalHex = hex;
                
                if (typeof hex === 'string' && hex.startsWith('#')) {
                    safeHex = hex.slice(0, 7); 
                    if (hex.length === 9) { 
                        alphaDecimal = parseInt(hex.slice(7, 9), 16);
                        alphaPercent = Math.round((alphaDecimal / 255) * 100);
                    } else {
                        originalHex = safeHex + 'ff'; // Force fully opaque for the preview if no alpha is provided
                    }
                } else {
                    originalHex = '#000000ff';
                }

                return `
                    <div style="display: flex; flex-direction: column; gap: 8px; background: rgba(0,0,0,0.25); padding: 12px; border-radius: 8px; border: 1px solid var(--border); width: 150px; box-shadow: inset 0 2px 5px rgba(0,0,0,0.2);">
                        <label style="font-size: 0.85rem; color: var(--text-main); font-weight: bold; margin: 0; text-align: center;">${labels[index]}</label>
                        
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <!-- Checkerboard swatch showing the EXACT final transparent color -->
                            <div style="width: 36px; height: 36px; border-radius: 6px; background: repeating-conic-gradient(rgba(255,255,255,0.1) 0% 25%, transparent 0% 50%) 50% / 10px 10px; position: relative; overflow: hidden; border: 1px solid var(--border); flex-shrink: 0; cursor: pointer;">
                                <div class="palette-preview" data-index="${index}" style="position: absolute; inset: 0; background-color: ${originalHex}; pointer-events: none;"></div>
                                <!-- Invisible native color picker layered over the swatch -->
                                <input type="color" class="palette-color-picker" data-index="${index}" value="${safeHex}" style="position: absolute; inset: -10px; width: 60px; height: 60px; opacity: 0; cursor: pointer;">
                            </div>
                            
                            <!-- Integrated Opacity Slider -->
                            <div style="display: flex; flex-direction: column; gap: 5px; width: 100%;">
                                <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: var(--text-main); opacity: 0.8; font-weight: bold;">
                                    <span>Alpha</span>
                                    <span class="alpha-display" data-index="${index}">${alphaPercent}%</span>
                                </div>
                                <input type="range" class="palette-alpha-picker" data-index="${index}" min="0" max="255" value="${alphaDecimal}" style="width: 100%; height: 4px; cursor: pointer; padding: 0; margin: 0; background: rgba(255,255,255,0.2); border-radius: 2px; -webkit-appearance: none; outline: none;">
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            html += `
                <div class="editor-field" style="grid-column: 1 / -1; background: rgba(0,0,0,0.15); padding: 20px; border-radius: 8px; border-left: 3px solid var(--accent); margin-bottom: 15px;">
                    <label style="display: block; font-weight: bold; margin-bottom: 15px; color: var(--accent); font-size: 1.1rem;">🎨 ${formattedKey} <span style="font-size: 0.8rem; font-weight: normal; color: var(--text-main); opacity: 0.7;">(Live Transparent Preview)</span></label>
                    <div style="display: flex; flex-wrap: wrap; gap: 15px;">
                        ${colorInputsHtml}
                    </div>
                    <textarea data-path="${currentPath}" data-type="array" id="hidden-palette-data" style="display:none;">${currentPalette.join('\n')}</textarea>
                </div>
            `;
            return html; 
        }

        if (Array.isArray(value)) {
            // Arrays of Objects (e.g., relationships, sections)
            if (value.length > 0 && typeof value[0] === 'object' || key === 'sections' || key === 'relationships') {
                html += `
                    <div style="grid-column: 1 / -1; border-left: 3px solid var(--accent); padding-left: 20px; background: rgba(0,0,0,0.15); padding: 20px; border-radius: 8px;">
                        <h3 style="color: var(--accent); margin-top: 0; margin-bottom: 20px;">${formattedKey}</h3>
                `;
                
                value.forEach((item, index) => {
                    html += `
                        <div style="background: var(--bg-dark); padding: 20px; margin-bottom: 15px; border-radius: 8px; border: 1px solid var(--border);">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; border-bottom: 1px solid var(--border); padding-bottom: 10px;">
                                <h4 style="margin: 0; color: var(--text-main); opacity: 0.7;"># Item ${index + 1}</h4>
                                <!-- FIX: data-path explicitly targets the parent array, NOT the index -->
                                <button class="btn-remove-array-item" data-path="${currentPath}" data-index="${index}" style="background: rgba(255,0,0,0.1); border: 1px solid #ff4444; color: #ff4444; padding: 5px 10px; border-radius: 4px; cursor: pointer; transition: 0.2s;">🗑️ Delete</button>
                            </div>
                            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 15px;">
                                ${Object.entries(item).map(([subKey, subVal]) => this.renderField(subKey, subVal, `${currentPath}.${index}.${subKey}`, level + 1)).join('')}
                            </div>
                        </div>
                    `;
                });
                
                html += `
                    <button class="btn-add-array-item" data-path="${currentPath}" style="width: 100%; padding: 12px; background: transparent; color: var(--accent); border: 1px dashed var(--accent); border-radius: 6px; cursor: pointer; font-weight: bold; transition: 0.2s; margin-top: 5px;">➕ ADD NEW ${formattedKey}</button>
                    </div>
                `;
            } else {
                // Simple Text Array (e.g., Aliases)
                html += `
                    <div class="editor-field" style="grid-column: 1 / -1;">
                        <label style="display: block; font-weight: bold; margin-bottom: 8px; color: var(--text-main);">${formattedKey}</label>
                        <textarea data-path="${currentPath}" data-type="array" style="width: 100%; padding: 12px; background: var(--bg-dark); color: var(--text-main); border: 1px solid var(--border); border-radius: 6px; min-height: 100px; resize: vertical; line-height: 1.4;">${value.join('\n')}</textarea>
                    </div>
                `;
            }
        } else if (value !== null && typeof value === 'object') {
            // Nested Objects (e.g., stats, appearance)
            html += `
                <div style="grid-column: 1 / -1; background: rgba(0,0,0,0.15); padding: 20px; border-radius: 8px; border-left: 3px solid var(--accent); margin-bottom: 10px;">
                    <h3 style="margin-top: 0; color: var(--accent); border-bottom: 1px solid var(--border); padding-bottom: 10px; margin-bottom: 20px;">${formattedKey}</h3>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">
                        ${Object.entries(value).map(([subKey, subVal]) => this.renderField(subKey, subVal, `${currentPath}.${subKey}`, level + 1)).join('')}
                    </div>
                </div>
            `;
        } else {
            // Detect field types to determine input size
            const isLongText = (typeof value === 'string' && value.length > 50);
            const textFields = ['text', 'desc', 'history', 'notes', 'context', 'developer_comments'];
            const isTextKey = textFields.some(t => key.toLowerCase().includes(t));

            if (isLongText || isTextKey) {
                // Large Textareas
                html += `
                    <div class="editor-field" style="grid-column: 1 / -1;">
                        <label style="display: block; font-weight: bold; margin-bottom: 8px; color: var(--text-main);">${formattedKey} <span style="opacity: 0.6; font-size:0.85em; font-weight:normal;">(Supports Markdown)</span></label>
                        <textarea data-path="${currentPath}" data-type="string" style="width: 100%; padding: 15px; background: var(--bg-dark); color: var(--text-main); border: 1px solid var(--border); border-radius: 6px; min-height: ${key === 'context' ? '100px' : '200px'}; resize: vertical; line-height: 1.5;">${value || ''}</textarea>
                    </div>
                `;
            } else if (typeof value === 'boolean') {
                // Checkboxes
                html += `
                    <div class="editor-field" style="display: flex; align-items: center; gap: 10px; padding: 10px 0;">
                        <input type="checkbox" data-path="${currentPath}" data-type="boolean" ${value ? 'checked' : ''} style="width: 20px; height: 20px; cursor: pointer;">
                        <label style="font-weight: bold; color: var(--text-main); cursor: pointer; margin: 0;">${formattedKey}</label>
                    </div>
                `;
            } else {
                // Standard single-line inputs
                const inputType = typeof value === 'number' ? 'number' : 'text';
                html += `
                    <div class="editor-field">
                        <label style="display: block; font-weight: bold; margin-bottom: 8px; color: var(--text-main);">${formattedKey}</label>
                        <div style="display: flex; gap: 10px;">
                            <input type="${inputType}" data-path="${currentPath}" data-type="${inputType}" value="${value || ''}" style="flex-grow: 1; padding: 10px; background: var(--bg-dark); color: var(--text-main); border: 1px solid var(--border); border-radius: 6px;">
                            ${isImageField && inputType === 'text' ? `<button type="button" class="btn-pick-file" data-target="${currentPath}" title="Select Local File">📁</button>` : ''}
                            ${isRelation && inputType === 'text' ? `<button type="button" class="btn-pick-entity" data-target="${currentPath}" data-key="${key}" title="Link Wiki Entity" style="background: var(--bg-panel); color: var(--accent); border: 1px solid var(--border); padding: 0 15px; border-radius: 6px; cursor: pointer; font-size: 1.2rem; transition: 0.2s;">🔗</button>` : ''}
                        </div>
                    </div>
                `;
            }
        }
        return html;
    },

    updateDataFromDOM(dataObj) {
        const inputs = document.querySelectorAll('#form-container input:not([type="file"]):not([type="color"]):not([type="range"]), #form-container textarea');
        inputs.forEach(input => {
            const path = input.getAttribute('data-path');
            if (!path) return;
            
            let value = input.value;
            const dataType = input.getAttribute('data-type');

            if (dataType === 'array') {
                let lines = value.split('\n').filter(line => line.trim() !== ''); 
                if (path === 'aliases' || path.endsWith('.aliases')) {
                    let splitAliases = [];
                    lines.forEach(line => {
                        line.split(',').forEach(part => {
                            if (part.trim() !== '') splitAliases.push(part.trim());
                        });
                    });
                    value = splitAliases;
                } else {
                    value = lines;
                }
            } else if (dataType === 'number') {
                value = Number(value);
            } else if (dataType === 'boolean') {
                value = input.checked;
            }

            this.setValueByPath(dataObj, path, value);
        });
    },

    async saveToServer(entryId, finalData) {
        try {
            const response = await fetch('/api/save-entry', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: entryId, data: finalData })
            });
            if (response.ok) handleRoute(); 
            else alert("Error saving.");
        } catch (error) {
            console.error("Error saving:", error);
        }
    },

    setValueByPath(obj, path, value) {
        if (!path) return;
        const keys = path.split('.');
        const lastKey = keys.pop();
        const deepObj = keys.reduce((o, key) => o[key] = o[key] || {}, obj);
        deepObj[lastKey] = value;
    },

    getValueByPath(obj, path) {
        if (!path) return undefined;
        return path.split('.').reduce((o, key) => (o && o[key] !== 'undefined' ? o[key] : undefined), obj);
    },

    deepMerge(target, source) {
        for (const key in source) {
            if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
                if (!target[key]) target[key] = {};
                this.deepMerge(target[key], source[key]);
            } else {
                target[key] = source[key];
            }
        }
        return target;
    }
};