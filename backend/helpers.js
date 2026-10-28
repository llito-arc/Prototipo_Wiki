const fs = require('fs');
const path = require('path');

// --- HELPER 1: Find images (with extended extension support) ---
function getImagesRecursively(dir, fileList = []) {
    if (!fs.existsSync(dir)) return fileList;
    const files = fs.readdirSync(dir);
    
    for (const file of files) {
        const filePath = path.join(dir, file);
        if (fs.statSync(filePath).isDirectory()) {
            getImagesRecursively(filePath, fileList);
        } else {
            const ext = path.extname(file).toLowerCase();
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

// --- HELPER 2: Rebuild Global Dictionary ---
function rebuildGlobalDictionary(rootDir) {
    const baseDir = path.join(rootDir, 'worlds');
    const resourcesDir = path.join(rootDir, 'resources');
    const dictPath = path.join(resourcesDir, 'global-index.json');
    let dictionary = {};

    if (!fs.existsSync(resourcesDir)) fs.mkdirSync(resourcesDir, { recursive: true });

    const scanDir = (currentPath) => {
        if (!fs.existsSync(currentPath)) return;
        const files = fs.readdirSync(currentPath);
        for (const file of files) {
            const fullPath = path.join(currentPath, file);
            
            if (fs.statSync(fullPath).isDirectory()) {
                scanDir(fullPath);
            } else if (file === 'data.json') {
                try {
                    let data = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
                    if (data.id) {
                        const relativePath = currentPath.split(path.sep).join('/').split('worlds/')[1];
                        const fullRelPath = `worlds/${relativePath}`;
                        const dictEntry = { id: data.id, name: data.name, path: fullRelPath };
                        
                        // NEW: Map the hash ID and the full path directly so lookups by ID work
                        dictionary[data.id] = dictEntry;
                        dictionary[data.id.toLowerCase()] = dictEntry;
                        dictionary[fullRelPath.toLowerCase()] = dictEntry;

                        // Map folder name and character name to the entry
                        dictionary[path.basename(currentPath).toLowerCase()] = dictEntry;
                        if (data.name) dictionary[data.name.toLowerCase()] = dictEntry;

                        // Map all aliases to the entry
                        if (data.aliases) {
                            let aliasesArray = [];
                            if (Array.isArray(data.aliases)) {
                                aliasesArray = data.aliases;
                            } else if (typeof data.aliases === 'string') {
                                aliasesArray = data.aliases.split(',').map(s => s.trim());
                            }
                            
                            aliasesArray.forEach(alias => {
                                if (alias && alias !== '') {
                                    dictionary[alias.toLowerCase()] = dictEntry;
                                }
                            });
                        }
                    }
                } catch(e) {
                    console.error("[Scanner] Error reading JSON at", fullPath);
                }
            }
        }
    };

    scanDir(baseDir);
    fs.writeFileSync(dictPath, JSON.stringify(dictionary, null, 2), 'utf-8');
    console.log(`[Dictionary] Successfully rebuilt index with ${Object.keys(dictionary).length} keys.`);
    return dictionary;
}

// Export functions for use in other modules
module.exports = {
    getImagesRecursively,
    rebuildGlobalDictionary
};