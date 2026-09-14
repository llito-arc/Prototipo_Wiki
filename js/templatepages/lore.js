/**
 * LORE TEMPLATE MODULE
 * Renderiza páginas narrativas leyendo bloques y fondos personalizados.
 */
const LoreTemplate = {
    render(entry, container) {
        let contentHTML = `
            <button id="btn-edit-lore" style="position: absolute; top: 20px; right: 30px; z-index: 100; background: rgba(0,0,0,0.4); border: 1px solid #555; color: #aaa; padding: 6px 12px; border-radius: 6px; cursor: pointer; backdrop-filter: blur(4px); font-size: 0.85rem; transition: all 0.3s; font-family: sans-serif;">
                Edit
            </button>
        `;
        
        // ¡EL FIX!: Función rastreadora. Junta todas las imágenes que el servidor ha encontrado.
        const allImgs = [...(entry.images || []), ...(entry.references || [])];
        if (entry.portrait) allImgs.push(entry.portrait);
        if (entry.banner) allImgs.push(entry.banner);

        // Busca el archivo y devuelve la ruta absoluta segura
        const getImagePath = (filename) => {
            if (!filename || filename.trim() === '') return null;
            const found = allImgs.find(path => path.endsWith(filename));
            // Si el servidor la vio, usamos esa. Si no, probamos suerte en la raíz del personaje.
            return found ? `/${found}` : `/${entry.id}/${filename}`;
        };

        // Procesar las secciones
        if (entry.data.sections && Array.isArray(entry.data.sections)) {
            entry.data.sections.forEach(section => {
                // --- PARCHE DE COMPATIBILIDAD (Arrays antiguos vs Strings nuevos) ---
                let rawText = section.text || '';
                if (Array.isArray(rawText)) {
                    rawText = rawText.join('\n\n'); // Si es viejo, lo unimos con saltos de línea
                }
                
                // Ahora sí, se lo pasamos a marked con total seguridad
                const textHTML = rawText ? marked.parse(rawText) : '';
                
                // Imágenes de la sección usando el rastreador
                const validImages = (section.images || []).filter(img => img.trim() !== '');
                const imagesHTML = validImages.map(img => {
                    const realPath = getImagePath(img);
                    return realPath ? `<img src="${realPath}" class="lore-img" alt="Lore Image">` : '';
                }).join('');

                const titleHTML = section.title ? `<h2 class="lore-section-title">${section.title}</h2>` : '';

                // Fondo de la sección usando el rastreador
                let bgStyle = '';
                if (section.background) {
                    if (section.background.includes('.')) {
                        const realBgPath = getImagePath(section.background);
                        bgStyle = `background-image: linear-gradient(rgba(0, 0, 0, 0.75), rgba(0, 0, 0, 0.75)), url('${realBgPath}'); background-size: cover; background-position: center; background-attachment: fixed;`;
                    } else {
                        bgStyle = `background: ${section.background};`;
                    }
                }

                // Generar el bloque...
                if (section.layout === 'hero') {
                    contentHTML += `
                        <div class="lore-block hero-block" style="${bgStyle}">
                            <div class="hero-images">${imagesHTML}</div>
                            <h1 class="hero-title">${section.title}</h1>
                        </div>
                    `;
                } else {
                    contentHTML += `
                        <div class="lore-block split-block" style="${bgStyle}">
                            <div class="split-images-col">${imagesHTML}</div>
                            <div class="split-text-col">
                                ${titleHTML}
                                <div class="lore-text">${textHTML}</div>
                            </div>
                        </div>
                    `;
                }
            });
        }

        // 2. PROCESAR METADATA GLOBAL (Trivia y Notas)
        let extraHTML = '';
        if (entry.data.extra_trivia && entry.data.extra_trivia.length > 0) {
            const triviaItems = entry.data.extra_trivia.map(item => `<li>${item}</li>`).join('');
            extraHTML += `<div class="lore-extras"><h3>Curiosidades</h3><ul>${triviaItems}</ul></div>`;
        }
        if (entry.data.notes) {
            extraHTML += `<div class="lore-extras"><h3>Notas de Desarrollo</h3><p>${entry.data.notes}</p></div>`;
        }

        // 3. INYECTAR HTML Y CSS
        container.innerHTML = `
            <style>
                .lore-container { max-width: 1400px; margin: 0 auto; padding: 0; color: var(--text-main, #d4d4d4); }
                .lore-block { padding: 40px; margin-bottom: 20px; border-radius: 8px; border: 1px solid var(--border, #333); overflow: hidden; }
                
                /* HERO BLOCK */
                .hero-block { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 0; min-height: 300px; border: none; }
                .hero-images { width: 100%; height: 100%; position: absolute; z-index: 1; }
                .hero-images img { width: 100%; height: 100%; object-fit: cover; opacity: 0.6; }
                .hero-title { position: relative; z-index: 2; font-size: 4rem; color: #fff; text-shadow: 2px 4px 15px rgba(0,0,0,1); font-weight: 900; text-align: center; text-transform: uppercase; letter-spacing: 2px; }
                
                /* SPLIT BLOCK */
                .split-block { display: flex; gap: 40px; align-items: stretch; background-color: var(--bg-panel, #1e1e1e); }
                .split-images-col { flex: 1; display: flex; flex-direction: column; gap: 20px; min-width: 350px; }
                .split-text-col { flex: 2; display: flex; flex-direction: column; justify-content: center; }
                
                .lore-img { width: 100%; border-radius: 6px; box-shadow: 0 8px 20px rgba(0,0,0,0.6); object-fit: cover; }
                .lore-section-title { margin-top: 0; text-transform: uppercase; letter-spacing: 2px; color: var(--accent, #569cd6); font-weight: 800; font-size: 2rem; border-bottom: 2px solid var(--border); padding-bottom: 10px; text-shadow: 1px 1px 4px rgba(0,0,0,0.5); }
                .lore-text p { font-size: 1.15rem; line-height: 1.7; margin-bottom: 18px; text-shadow: 1px 1px 2px rgba(0,0,0,0.8); }
                
                /* EXTRAS */
                .lore-extras { padding: 30px 40px; margin-top: 40px; background: var(--bg-dark, #111); border-top: 3px solid var(--accent); }
                .lore-extras h3 { color: var(--accent); text-transform: uppercase; }
                .lore-extras ul { padding-left: 20px; line-height: 1.6; }
                .lore-extras li { margin-bottom: 10px; }
                
                @media (max-width: 900px) {
                    .split-block { flex-direction: column; }
                    .hero-title { font-size: 2.5rem; }
                }
            </style>
            
            <div class="lore-container theme-target">
                ${contentHTML}
                ${extraHTML}
            </div>
        `;
        // ========================================================
        // 2. ACTIVAR EL EVENTO DE EDICIÓN
        // ========================================================
        const editBtn = document.getElementById('btn-edit-lore');
        if (editBtn) {
            // Efecto Hover
            editBtn.addEventListener('mouseover', () => {
                editBtn.style.background = 'rgba(255,255,255,0.1)';
                editBtn.style.color = '#fff';
                editBtn.style.borderColor = 'var(--accent, #fff)';
            });
            editBtn.addEventListener('mouseout', () => {
                editBtn.style.background = 'rgba(0,0,0,0.4)';
                editBtn.style.color = '#aaa';
                editBtn.style.borderColor = '#555';
            });
            
            // Clic para abrir el Editor Universal
            editBtn.addEventListener('click', () => {
                CharacterEditor.open(entry, container);
            });
        }
    }
};