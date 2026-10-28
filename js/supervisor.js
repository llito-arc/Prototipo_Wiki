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

        // Filter out raw folder paths (containing '/') and exact hex IDs from prose text matching
        const keys = Object.keys(this.dictionary)
            .map(k => k.trim())
            .filter(k => k.length > 0 && !k.includes('/') && this.dictionary[k]?.id?.toLowerCase() !== k.toLowerCase());

        const uniqueKeys = [...new Set(keys)].sort((a, b) => b.length - a.length);

        if (uniqueKeys.length === 0) return text;

        const escapedKeys = uniqueKeys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        const pattern = new RegExp(`(\\\\?)(?<!\\p{L})(${escapedKeys.join('|')})(?!\\p{L})`, 'giu');

        const blacklist = new Set();

        return text.replace(pattern, (match, escapeChar, word) => {
            const lowerWord = word.toLowerCase().trim();
            const entry = this.dictionary[lowerWord];

            if (!entry) return word;
            if (escapeChar === '\\') return word;
            if (blacklist.has(lowerWord)) return word;

            blacklist.add(lowerWord);
            
            // Route using entry.id instead of entry.path
            return `<a href="javascript:void(0)" class="wiki-link" data-path="${entry.id}" style="color: var(--accent, #4da6ff); text-decoration: none; border-bottom: 1px dotted var(--accent, #4da6ff); font-weight: bold; transition: opacity 0.2s;" onmouseover="this.style.opacity='0.8'" onmouseout="this.style.opacity='1'">${word}</a>`;
        });
    }
};