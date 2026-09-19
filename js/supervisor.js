/**
 * SUPERVISOR MODULE
 * Auto-links known entities in text based on the global dictionary.
 */
const Supervisor = {
    dictionary: {},
    isLoaded: false,

    // 1. Descargamos el diccionario (¡Saltándonos la caché!)
    async init() {
        try {
            // FIX 1: Añadimos '?t=Date.now()' para forzar al navegador a descargar siempre la última versión
            const res = await fetch(`/api/dictionary?t=${Date.now()}`);
            if (res.ok) {
                this.dictionary = await res.json();
                this.isLoaded = true;
                console.log("[Supervisor] Global dictionary loaded. Entries:", Object.keys(this.dictionary).length);
            }
        } catch (e) {
            console.error("[Supervisor] Failed to load dictionary", e);
        }
    },

    // 2. The Scanner: pass any text through here before rendering it
    parseText(text) {
        if (!this.isLoaded || !text) return text || '';

        // FIX 2: Limpiamos las claves por si tienen espacios fantasma y quitamos vacíos
        const keys = Object.keys(this.dictionary)
            .map(k => k.trim())
            .filter(k => k.length > 0);

        // Eliminamos posibles duplicados y ordenamos de más largo a más corto
        const uniqueKeys = [...new Set(keys)].sort((a, b) => b.length - a.length);

        if (uniqueKeys.length === 0) return text;

        const escapedKeys = uniqueKeys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        
        // FIX 3: El límite de palabra definitivo con soporte Unicode.
        // (?<!\p{L}) asegura que no haya una letra justo antes.
        // (?!\p{L}) asegura que no haya una letra justo después.
        // La 'u' al final activa el modo Unicode (arregla tildes y eñes).
        const pattern = new RegExp(`(\\\\?)(?<!\\p{L})(${escapedKeys.join('|')})(?!\\p{L})`, 'giu');

        const blacklist = new Set();

        return text.replace(pattern, (match, escapeChar, word) => {
            const lowerWord = word.toLowerCase().trim(); // Nos aseguramos de que coincida exacto
            const entry = this.dictionary[lowerWord];

            if (!entry) return word; // Prevención de errores por si no encuentra la clave

            // RULE 1: If it has the escape character (\Fulgor), strip the '\' and do NOT link it
            if (escapeChar === '\\') {
                return word; 
            }

            // RULE 2: If we already linked this word in this text block, leave it as plain text
            if (blacklist.has(lowerWord)) {
                return word;
            }

            // RULE 3: First time seeing it! Add to blacklist and create the clickable link
            blacklist.add(lowerWord);
            
            return `<a href="javascript:void(0)" class="wiki-link" data-path="${entry.path}" style="color: var(--accent, #4da6ff); text-decoration: none; border-bottom: 1px dotted var(--accent, #4da6ff); font-weight: bold; transition: opacity 0.2s;" onmouseover="this.style.opacity='0.8'" onmouseout="this.style.opacity='1'">${word}</a>`;
        });
    }
};