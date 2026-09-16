/**
 * GALLERY TEMPLATE MODULE
 * Renders the thumbnail grid and binds the Lightbox interactions.
 */
const GalleryTemplate = {
    
    renderHTML(imagesArray, entryId, galleryMetadata = {}) {
        if (!imagesArray || imagesArray.length === 0) return '';
        
        // Pass context to the newly isolated Lightbox module
        if (typeof Lightbox !== 'undefined') {
            Lightbox.setContext(imagesArray, entryId, galleryMetadata);
        }

        // THE FIX: Added encodeURI() to safely handle spaces in filenames
        let imagesHTML = imagesArray.map((imgUrl, index) => {
            const safeUrl = encodeURI(imgUrl);
            return `<img src="${safeUrl}" alt="Gallery Image" style="cursor:pointer; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'" onclick="Lightbox.openModal(${index})">`;
        }).join('');

        return `
            <style>
                .gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem; }
                .gallery img { width: 100%; height: 200px; object-fit: cover; border-radius: 8px; border: 1px solid var(--border); transition: transform 0.2s; }
                .gallery img:hover { transform: scale(1.02); }
                
                /* Header Layout */
                .gallery-header-row { 
                    display: flex; 
                    justify-content: space-between; 
                    align-items: center; 
                    border-bottom: 1px solid var(--border, #444); 
                    padding-bottom: 10px; 
                    margin-bottom: 15px; 
                }
                .gallery-header-row h3 { 
                    margin: 0; 
                    color: var(--accent, #ccc); 
                }
                .btn-open-folder { 
                    background: rgba(255,255,255,0.05); 
                    border: 1px solid var(--border, #555); 
                    color: var(--text-main, #aaa); 
                    padding: 6px 12px; 
                    border-radius: 6px; 
                    cursor: pointer; 
                    font-size: 0.85rem; 
                    transition: all 0.2s; 
                    font-family: inherit;
                }
                .btn-open-folder:hover { 
                    background: rgba(255,255,255,0.1); 
                    color: var(--text-value, #fff); 
                    border-color: var(--accent, #fff); 
                }
            </style>
            
            <div class="gallery-header-row">
                <h3>Art Gallery</h3>
                <!-- Button to trigger OS folder -->
                <button class="btn-open-folder" onclick="GalleryTemplate.openFolder('${entryId}')">
                    📁 Open Local Folder
                </button>
            </div>
            
            <div class="gallery">${imagesHTML}</div>
        `;
    },

    async openFolder(entryId) {
        try {
            await fetch('/api/open-folder', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                // Targets the specific 'images' subdirectory of the current entry
                body: JSON.stringify({ targetPath: `${entryId}/images` })
            });
        } catch (error) {
            console.error("[Gallery] Error requesting folder open:", error);
        }
    }
};