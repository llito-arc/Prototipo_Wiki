/**
 * SHARED EDITOR TOOLS
 * Provides generic rendering, DOM-to-JSON serialization, and shared plugins.
 */
const SharedEditor = {
    getSharedCSS() {
        return `
            <style>
                .btn-pick-file { background: var(--bg-panel); color: var(--text-main); border: 1px solid var(--border); padding: 0 15px; border-radius: 6px; cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center; }
                .btn-pick-file:hover { background: var(--accent); border-color: var(--accent); color: var(--bg-dark); }
                .editor-field { margin-bottom: 15px; }
                .editor-field input, .editor-field textarea { box-sizing: border-box; font-family: system-ui, sans-serif; }
                .editor-field input:focus, .editor-field textarea:focus { border-color: var(--accent) !important; outline: none; box-shadow: 0 0 5px var(--accent); }
                .editor-section-group { margin-bottom: 40px; background: var(--bg-panel); padding: 25px; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 10px 20px rgba(0,0,0,0.2); }
                .editor-section-title { color: var(--accent); margin-top: 0; border-bottom: 2px solid var(--border); padding-bottom: 10px; margin-bottom: 25px; display: flex; align-items: center; gap: 10px; font-size: 1.4rem; }
                .palette-alpha-picker { -webkit-appearance: none; background: transparent; }
                .palette-alpha-picker::-webkit-slider-runnable-track { width: 100%; height: 6px; background: var(--border); border-radius: 3px; }
                .palette-alpha-picker::-webkit-slider-thumb { -webkit-appearance: none; height: 14px; width: 14px; border-radius: 50%; background: var(--accent); margin-top: -4px; cursor: pointer; }
            </style>
        `;
    },

    wrapGroup(title, icon, contentHtml) {
        return `
            <div class="editor-section-group">
                <h2 class="editor-section-title"><span>${icon}</span> ${title}</h2>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 15px;">
                    ${contentHtml}
                </div>
            </div>
        `;
    },

    renderGenericField(key, value, path, level, coreRef) {
        let html = '';
        const formattedKey = key.replace(/_/g, ' ').toUpperCase();
        const isImageField = key.toLowerCase().includes('image') || key.toLowerCase().includes('portrait') || key.toLowerCase().includes('banner');
        const isRelation = key.toLowerCase().endsWith('_id') || key.toLowerCase() === 'reference';

        if (level === 0 && (key === 'type' || key === 'id')) {
            return `<input type="hidden" data-path="${path}" data-type="string" value="${value}">`;
        }

        if (Array.isArray(value)) {
            if (value.length > 0 && typeof value[0] === 'object' || key === 'sections') {
                html += `<div style="grid-column: 1 / -1; border-left: 3px solid var(--accent); padding-left: 20px; background: rgba(0,0,0,0.15); padding: 20px; border-radius: 8px;">
                         <h3 style="color: var(--accent); margin-top: 0; margin-bottom: 20px;">${formattedKey}</h3>`;
                value.forEach((item, index) => {
                    html += `<div style="background: var(--bg-dark); padding: 20px; margin-bottom: 15px; border-radius: 8px; border: 1px solid var(--border);">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; border-bottom: 1px solid var(--border); padding-bottom: 10px;">
                                    <h4 style="margin: 0; color: var(--text-main); opacity: 0.7;"># Item ${index + 1}</h4>
                                    <button class="btn-remove-array-item" data-path="${path}" data-index="${index}" style="background: rgba(255,0,0,0.1); border: 1px solid #ff4444; color: #ff4444; padding: 5px 10px; border-radius: 4px; cursor: pointer;">🗑️ Delete</button>
                                </div>
                                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 15px;">
                                    ${Object.entries(item).map(([sK, sV]) => coreRef.renderField(sK, sV, `${path}.${index}.${sK}`, level + 1)).join('')}
                                </div>
                            </div>`;
                });
                html += `<button class="btn-add-array-item" data-path="${path}" style="width: 100%; padding: 12px; background: transparent; color: var(--accent); border: 1px dashed var(--accent); border-radius: 6px; cursor: pointer; font-weight: bold; margin-top: 5px;">➕ ADD NEW ${formattedKey}</button></div>`;
            } else {
                html += `<div class="editor-field" style="grid-column: 1 / -1;">
                            <label style="display: block; font-weight: bold; margin-bottom: 8px; color: var(--text-main);">${formattedKey}</label>
                            <textarea data-path="${path}" data-type="array" style="width: 100%; padding: 12px; background: var(--bg-dark); color: var(--text-main); border: 1px solid var(--border); border-radius: 6px; min-height: 100px; resize: vertical; line-height: 1.4;">${value.join('\n')}</textarea>
                        </div>`;
            }
        } else if (value !== null && typeof value === 'object') {
            html += `<div style="grid-column: 1 / -1; background: rgba(0,0,0,0.15); padding: 20px; border-radius: 8px; border-left: 3px solid var(--accent); margin-bottom: 10px;">
                        <h3 style="margin-top: 0; color: var(--accent); border-bottom: 1px solid var(--border); padding-bottom: 10px; margin-bottom: 20px;">${formattedKey}</h3>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">
                            ${Object.entries(value).map(([sK, sV]) => coreRef.renderField(sK, sV, `${path}.${sK}`, level + 1)).join('')}
                        </div>
                    </div>`;
        } else {
            const isLongText = (typeof value === 'string' && value.length > 50) || ['text', 'desc', 'history', 'notes', 'context', 'developer_comments'].some(t => key.toLowerCase().includes(t));
            if (isLongText) {
                html += `<div class="editor-field" style="grid-column: 1 / -1;">
                            <label style="display: block; font-weight: bold; margin-bottom: 8px; color: var(--text-main);">${formattedKey}</label>
                            <textarea data-path="${path}" data-type="string" style="width: 100%; padding: 15px; background: var(--bg-dark); color: var(--text-main); border: 1px solid var(--border); border-radius: 6px; min-height: ${key === 'context' ? '100px' : '200px'}; resize: vertical; line-height: 1.5;">${value || ''}</textarea>
                        </div>`;
            } else if (typeof value === 'boolean') {
                html += `<div class="editor-field" style="display: flex; align-items: center; gap: 10px; padding: 10px 0;">
                            <input type="checkbox" data-path="${path}" data-type="boolean" ${value ? 'checked' : ''} style="width: 20px; height: 20px; cursor: pointer;">
                            <label style="font-weight: bold; color: var(--text-main); cursor: pointer; margin: 0;">${formattedKey}</label>
                        </div>`;
            } else {
                const inputType = typeof value === 'number' ? 'number' : 'text';
                html += `<div class="editor-field">
                            <label style="display: block; font-weight: bold; margin-bottom: 8px; color: var(--text-main);">${formattedKey}</label>
                            <div style="display: flex; gap: 10px;">
                                <input type="${inputType}" data-path="${path}" data-type="${inputType}" value="${value || ''}" style="flex-grow: 1; padding: 10px; background: var(--bg-dark); color: var(--text-main); border: 1px solid var(--border); border-radius: 6px;">
                                ${isImageField && inputType === 'text' ? `<button type="button" class="btn-pick-file" data-target="${path}" title="Select Local File">📁</button>` : ''}
                                ${isRelation && inputType === 'text' ? `<button type="button" class="btn-pick-entity" data-target="${path}" data-key="${key}" title="Link Wiki Entity" style="background: var(--bg-panel); color: var(--accent); border: 1px solid var(--border); padding: 0 15px; border-radius: 6px; cursor: pointer;">🔗</button>` : ''}
                            </div>
                        </div>`;
            }
        }
        return html;
    },

    updateDataFromDOM(dataObj) {
        const inputs = document.querySelectorAll('#form-container input:not([type="file"]):not([type="color"]):not([type="range"]), #form-container textarea, #form-container select');
        inputs.forEach(input => {
            const path = input.getAttribute('data-path');
            if (!path) return;
            let value = input.value;
            const dataType = input.getAttribute('data-type');

            if (dataType === 'array') {
                let lines = value.split('\n').filter(line => line.trim() !== ''); 
                if (path === 'aliases' || path.endsWith('.aliases')) {
                    let splitAliases = [];
                    lines.forEach(line => line.split(',').forEach(part => { if (part.trim() !== '') splitAliases.push(part.trim()); }));
                    value = splitAliases;
                } else value = lines;
            } else if (dataType === 'number') value = Number(value);
            else if (dataType === 'boolean') value = input.checked;

            this.setValueByPath(dataObj, path, value);
        });
    },

    bindEvents(entry, data, container, coreRef) {
        // Shared Event: Pick and Upload Local File
        const filePicker = document.getElementById('hidden-file-picker');
        let currentTargetInput = null;
        let currentTargetBtn = null;

        container.querySelectorAll('.btn-pick-file').forEach(btn => {
            btn.onclick = (e) => {
                currentTargetBtn = e.currentTarget;
                currentTargetInput = container.querySelector(`[data-path="${currentTargetBtn.getAttribute('data-target')}"]`);
                filePicker.click(); 
            };
        });

        filePicker.onchange = (e) => {
            if (e.target.files.length > 0 && currentTargetInput && currentTargetBtn) {
                const file = e.target.files[0];
                const fileName = file.name; 
                
                // Set Visual Loading State
                const originalBtnText = currentTargetBtn.innerHTML;
                currentTargetBtn.innerHTML = '⏳';
                currentTargetBtn.style.pointerEvents = 'none';

                const reader = new FileReader();
                reader.onload = async (event) => {
                    const base64Data = event.target.result;
                    
                    try {
                        const response = await fetch('/api/upload-image', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id: entry.id, filename: fileName, base64Data: base64Data })
                        });
                        
                        if (response.ok) {
                            const data = await response.json();
                            // Append or replace the filename in the text box
                            if (currentTargetInput.getAttribute('data-type') === 'array') {
                                const currentVal = currentTargetInput.value.trim();
                                currentTargetInput.value = currentVal ? currentVal + '\n' + data.filename : data.filename;
                            } else {
                                currentTargetInput.value = data.filename;
                            }
                            // Trigger input event to update DOM/live preview if needed
                            currentTargetInput.dispatchEvent(new Event('input', { bubbles: true }));
                        } else {
                            alert("Upload failed. Make sure the file is under 50MB and server limits are raised.");
                        }
                    } catch (err) {
                        console.error(err);
                        alert("Connection error during upload.");
                    } finally {
                        // Restore the button state
                        currentTargetBtn.innerHTML = originalBtnText;
                        currentTargetBtn.style.pointerEvents = 'auto';
                    }
                };
                reader.readAsDataURL(file);
            }
            filePicker.value = ''; 
        };

        container.querySelectorAll('.btn-pick-entity').forEach(btn => {
            btn.onclick = async (e) => {
                const targetPath = btn.getAttribute('data-target');
                const targetKey = btn.getAttribute('data-key').toLowerCase();
                const inputElement = container.querySelector(`[data-path="${targetPath}"]`);
                if (!inputElement) return;

                let queryType = (targetKey.includes('character') || targetKey.includes('target_id')) ? 'character' : (targetKey.includes('location') ? 'location' : null);
                const pathStr = entry.folderPath || entry.id;
                const worldPath = pathStr.split('/').slice(0, 2).join('/');
                const selectedId = await EntityPicker.open({ type: queryType, worldPath: worldPath });

                if (selectedId) {
                    inputElement.value = selectedId;
                    inputElement.style.background = 'rgba(76, 175, 80, 0.3)';
                    setTimeout(() => inputElement.style.background = 'var(--bg-dark)', 500);
                }
            };
        });

        container.querySelectorAll('.btn-add-array-item').forEach(btn => {
            btn.onclick = (e) => {
                const path = e.target.getAttribute('data-path');
                this.updateDataFromDOM(data); 
                const targetArray = this.getValueByPath(data, path);
                let newItem = {};

                const tplArray = this.getValueByPath(coreRef.currentTemplate || {}, path) || targetArray;
                if (tplArray && tplArray.length > 0) {
                    newItem = JSON.parse(JSON.stringify(tplArray[0]));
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
                    coreRef.renderForm(entry, data, container);
                }
            };
        });

        container.querySelectorAll('.btn-remove-array-item').forEach(btn => {
            btn.onclick = (e) => {
                if(!confirm("Delete this section?")) return;
                const path = e.currentTarget.getAttribute('data-path');
                const index = parseInt(e.currentTarget.getAttribute('data-index'));
                
                this.updateDataFromDOM(data); 
                const targetArray = this.getValueByPath(data, path);
                if (targetArray && targetArray.length > index) {
                    targetArray.splice(index, 1); 
                    coreRef.renderForm(entry, data, container); 
                }
            };
        });

        const colorPickers = container.querySelectorAll('.palette-color-picker');
        const alphaPickers = container.querySelectorAll('.palette-alpha-picker');
        if (colorPickers.length > 0 && alphaPickers.length > 0) {
            const updatePalette = (e) => {
                const index = e.target.getAttribute('data-index');
                if (index !== null) {
                    const cPicker = container.querySelector(`.palette-color-picker[data-index="${index}"]`);
                    const aPicker = container.querySelector(`.palette-alpha-picker[data-index="${index}"]`);
                    const previewBox = container.querySelector(`.palette-preview[data-index="${index}"]`);
                    const alphaLabel = container.querySelector(`.alpha-display[data-index="${index}"]`);
                    if (cPicker && aPicker && previewBox) {
                        const alphaVal = parseInt(aPicker.value);
                        previewBox.style.backgroundColor = cPicker.value + alphaVal.toString(16).padStart(2, '0');
                        if (alphaLabel) alphaLabel.textContent = Math.round((alphaVal / 255) * 100) + '%';
                    }
                }
                const newPalette = [];
                for (let i = 0; i < 6; i++) {
                    const c = container.querySelector(`.palette-color-picker[data-index="${i}"]`);
                    const a = container.querySelector(`.palette-alpha-picker[data-index="${i}"]`);
                    newPalette.push((c && a) ? c.value + (parseInt(a.value) === 255 ? '' : parseInt(a.value).toString(16).padStart(2, '0')) : '#000000');
                }
                container.querySelector('#hidden-palette-data').value = newPalette.join('\n');
                if (typeof ThemeManager !== 'undefined') ThemeManager.applySimplePalette(newPalette);
            };
            colorPickers.forEach(p => p.addEventListener('input', updatePalette));
            alphaPickers.forEach(p => p.addEventListener('input', updatePalette));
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
        return path ? path.split('.').reduce((o, key) => (o && o[key] !== 'undefined' ? o[key] : undefined), obj) : undefined;
    },

    deepMerge(target, source) {
        for (const key in source) {
            if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
                if (!target[key]) target[key] = {};
                this.deepMerge(target[key], source[key]);
            } else target[key] = source[key];
        }
        return target;
    }
};

// ============================================================================
// SHARED PLUGINS REGISTRATION
// ============================================================================

CoreEditor.registerHandler('palette', (key, value, path, level) => {
    const formattedKey = key.replace(/_/g, ' ').toUpperCase();
    const defaultPalette = ['#111111', '#1e1e1e', '#569cd6', '#d4d4d4', '#333333', '#ffffff'];
    const currentPalette = [...((Array.isArray(value) && value.length > 0) ? value : defaultPalette)];
    while (currentPalette.length < 6) currentPalette.push(defaultPalette[currentPalette.length] || '#000000');

    let colorInputsHtml = currentPalette.map((hex, index) => {
        let safeHex = '#000000', alphaDecimal = 255;
        if (typeof hex === 'string' && hex.startsWith('#')) {
            safeHex = hex.slice(0, 7); 
            if (hex.length === 9) alphaDecimal = parseInt(hex.slice(7, 9), 16);
        }
        return `
            <div style="display: flex; flex-direction: column; gap: 8px; background: rgba(0,0,0,0.25); padding: 12px; border-radius: 8px; border: 1px solid var(--border); width: 150px;">
                <label style="font-size: 0.85rem; color: var(--text-main); font-weight: bold; margin: 0; text-align: center;">${['Base Bg', 'Panel Bg', 'Accent', 'Text Main', 'Border', 'Highlight'][index]}</label>
                <div style="display: flex; align-items: center; gap: 12px;">
                    <div style="width: 36px; height: 36px; border-radius: 6px; background: repeating-conic-gradient(rgba(255,255,255,0.1) 0% 25%, transparent 0% 50%) 50% / 10px 10px; position: relative; overflow: hidden; border: 1px solid var(--border); flex-shrink: 0;">
                        <div class="palette-preview" data-index="${index}" style="position: absolute; inset: 0; background-color: ${safeHex + (alphaDecimal<255 ? alphaDecimal.toString(16).padStart(2,'0'):'ff')}; pointer-events: none;"></div>
                        <input type="color" class="palette-color-picker" data-index="${index}" value="${safeHex}" style="position: absolute; inset: -10px; width: 60px; height: 60px; opacity: 0; cursor: pointer;">
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 5px; width: 100%;">
                        <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: var(--text-main); font-weight: bold;">
                            <span>Alpha</span><span class="alpha-display" data-index="${index}">${Math.round((alphaDecimal/255)*100)}%</span>
                        </div>
                        <input type="range" class="palette-alpha-picker" data-index="${index}" min="0" max="255" value="${alphaDecimal}" style="width: 100%; height: 4px; cursor: pointer; -webkit-appearance: none; background: rgba(255,255,255,0.2);">
                    </div>
                </div>
            </div>`;
    }).join('');

    return `
        <div class="editor-field" style="grid-column: 1 / -1; background: rgba(0,0,0,0.15); padding: 20px; border-radius: 8px; border-left: 3px solid var(--accent); margin-bottom: 15px;">
            <label style="display: block; font-weight: bold; margin-bottom: 15px; color: var(--accent); font-size: 1.1rem;">🎨 ${formattedKey}</label>
            <div style="display: flex; flex-wrap: wrap; gap: 15px;">${colorInputsHtml}</div>
            <textarea data-path="${path}" data-type="array" id="hidden-palette-data" style="display:none;">${currentPalette.join('\n')}</textarea>
        </div>`;
});