/**
 * ====================================================================
 * CORE APPLICATION CONTROLLER & CLIENT-SIDE ROUTER
 * ====================================================================
 * Handles initialization, global state, dynamic template delegation,
 * and view lifecycle management.
 */

// Global state container
window.wikiData = {};

// ====================================================================
// 1. ROUTE DEFINITIONS & TEMPLATE REGISTRY
// ====================================================================

/**
 * Registry for static full-page templates (independent pages).
 * To add a new static page, simply register its hash and render callback here.
 */
const staticRoutes = {
    'home': (container) => {
        if (typeof HomeTemplate !== 'undefined') {
            HomeTemplate.render(container);
        }
    },
    'database': (container) => {
        if (typeof DatabaseTemplate !== 'undefined') {
            DatabaseTemplate.render(container);
        }
    }
};

/**
 * Registry for dynamic content templates (data-driven entries).
 * Maps entry 'type' values from data.json to their respective page renderers.
 */
const dynamicTemplateHandlers = {
    'character': (container, entry) => {
        // ¡EL FIX!: Devolvemos el control a tu función original que ya sabía 
        // cómo manejar y desempaquetar correctamente los datos de los personajes.
        if (typeof UIRenderer !== 'undefined') {
            UIRenderer.showEntry(entry);
        }
    },
    'lore': (container, entry) => {
        if (typeof LoreTemplate !== 'undefined') {
            LoreTemplate.render(container, entry);
        }
    },
    'location': (container, entry) => {
        if (typeof LoreTemplate !== 'undefined') {
            LoreTemplate.render(container, entry);
        }
    }
    // Fácilmente ampliable: 'item', 'faction', 'event', etc.
};

// ====================================================================
// 2. VIEW LIFECYCLE & ROUTING ENGINE
// ====================================================================

/**
 * Switches visibility between the primary layout containers.
 * @param {'welcome' | 'entryView'} activeViewId - Container to make visible.
 */
function setVisibleContainer(activeViewId) {
    const welcomeEl = document.getElementById('welcome');
    const entryViewEl = document.getElementById('entryView');

    if (activeViewId === 'welcome') {
        if (welcomeEl) welcomeEl.classList.remove('hidden');
        if (entryViewEl) entryViewEl.classList.add('hidden');
    } else {
        if (welcomeEl) welcomeEl.classList.add('hidden');
        if (entryViewEl) entryViewEl.classList.remove('hidden');
    }
}

/**
 * Main router handler executed on initial load and on hash change events.
 */
async function handleRoute() {
    const rawHash = window.location.hash.substring(1);
    const hash = (!rawHash || rawHash === '') ? 'home' : rawHash;

    // --- CASE A: STATIC TOP-LEVEL ROUTES (Home, Database, etc.) ---
    if (staticRoutes[hash]) {

        if (typeof ThemeManager !== 'undefined') {
            ThemeManager.resetTheme();
        }

        setVisibleContainer('welcome');
        const viewContainer = document.getElementById('welcome');
        staticRoutes[hash](viewContainer);
        return;
    }

    // --- CASE B: DYNAMIC CONTENT ENTRIES (Fetching from API) ---
    try {
        const response = await fetch(`/api/entry?id=${encodeURIComponent(hash)}`);

        if (response.ok) {
            const entry = await response.json();

            // Apply contextual theme (palettes, canvas styles, or reset to base)
            if (typeof ThemeManager !== 'undefined') {
                ThemeManager.applyTheme(entry);
            }

            setVisibleContainer('entryView');
            const viewContainer = document.getElementById('entryView');

            // Resolve appropriate template based on data type
            const entryType = (entry.data && entry.data.type) ? entry.data.type : 'character';
            const renderHandler = dynamicTemplateHandlers[entryType] || dynamicTemplateHandlers['character'];

            renderHandler(viewContainer, entry);
        } else {
            console.warn(`[Router] Entry not found: "${hash}". Falling back to home.`);
            fallbackToHome();
        }
    } catch (error) {
        console.error(`[Router] Network or server error loading entry "${hash}":`, error);
        fallbackToHome();
    }
}

/**
 * Graceful fallback when an entry cannot be found or an error occurs.
 */
function fallbackToHome() {
    if (typeof ThemeManager !== 'undefined') {
        ThemeManager.resetTheme();
    }
    window.location.hash = 'home';
}

// ====================================================================
// 3. APPLICATION INITIALIZATION
// ====================================================================

document.addEventListener('DOMContentLoaded', async () => {
    try {
        // 1. Fetch lightweight index for the navigation tree
        const response = await fetch(`/api/wiki-index?t=${Date.now()}`);
        if (!response.ok) throw new Error(`HTTP error ${response.status}`);
        
        const wikiIndex = await response.json();

        // 2. Render sidebar navigation
        if (typeof Sidebar !== 'undefined') {
            Sidebar.render(wikiIndex);
        }

        // 3. Bind route listener and trigger initial route
        window.addEventListener('hashchange', handleRoute);
        handleRoute();

    } catch (error) {
        console.error('[App] Failed to connect to local server:', error);
        const welcomeEl = document.getElementById('welcome');
        if (welcomeEl) {
            welcomeEl.innerHTML = `
                <div style="padding: 40px; text-align: center;">
                    <h2 style="color: #ef4444; margin-bottom: 10px;">Error de Conexión</h2>
                    <p style="color: #888;">Asegúrate de que el servidor Node.js está funcionando en la terminal.</p>
                </div>
            `;
        }
    }
});