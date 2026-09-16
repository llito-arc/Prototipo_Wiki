/**
 * SUPERVISOR MODULE
 * Auto-links known entities in text based on the global dictionary.
 */
const Supervisor = {
    dictionary: {},
    isLoaded: false,

    // 1. Download the dictionary from the server when the app starts
    async init() {
        try {
            const res = await fetch('/api/dictionary');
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

        // Get all keys sorted by length (longest first, so "High Citadel" is checked before "High")
        const keys = Object.keys(this.dictionary).sort((a, b) => b.length - a.length);
        if (keys.length === 0) return text;

        // Build a Regex that looks for an optional '\' followed by any dictionary key
        // \b ensures we only match whole words (not "Sunlion" inside "Sunlionson")
        const escapedKeys = keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        const pattern = new RegExp(`(\\\\?)\\b(${escapedKeys.join('|')})\\b`, 'gi');

        // The temporary blacklist for THIS specific block of text
        const blacklist = new Set();

        return text.replace(pattern, (match, escapeChar, word) => {
            const lowerWord = word.toLowerCase();
            const entry = this.dictionary[lowerWord];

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
            
            // We use a specific class 'wiki-link' and store the path in a data attribute
            return `<a href="javascript:void(0)" class="wiki-link" data-path="${entry.path}" style="color: var(--accent, #4da6ff); text-decoration: none; border-bottom: 1px dotted var(--accent, #4da6ff); font-weight: bold; transition: opacity 0.2s;" onmouseover="this.style.opacity='0.8'" onmouseout="this.style.opacity='1'">${word}</a>`;
        });
    }
};