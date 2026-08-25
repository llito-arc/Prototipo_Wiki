/**
 * THEME MANAGER MODULE
 * Handles the 3-phase dynamic styling system (Global > Advanced > Simple > Default).
 */
const ThemeManager = {
    currentScript: null,

    applyTheme(entry) {
        // 1. Clean up the previous theme before applying a new one
        this.resetTheme();

        const data = entry.data || {};

        // PHASE 3: Global Style (Highest Priority)
        // Checks if the JSON has a field like: "global_style": "/resources/themes/dark_fantasy.js"
        if (data.global_style) {
            console.log(`[Theme] Phase 3: Loading Global Style -> ${data.global_style}`);
            this.loadDynamicScript(data.global_style);
            return;
        }

        // PHASE 2: Advanced Local Style (style.js inside the entry's folder)
        if (entry.hasCustomStyle) {
            console.log(`[Theme] Phase 2: Loading Advanced Local Style -> ${entry.id}/style.js`);
            // Creates a path like "/characters/rufus/style.js"
            this.loadDynamicScript(`/${entry.id}/style.js`);
            return;
        }

        // PHASE 1: Simple Palette
        // Checks if the JSON has a palette array: "palette": ["#ff0000", "#00ff00"]
        if (data.palette && Array.isArray(data.palette) && data.palette.length > 0) {
            console.log(`[Theme] Phase 1: Applying Simple Palette`);
            this.applySimplePalette(data.palette);
            return;
        }

        // PHASE 0: Default
        console.log(`[Theme] Phase 0: Using Default Base Theme`);
        // Do nothing, resetTheme() already set the default colors.
    },

    resetTheme() {
        if (typeof window.unmountCustomTheme === 'function') {
            window.unmountCustomTheme();
            window.unmountCustomTheme = undefined; 
        }

        // Simplemente borramos la etiqueta <style> dinámica. 
        // Todo volverá a la Fase 0 automáticamente.
        const styleTag = document.getElementById('dynamic-theme-vars');
        if (styleTag) styleTag.remove();
    },

    injectThemeVars(vars) {
        let styleTag = document.getElementById('dynamic-theme-vars');
        if (!styleTag) {
            styleTag = document.createElement('style');
            styleTag.id = 'dynamic-theme-vars';
            document.head.appendChild(styleTag);
        }
        
        let css = `.theme-target {\n`;
        for (const [key, value] of Object.entries(vars)) {
            if (value) css += `    ${key}: ${value};\n`;
        }
        css += `}\n`;
        
        styleTag.innerHTML = css;
    },

    async loadDynamicScript(scriptPath) {
        try {
            // Descargamos el archivo como texto plano
            const response = await fetch(`${scriptPath}?t=${new Date().getTime()}`);
            if (response.ok) {
                const code = await response.text();
                // MAGIA: new Function() crea una "burbuja" aislada automáticamente
                // El código se ejecuta de forma segura sin contaminar el entorno global
                const executeTheme = new Function(code);
                executeTheme();
            }
        } catch (error) {
            console.error("[Theme] Error cargando script dinámico:", error);
        }
    },

    applySimplePalette(palette) {
        this.injectThemeVars({
            '--bg-dark': palette[0],
            '--bg-panel': palette[1],
            '--accent': palette[2],
            '--text-main': palette[3],
            '--border': palette[4],
            '--text-value': palette[5]
        });
    }
};