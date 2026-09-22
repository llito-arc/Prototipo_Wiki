/**
 * GALLERY TEMPLATE MODULE
 * Renders the thumbnail grid with heavy performance optimizations.
 */
const GalleryTemplate = {
    
    renderHTML(imagesArray, entryId, galleryMetadata = {}) {
        if (!imagesArray || imagesArray.length === 0) return '';
        
        if (typeof Lightbox !== 'undefined') {
            Lightbox.setContext(imagesArray, entryId, galleryMetadata);
        }

        // OPTIMIZATION: Wrapped in a container to utilize content-visibility
        let imagesHTML = imagesArray.map((imgUrl, index) => {
            const safeUrl = encodeURI(imgUrl);
            return `
                <div class="gallery-item-wrapper" onclick="Lightbox.openModal(${index})">
                    <img src="${safeUrl}" alt="Gallery Image" loading="lazy" decoding="async">
                </div>
            `;
        }).join('');

        return `
            <style>
                .gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem; }
                
                /* PERFORMANCE FIX: Wrappers prevent the browser from rendering heavy off-screen images */
                .gallery-item-wrapper {
                    width: 100%;
                    height: 200px;
                    border-radius: 8px;
                    border: 1px solid var(--border);
                    overflow: hidden;
                    cursor: pointer;
                    content-visibility: auto; 
                    contain-intrinsic-size: 200px;
                    contain: paint;
                }
                
                .gallery-item-wrapper img { 
                    width: 100%; 
                    height: 100%; 
                    object-fit: cover; 
                    transition: transform 0.2s; 
                }
                
                .gallery-item-wrapper:hover img { 
                    transform: scale(1.05); 
                }
                
                .gallery-header-row { 
                    display: flex; justify-content: space-between; align-items: center; 
                    border-bottom: 1px solid var(--border, #444); padding-bottom: 10px; margin-bottom: 15px; 
                }
                .gallery-header-row h3 { margin: 0; color: var(--accent, #ccc); }
                .btn-open-folder { 
                    background: rgba(255,255,255,0.05); border: 1px solid var(--border, #555); color: var(--text-main, #aaa); 
                    padding: 6px 12px; border-radius: 6px; cursor: pointer; font-size: 0.85rem; transition: all 0.2s; font-family: inherit;
                }
                .btn-open-folder:hover { background: rgba(255,255,255,0.1); color: var(--text-value, #fff); border-color: var(--accent, #fff); }
            </style>
            
            <div class="gallery-header-row">
                <h3>Art Gallery</h3>
                <button class="btn-open-folder" onclick="GalleryTemplate.openFolder('${entryId}')">📁 Open Local Folder</button>
            </div>
            
            <div class="gallery">${imagesHTML}</div>
        `;
    },

    async openFolder(entryId) {
        try {
            await fetch('/api/open-folder', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ targetPath: `${entryId}/images` })
            });
        } catch (error) {
            console.error("[Gallery] Error requesting folder open:", error);
        }
    }
};