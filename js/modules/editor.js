/**
 * CHARACTER EDITOR MODULE
 * Se encarga de cargar el template.json, fusionar datos y generar un formulario.
 */
const CharacterEditor = {
    
    async open(entry, container) {
        try {
            // 1. Cargar el molde maestro
            const response = await fetch('/resources/chartemplate.json');
            const template = await response.json();

            // 2. Fusionar los datos actuales del personaje en el molde
            // Esto asegura que si hay campos nuevos en el molde, se añaden vacíos
            const mergedData = this.deepMerge(JSON.parse(JSON.stringify(template)), entry.data);

            // 3. Dibujar el formulario
            this.renderForm(entry, mergedData, container);

        } catch (error) {
            console.error("Error abriendo el editor:", error);
            alert("No se pudo cargar el molde resources/chartemplate.json");
        }
    },

    renderForm(entry, data, container) {
        // Generamos los inputs HTML de forma recursiva
        const inputsHTML = this.generateInputsHTML(data);

        container.innerHTML = `
            <div class="editor-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h1>Editando: ${entry.id}</h1>
                <div>
                    <button id="btn-cancel-edit" style="background: #555; color: white; padding: 10px; border:none; cursor:pointer;">❌ Cancel</button>
                    <button id="btn-save-edit" style="background: var(--accent, #4caf50); color: white; padding: 10px; border:none; cursor:pointer; margin-left: 10px;">💾 Save Changes</button>
                </div>
            </div>
            
            <div id="form-container" style="background: rgba(0,0,0,0.2); padding: 20px; border-radius: 8px;">
                ${inputsHTML}
            </div>
        `;

        // Evento Cancelar (Simplemente recarga la ruta actual en el enrutador)
        document.getElementById('btn-cancel-edit').addEventListener('click', () => {
            handleRoute(); 
        });

        // Evento Guardar
        document.getElementById('btn-save-edit').addEventListener('click', async () => {
            await this.saveData(entry.id, data);
        });
    },

    // Generador automático de Inputs HTML
    generateInputsHTML(data, path = '') {
        let html = '';
        for (const [key, value] of Object.entries(data)) {
            // path actual nos sirve para saber dónde estamos (ej: "stats.strength")
            const currentPath = path ? `${path}.${key}` : key;
            const formattedKey = key.replace(/_/g, ' ').toUpperCase();

            if (typeof value === 'object' && !Array.isArray(value) && value !== null) {
                // Es un sub-objeto (ej: profile, stats)
                html += `<h3 style="margin-top: 20px; border-bottom: 1px solid #444; padding-bottom: 5px;">${formattedKey}</h3>`;
                html += `<div style="margin-left: 15px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">`;
                html += this.generateInputsHTML(value, currentPath); // Recursividad
                html += `</div>`;
            } else if (Array.isArray(value)) {
                // Es un array (ej: extra_trivia). Lo mostramos como un textarea con saltos de línea
                html += `
                    <div style="margin-bottom: 15px; grid-column: span 2;">
                        <label style="display: block; font-weight: bold; margin-bottom: 5px;">${formattedKey} (Separado por saltos de línea)</label>
                        <textarea data-path="${currentPath}" style="width: 100%; padding: 8px; background: #222; color: white; border: 1px solid #555; min-height: 100px;">${value.join('\n')}</textarea>
                    </div>
                `;
            } else {
                // Es un string o número
                const inputType = typeof value === 'number' ? 'number' : 'text';
                html += `
                    <div style="margin-bottom: 10px;">
                        <label style="display: block; font-size: 0.9em; margin-bottom: 3px;">${formattedKey}</label>
                        <input type="${inputType}" data-path="${currentPath}" value="${value || ''}" style="width: 100%; padding: 8px; background: #222; color: white; border: 1px solid #555;">
                    </div>
                `;
            }
        }
        return html;
    },

    // Guardar los datos de vuelta al servidor
    async saveData(entryId, originalData) {
        // 1. Recorrer todos los inputs y textareas para actualizar el objeto originalData
        const inputs = document.querySelectorAll('#form-container input, #form-container textarea');
        
        inputs.forEach(input => {
            const path = input.getAttribute('data-path');
            let value = input.value;

            // Si era un textarea (arrays), lo volvemos a convertir en array
            if (input.tagName.toLowerCase() === 'textarea') {
                value = value.split('\n').filter(line => line.trim() !== ''); // Evitar líneas vacías
            } else if (input.type === 'number') {
                value = Number(value);
            }

            // Actualizamos el valor en el objeto originalData usando el path ("profile.age")
            this.setValueByPath(originalData, path, value);
        });

        // 2. Enviar el JSON actualizado al servidor Node.js
        try {
            const response = await fetch('/api/save-entry', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: entryId, data: originalData })
            });

            if (response.ok) {
                alert("¡Personaje guardado con éxito!");
                // Recargamos la página para volver a traer el JSON actualizado del servidor
                window.location.reload(); 
            } else {
                alert("Error al guardar en el servidor.");
            }
        } catch (error) {
            console.error("Error guardando:", error);
        }
    },

    // --- FUNCIONES AUXILIARES ---
    
    // Función para actualizar un valor dentro de un objeto anidado ("profile.age" = 25)
    setValueByPath(obj, path, value) {
        const keys = path.split('.');
        const lastKey = keys.pop();
        const deepObj = keys.reduce((o, key) => o[key] = o[key] || {}, obj);
        deepObj[lastKey] = value;
    },

    // Fusión profunda de objetos para que no se borren propiedades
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