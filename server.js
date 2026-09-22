/**
 * LOCAL SERVER FOR WIKI PROTOTYPE
 * Serves static files, routes API requests, and watches for file changes.
 */
const express = require('express');
const path = require('path');
const chokidar = require('chokidar');
const { rebuildGlobalDictionary } = require('./backend/helpers');

const app = express();
const PORT = 3000;

// --- MIDDLEWARE CONFIGURATION ---
app.use(express.static(__dirname));
app.use(express.json({ limit: '500mb' }));

// --- IMPORT ROUTE MODULES ---
const readwriteRoutes = require('./backend/readwrite');
const filemanagerRoutes = require('./backend/filemanager');
const systemRoutes = require('./backend/system');

// --- CONNECT ROUTES TO SERVER ---
app.use('/api', readwriteRoutes);
app.use('/api', filemanagerRoutes);
app.use('/api', systemRoutes);

// --- FILE WATCHER IMPLEMENTATION ---
let rebuildTimeout;

// Watch the entire 'worlds' directory for any changes
const watcher = chokidar.watch(path.join(__dirname, 'worlds'), {
    persistent: true,
    ignoreInitial: true // Prevents rebuilding the dictionary for every file on startup
});

const triggerRebuild = (event, changedPath) => {
    // Only rebuild if the changed file is a data.json file
    if (changedPath.endsWith('data.json')) {
        clearTimeout(rebuildTimeout);
        // Use a 1-second debounce so saving multiple files quickly only rebuilds once
        rebuildTimeout = setTimeout(() => {
            console.log(`[Watcher] ${event} detected in ${path.basename(changedPath)}. Rebuilding dictionary...`);
            rebuildGlobalDictionary(__dirname);
        }, 1000);
    }
};

// Listen for file additions, modifications, and deletions
watcher
    .on('add', (filePath) => triggerRebuild('File addition', filePath))
    .on('change', (filePath) => triggerRebuild('File change', filePath))
    .on('unlink', (filePath) => triggerRebuild('File deletion', filePath));

// --- START SERVER ---
app.listen(PORT, () => {
    console.log(`\n=========================================`);
    console.log(`Server is running!`);
    console.log(`Allocated instance: http://localhost:${PORT}`);
    console.log(`=========================================\n`);
});