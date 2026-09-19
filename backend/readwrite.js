const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getImagesRecursively, rebuildGlobalDictionary } = require('./helpers');

const router = express.Router();

// Variable maestra para apuntar a la raíz del proyecto (una carpeta hacia atrás)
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
router.get('/entry', (req, res) => {
    const entryId = req.query.id; 
    
    if (!entryId) return res.status(400).json({ error: "Falta el ID de la entrada" });

    const targetDir = path.join(rootDir, entryId);
    
    if (!fs.existsSync(targetDir) || !fs.existsSync(path.join(targetDir, 'data.json'))) {
        return res.status(404).json({ error: "Entrada no encontrada" });
    }

    let entry = { id: entryId, data: {}, images: [], portrait: null, banner: null, references: [] };

    try {
        const rawText = fs.readFileSync(path.join(targetDir, 'data.json'), 'utf-8');
        entry.data = JSON.parse(rawText);
    } catch (error) {}

    entry.galleryMetadata = {};
    try {
        const galleryPath = path.join(targetDir, 'gallery.json');
        if (fs.existsSync(galleryPath)) {
            const rawGallery = fs.readFileSync(galleryPath, 'utf-8');
            entry.galleryMetadata = JSON.parse(rawGallery);
        }
    } catch (error) {}

    let allImages = getImagesRecursively(targetDir);
    allImages.sort((a, b) => b.lastModified - a.lastModified);
    
    allImages.forEach(img => {
        const imgRelativeUrl = path.relative(rootDir, img.fullPath).replace(/\\/g, '/');
        const nameLower = img.fileName.toLowerCase();

        if (nameLower.includes('portrait')) {
            entry.portrait = imgRelativeUrl;
        } else if (nameLower.includes('banner')) {   
            entry.banner = imgRelativeUrl;
        } else if (nameLower.includes('reference')) {
            entry.references.push(imgRelativeUrl);
        } else {
            entry.images.push(imgRelativeUrl);
        }
    });
    entry.references.sort();

    entry.hasCustomStyle = false;
    try {
        if (fs.existsSync(path.join(targetDir, 'style.js'))) {
            entry.hasCustomStyle = true;
        }
    } catch (error) {}

    res.json(entry);
});

// --- ENDPOINT: Guardar datos editados ---
router.post('/save-entry', (req, res) => {
    const { id, data } = req.body;

    if (!id || !data) {
        return res.status(400).json({ error: "Faltan datos o el ID de la entrada." });
    }

    try {
        const targetPath = path.join(rootDir, id, 'data.json');
        fs.writeFileSync(targetPath, JSON.stringify(data, null, 2), 'utf-8');

        rebuildGlobalDictionary(rootDir);
        console.log(`[Server] 💾 Entrada actualizada con éxito en: ${id}/data.json`);
        res.json({ success: true, message: "Guardado correctamente" });
        
    } catch (error) {
        console.error(`[Server] ❌ Error al intentar guardar ${id}:`, error);
        res.status(500).json({ error: "Error interno del servidor al guardar el archivo." });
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

    const newDirPath = path.join(rootDir, parentDir, folderName);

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
        data.name = folderName.charAt(0).toUpperCase() + folderName.slice(1);
        data.type = type;

        fs.writeFileSync(path.join(newDirPath, 'data.json'), JSON.stringify(data, null, 2), 'utf-8');
        
        // Reconstruimos el diccionario también al crear uno nuevo
        rebuildGlobalDictionary(rootDir);

        res.json({ success: true, path: `${parentDir}/${folderName}` });
    } catch (error) {
        console.error("[Server] Error creating entry:", error);
        res.status(500).json({ error: "Internal error creating files" });
    }
});

module.exports = router;