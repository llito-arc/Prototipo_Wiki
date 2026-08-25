/**
 * GALLERY TEMPLATE MODULE
 * Renders the thumbnail grid and binds the Lightbox interactions.
 */
const GalleryTemplate = {
    
    renderHTML(imagesArray, entryId, galleryMetadata = {}) {
        if (!imagesArray || imagesArray.length === 0) return '';
        
        // Pass context to the newly isolated Lightbox module
        Lightbox.setContext(imagesArray, entryId, galleryMetadata);

        let imagesHTML = imagesArray.map((imgUrl, index) => 
            `<img src="${imgUrl}" alt="Gallery Image" style="cursor:pointer; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'" onclick="Lightbox.openModal(${index})">`
        ).join('');

        return `
            <style>
                .gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem; }
                .gallery img { width: 100%; height: 200px; object-fit: cover; border-radius: 8px; border: 1px solid var(--border); transition: transform 0.2s; }
                .gallery img:hover { transform: scale(1.02); }
            </style>
            <h3 style="margin-top: 0; color: var(--accent, #ccc); border-bottom: 1px solid #444; padding-bottom: 10px;">Art Gallery</h3>
            <div class="gallery">${imagesHTML}</div>
        `;
    }
};