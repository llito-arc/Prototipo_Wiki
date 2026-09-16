/**
 * UNIVERSAL SMART EDITOR MODULE
 * Analiza JSON, genera formularios, añade secciones y permite seleccionar archivos locales.
 */
const CharacterEditor = {
    
    async open(entry, container) {
        try {
            let mergedData = entry.data;
            this.currentTemplate = null; 

            // ¡EL FIX!: Actualizamos la ruta a tu nueva carpeta blankchar
            const templatePath = (entry.data.type === 'lore' || entry.data.type === 'location') 
                ? '/resources/blanklog/data.json' 
                : '/resources/blankchar/data.json'; // <--- Aquí estaba el problema

            try {
                const response = await fetch(templatePath);
                if (response.ok) {
                    this.currentTemplate = await response.json();
                    
                    // La función mágica de aplastado (deepMerge) fusiona la plantilla con los datos
                    mergedData = this.deepMerge(JSON.parse(JSON.stringify(this.currentTemplate)), entry.data);
                } else {
                    console.warn(`[Editor] Error HTTP: No se pudo cargar ${templatePath}`);
                }
            } catch (e) {
                console.warn(`[Editor] No se encontró la plantilla ${templatePath}, editando datos en bruto.`);
            }

            this.renderForm(entry, mergedData, container);
        } catch (error) {
            console.error("Error abriendo el editor:", error);
            alert("Error al inicializar el editor.");
        }
    },

    renderForm(entry, data, container) {
        const inputsHTML = this.generateInputsHTML(data);

        container.innerHTML = `
            <style>
                .btn-pick-file { background: #333; color: white; border: 1px solid #555; padding: 0 15px; border-radius: 6px; cursor: pointer; font-size: 1.2rem; transition: 0.2s; display: flex; align-items: center; justify-content: center; }
                .btn-pick-file:hover { background: var(--accent, #4caf50); border-color: var(--accent, #4caf50); }
            </style>
            
            <!-- EL TRUCO: Input de archivo oculto -->
            <input type="file" id="hidden-file-picker" style="display: none;">

            <div class="editor-header" style="position: sticky; top: 0; background: var(--bg-dark, #0a0a0a); padding: 15px 20px; z-index: 100; border-bottom: 2px solid var(--accent); display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; box-shadow: 0 4px 15px rgba(0,0,0,0.5);">
                <h1 style="margin: 0; font-size: 1.5rem;">Modo Edición: <span style="color: var(--accent);">${entry.id}</span></h1>
                <div>
                    <button id="btn-cancel-edit" style="background: transparent; border: 1px solid #777; color: #ccc; padding: 10px 15px; border-radius: 4px; cursor:pointer; font-weight: bold; transition: 0.2s;">Cancel</button>
                    <button id="btn-save-edit" style="background: var(--accent, #4caf50); color: white; padding: 10px 15px; border: none; border-radius: 4px; cursor:pointer; margin-left: 10px; font-weight: bold; transition: 0.2s; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">Save Changes</button>
                </div>
            </div>
            
            <div id="form-container" style="padding: 0 20px 40px 20px; max-width: 1200px; margin: 0 auto;">
                ${inputsHTML}
            </div>
        `;

        document.getElementById('btn-cancel-edit').addEventListener('click', () => handleRoute());
        
        document.getElementById('btn-save-edit').addEventListener('click', async () => {
            this.updateDataFromDOM(data); 
            await this.saveToServer(entry.id, data);
        });

        // ==========================================
        // 1. EVENTOS DE SELECCIÓN DE ARCHIVOS (NUEVO)
        // ==========================================
        const filePicker = document.getElementById('hidden-file-picker');
        let currentTargetInput = null;

        const pickButtons = container.querySelectorAll('.btn-pick-file');
        pickButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Guardamos a qué input le tenemos que mandar el nombre del archivo
                currentTargetInput = container.querySelector(`[data-path="${e.currentTarget.getAttribute('data-target')}"]`);
                filePicker.click(); // Abrimos el selector del PC
            });
        });

        filePicker.addEventListener('change', (e) => {
            if (e.target.files.length > 0 && currentTargetInput) {
                const fileName = e.target.files[0].name; // Extraemos SOLO el nombre
                const dataType = currentTargetInput.getAttribute('data-type');
                
                if (dataType === 'array') {
                    // Si es el recuadro de múltiples imágenes, lo añadimos en una línea nueva
                    const currentVal = currentTargetInput.value.trim();
                    currentTargetInput.value = currentVal ? currentVal + '\n' + fileName : fileName;
                } else {
                    // Si es el recuadro del fondo, sustituimos el texto
                    currentTargetInput.value = fileName;
                }
            }
            filePicker.value = ''; // Reseteamos por si quieres elegir la misma foto luego
        });

        // ==========================================
        // 2. EVENTOS DINÁMICOS: Añadir y Eliminar
        // ==========================================
        const addButtons = container.querySelectorAll('.btn-add-array-item');
        addButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const path = e.target.getAttribute('data-path');
                this.updateDataFromDOM(data); 
                
                const targetArray = this.getValueByPath(data, path);
                let newItem = {};

                // 1. Buscamos cómo es un elemento "en blanco" usando nuestra plantilla maestra
                const templateArray = this.getValueByPath(this.currentTemplate || {}, path);
                
                if (templateArray && templateArray.length > 0) {
                    // Clonamos la estructura de la plantilla
                    newItem = JSON.parse(JSON.stringify(templateArray[0]));
                    // Limpiamos los textos y arrays, pero respetamos valores por defecto como 'layout'
                    for (const key in newItem) {
                        if (Array.isArray(newItem[key])) newItem[key] = [];
                        else if (key === 'text' || key === 'title' || key === 'background') newItem[key] = '';
                    }
                } 
                // 2. Fallback: Si no hay plantilla, copiamos el primer elemento que ya exista
                else if (targetArray && targetArray.length > 0) {
                    newItem = JSON.parse(JSON.stringify(targetArray[0]));
                    for (const key in newItem) {
                        if (Array.isArray(newItem[key])) newItem[key] = [];
                        else if (typeof newItem[key] === 'string') newItem[key] = '';
                        else if (typeof newItem[key] === 'number') newItem[key] = 0;
                        else if (typeof newItem[key] === 'boolean') newItem[key] = false;
                        else newItem[key] = null;
                    }
                }
                
                // 3. Añadimos el nuevo bloque y redibujamos
                if (targetArray) {
                    targetArray.push(newItem);
                    this.renderForm(entry, data, container);
                }
            });
        });

        const removeButtons = container.querySelectorAll('.btn-remove-array-item');
        removeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                if(!confirm("¿Seguro que quieres eliminar esta sección?")) return;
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
    },

    generateInputsHTML(data, path = '', level = 0) {
        let html = '';
        
        for (const [key, value] of Object.entries(data)) {
            const currentPath = path ? `${path}.${key}` : key;
            const formattedKey = key.replace(/_/g, ' ').toUpperCase();

            // Detectar si el campo es de imágenes para añadirle el botón de la carpeta
            const isImageField = key.toLowerCase().includes('image') || key.toLowerCase().includes('background') || key.toLowerCase().includes('portrait') || key.toLowerCase().includes('banner');

            if (level === 0 && ( key === 'type')) {
                html += `<input type="hidden" data-path="${currentPath}" data-type="string" value="${value}">`;
                continue;
            }

            if (Array.isArray(value)) {
                if (value.length > 0 && typeof value[0] === 'object' || key === 'sections') {
                    html += `
                        <div class="editor-array-group" style="margin-top: 30px; border-left: 4px solid var(--accent); padding-left: 20px;">
                            <h2 style="color: var(--accent); margin-bottom: 15px; border-bottom: 1px solid #333; padding-bottom: 5px;">${formattedKey}</h2>
                    `;
                    value.forEach((item, index) => {
                        html += `
                            <div class="editor-card" style="position: relative; background: rgba(255,255,255,0.03); padding: 20px; margin-bottom: 15px; border-radius: 8px; border: 1px solid #333;">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                                    <h4 style="margin: 0; color: #888;"># Sección ${index + 1}</h4>
                                    <button class="btn-remove-array-item" data-path="${currentPath}" data-index="${index}" style="background: transparent; border: 1px solid #ff4444; color: #ff4444; padding: 5px 10px; border-radius: 4px; cursor: pointer;">🗑️ Borrar</button>
                                </div>
                                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 15px;">
                                    ${this.generateInputsHTML(item, `${currentPath}.${index}`, level + 1)}
                                </div>
                            </div>
                        `;
                    });
                    
                    html += `
                            <button class="btn-add-array-item" data-path="${currentPath}" style="width: 100%; padding: 12px; margin-top: 10px; background: rgba(255,255,255,0.05); color: #ccc; border: 1px dashed #666; border-radius: 6px; cursor: pointer; font-weight: bold; transition: 0.2s;">➕ AÑADIR NUEVA SECCIÓN</button>
                        </div>
                    `;
                } else {
                    html += `
                        <div class="editor-field" style="margin-bottom: 20px; grid-column: 1 / -1;">
                            <label style="display: block; font-weight: bold; margin-bottom: 8px; color: #ddd;">${formattedKey}</label>
                            <div style="display: flex; gap: 10px;">
                                <textarea data-path="${currentPath}" data-type="array" style="flex-grow: 1; padding: 12px; background: #151515; color: #eee; border: 1px solid #444; border-radius: 6px; min-height: 100px; font-family: monospace; resize: vertical;">${value.join('\n')}</textarea>
                                ${isImageField ? `<button type="button" class="btn-pick-file" data-target="${currentPath}" title="Seleccionar archivo local">📁</button>` : ''}
                            </div>
                        </div>
                    `;
                }
            } else if (value !== null && typeof value === 'object') {
                html += `
                    <div class="editor-object-group" style="margin-top: 25px; background: rgba(0,0,0,0.2); padding: 20px; border-radius: 8px; border: 1px solid #222;">
                        <h3 style="margin-top: 0; color: var(--accent); border-bottom: 1px solid #444; padding-bottom: 10px; margin-bottom: 20px;">${formattedKey}</h3>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;">
                            ${this.generateInputsHTML(value, currentPath, level + 1)}
                        </div>
                    </div>
                `;
            } else {
                const isLongText = (typeof value === 'string' && value.length > 50);
                const isTextKey = key.toLowerCase().includes('text') || key.toLowerCase().includes('desc');

                if (isLongText || isTextKey) {
                    html += `
                        <div class="editor-field" style="margin-bottom: 20px; grid-column: 1 / -1;">
                            <label style="display: block; font-weight: bold; margin-bottom: 8px; color: #ddd;">${formattedKey} <span style="color:#777; font-size:0.85em; font-weight:normal;">(Soporta Markdown)</span></label>
                            <textarea data-path="${currentPath}" data-type="string" style="width: 100%; padding: 15px; background: #111; color: #fff; border: 1px solid #444; border-radius: 6px; min-height: 250px; font-family: monospace; font-size: 1.05rem; line-height: 1.6; resize: vertical;">${value || ''}</textarea>
                        </div>
                    `;
                } else if (typeof value === 'boolean') {
                    html += `
                        <div class="editor-field" style="margin-bottom: 20px; display: flex; align-items: center; gap: 10px;">
                            <input type="checkbox" data-path="${currentPath}" data-type="boolean" ${value ? 'checked' : ''} style="width: 22px; height: 22px; cursor: pointer;">
                            <label style="font-weight: bold; color: #ddd; cursor: pointer;">${formattedKey}</label>
                        </div>
                    `;
                } else {
                    const inputType = typeof value === 'number' ? 'number' : 'text';
                    html += `
                        <div class="editor-field" style="margin-bottom: 20px;">
                            <label style="display: block; font-weight: bold; margin-bottom: 8px; color: #bbb;">${formattedKey}</label>
                            <div style="display: flex; gap: 10px;">
                                <input type="${inputType}" data-path="${currentPath}" data-type="${inputType}" value="${value || ''}" style="flex-grow: 1; padding: 10px; background: #1a1a1a; color: #fff; border: 1px solid #444; border-radius: 6px;">
                                ${isImageField && inputType === 'text' ? `<button type="button" class="btn-pick-file" data-target="${currentPath}" title="Seleccionar archivo local">📁</button>` : ''}
                            </div>
                        </div>
                    `;
                }
            }
        }
        return html;
    },

    updateDataFromDOM(dataObj) {
        const inputs = document.querySelectorAll('#form-container input:not([type="file"]), #form-container textarea');
        inputs.forEach(input => {
            const path = input.getAttribute('data-path');
            if (!path) return;
            
            let value = input.value;
            const dataType = input.getAttribute('data-type');

            if (dataType === 'array') {
                value = value.split('\n').filter(line => line.trim() !== ''); 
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

            if (response.ok) {
                handleRoute(); 
            } else {
                alert("Error saving.");
            }
        } catch (error) {
            console.error("Error saving:", error);
            alert("Error saving.");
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