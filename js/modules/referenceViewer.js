/**
 * REFERENCE VIEWER MODULE
 * Handles the rendering and interactive logic for multiple reference sheets.
 */
const ReferenceViewer = {
    
    renderHTML(referencesArray) {
        // Si no existe el array o está vacío, no pintamos nada
        if (!referencesArray || referencesArray.length === 0) return '';
        
        // ESTILOS ENCAPSULADOS (CSS-in-JS)
        const styleHTML = `
            <style>
                .reference-section { margin-top: 2rem; background: var(--bg-panel); padding: 1rem; border-radius: 8px; border: 1px solid var(--border); }
                .char-reference { width: 100%; max-height: 1000px; overflow-y: auto; object-fit: contain; border-radius: 4px; }
                .reference-viewer-container { display: flex; flex-direction: column; gap: 1rem; }
                .reference-thumbnails { display: flex; gap: 12px; overflow-x: auto; padding: 4px 0 8px; }
                .ref-thumbnail { height: 80px; width: auto; object-fit: cover; border-radius: 4px; cursor: pointer; border: 2px solid transparent; opacity: 0.5; transition: all 0.2s ease-in-out; }
                .ref-thumbnail:hover { opacity: 1; transform: translateY(-2px); }
                .ref-thumbnail.active { opacity: 1; border-color: var(--accent); box-shadow: 0 0 10px var(--accent); }
            </style>
        `;

        // Si solo hay una referencia, dibujamos la versión simple
        if (referencesArray.length === 1) {
            return styleHTML + `
                <div class="reference-section">
                    <h3>Reference Sheet</h3>
                    <img src="${referencesArray[0]}" class="char-reference" alt="Reference">
                </div>
            `;
        }

        // Si hay varias, construimos la galería interactiva
        let thumbnailsHTML = referencesArray.map((imgUrl, index) => `
            <img src="${imgUrl}" 
                 class="ref-thumbnail ${index === 0 ? 'active' : ''}" 
                 onclick="ReferenceViewer.changeImage(this, '${imgUrl}')"
                 alt="Ref ${index + 1}"
                 title="Ver referencia">
        `).join('');

        return styleHTML + `
            <div class="reference-section">
                <h3>Reference Sheet</h3>
                <div class="reference-viewer-container">
                    <img src="${referencesArray[0]}" id="main-reference-img" class="char-reference" alt="Main Reference">
                    <div class="reference-thumbnails">
                        ${thumbnailsHTML}
                    </div>
                </div>
            </div>
        `;
    },

    // Función que se ejecuta al hacer clic en una miniatura
    changeImage(thumbnailElement, newSrc) {
        // 1. Cambiar la imagen principal
        document.getElementById('main-reference-img').src = newSrc;
        
        // 2. Quitar el color de resalte de todas las miniaturas
        const thumbnails = document.querySelectorAll('.ref-thumbnail');
        thumbnails.forEach(th => th.classList.remove('active'));
        
        // 3. Poner el color de resalte a la miniatura que acabamos de clicar
        thumbnailElement.classList.add('active');
    }
};