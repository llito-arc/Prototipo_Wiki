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
        if (data.global_style) {
            console.log(`[Theme] Phase 3: Loading Global Style -> ${data.global_style}`);
            this.loadDynamicScript(data.global_style);
            return;
        }

        // PHASE 2: Advanced Local Style (style.js inside the entry's folder)
        if (entry.hasCustomStyle) {
            const folderStr = entry.folderPath || entry.id;
            console.log(`[Theme] Phase 2: Loading Advanced Local Style -> ${folderStr}/style.js`);
            this.loadDynamicScript(`/${folderStr}/style.js`);
            return;
        }

        // PHASE 1: Simple Palette
        if (data.palette && Array.isArray(data.palette) && data.palette.length > 0) {
            console.log(`[Theme] Phase 1: Applying Simple Palette`);
            this.applySimplePalette(data.palette);
            return;
        }

        // PHASE 0: Default
        console.log(`[Theme] Phase 0: Using Default Base Theme`);
    },

    resetTheme() {
        if (typeof window.unmountCustomTheme === 'function') {
            window.unmountCustomTheme();
            window.unmountCustomTheme = undefined; 
        }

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
            const response = await fetch(`${scriptPath}?t=${new Date().getTime()}`);
            if (response.ok) {
                const code = await response.text();
                const executeTheme = new Function(code);
                executeTheme();
            }
        } catch (error) {
            console.error("[Theme] Error cargando script dinámico:", error);
        }
    },

    applySimplePalette(palette) {
        // Asignamos las variables usando el Array, pero añadiendo un color por defecto (||)
        // Esto evita que el CSS colapse si el array del JSON solo tiene 2 o 3 colores en lugar de 6.
        this.injectThemeVars({
            '--bg-dark':    palette[0] || '#0a0a0a', // Índice 0: Fondo base de toda la pantalla
            '--bg-panel':   palette[1] || '#1e1e1e', // Índice 1: Fondo de las tarjetas/secciones de contenido
            '--accent':     palette[2] || '#4caf50', // Índice 2: Títulos, botones, bordes importantes
            '--text-main':  palette[3] || '#eeeeee', // Índice 3: Color principal de los párrafos
            '--border':     palette[4] || '#333333', // Índice 4: Líneas divisorias sutiles
            '--text-value': palette[5] || palette[2] || '#ffffff' // Índice 5: Números/Estadísticas (usa el acento si falta)
        });
    }
};