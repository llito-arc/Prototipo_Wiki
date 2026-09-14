/**
 * CHARACTER TEMPLATE MODULE
 */
const CharacterTemplate = {
    
    render(entry, container) {
        // 1. Título principal = Nombre de la carpeta
        const folderName = entry.id.split('/').pop();
        const title = folderName.charAt(0).toUpperCase() + folderName.slice(1);
        
        // 2. Preparar Imágenes
        const bannerHTML = entry.banner 
            ? `<div class="char-banner" style="background-image: url('${entry.banner}');"></div>` 
            : `<div class="char-banner-placeholder">Sin Banner</div>`;

        const portraitHTML = entry.portrait 
            ? `<img src="${entry.portrait}" class="char-portrait" alt="Portrait">` 
            : `<div class="char-portrait-placeholder">Sin Portrait</div>`;
            
        const referenceHTML = ReferenceViewer.renderHTML(entry.references);
        const dataRows = DataGrid.renderHTML(entry.data);

        // 3. Estructura HTML (Layout tipo Wiki)
        container.innerHTML = `
            <!-- ESTILOS ESTRUCTURALES (Mapeo de tu esquema) -->
            <style>
                /* Cabecera (Banner + Portrait) */
                .char-header-layout {
                    position: relative;
                    margin-bottom: 70px; /* Espacio extra abajo porque el portrait sobresale */
                }
                .char-banner {
                    width: 100%;
                    height: 250px;
                    border-radius: 12px;
                    background-size: cover;
                    background-position: center;
                    background-color: #2a2a2a; /* Color si no hay foto */
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #555;
                }

                .char-banner-placeholder {
                    width: 100%;
                    height: 250px;
                    border-radius: 12px;
                    background-size: cover;
                    background-position: center;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: transparent;
                    background-color: transparent;
                }


                .char-portrait, .char-portrait-placeholder {
                    position: absolute;
                    bottom: -60px; /* Hace que baje más allá del borde del banner */
                    left: 50%;
                    transform: translateX(-50%);
                    width: 140px;
                    height: 140px;
                    border-radius: 50%;
                    /* Borde ancho para que no se mezcle con el fondo oscuro de tu web */
                    border: 8px solid var(--bg-dark);
                    object-fit: cover;
                    background-color: #00000000;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #555;
                    z-index: 2;
                }
                
                /* Fila del Título y Botón */
                .char-title-row {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    position: relative;
                    margin-bottom: 30px;
                }
                .char-title-row button {
                    position: absolute;
                    right: 0;
                }

                /* Cuadrícula Central (Layout de 2 Columnas) */
                .char-body-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 20px;
                    margin-bottom: 20px;
                }
                .char-left-col {
                    display: flex;
                    flex-direction: column;
                    gap: 20px;
                }

                /* Cajas Genéricas (Backgrounds de los módulos) */
                .char-module-box {
                    background: rgba(255, 255, 255, 0.03);
                    border: 1px solid var(--border, #444);
                    border-radius: 12px;
                    padding: 20px;
                }
                
                /* Responsive: Si la pantalla es pequeña (móvil/tablet), ponemos 1 sola columna */
                @media (max-width: 850px) {
                    .char-body-grid { grid-template-columns: 1fr; }
                    .char-title-row { flex-direction: column; gap: 15px; }
                    .char-title-row button { position: static; }
                }
            </style>

            <!-- BLOQUE 1: BANNER Y PORTRAIT -->
            <div class="char-header-layout">
                ${bannerHTML}
                ${portraitHTML}
            </div>

            <!-- BLOQUE 2: TÍTULO -->
            <button id="btn-edit-character" style="position: absolute; top: 20px; right: 30px; z-index: 100; background: rgba(0,0,0,0.4); border: 1px solid #555; color: #aaa; padding: 6px 12px; border-radius: 6px; cursor: pointer; backdrop-filter: blur(4px); font-size: 0.85rem; transition: all 0.3s; font-family: sans-serif;">
                Edit
            </button>
            
            <div class="char-title-row">
                <h1 style="margin: 0; font-size: 2.5em; letter-spacing: 2px;">${title}</h1>
            </div>

            <!-- BLOQUE 3: CUERPO (Reference, Stats y Data) -->
            <div class="char-body-grid">
                
                <!-- Columna Izquierda -->
                <div class="char-left-col">
                    <div class="char-module-box">
                        ${referenceHTML}
                    </div>
                    
                    <div class="char-module-box" id="radar-injection-point" style="display: flex; justify-content: center; align-items: center;">
                        <!-- El RadarChart se inyectará aquí -->
                    </div>
                </div>

                <!-- Columna Derecha -->
                <div class="char-module-box" style="padding-top: 10px;">
                    <!-- Subtítulo interno opcional para la caja de datos -->
                    <h3 style="color: var(--accent, #ccc); border-bottom: 1px solid #444; padding-bottom: 10px;">Data</h3>
                    <div class="data-grid">${dataRows}</div>
                </div>
            </div>
            
            <!-- BLOQUE 4: GALERÍA -->
            <div class="char-module-box">
                ${GalleryTemplate.renderHTML(entry.images, entry.id, entry.galleryMetadata)}
            </div>
        `;

        // 4. Inyección Condicional del Radar Chart
        if (entry.data.stats) {
            const radarContainer = document.getElementById('radar-injection-point');
            RadarChart.render(entry.data.stats, radarContainer);
        } else {
            // Si el personaje no tiene stats, ocultamos la caja azul para que no quede vacía
            document.getElementById('radar-injection-point').style.display = 'none';
        }

        // 5. Evento de Edición (Con efectos Hover)
        const editBtn = document.getElementById('btn-edit-character');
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