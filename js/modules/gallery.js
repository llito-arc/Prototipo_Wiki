/**
 * GALLERY TEMPLATE MODULE
 * Renders the thumbnail grid and safely passes data to the Timeline Organizer.
 */
const GalleryTemplate = {
    currentImages: [], // Safely stores data in memory to prevent HTML string errors

    renderHTML(imagesDataArray, entryId) {
        if (!imagesDataArray || imagesDataArray.length === 0) return '';
        
        this.currentImages = imagesDataArray;
        
        // Extract just the string URLs to keep the Lightbox compatible
        const stringUrls = imagesDataArray.map(img => typeof img === 'string' ? img : img.fullPath);
        if (typeof Lightbox !== 'undefined') {
            Lightbox.setContext(stringUrls, entryId);
        }

        let imagesHTML = imagesDataArray.map((img, index) => {
            const imgUrl = typeof img === 'string' ? img : img.fullPath;
            const safeUrl = encodeURI(imgUrl.replace(/\\/g, '/'));
            return `
                <div class="gallery-item-wrapper" onclick="Lightbox.openModal(${index})">
                    <img src="${safeUrl}" alt="Gallery Image" loading="lazy" decoding="async">
                </div>
            `;
        }).join('');

        return `
            <style>
                .gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem; }
                .gallery-item-wrapper { width: 100%; height: 200px; border-radius: 8px; border: 1px solid var(--border); overflow: hidden; cursor: pointer; content-visibility: auto; contain-intrinsic-size: 200px; contain: paint; }
                .gallery-item-wrapper img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.2s; }
                .gallery-item-wrapper:hover img { transform: scale(1.05); }
                .gallery-header-row { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border, #444); padding-bottom: 10px; margin-bottom: 15px; }
                .gallery-header-row h3 { margin: 0; color: var(--accent, #ccc); }
                .btn-go { background: rgba(255,255,255,0.05); border: 1px solid var(--border, #555); color: var(--text-main, #aaa); padding: 6px 12px; border-radius: 6px; cursor: pointer; font-size: 0.85rem; transition: all 0.2s; font-family: inherit; }
                .btn-go:hover { background: rgba(255,255,255,0.1); color: var(--text-value, #fff); border-color: var(--accent, #fff); }
            </style>
            
            <div class="gallery-header-row">
                <h3>Art Gallery</h3>
                <div style="display: flex; gap: 10px;">
                    <!-- Pulls the array directly from Javascript memory -->
                    <button class="btn-go" onclick="GalleryOrganizer.open(GalleryTemplate.currentImages)">📅 Organize Timeline</button>
                    <button class="btn-go" onclick="GalleryTemplate.openFolder('${entryId}')">📁 Open Local Folder</button>
                </div>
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