/**
 * LORE TEMPLATE MODULE
 * Renderiza páginas narrativas adaptando el texto alrededor de las imágenes.
 */
const LoreTemplate = {
    render(entry, container) {
        let contentHTML = `
            <button id="btn-edit-lore" style="position: absolute; top: 20px; right: 30px; z-index: 100; background: rgba(0,0,0,0.4); border: 1px solid #555; color: #aaa; padding: 6px 12px; border-radius: 6px; cursor: pointer; backdrop-filter: blur(4px); font-size: 0.85rem; transition: all 0.3s; font-family: sans-serif;">
                Edit
            </button>
        `;
        
        // Función rastreadora reparada para leer los nuevos objetos de imagen
        const allImgs = [...(entry.images || []), ...(entry.references || [])];
        if (entry.portrait) allImgs.push(entry.portrait);
        if (entry.banner) allImgs.push(entry.banner);

        const getImagePath = (filename) => {
            if (!filename || filename.trim() === '') return null;
            
            // THE FIX: We must extract the string path from the object before checking .endsWith()
            const found = allImgs.find(img => {
                const pathStr = typeof img === 'string' ? img : img.fullPath;
                return pathStr.endsWith(filename);
            });
            
            if (found) {
                const finalPath = typeof found === 'string' ? found : found.fullPath;
                return `/${finalPath}`;
            }
            return `/${entry.id}/${filename}`;
        };

        // Procesar las secciones
        if (entry.data.sections && Array.isArray(entry.data.sections)) {
            entry.data.sections.forEach(section => {
                // Parche de compatibilidad
                let rawText = section.text || '';
                if (Array.isArray(rawText)) {
                    rawText = rawText.join('\n\n'); 
                }
                
                // NUEVO: El Supervisor procesa el texto puro antes de pasarlo a Markdown
                if (typeof Supervisor !== 'undefined') {
                    rawText = Supervisor.parseText(rawText);
                }
                
                const textHTML = rawText ? marked.parse(rawText) : '';
                
                const validImages = (section.images || []).filter(img => img.trim() !== '');
                const titleHTML = section.title ? `<h2 class="lore-section-title">${section.title}</h2>` : '';

                // Fondo de la sección
                let bgStyle = '';
                if (section.background) {
                    if (section.background.includes('.')) {
                        const realBgPath = getImagePath(section.background);
                        bgStyle = `background-image: linear-gradient(rgba(0, 0, 0, 0.75), rgba(0, 0, 0, 0.75)), url('${realBgPath}'); background-size: cover; background-position: center; background-attachment: fixed;`;
                    } else {
                        bgStyle = `background: ${section.background};`;
                    }
                }

                // Generar el bloque
                if (section.layout === 'hero') {
                    // HERO: Mantenemos el bloque centrado para portadas
                    const imagesHTML = validImages.map(img => {
                        const realPath = getImagePath(img);
                        return realPath ? `<img src="${realPath}" alt="Hero Image">` : '';
                    }).join('');

                    contentHTML += `
                        <div class="lore-block hero-block" style="${bgStyle}">
                            <div class="hero-images">${imagesHTML}</div>
                            <h1 class="hero-title">${section.title}</h1>
                        </div>
                    `;
                } else {
                    // ADAPTIVE: Text wraps around images
                    const isLeft = section.layout === 'split-left';
                    const floatDir = isLeft ? 'left' : 'right';
                    const margin = isLeft ? '0 30px 15px 0' : '0 0 15px 30px';

                    let floatedImagesHTML = '';
                    if (validImages.length > 0) {
                        const imagesHTML = validImages.map(img => {
                            const realPath = getImagePath(img);
                            // Le damos margin-bottom por si hay más de una imagen apilada
                            return realPath ? `<img src="${realPath}" class="lore-img" alt="Lore Image" style="margin-bottom: 15px;">` : '';
                        }).join('');

                        floatedImagesHTML = `
                            <div class="floated-images" style="float: ${floatDir}; margin: ${margin}; max-width: 45%; min-width: 280px;">
                                ${imagesHTML}
                            </div>
                        `;
                    }

                    contentHTML += `
                        <div class="lore-block adaptive-block" style="${bgStyle}">
                            ${titleHTML}
                            <div class="lore-text-wrapper">
                                ${floatedImagesHTML}
                                <div class="lore-text-content">${textHTML}</div>
                            </div>
                        </div>
                    `;
                }
            });
        }

        // Extras and notes
        let extraHTML = '';
        if (entry.data.extra_trivia && entry.data.extra_trivia.length > 0) {
            const triviaItems = entry.data.extra_trivia.map(item => {
                // SUPERVISE TRIVIA ITEMS
                const supervisedItem = typeof Supervisor !== 'undefined' ? Supervisor.parseText(item) : item;
                return `<li>${supervisedItem}</li>`;
            }).join('');
            extraHTML += `<div class="lore-extras"><h3>Curiosidades</h3><ul>${triviaItems}</ul></div>`;
        }
        if (entry.data.notes) {
            // SUPERVISE DEV NOTES
            const supervisedNotes = typeof Supervisor !== 'undefined' ? Supervisor.parseText(entry.data.notes) : entry.data.notes;
            extraHTML += `<div class="lore-extras"><h3>Notas de Desarrollo</h3><p>${supervisedNotes}</p></div>`;
        }

        // 3. INJECT HTML AND CSS
        container.innerHTML = `
            <style>
                .lore-container { max-width: 1400px; margin: 0 auto; padding: 0; color: var(--text-main, #d4d4d4); }
                /* 'overflow: hidden' actúa como clearfix para evitar que el fondo oscuro se corte antes de tiempo */
                .lore-block { padding: 40px; margin-bottom: 20px; border-radius: 8px; border: 1px solid var(--border, #333); overflow: hidden; background-color: var(--bg-panel, #1e1e1e); }
                
                /* HERO BLOCK */
                .hero-block { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 0; min-height: 300px; border: none; }
                .hero-images { width: 100%; height: 100%; position: absolute; z-index: 1; }
                .hero-images img { width: 100%; height: 100%; object-fit: cover; opacity: 0.6; }
                .hero-title { position: relative; z-index: 2; font-size: 4rem; color: #fff; text-shadow: 2px 4px 15px rgba(0,0,0,1); font-weight: 900; text-align: center; text-transform: uppercase; letter-spacing: 2px; }
                
                /* ADAPTIVE BLOCK */
                .lore-img { width: 100%; border-radius: 6px; box-shadow: 0 8px 20px rgba(0,0,0,0.6); object-fit: cover; display: block; }
                .lore-section-title { margin-top: 0; text-transform: uppercase; letter-spacing: 2px; color: var(--accent, #569cd6); font-weight: 800; font-size: 2rem; border-bottom: 2px solid var(--border); padding-bottom: 10px; text-shadow: 1px 1px 4px rgba(0,0,0,0.5); clear: both; }
                
                /* TEXTOS */
                .lore-text-wrapper { display: block; }
                .lore-text-content p { font-size: 1.15rem; line-height: 1.7; margin-bottom: 18px; text-shadow: 1px 1px 2px rgba(0,0,0,0.8); }
                
                /* EXTRAS */
                .lore-extras { padding: 30px 40px; margin-top: 40px; background: var(--bg-dark, #111); border-top: 3px solid var(--accent); }
                .lore-extras h3 { color: var(--accent); text-transform: uppercase; }
                .lore-extras ul { padding-left: 20px; line-height: 1.6; }
                .lore-extras li { margin-bottom: 10px; }
                
                /* MÓVIL (Las imágenes dejan de flotar y se centran) */
                @media (max-width: 900px) {
                    .floated-images { float: none !important; margin: 0 auto 20px auto !important; max-width: 100% !important; }
                    .hero-title { font-size: 2.5rem; }
                }
            </style>
            
            <div class="lore-container theme-target">
                ${contentHTML}
                ${extraHTML}
            </div>
        `;
        
        // 2. ACTIVATE EDIT BUTTON 
        const editBtn = document.getElementById('btn-edit-lore');
        if (editBtn) {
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
            
            editBtn.addEventListener('click', () => {
                CharacterEditor.open(entry, container);
            });
        }
    }
};