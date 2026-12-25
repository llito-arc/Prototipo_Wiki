const express = require('express');
const fs = require('fs');
const path = require('path');
const { exiftool } = require('exiftool-vendored');

const router = express.Router();
const rootDir = path.join(__dirname, '..');

// --- ENDPOINT: Live EXIF Reading ---
router.get('/read-exif', async (req, res) => {
    const targetPath = req.query.path;
    if (!targetPath) return res.status(400).json({ error: "No path provided" });

    try {
        const cleanPath = decodeURIComponent(targetPath);
        const fullPath = path.join(rootDir, cleanPath);
        
        if (!fs.existsSync(fullPath)) {
            return res.status(404).json({ error: "File not found" });
        }

        const tags = await exiftool.read(fullPath);
        const fileStats = fs.statSync(fullPath); 
        
        let creationDate = "";
        // Look for the date in the native ExifTool metadata
        const dateObj = tags.CreateDate || tags.DateTimeOriginal || tags.CreationTime;
        
        if (dateObj && dateObj.year && dateObj.month && dateObj.day) {
            const yyyy = dateObj.year;
            const mm = String(dateObj.month).padStart(2, '0');
            const dd = String(dateObj.day).padStart(2, '0');
            creationDate = `${yyyy}-${mm}-${dd}`;
        } else if (fileStats.birthtime || fileStats.mtime) {
            // FALLBACK: If EXIF is somehow empty, grab the physical Windows OS date
            const b = fileStats.birthtime || fileStats.mtime;
            creationDate = `${b.getFullYear()}-${String(b.getMonth() + 1).padStart(2, '0')}-${String(b.getDate()).padStart(2, '0')}`;
        }

        res.json({
            creation_date: creationDate,
            descripcion: tags.Description || "",
            software: tags.Software || ""
        });
    } catch (error) {
        console.error("[Server] Error reading EXIF:", error);
        res.status(500).json({ error: "Failed to read EXIF" });
    }
});

// --- ENDPOINT: Write Physical EXIF Data ---
router.post('/save-physical-gallery', async (req, res) => {
    const { entryId, oldImgUrl, newFilename, metadata } = req.body;

    if (!entryId || !oldImgUrl || !newFilename) {
        return res.status(400).json({ error: "Faltan datos requeridos." });
    }

    try {
        const cleanOldUrl = decodeURIComponent(oldImgUrl);
        const oldFilePath = path.join(rootDir, cleanOldUrl);
        const targetDir = path.dirname(oldFilePath); 
        const newFilePath = path.join(targetDir, newFilename);
        
        const oldFilename = path.basename(oldFilePath);

        // 1. RENAME PHYSICAL FILE
        if (oldFilename !== newFilename) {
            if (fs.existsSync(oldFilePath)) {
                fs.renameSync(oldFilePath, newFilePath);
                console.log(`[Server] 🔄 Archivo renombrado: ${oldFilename} -> ${newFilename}`);
            } else {
                return res.status(404).json({ error: "El archivo de imagen original no existe." });
            }
        }

        // 2. INJECT EXIF METADATA AND FORCE SYSTEM DATES
        const exifPayload = {};
        const extraArgs = ['-overwrite_original']; // We will push raw CLI commands into this array

        if (metadata.descripcion !== undefined) exifPayload.Description = metadata.descripcion;
        if (metadata.software !== undefined) exifPayload.Software = metadata.software;
        
        if (metadata.creation_date) {
            const formattedDate = metadata.creation_date.replace(/-/g, ':') + " 12:00:00";
            exifPayload.AllDates = formattedDate; 
            
            // THE FIX: Bypass the JS payload filter and push the system dates directly into the ExifTool CLI
            extraArgs.push(`-FileModifyDate=${formattedDate}`);
            extraArgs.push(`-FileCreateDate=${formattedDate}`);
        }

        // Write the physical data into the file 
        await exiftool.write(newFilePath, exifPayload, extraArgs);

        // BACKUP: Force Node.js to double-tap the system timestamps to guarantee Windows updates them
        if (metadata.creation_date) {
            try {
                const jsDate = new Date(metadata.creation_date + "T12:00:00");
                fs.utimesSync(newFilePath, jsDate, jsDate);
            } catch (e) {
                console.warn("[Server] OS Timestamp override skipped (File locked by Windows)");
            }
        }

        console.log(`[Server] EXIF metadata injected into: ${newFilename}`);
        res.json({ success: true });

    } catch (error) {
        console.error(`[Server] File manipulation error:`, error);
        res.status(500).json({ error: "Internal server error occurred while manipulating files." });
    }
});

// --- CREATOR 3: Bulk image upload (Base64) ---
router.post('/upload-bulk', (req, res) => {
    const { targetPath, images } = req.body;
    
    if (!targetPath || !images || !Array.isArray(images)) {
        return res.status(400).json({ error: "Invalid data" });
    }

    const dir = path.join(rootDir, decodeURIComponent(targetPath));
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

// --- BATCH DISTRIBUTE ARTWORK (EXIF Hardened & ID-Aware) ---
router.post('/distribute-artwork', async (req, res) => {
    const { targets, images, metadata } = req.body;
    
    if (!targets || !Array.isArray(targets) || targets.length === 0 || !images || !Array.isArray(images)) {
        return res.status(400).json({ error: "Invalid routing data provided." });
    }

    // Load global-index.json to translate Hash IDs into real folder paths
    let globalDict = {};
    const dictPath = path.join(rootDir, 'resources', 'global-index.json');
    if (fs.existsSync(dictPath)) {
        try {
            globalDict = JSON.parse(fs.readFileSync(dictPath, 'utf-8'));
        } catch (e) {
            console.error("[Server] Failed to read global-index.json:", e);
        }
    }

    try {
        for (const target of targets) {
            const rawTarget = decodeURIComponent(target).replace(/^[/\\]+/, '');
            const dictEntry = globalDict[rawTarget] || globalDict[rawTarget.toLowerCase()];
            const resolvedPath = dictEntry ? dictEntry.path : rawTarget;

            const targetBaseDir = resolvedPath.startsWith('worlds')
                ? path.join(rootDir, resolvedPath)
                : path.join(rootDir, 'worlds', resolvedPath);

            const imagesDir = path.join(targetBaseDir, 'images');
            if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir, { recursive: true });

            for (const img of images) {
                if (!img.data || !img.filename) continue;

                // Strip any data:*/*;base64, prefix so non-images and SVGs don't corrupt
                const base64Data = img.data.includes(';base64,')
                    ? img.data.split(';base64,').pop()
                    : img.data;
                const buffer = Buffer.from(base64Data, 'base64');
                const safeFilename = path.basename(img.filename);
                const fullImagePath = path.join(imagesDir, safeFilename);
                
                fs.writeFileSync(fullImagePath, buffer);
                
                // Inject EXIF if supported by the file format
                const exifPayload = {};
                const extraArgs = ['-overwrite_original'];

                if (metadata && metadata.descripcion) exifPayload.Description = metadata.descripcion;
                if (metadata && metadata.software) exifPayload.Software = metadata.software;
                if (metadata && metadata.creation_date) {
                    const formattedDate = metadata.creation_date.replace(/-/g, ':') + " 12:00:00";
                    exifPayload.AllDates = formattedDate;
                    
                    extraArgs.push(`-FileModifyDate=${formattedDate}`);
                    extraArgs.push(`-FileCreateDate=${formattedDate}`);
                }
                
                if (Object.keys(exifPayload).length > 0 || extraArgs.length > 1) {
                    try {
                        await exiftool.write(fullImagePath, exifPayload, extraArgs);
                    } catch (exifErr) {
                        console.warn(`[Server] Skipped EXIF for ${safeFilename} (unsupported format).`);
                    }
                    
                    if (metadata && metadata.creation_date) {
                        try {
                            const jsDate = new Date(metadata.creation_date + "T12:00:00");
                            fs.utimesSync(fullImagePath, jsDate, jsDate);
                        } catch (e) {}
                    }
                }
            }
            console.log(`[Server] Successfully distributed files to: ${targetBaseDir}`);
        }

        res.json({ success: true });
    } catch (error) {
        console.error("[Server] Error distributing files:", error);
        res.status(500).json({ error: error.message || "Error saving files across targets." });
    }
});

// --- ENDPOINT: Bulk Update Timeline Dates ---
router.post('/bulk-update-dates', async (req, res) => {
    const { updates } = req.body;
    
    if (!updates || !Array.isArray(updates)) {
        return res.status(400).json({ error: "Invalid payload provided." });
    }

    try {
        for (const item of updates) {
            const cleanPath = decodeURIComponent(item.filePath);
            const fullPath = path.join(rootDir, cleanPath);
            
            if (fs.existsSync(fullPath) && item.exactTime) {
                // Accepts the precise hours/minutes calculated by the frontend timeline
                const formattedDate = item.exactTime.replace(/-/g, ':');
                
                const exifPayload = { AllDates: formattedDate };
                const extraArgs = [
                    '-overwrite_original',
                    `-FileModifyDate=${formattedDate}`,
                    `-FileCreateDate=${formattedDate}`
                ];
                
                await exiftool.write(fullPath, exifPayload, extraArgs);
                
                try {
                    // Update OS files system with precise slider times
                    const jsDate = new Date(item.exactTime.replace(' ', 'T'));
                    fs.utimesSync(fullPath, jsDate, jsDate);
                } catch (e) {}
            }
        }
        console.log(`[Server] 🕒 Timeline successfully bulk-updated with precision.`);
        res.json({ success: true });
    } catch (error) {
        console.error("[Server] Error updating timeline:", error);
        res.status(500).json({ error: "Error updating dates." });
    }
});

module.exports = router;