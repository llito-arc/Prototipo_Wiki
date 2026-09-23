const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();
const rootDir = path.join(__dirname, '..');

// --- NUEVO ENDPOINT: Guardar datos extra y cambios FÍSICOS de la Galería ---
router.post('/save-physical-gallery', (req, res) => {
    const { entryId, oldImgUrl, newFilename, metadata } = req.body;

    if (!entryId || !oldImgUrl || !newFilename) {
        return res.status(400).json({ error: "Faltan datos requeridos." });
    }

    try {
        const oldFilePath = path.join(rootDir, oldImgUrl);
        const targetDir = path.dirname(oldFilePath); 
        const newFilePath = path.join(targetDir, newFilename);
        
        const oldFilename = path.basename(oldFilePath);

        // 1. RENOMBRAR EL ARCHIVO FÍSICO
        if (oldFilename !== newFilename) {
            if (fs.existsSync(oldFilePath)) {
                fs.renameSync(oldFilePath, newFilePath);
                console.log(`[Server] 🔄 Archivo renombrado: ${oldFilename} -> ${newFilename}`);
            } else {
                return res.status(404).json({ error: "El archivo de imagen original no existe." });
            }
        }

        // 2. ACTUALIZAR GALLERY.JSON
        const entryDir = path.join(rootDir, entryId);
        const galleryJsonPath = path.join(entryDir, 'gallery.json');
        let galleryData = {};
        
        if (fs.existsSync(galleryJsonPath)) {
            const rawGallery = fs.readFileSync(galleryJsonPath, 'utf-8');
            galleryData = JSON.parse(rawGallery);
        }

        if (oldFilename !== newFilename && galleryData[oldFilename]) {
            galleryData[newFilename] = galleryData[oldFilename];
            delete galleryData[oldFilename];
        }

        if (!galleryData[newFilename]) {
            galleryData[newFilename] = {};
        }
        
        galleryData[newFilename].descripcion = metadata.descripcion;
        galleryData[newFilename].software = metadata.software;
        galleryData[newFilename].creation_date = metadata.creation_date;

        fs.writeFileSync(galleryJsonPath, JSON.stringify(galleryData, null, 2), 'utf-8');
        console.log(`[Server] 💾 Metadatos guardados en: ${entryId}/gallery.json`);

        res.json({ success: true });

    } catch (error) {
        console.error(`[Server] ❌ Error físico en galería:`, error);
        res.status(500).json({ error: "Error interno del servidor alterando los archivos." });
    }
});

// --- GUARDAR SOLO METADATOS DE GALERÍA ---
router.post('/save-gallery', (req, res) => {
    const { id, metadata } = req.body;

    if (!id || !metadata) return res.status(400).json({ error: "Faltan datos." });

    try {
        const targetPath = path.join(rootDir, id, 'gallery.json');
        fs.writeFileSync(targetPath, JSON.stringify(metadata, null, 2), 'utf-8');
        console.log(`[Server] 🖼️ Metadatos de galería guardados en: ${id}/gallery.json`);
        res.json({ success: true });
    } catch (error) {
        console.error(`[Server] ❌ Error guardando galería en ${id}:`, error);
        res.status(500).json({ error: "Error interno" });
    }
});

// --- CREATOR 3: Bulk image upload (Base64) ---
router.post('/upload-bulk', (req, res) => {
    const { targetPath, images } = req.body;
    
    if (!targetPath || !images || !Array.isArray(images)) {
        return res.status(400).json({ error: "Invalid data" });
    }

    const dir = path.join(rootDir, targetPath);
    
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    try {
        images.forEach(img => {
            const base64Data = img.data.replace(/^data:image\/\w+;base64,/, "");
            const buffer = Buffer.from(base64Data, 'base64');
            fs.writeFileSync(path.join(dir, img.filename), buffer);
        });
        res.json({ success: true });
    } catch (error) {
        console.error("[Server] Error saving images:", error);
        res.status(500).json({ error: "Error saving images." });
    }
});

// --- BATCH DISTRIBUTE ARTWORK (Hardened) ---
router.post('/distribute-artwork', (req, res) => {
    const { targets, images, metadata } = req.body;
    
    if (!targets || !Array.isArray(targets) || targets.length === 0 || !images || !Array.isArray(images)) {
        return res.status(400).json({ error: "Invalid routing data provided." });
    }

    try {
        targets.forEach(targetPath => {
            // Clean up path formatting to avoid accidental root or duplicate 'worlds' prefixes
            const cleanRelPath = targetPath.replace(/^[/\\]+/, '');
            const targetBaseDir = cleanRelPath.startsWith('worlds')
                ? path.join(rootDir, cleanRelPath)
                : path.join(rootDir, 'worlds', cleanRelPath);

            const imagesDir = path.join(targetBaseDir, 'images');
            if (!fs.existsSync(imagesDir)) {
                fs.mkdirSync(imagesDir, { recursive: true });
            }

            // Safe gallery.json read
            const galleryJsonPath = path.join(targetBaseDir, 'gallery.json');
            let galleryData = {};
            if (fs.existsSync(galleryJsonPath)) {
                try {
                    const raw = fs.readFileSync(galleryJsonPath, 'utf-8').trim();
                    if (raw) galleryData = JSON.parse(raw);
                } catch (parseErr) {
                    console.warn(`[Server] Warning: Could not parse gallery.json at ${galleryJsonPath}. Reinitializing.`);
                    galleryData = {};
                }
            }

            // Process and write each file
            images.forEach(img => {
                if (!img.data || !img.filename) return;

                const base64Data = img.data.replace(/^data:image\/\w+;base64,/, "");
                const buffer = Buffer.from(base64Data, 'base64');
                const safeFilename = path.basename(img.filename);
                
                fs.writeFileSync(path.join(imagesDir, safeFilename), buffer);
                
                galleryData[safeFilename] = {
                    descripcion: (metadata && metadata.descripcion) ? metadata.descripcion : "",
                    software: (metadata && metadata.software) ? metadata.software : "",
                    creation_date: (metadata && metadata.creation_date) ? metadata.creation_date : ""
                };
            });

            // Write back to gallery.json
            fs.writeFileSync(galleryJsonPath, JSON.stringify(galleryData, null, 2), 'utf-8');
            console.log(`[Server] 🖼️ Successfully distributed artwork to: ${targetBaseDir}`);
        });

        res.json({ success: true });
    } catch (error) {
        console.error("[Server] Error distributing images:", error);
        res.status(500).json({ error: error.message || "Error saving images across targets." });
    }
});

module.exports = router;