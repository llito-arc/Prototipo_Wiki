const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { exec } = require('child_process');
const { rebuildGlobalDictionary } = require('./helpers');

const router = express.Router();
const rootDir = path.join(__dirname, '..');

// --- TEMPORARY MIGRATION SCRIPT ---
router.get('/migrate-ids', (req, res) => {
    const baseDir = path.join(rootDir, 'worlds');
    let updated = 0;

    const scanDir = (currentPath) => {
        const files = fs.readdirSync(currentPath);
        for (const file of files) {
            const fullPath = path.join(currentPath, file);
            if (fs.statSync(fullPath).isDirectory()) {
                scanDir(fullPath);
            } else if (file === 'data.json') {
                let data = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
                if (!data.id || data.id.length < 8) {
                    data.id = crypto.randomBytes(4).toString('hex');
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

// --- ABRIR CARPETA EN EL EXPLORADOR DE WINDOWS ---
router.post('/open-folder', (req, res) => {
    const { targetPath } = req.body;
    if (!targetPath) return res.status(400).json({ error: "Missing path" });

    const dir = path.join(rootDir, targetPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    let command = '';
    if (process.platform === 'win32') {
        command = `powershell.exe -Command "Start-Process explorer.exe -ArgumentList '\\"${dir}\\"' -WindowStyle Normal"`;
    } else if (process.platform === 'darwin') {
        command = `open "${dir}"`;
    } else {
        command = `xdg-open "${dir}"`;
    }

    exec(command, (err) => {
        if (err) {
            console.error("[Server] Error opening folder:", err);
            return res.status(500).json({ error: "Could not open folder" });
        }
        res.json({ success: true });
    });
});

// --- SUPERVISOR: Build Global Dictionary Manualmente ---
router.get('/build-dictionary', (req, res) => {
    try {
        const dict = rebuildGlobalDictionary(rootDir);
        res.json({ success: true, message: "Dictionary built", entries: Object.keys(dict).length });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// --- SUPERVISOR: Fetch Global Dictionary para el Frontend ---
router.get('/dictionary', (req, res) => {
    const dictPath = path.join(rootDir, 'resources', 'global-index.json');
    if (fs.existsSync(dictPath)) {
        res.sendFile(dictPath);
    } else {
        res.json({}); 
    }
});

// --- RESTART SERVER ALGORITHM ---
router.post('/restart', (req, res) => {
    console.log("[Server] Restart command received from frontend. Rebooting...");
    res.json({ success: true });
    // Give the server 500ms to send the success message to the browser, then kill the process.
    // The launch.bat file will instantly catch the exit and boot it back up.
    setTimeout(() => process.exit(0), 500); 
});

module.exports = router;