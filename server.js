/**
 * LOCAL SERVER FOR WIKI PROTOTYPE
 * Serves static files and routes API requests to modular backend controllers.
 */
const express = require('express');
const app = express();
const PORT = 3000;

// --- CONFIGURACIÓN DE MIDDLEWARE ---
// Sirve la carpeta raíz para que HTML, CSS y JS estén accesibles
app.use(express.static(__dirname));
// Permite que Express entienda JSONs pesados (hasta 500mb para imágenes en base64)
app.use(express.json({ limit: '500mb' }));

// --- IMPORTAR MÓDULOS DE RUTAS ---
const readwriteRoutes = require('./backend/readwrite');
const filemanagerRoutes = require('./backend/filemanager');
const systemRoutes = require('./backend/system');

// --- CONECTAR RUTAS AL SERVIDOR ---
app.use('/api', readwriteRoutes);
app.use('/api', filemanagerRoutes);
app.use('/api', systemRoutes);

// --- ARRANCAR EL SERVIDOR ---
app.listen(PORT, () => {
    console.log(`\n=========================================`);
    console.log(`Server is running!`);
    console.log(`allocated instance: http://localhost:${PORT}`);
    console.log(`=========================================\n`);
});