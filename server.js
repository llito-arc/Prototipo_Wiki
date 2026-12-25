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
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// --- IMPORT ROUTE MODULES ---
const readwriteRoutes = require('./backend/readwrite');
const filemanagerRoutes = require('./backend/filemanager');
const systemRoutes = require('./backend/system');

// --- CONNECT ROUTES TO SERVER ---
app.use('/api', readwriteRoutes);
app.use('/api', filemanagerRoutes);
app.use('/api', systemRoutes);

// --- LIVE RELOAD (SERVER-SENT EVENTS) ---
let clients = [];
app.get('/api/live-reload', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    clients.push(res);
    req.on('close', () => { clients = clients.filter(client => client !== res); });
});

const notifyClients = () => {
    clients.forEach(client => client.write(`data: reload\n\n`));
};

// --- FILE WATCHER IMPLEMENTATION ---
let rebuildTimeout;

const watcher = chokidar.watch(path.join(__dirname, 'worlds'), {
    persistent: true,
    ignoreInitial: true,
    ignorePermissionErrors: true,
    usePolling: true,           // Releases Windows directory handles so you can delete/rename folders
    interval: 1000,             // Checks for changes every 1 second
    binaryInterval: 3000,       // Slower polling for any binary files
    ignored: /[\/\\]images([\/\\]|$)/, // Skips polling artwork folders since triggerRebuild only needs data.json & dirs
    awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 100 }
});

const triggerRebuild = (event, changedPath) => {
    if (changedPath.endsWith('data.json') || event.includes('Directory')) {
        clearTimeout(rebuildTimeout);
        // We use a 1.5-second delay to ensure Windows has fully finished deleting/creating files
        rebuildTimeout = setTimeout(() => {
            console.log(`[Watcher] ${event} detected. Rebuilding dictionary...`);
            rebuildGlobalDictionary(__dirname);
            notifyClients(); // Ping the browser to refresh!
        }, 1500);
    }
};

watcher
    .on('add', (filePath) => triggerRebuild('File addition', filePath))
    .on('change', (filePath) => triggerRebuild('File change', filePath))
    .on('unlink', (filePath) => triggerRebuild('File deletion', filePath))
    .on('addDir', (dirPath) => triggerRebuild('Directory addition', dirPath))
    .on('unlinkDir', (dirPath) => triggerRebuild('Directory deletion', dirPath))
    .on('error', error => console.log(`[Watcher] Handled file lock gracefully: ${error.message}`));
    
// --- START SERVER ---
app.listen(PORT, () => {
    console.log(`\n=========================================`);
    console.log(`Server is running!`);
    console.log(`Allocated instance: http://localhost:${PORT}`);
    console.log(`=========================================\n`);
});