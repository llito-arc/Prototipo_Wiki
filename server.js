/**
 * LOCAL SERVER FOR WIKI PROTOTYPE
 * Reads the local file system and serves the dynamic data to the frontend.
 */
const express = require('express');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const app = express();
const PORT = 3000;
const crypto = require('crypto');

// Serve static files (HTML, CSS, JS, and images)
app.use(express.static(__dirname));

// Función para encontrar imágenes (con soporte extendido de formatos)
function getImagesRecursively(dir, fileList = []) {
    if (!fs.existsSync(dir)) return fileList;
    const files = fs.readdirSync(dir);
    
    for (const file of files) {
        const filePath = path.join(dir, file);
        if (fs.statSync(filePath).isDirectory()) {
            getImagesRecursively(filePath, fileList);
        } else {
            const ext = path.extname(file).toLowerCase();
            // ¡NUEVO!: Añadidos .gif, .svg y .bmp a la lista de permitidos
            if (['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.bmp'].includes(ext)) {
                fileList.push({
                    fullPath: filePath,
                    fileName: file,
                    lastModified: fs.statSync(filePath).mtime.getTime()
                });
            }
        }
    }
    return fileList;
}

// --- 1. ENDPOINT LIGERO: Solo el índice para la Sidebar ---
app.get('/api/wiki-index', (req, res) => {
    let index = [];
    
    // Función rápida que solo lee los data.json (ignora las imágenes)
    function scanIndex(currentDir, baseDir) {
        if (!fs.existsSync(currentDir)) return;
        const files = fs.readdirSync(currentDir);
        
        if (['node_modules', 'css', 'js', '.git'].includes(path.basename(currentDir))) return;

        if (files.includes('data.json')) {
            const relativePath = path.relative(baseDir, currentDir).replace(/\\/g, '/');
            try {
                const rawText = fs.readFileSync(path.join(currentDir, 'data.json'), 'utf-8');
                const data = JSON.parse(rawText);
                
                // Solo guardamos lo mínimo necesario para el menú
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

    scanIndex(__dirname, __dirname);
    res.json(index); // Devolvemos un Array ligerísimo
});

// --- 1.5 ENDPOINT: Escáner completo para la Base de Datos ---
app.get('/api/database', (req, res) => {
    let roster = [];
    
    function scanDatabase(currentDir, baseDir) {
        if (!fs.existsSync(currentDir)) return;
        const files = fs.readdirSync(currentDir);
        
        if (['node_modules', 'css', 'js', '.git'].includes(path.basename(currentDir))) return;

        if (files.includes('data.json')) {
            const relativePath = path.relative(baseDir, currentDir).replace(/\\/g, '/');
            try {
                const rawText = fs.readFileSync(path.join(currentDir, 'data.json'), 'utf-8');
                const data = JSON.parse(rawText);
                
                // Buscamos el portrait usando tu función recursiva
                let portraitUrl = null;
                const allImgs = getImagesRecursively(currentDir);
                const portImg = allImgs.find(img => img.fileName.toLowerCase().includes('portrait'));
                
                if (portImg) {
                    portraitUrl = path.relative(__dirname, portImg.fullPath).replace(/\\/g, '/');
                }

                roster.push({
                    id: relativePath,
                    baseName: path.basename(currentDir),
                    name: data.name || data.nombre || path.basename(currentDir),
                    color: data.color || data.nameColor || null, // ¡Para pintar los nombres como en tu captura!
                    portrait: portraitUrl,
                    raw: data // Mandamos el JSON entero a la RAM para poder filtrarlo luego
                });
            } catch (error) {
                console.error(`Error leyendo JSON en ${currentDir}`);
            }
        }
        
        // Seguir buceando en las carpetas
        files.forEach(file => {
            const filePath = path.join(currentDir, file);
            if (fs.statSync(filePath).isDirectory()) {
                scanDatabase(filePath, baseDir);
            }
        });
    }

    scanDatabase(path.join(__dirname, 'worlds'), __dirname); 
    res.json(roster);
});

// --- 2. ENDPOINT PESADO: Carga Diferida de un Personaje Específico ---
app.get('/api/entry', (req, res) => {
    const entryId = req.query.id; // Recibimos el id, ej: "characters/rufus"
    
    if (!entryId) return res.status(400).json({ error: "Falta el ID de la entrada" });

    const targetDir = path.join(__dirname, entryId);
    
    // Si la carpeta no existe, devolvemos un 404
    if (!fs.existsSync(targetDir) || !fs.existsSync(path.join(targetDir, 'data.json'))) {
        return res.status(404).json({ error: "Entrada no encontrada" });
    }

    // Preparamos el objeto completo
    let entry = {
        id: entryId,
        data: {},
        images: [],
        portrait: null,
        banner: null,
        references: []
    };

    // Leemos su JSON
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

    // Buscamos y ordenamos TODAS sus imágenes usando tu función getImagesRecursively
    let allImages = getImagesRecursively(targetDir);
    allImages.sort((a, b) => b.lastModified - a.lastModified);
    
    allImages.forEach(img => {
        const imgRelativeUrl = path.relative(__dirname, img.fullPath).replace(/\\/g, '/');
        const nameLower = img.fileName.toLowerCase();

        if (nameLower.includes('portrait')) {
            entry.portrait = imgRelativeUrl;
        } else if (nameLower.includes('banner')) {   // <--- AÑADE ESTA CONDICIÓN AQUÍ
            entry.banner = imgRelativeUrl;
        } else if (nameLower.includes('reference')) {
            entry.references.push(imgRelativeUrl);
        } else {
            entry.images.push(imgRelativeUrl);
        }
    });
    entry.references.sort();

    // --- NEW: Detect Advanced Style (Phase 2) ---
    entry.hasCustomStyle = false;
    try {
        const stylePath = path.join(targetDir, 'style.js');
        if (fs.existsSync(stylePath)) {
            entry.hasCustomStyle = true;
        }
    } catch (error) {}

    // Devolvemos el paquete completo
    res.json(entry);
});

// --- NUEVO: Middleware para que Express entienda los datos JSON que mande el frontend ---
app.use(express.json({ limit: '500mb' }));

// --- NUEVO ENDPOINT: Guardar datos editados ---
app.post('/api/save-entry', (req, res) => {
    // El frontend nos enviará el ID (la carpeta, ej: "characters/rufus") y los nuevos datos
    const { id, data } = req.body;

    if (!id || !data) {
        return res.status(400).json({ error: "Faltan datos o el ID de la entrada." });
    }

    try {
        // Construimos la ruta exacta al data.json de ese personaje
        const targetPath = path.join(__dirname, id, 'data.json');

        // Guardamos el archivo. 
        // El 'null, 2' sirve para que el JSON quede bonito, con saltos de línea y sangrías,
        // por si alguna vez quieres abrirlo a mano y que no sea una sola línea incomprensible.
        fs.writeFileSync(targetPath, JSON.stringify(data, null, 2), 'utf-8');

        console.log(`[Server] 💾 Personaje actualizado con éxito en: ${id}/data.json`);
        res.json({ success: true, message: "Guardado correctamente" });
        
    } catch (error) {
        console.error(`[Server] ❌ Error al intentar guardar ${id}:`, error);
        res.status(500).json({ error: "Error interno del servidor al guardar el archivo." });
    }
});

// --- NUEVO ENDPOINT: Guardar datos extra y cambios FÍSICOS de la Galería ---
app.post('/api/save-physical-gallery', (req, res) => {
    // AHORA RECIBIMOS oldImgUrl (ej: "characters/rufus/imagenes/foto.png")
    const { entryId, oldImgUrl, newFilename, metadata } = req.body;

    if (!entryId || !oldImgUrl || !newFilename) {
        return res.status(400).json({ error: "Faltan datos requeridos." });
    }

    try {
        // Obtenemos la ruta absoluta de la foto vieja
        const oldFilePath = path.join(__dirname, oldImgUrl);
        // Averiguamos en qué subcarpeta exacta estaba
        const targetDir = path.dirname(oldFilePath); 
        // Creamos la nueva ruta en esa MISMA subcarpeta
        const newFilePath = path.join(targetDir, newFilename);
        
        const oldFilename = path.basename(oldFilePath);

        // 1. RENOMBRAR EL ARCHIVO FÍSICO
        if (oldFilename !== newFilename) {
            if (fs.existsSync(oldFilePath)) {
                fs.renameSync(oldFilePath, newFilePath);
                console.log(`[Server] 🔄 Archivo renombrado: ${oldFilename} -> ${newFilename}`);
            } else {
                return res.status(404).json({ error: "El archivo de imagen original no existe en la ruta dada." });
            }
        }

        // 2. ACTUALIZAR GALLERY.JSON
        // El gallery.json siempre se guarda en la raíz del personaje (entryId)
        const entryDir = path.join(__dirname, entryId);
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
        
        // Guardamos todos los datos (incluida la Fecha de Creación Lógica)
        galleryData[newFilename].descripcion = metadata.descripcion;
        galleryData[newFilename].software = metadata.software;
        galleryData[newFilename].creation_date = metadata.creation_date;

        fs.writeFileSync(galleryJsonPath, JSON.stringify(galleryData, null, 2), 'utf-8');
        console.log(`[Server] 💾 Metadatos de galería guardados en: ${entryId}/gallery.json`);

        res.json({ success: true });

    } catch (error) {
        console.error(`[Server] ❌ Error físico en galería:`, error);
        res.status(500).json({ error: "Error interno del servidor alterando los archivos." });
    }
});

app.post('/api/save-gallery', (req, res) => {
    const { id, metadata } = req.body;

    if (!id || !metadata) {
        return res.status(400).json({ error: "Faltan datos." });
    }

    try {
        // Ruta al gallery.json dentro de la carpeta del personaje
        const targetPath = path.join(__dirname, id, 'gallery.json');
        
        fs.writeFileSync(targetPath, JSON.stringify(metadata, null, 2), 'utf-8');
        console.log(`[Server] 🖼️ Metadatos de galería guardados en: ${id}/gallery.json`);
        
        res.json({ success: true });
    } catch (error) {
        console.error(`[Server] ❌ Error guardando galería en ${id}:`, error);
        res.status(500).json({ error: "Error interno" });
    }
});

// --- TEMPORARY MIGRATION SCRIPT ---
// Run once via browser to replace simple numeric IDs with unique hashes
app.get('/api/migrate-ids', (req, res) => {
    const baseDir = path.join(__dirname, 'worlds');
    let updated = 0;

    const scanDir = (currentPath) => {
        const files = fs.readdirSync(currentPath);
        for (const file of files) {
            const fullPath = path.join(currentPath, file);
            if (fs.statSync(fullPath).isDirectory()) {
                scanDir(fullPath);
            } else if (file === 'data.json') {
                let data = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
                
                // If the id is short (like "1" or "12") or missing, generate a new hash
                if (!data.id || data.id.length < 8) {
                    data.id = crypto.randomBytes(4).toString('hex'); // Generates e.g., "4f2a9b1c"
                    fs.writeFileSync(fullPath, JSON.stringify(data, null, 2), 'utf-8');
                    updated++;
                }
            }
        }
    };

    try {
        scanDir(baseDir);
        res.json({ success: true, entriesUpdated: updated });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// --- CREADOR 1: Obtener carpetas destino disponibles ---
app.get('/api/folders', (req, res) => {
    let folders = [];
    // Escaneamos solo dentro de 'worlds' para no ensuciar
    function scanFolders(dir) {
        if (!fs.existsSync(dir)) return;
        const items = fs.readdirSync(dir);
        items.forEach(item => {
            const fullPath = path.join(dir, item);
            if (fs.statSync(fullPath).isDirectory()) {
                // Filtramos carpetas internas de entradas (como 'imagenes')
                if (!fs.existsSync(path.join(fullPath, 'data.json'))) {
                    folders.push(path.relative(__dirname, fullPath).replace(/\\/g, '/'));
                    scanFolders(fullPath); // Seguir buceando
                }
            }
        });
    }
    scanFolders(path.join(__dirname, 'worlds'));
    res.json(folders);
});

// --- CREADOR 1.5: Calculate the next available numeric ID ---
app.get('/api/next-id', (req, res) => {
    const { dir } = req.query;
    // Fallback without leading zero
    if (!dir) return res.json({ nextId: "1" });

    const parentPath = path.join(__dirname, dir);
    let maxNumericId = 0;

    if (fs.existsSync(parentPath)) {
        const siblingFolders = fs.readdirSync(parentPath);
        siblingFolders.forEach(folder => {
            const siblingDataPath = path.join(parentPath, folder, 'data.json');
            if (fs.existsSync(siblingDataPath)) {
                try {
                    const siblingData = JSON.parse(fs.readFileSync(siblingDataPath, 'utf-8'));
                    const numId = parseInt(siblingData.id, 10);
                    if (!isNaN(numId) && numId > maxNumericId) {
                        maxNumericId = numId;
                    }
                } catch (e) {}
            }
        });
    }
    
    // THE FIX: Removed .padStart(2, '0') to keep the number clean (e.g., "1", "2", "10")
    res.json({ nextId: String(maxNumericId + 1) });
});

// --- CREATOR 2: Generate base structure ---
app.post('/api/create-entry', (req, res) => {
    const { type, parentDir, folderName } = req.body;

    if (!parentDir || !folderName) return res.status(400).json({ error: "Missing data" });

    const newDirPath = path.join(__dirname, parentDir, folderName);

    if (fs.existsSync(newDirPath)) {
        return res.status(400).json({ error: "A folder with this name already exists at the destination." });
    }

    try {
        fs.mkdirSync(newDirPath, { recursive: true });
        fs.mkdirSync(path.join(newDirPath, 'images'), { recursive: true });

        const templateFolder = type === 'character' ? 'blankchar' : 'blanklog';
        const templatePath = path.join(__dirname, 'resources', templateFolder, 'data.json');
        
        let data = {};
        if (fs.existsSync(templatePath)) {
            data = JSON.parse(fs.readFileSync(templatePath, 'utf-8'));
        }

        // NEW: Generate the immutable ID automatically. No numeric sequence needed.
        data.id = crypto.randomBytes(4).toString('hex');
        
        // Use capitalized folder name as base name (e.g. sunlion -> Sunlion)
        data.name = folderName.charAt(0).toUpperCase() + folderName.slice(1);
        data.type = type;

        fs.writeFileSync(path.join(newDirPath, 'data.json'), JSON.stringify(data, null, 2), 'utf-8');

        res.json({ success: true, path: `${parentDir}/${folderName}` });
    } catch (error) {
        console.error("[Server] Error creating entry:", error);
        res.status(500).json({ error: "Internal error creating files" });
    }
});


// --- CREATOR 3: Bulk image upload (Base64) ---
app.post('/api/upload-bulk', (req, res) => {
    const { targetPath, images } = req.body;
    
    if (!targetPath || !images || !Array.isArray(images)) {
        return res.status(400).json({ error: "Invalid data" });
    }

    const dir = path.join(__dirname, targetPath);
    
    // THE FIX: If the directory doesn't exist, create it instead of throwing an error
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }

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

app.post('/api/open-folder', (req, res) => {
    const { targetPath } = req.body;
    if (!targetPath) return res.status(400).json({ error: "Missing path" });

    const dir = path.join(__dirname, targetPath);
    
    // Create the directory if it doesn't exist to prevent crashes
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    // Determine the correct command based on the Operating System
    let command = '';
    if (process.platform === 'win32') {
        // THE FIX: Windows prevents background apps from stealing focus. 
        // We use PowerShell to explicitly force a new Explorer process in the foreground.
        command = `powershell.exe -Command "Start-Process explorer.exe -ArgumentList '\\"${dir}\\"' -WindowStyle Normal"`;
    } else if (process.platform === 'darwin') {
        command = `open "${dir}"`;           // macOS
    } else {
        command = `xdg-open "${dir}"`;       // Linux
    }

    // Execute the OS command
    exec(command, (err) => {
        if (err) {
            console.error("[Server] Error opening folder:", err);
            return res.status(500).json({ error: "Could not open folder" });
        }
        res.json({ success: true });
    });
});

// --- SUPERVISOR: Build Global Dictionary ---
// Run once via browser to generate resources/global-index.json
app.get('/api/build-dictionary', (req, res) => {
    const baseDir = path.join(__dirname, 'worlds');
    const resourcesDir = path.join(__dirname, 'resources');
    const dictPath = path.join(resourcesDir, 'global-index.json');
    
    let dictionary = {};

    // Ensure resources folder exists
    if (!fs.existsSync(resourcesDir)) {
        fs.mkdirSync(resourcesDir, { recursive: true });
    }

    const scanDir = (currentPath) => {
        const files = fs.readdirSync(currentPath);
        for (const file of files) {
            const fullPath = path.join(currentPath, file);
            
            if (fs.statSync(fullPath).isDirectory()) {
                scanDir(fullPath); // Recursive call for subfolders
            } else if (file === 'data.json') {
                let data = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
                
                // The key is the folder name in lowercase
                const folderName = path.basename(currentPath).toLowerCase();
                
                if (data.id) {
                    // We save the ID, the properly capitalized name, and the relative path for easy linking
                    // e.g. "worlds/darksuun/characters/sunlion"
                    const relativePath = currentPath.split(path.sep).join('/').split('worlds/')[1];
                    
                    dictionary[folderName] = {
                        id: data.id,
                        name: data.name,
                        path: `worlds/${relativePath}`
                    };
                }
            }
        }
    };

    try {
        scanDir(baseDir);
        fs.writeFileSync(dictPath, JSON.stringify(dictionary, null, 2), 'utf-8');
        res.json({ 
            success: true, 
            message: "Dictionary built successfully", 
            entries: Object.keys(dictionary).length 
        });
    } catch (e) {
        console.error("[Server] Error building dictionary:", e);
        res.status(500).json({ error: e.message });
    }
});

// --- SUPERVISOR: Fetch Global Dictionary ---
app.get('/api/dictionary', (req, res) => {
    const dictPath = path.join(__dirname, 'resources', 'global-index.json');
    if (fs.existsSync(dictPath)) {
        res.sendFile(dictPath);
    } else {
        res.json({}); // Return empty if it doesn't exist yet
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`\n=========================================`);
    console.log(`Server is running!`);
    console.log(`allocated instance: http://localhost:${PORT}`);
    console.log(`=========================================\n`);
});