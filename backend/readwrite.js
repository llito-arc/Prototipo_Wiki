const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { rebuildGlobalDictionary } = require('./helpers');

const router = express.Router();
const rootDir = path.join(__dirname, '..');

// --- 0. CORE MAPPING ENGINE ---
let globalIdMap = {};
let globalPathToIdMap = {};

function buildIdMap() {
    globalIdMap = {};
    globalPathToIdMap = {};
    
    function scan(dir) {
        if (!fs.existsSync(dir)) return;
        const files = fs.readdirSync(dir);
        if (['node_modules', 'css', 'js', '.git', 'backend'].includes(path.basename(dir))) return;

        if (files.includes('data.json')) {
            try {
                const relativePath = path.relative(rootDir, dir).replace(/\\/g, '/');
                const data = JSON.parse(fs.readFileSync(path.join(dir, 'data.json'), 'utf-8'));
                if (data.id) {
                    globalIdMap[data.id] = relativePath;
                    globalPathToIdMap[relativePath] = data.id; // Reverse lookup for migration
                }
            } catch (e) {
                console.error(`[Server] Mapping error in ${dir}`);
            }
        }
        
        files.forEach(file => {
            const filePath = path.join(dir, file);
            if (fs.statSync(filePath).isDirectory()) scan(filePath);
        });
    }
    scan(path.join(rootDir, 'worlds'));
}

// Initialize map on server boot
buildIdMap();
function getLocalImages(dir) {
    let results = [];
    const validExts = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'];
    
    // 1. Scan the main directory for images (e.g., portrait, banner, reference)
    if (fs.existsSync(dir)) {
        fs.readdirSync(dir).forEach(file => {
            if (validExts.includes(path.extname(file).toLowerCase())) {
                results.push({ fullPath: path.join(dir, file), fileName: file });
            }
        });
    }
    
    // 2. Scan the 'images' subdirectory for additional images
    const imgDir = path.join(dir, 'images');
    if (fs.existsSync(imgDir)) {
        fs.readdirSync(imgDir).forEach(file => {
            if (validExts.includes(path.extname(file).toLowerCase())) {
                results.push({ fullPath: path.join(imgDir, file), fileName: file });
            }
        });
    }
    
    return results;
}

// --- 1. ENDPOINT LIGERO: Sidebar Index ---
router.get('/wiki-index', (req, res) => {
    let index = [];
    buildIdMap(); // Refresh mapping
    
    for (const [id, relPath] of Object.entries(globalIdMap)) {
        try {
            const data = JSON.parse(fs.readFileSync(path.join(rootDir, relPath, 'data.json'), 'utf-8'));
            index.push({
                id: id, // Now strictly passes the hash ID
                path: relPath,
                name: data.name || data.nombre || relPath.toUpperCase(),
                type: data.type || data.tipo || 'lore'
            });
        } catch (e) {}
    }
    res.json(index);
});

// --- 1.5 ENDPOINT: Escáner completo para la Base de Datos ---
router.get('/database', (req, res) => {
    let roster = [];
    buildIdMap(); // Refresh mapping
    
    for (const [id, relPath] of Object.entries(globalIdMap)) {
        const currentDir = path.join(rootDir, relPath);
        try {
            const data = JSON.parse(fs.readFileSync(path.join(currentDir, 'data.json'), 'utf-8'));
            
            let portraitUrl = null;
            const allImgs = getLocalImages(currentDir);
            const portImg = allImgs.find(img => img.fileName.toLowerCase().includes('portrait'));
            
            if (portImg) {
                portraitUrl = path.relative(rootDir, portImg.fullPath).replace(/\\/g, '/');
            }

            roster.push({
                id: id, // Now strictly passes the hash ID
                folderPath: relPath,
                baseName: path.basename(currentDir),
                name: data.name || data.nombre || path.basename(currentDir),
                color: data.color || data.nameColor || null,
                portrait: portraitUrl,
                raw: data
            });
        } catch (e) {}
    }
    res.json(roster);
});

// --- 2. ENDPOINT PESADO: Carga Diferida de un Personaje Específico ---
router.get('/entry', async (req, res) => {
    try {
        if (!req.query.id) return res.status(400).json({ error: "Falta el ID de la entrada" });
        
        const reqId = decodeURIComponent(req.query.id); 
        // TRANSLATE ID TO PATH (Fallback to raw path if ID is missing during transition)
        const relativePath = globalIdMap[reqId] || reqId; 
        const targetDir = path.join(rootDir, relativePath);
        
        if (!fs.existsSync(targetDir) || !fs.existsSync(path.join(targetDir, 'data.json'))) {
            return res.status(404).json({ error: "Entrada no encontrada" });
        }

        let entry = { id: reqId, folderPath: relativePath, data: {}, images: [], portrait: null, banner: null, references: [] };

        try {
            entry.data = JSON.parse(fs.readFileSync(path.join(targetDir, 'data.json'), 'utf-8'));
        } catch (error) {}

        let allImages = getLocalImages(targetDir);
        
        const imagesWithExif = allImages.map(img => {
            let timestamp = 0;
            try {
                if (fs.existsSync(img.fullPath)) timestamp = fs.statSync(img.fullPath).mtimeMs; 
            } catch (e) {}
            return { ...img, realTimestamp: timestamp || 0 };
        }).sort((a, b) => b.realTimestamp - a.realTimestamp);
        
        imagesWithExif.forEach(img => {
            if (!img.fullPath || !img.fileName) return; 

            const imgRelativeUrl = path.relative(rootDir, img.fullPath).replace(/\\/g, '/');
            const nameLower = img.fileName.toLowerCase();

            if (nameLower.includes('portrait')) entry.portrait = imgRelativeUrl;
            else if (nameLower.includes('banner')) entry.banner = imgRelativeUrl;
            else if (nameLower.includes('reference')) entry.references.push(imgRelativeUrl);
            else entry.images.push({ fullPath: imgRelativeUrl, realTimestamp: img.realTimestamp });
        });
        
        entry.references.sort();
        entry.hasCustomStyle = fs.existsSync(path.join(targetDir, 'style.js'));

        res.json(entry);

    } catch (fatalError) {
        console.error("[Server] FATAL ERROR in /entry route:", fatalError);
        res.status(500).json({ error: "Internal server error reading entry data." });
    }
});

// --- ENDPOINT: Guardar datos editados ---
router.post('/save-entry', (req, res) => {
    const { id, data } = req.body;
    if (!id || !data) return res.status(400).json({ error: "Missing data or entry ID." });

    try {
        const reqId = decodeURIComponent(id);
        const relativePath = globalIdMap[reqId] || reqId; 
        const targetPath = path.join(rootDir, relativePath, 'data.json');
        
        fs.writeFileSync(targetPath, JSON.stringify(data, null, 2), 'utf-8');
        buildIdMap(); // Update maps
        rebuildGlobalDictionary(rootDir);
        console.log(`[Server] 💾 Entry saved successfully at ${id}/data.json`);
        res.json({ success: true, message: "Saved successfully" });
        
    } catch (error) {
        console.error(`[Server] ❌ Error at saving ${id}:`, error);
        res.status(500).json({ error: "Error at saving entry." });
    }
});

// --- CREADOR 1: Obtener carpetas destino disponibles ---
router.get('/folders', (req, res) => {
    let folders = [];
    function scanFolders(dir) {
        if (!fs.existsSync(dir)) return;
        const items = fs.readdirSync(dir);
        items.forEach(item => {
            const fullPath = path.join(dir, item);
            if (fs.statSync(fullPath).isDirectory()) {
                if (!fs.existsSync(path.join(fullPath, 'data.json'))) {
                    folders.push(path.relative(rootDir, fullPath).replace(/\\/g, '/'));
                }
                scanFolders(fullPath); // Recurse into subdirectories
            }
        });
    }
    scanFolders(path.join(rootDir, 'worlds'));
    res.json(folders);
});

// --- CREATOR 2: Generate base structure ---
router.post('/create-entry', (req, res) => {
    const { type, parentDir, folderName } = req.body;

    if (!parentDir || !folderName) return res.status(400).json({ error: "Missing data" });

    const safeParentDir = decodeURIComponent(parentDir);
    const safeFolderName = decodeURIComponent(folderName).toLowerCase().replace(/[\s\W-]+/g, '_');
    const newDirPath = path.join(rootDir, safeParentDir, safeFolderName);

    if (fs.existsSync(newDirPath)) return res.status(400).json({ error: "A folder with this name already exists." });

    try {
        fs.mkdirSync(newDirPath, { recursive: true });
        fs.mkdirSync(path.join(newDirPath, 'images'), { recursive: true });

        const templateFolder = type === 'character' ? 'blankchar' : 'blanklog';
        const templatePath = path.join(rootDir, 'resources', templateFolder, 'data.json');
        
        let data = {};
        if (fs.existsSync(templatePath)) data = JSON.parse(fs.readFileSync(templatePath, 'utf-8'));

        data.id = crypto.randomBytes(4).toString('hex');
        data.name = decodeURIComponent(folderName).charAt(0).toUpperCase() + decodeURIComponent(folderName).slice(1);
        data.type = type;

        fs.writeFileSync(path.join(newDirPath, 'data.json'), JSON.stringify(data, null, 2), 'utf-8');
        
        buildIdMap(); // Instantly map the new entry
        rebuildGlobalDictionary(rootDir);

        // Return the NEW ID instead of the path
        res.json({ success: true, id: data.id });
    } catch (error) {
        console.error("[Server] Error creating entry:", error);
        res.status(500).json({ error: "Internal error creating files" });
    }
});

router.post('/save-story', (req, res) => {
    const { folderPath, content } = req.body;
    if (!folderPath || typeof content !== 'string') {
        return res.status(400).json({ error: 'Missing folderPath or content' });
    }

    const cleanPath = folderPath.replace(/^\/+|\/+$/g, '');
    const dirPath = path.join(__dirname, '..', cleanPath);
    const filePath = path.join(dirPath, 'story.md');
    const backupDir = path.join(dirPath, '.backups');

    try {
        // 1. Crear backup del story.md actual antes de sobrescribir
        if (fs.existsSync(filePath)) {
            if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
            const stamp = new Date().toISOString().replace(/[:.]/g, '-');
            fs.copyFileSync(filePath, path.join(backupDir, `story_${stamp}.md`));

            // Mantener solo los últimos 15 backups
            const backups = fs.readdirSync(backupDir)
                .filter(f => f.startsWith('story_') && f.endsWith('.md'))
                .sort();
            while (backups.length > 15) {
                fs.unlinkSync(path.join(backupDir, backups.shift()));
            }
        }

        // 2. Escribir la nueva versión
        fs.writeFileSync(filePath, content, 'utf-8');
        res.json({ success: true });
    } catch (err) {
        console.error('[Save Story] Error:', err);
        res.status(500).json({ error: 'Failed to write story.md' });
    }
});

// --- ENDPOINT: Batch Relationship Forge ---
router.post('/batch-relationships', (req, res) => {
    const { updates, overwrite } = req.body;
    if (!updates || typeof updates !== 'object') return res.status(400).json({ error: "Invalid payload provided." });

    try {
        for (const [entryId, newRelations] of Object.entries(updates)) {
            const reqId = decodeURIComponent(entryId);
            const relativePath = globalIdMap[reqId] || reqId; 
            const targetPath = path.join(rootDir, relativePath, 'data.json');
            
            if (fs.existsSync(targetPath)) {
                const data = JSON.parse(fs.readFileSync(targetPath, 'utf-8'));
                if (!data.relationships) data.relationships = [];

                newRelations.forEach(newRel => {
                    const existingIndex = data.relationships.findIndex(r => r.target_id === newRel.target_id);
                    
                    if (newRel._delete) {
                        // REMOVE THE RELATIONSHIP
                        if (existingIndex >= 0) data.relationships.splice(existingIndex, 1);
                    } else if (existingIndex >= 0) {
                        if (overwrite) data.relationships[existingIndex] = { ...data.relationships[existingIndex], ...newRel };
                    } else {
                        // ADD NEW
                        data.relationships.push(newRel);
                    }
                });

                fs.writeFileSync(targetPath, JSON.stringify(data, null, 2), 'utf-8');
            }
        }
        
        rebuildGlobalDictionary(rootDir);
        console.log(`[Server] 🤝 Batch relationships forged successfully.`);
        res.json({ success: true });
    } catch (error) {
        console.error("[Server] Error forging relationships:", error);
        res.status(500).json({ error: "Failed to forge relationships." });
    }
});

// --- MIGRATION ENDPOINT: Convert Paths to IDs ---
// --- MIGRATION & FIX ENDPOINT ---
router.post('/migrate-relationships', (req, res) => {
    buildIdMap(); 
    let updatedCount = 0;

    function scanAndFix(dir) {
        if (!fs.existsSync(dir)) return;
        const files = fs.readdirSync(dir);
        if (['node_modules', 'css', 'js', '.git', 'backend'].includes(path.basename(dir))) return;

        if (files.includes('data.json')) {
            const targetPath = path.join(dir, 'data.json');
            let changed = false;
            const data = JSON.parse(fs.readFileSync(targetPath, 'utf-8'));

            // 1. If the character file itself had the old ID "2", fix it to "rufubeds"
            if (String(data.id) === '2') {
                data.id = 'rufubeds';
                changed = true;
            }

            // 2. Fix relationships pointing to "2" or old folder paths
            if (data.relationships && Array.isArray(data.relationships)) {
                data.relationships.forEach(rel => {
                    if (String(rel.target_id) === '2') {
                        rel.target_id = 'rufubeds';
                        changed = true;
                    } else if (globalPathToIdMap[rel.target_id]) {
                        rel.target_id = globalPathToIdMap[rel.target_id];
                        changed = true;
                    }
                });
            }

            if (changed) {
                fs.writeFileSync(targetPath, JSON.stringify(data, null, 2), 'utf-8');
                updatedCount++;
            }
        }

        files.forEach(file => {
            const filePath = path.join(dir, file);
            if (fs.statSync(filePath).isDirectory()) scanAndFix(filePath);
        });
    }

    scanAndFix(path.join(rootDir, 'worlds'));
    buildIdMap();
    rebuildGlobalDictionary(rootDir);

    res.json({ success: true, message: `Fixed ID "2" -> "rufubeds" and migrated relationships in ${updatedCount} files.` });
});

// --- ENDPOINT: Direct Image Upload from Editor ---
router.post('/upload-image', (req, res) => {
    const { id, filename, base64Data } = req.body;
    if (!id || !filename || !base64Data) return res.status(400).json({ error: "Missing data" });

    try {
        const reqId = decodeURIComponent(id);
        const relativePath = globalIdMap[reqId] || reqId; // Automatically handles deep nested folders!
        const imagesDir = path.join(rootDir, relativePath, 'images');

        // Create the images directory if it doesn't exist
        if (!fs.existsSync(imagesDir)) {
            fs.mkdirSync(imagesDir, { recursive: true });
        }

        // Sanitize the filename to prevent saving errors
        const safeFilename = filename.replace(/[^a-zA-Z0-9.-_]/g, '_');
        const targetPath = path.join(imagesDir, safeFilename);

        // Strip the base64 prefix and save the binary file
        const base64Content = base64Data.split(';base64,').pop();
        fs.writeFileSync(targetPath, base64Content, { encoding: 'base64' });

        console.log(`[Server] 🖼️ Image uploaded: ${relativePath}/images/${safeFilename}`);
        res.json({ success: true, filename: safeFilename });
    } catch (error) {
        console.error("[Server] Error uploading image:", error);
        res.status(500).json({ error: "Upload failed" });
    }
});

module.exports = router;