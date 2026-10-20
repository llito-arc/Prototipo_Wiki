const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getImagesRecursively, rebuildGlobalDictionary } = require('./helpers');
const { exiftool } = require('exiftool-vendored');

const router = express.Router();
const rootDir = path.join(__dirname, '..');

// --- 1. ENDPOINT LIGERO: Solo el índice para la Sidebar ---
router.get('/wiki-index', (req, res) => {
    let index = [];
    
    function scanIndex(currentDir, baseDir) {
        if (!fs.existsSync(currentDir)) return;
        const files = fs.readdirSync(currentDir);
        
        if (['node_modules', 'css', 'js', '.git', 'backend'].includes(path.basename(currentDir))) return;

        if (files.includes('data.json')) {
            const relativePath = path.relative(baseDir, currentDir).replace(/\\/g, '/');
            try {
                const rawText = fs.readFileSync(path.join(currentDir, 'data.json'), 'utf-8');
                const data = JSON.parse(rawText);
                
                index.push({
                    id: relativePath,
                    name: data.name || data.nombre || relativePath.toUpperCase(),
                    type: data.type || data.tipo || 'lore'
                });
            } catch (error) {
                console.error(`[Server] Error leyendo JSON para índice en ${currentDir}`);
            }
        }
        
        files.forEach(file => {
            const filePath = path.join(currentDir, file);
            if (fs.statSync(filePath).isDirectory()) {
                scanIndex(filePath, baseDir);
            }
        });
    }

    scanIndex(rootDir, rootDir);
    res.json(index);
});

// --- 1.5 ENDPOINT: Escáner completo para la Base de Datos ---
router.get('/database', (req, res) => {
    let roster = [];
    
    function scanDatabase(currentDir, baseDir) {
        if (!fs.existsSync(currentDir)) return;
        const files = fs.readdirSync(currentDir);
        
        if (['node_modules', 'css', 'js', '.git', 'backend'].includes(path.basename(currentDir))) return;

        if (files.includes('data.json')) {
            const relativePath = path.relative(baseDir, currentDir).replace(/\\/g, '/');
            try {
                const rawText = fs.readFileSync(path.join(currentDir, 'data.json'), 'utf-8');
                const data = JSON.parse(rawText);
                
                let portraitUrl = null;
                const allImgs = getImagesRecursively(currentDir);
                const portImg = allImgs.find(img => img.fileName.toLowerCase().includes('portrait'));
                
                if (portImg) {
                    portraitUrl = path.relative(rootDir, portImg.fullPath).replace(/\\/g, '/');
                }

                roster.push({
                    id: relativePath,
                    baseName: path.basename(currentDir),
                    name: data.name || data.nombre || path.basename(currentDir),
                    color: data.color || data.nameColor || null,
                    portrait: portraitUrl,
                    raw: data
                });
            } catch (error) {
                console.error(`Error leyendo JSON en ${currentDir}`);
            }
        }
        
        files.forEach(file => {
            const filePath = path.join(currentDir, file);
            if (fs.statSync(filePath).isDirectory()) {
                scanDatabase(filePath, baseDir);
            }
        });
    }

    scanDatabase(path.join(rootDir, 'worlds'), rootDir); 
    res.json(roster);
});

// --- 2. ENDPOINT PESADO: Carga Diferida de un Personaje Específico ---
router.get('/entry', async (req, res) => {
    try {
        if (!req.query.id) return res.status(400).json({ error: "Falta el ID de la entrada" });
        
        const entryId = decodeURIComponent(req.query.id); 
        const targetDir = path.join(rootDir, entryId);
        
        if (!fs.existsSync(targetDir) || !fs.existsSync(path.join(targetDir, 'data.json'))) {
            return res.status(404).json({ error: "Entrada no encontrada" });
        }

        let entry = { id: entryId, data: {}, images: [], portrait: null, banner: null, references: [] };

        try {
            const rawText = fs.readFileSync(path.join(targetDir, 'data.json'), 'utf-8');
            entry.data = JSON.parse(rawText);
        } catch (error) {
            console.error(`[Server] Error parsing data.json for ${entryId}`);
        }

        let allImages = [];
        try {
            allImages = getImagesRecursively(targetDir) || [];
        } catch (e) {
            console.error(`[Server] Error scanning images in ${targetDir}`);
        }
        
        // THE FIX: Ditch ExifTool for page loads. Read the lightning-fast OS Modified Date (mtime) 
        // which we already synchronized to match your custom timeline dates.
        const imagesWithExif = allImages.map(img => {
            let timestamp = 0;
            try {
                if (fs.existsSync(img.fullPath)) {
                    timestamp = fs.statSync(img.fullPath).mtimeMs; 
                }
            } catch (e) {
                timestamp = 0; 
            }
            return { ...img, realTimestamp: timestamp || 0 };
        });

        // Sort Newest to Oldest (Descending)
        imagesWithExif.sort((a, b) => b.realTimestamp - a.realTimestamp);
        
        imagesWithExif.forEach(img => {
            if (!img.fullPath || !img.fileName) return; 

            const imgRelativeUrl = path.relative(rootDir, img.fullPath).replace(/\\/g, '/');
            const nameLower = img.fileName.toLowerCase();

            if (nameLower.includes('portrait')) {
                entry.portrait = imgRelativeUrl;
            } else if (nameLower.includes('banner')) {   
                entry.banner = imgRelativeUrl;
            } else if (nameLower.includes('reference')) {
                entry.references.push(imgRelativeUrl);
            } else {
                entry.images.push({
                    fullPath: imgRelativeUrl,
                    realTimestamp: img.realTimestamp
                });
            }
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

    if (!id || !data) {
        return res.status(400).json({ error: "Missing data or entry ID." });
    }

    try {
        const targetPath = path.join(rootDir, decodeURIComponent(id), 'data.json');
        fs.writeFileSync(targetPath, JSON.stringify(data, null, 2), 'utf-8');
        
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
                    scanFolders(fullPath);
                }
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

    if (fs.existsSync(newDirPath)) {
        return res.status(400).json({ error: "A folder with this name already exists." });
    }

    try {
        fs.mkdirSync(newDirPath, { recursive: true });
        fs.mkdirSync(path.join(newDirPath, 'images'), { recursive: true });

        const templateFolder = type === 'character' ? 'blankchar' : 'blanklog';
        const templatePath = path.join(rootDir, 'resources', templateFolder, 'data.json');
        
        let data = {};
        if (fs.existsSync(templatePath)) {
            data = JSON.parse(fs.readFileSync(templatePath, 'utf-8'));
        }

        data.id = crypto.randomBytes(4).toString('hex');
        data.name = decodeURIComponent(folderName).charAt(0).toUpperCase() + decodeURIComponent(folderName).slice(1);
        data.type = type;

        fs.writeFileSync(path.join(newDirPath, 'data.json'), JSON.stringify(data, null, 2), 'utf-8');
        
        rebuildGlobalDictionary(rootDir);

        res.json({ success: true, path: `${safeParentDir}/${safeFolderName}` });
    } catch (error) {
        console.error("[Server] Error creating entry:", error);
        res.status(500).json({ error: "Internal error creating files" });
    }
});

// --- ENDPOINT: Batch Relationship Forge ---
// --- ENDPOINT: Batch Relationship Forge ---
router.post('/batch-relationships', (req, res) => {
    const { updates, overwrite } = req.body;
    
    if (!updates || typeof updates !== 'object') {
        return res.status(400).json({ error: "Invalid payload provided." });
    }

    try {
        for (const [entryId, newRelations] of Object.entries(updates)) {
            const targetPath = path.join(rootDir, decodeURIComponent(entryId), 'data.json');
            
            if (fs.existsSync(targetPath)) {
                const data = JSON.parse(fs.readFileSync(targetPath, 'utf-8'));
                if (!data.relationships) data.relationships = [];

                newRelations.forEach(newRel => {
                    const existingIndex = data.relationships.findIndex(r => r.target_id === newRel.target_id);
                    
                    if (newRel._delete) {
                        // REMOVE THE RELATIONSHIP
                        if (existingIndex >= 0) data.relationships.splice(existingIndex, 1);
                    } else if (existingIndex >= 0) {
                        // UPDATE EXISTING
                        if (overwrite) {
                            data.relationships[existingIndex] = { ...data.relationships[existingIndex], ...newRel };
                        }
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

module.exports = router;