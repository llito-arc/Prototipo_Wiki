/**
 * ====================================================================
 * CORE APPLICATION CONTROLLER & CLIENT-SIDE ROUTER
 * ====================================================================
 * Centralizes navigation, global state, and template delegation.
 */

window.wikiData = {};

// ====================================================================
// 1. TEMPLATE REGISTRY
// ====================================================================

const staticRoutes = {
    'home': (container) => {
        if (typeof HomeTemplate !== 'undefined') HomeTemplate.render(container);
    },
    'database': (container, query) => {
        let filter = '';
        if (query && query.startsWith('filter=')) {
            filter = decodeURIComponent(query.split('=')[1]);
        }
        if (typeof DatabaseTemplate !== 'undefined') DatabaseTemplate.render(container, { defaultFilter: filter });
    }
};

// The router assigns templates cleanly and uniformly
const dynamicTemplateHandlers = {
    'character': (container, entry) => {
        if (typeof CharacterTemplate !== 'undefined') {
            container.innerHTML = ''; 
            // Characters use original order: (data, container)
            CharacterTemplate.render(entry, container); 
        }
    },
    'lore': (container, entry) => {
        if (typeof LoreTemplate !== 'undefined') {
            container.innerHTML = '';
            // Lore uses reverse order: (container, data)
            LoreTemplate.render(entry, container);
        }
    },
    'location': (container, entry) => {
        if (typeof LoreTemplate !== 'undefined') {
            container.innerHTML = '';
            LoreTemplate.render(entry, container);
        }
    },
    'world': (container, entry) => {
        if (typeof TimelineTemplate !== 'undefined') {
            container.innerHTML = '';
            TimelineTemplate.render(entry, container);
        }
    },
    'timeline': (container, entry) => {
        if (typeof TimelineTemplate !== 'undefined') {
            container.innerHTML = '';
            TimelineTemplate.render(entry, container);
        }
    }
};

// ====================================================================
// 2. ROUTING ENGINE & VIEWS
// ====================================================================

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

async function handleRoute() {
    const rawHash = window.location.hash.substring(1);
    // Split the hash to separate the page name from the filter query
    const [hashPath, queryString] = rawHash.split('?');
    const hash = (!hashPath || hashPath === '') ? 'home' : hashPath;

    // --- CASE A: STATIC ROUTES (Home, Database) ---
    if (staticRoutes[hash]) {
        if (typeof ThemeManager !== 'undefined') ThemeManager.resetTheme();
        
        setVisibleContainer('welcome');
        const viewContainer = document.getElementById('welcome');
        viewContainer.innerHTML = ''; 
        
        // Pass the query string into the static route
        staticRoutes[hash](viewContainer, queryString);
        return;
    }

    // --- CASE B: DYNAMIC CONTENT (Characters, Lore, etc.) ---
    try {
        const response = await fetch(`/api/entry?id=${encodeURIComponent(hash)}`);

        if (response.ok) {
            const entry = await response.json();

            // 1. Apply the theme once from here
            if (typeof ThemeManager !== 'undefined') ThemeManager.applyTheme(entry);

            // 2. Prepare the container
            setVisibleContainer('entryView');
            const viewContainer = document.getElementById('entryView');

            // 3. Render directly using the appropriate template
            const entryType = (entry.data && entry.data.type) ? entry.data.type.toLowerCase() : 'character';
            const renderHandler = dynamicTemplateHandlers[entryType] || dynamicTemplateHandlers['character'];

            renderHandler(viewContainer, entry);
        } else {
            console.warn(`[Router] Entry not found: "${hash}". Redirecting to home.`);
            fallbackToHome();
        }
    } catch (error) {
        console.error(`[Router] Network or server error loading "${hash}":`, error);
        fallbackToHome();
    }
}

function fallbackToHome() {
    if (typeof ThemeManager !== 'undefined') ThemeManager.resetTheme();
    window.location.hash = 'home';
}

// ====================================================================
// 3. APPLICATION INITIALIZATION & LIVE RELOAD
// ====================================================================

document.addEventListener('DOMContentLoaded', async () => {
    // Wait for the dictionary to build before booting the app
    if (typeof Supervisor !== 'undefined') await Supervisor.init();

    try {
        const response = await fetch(`/api/wiki-index?t=${Date.now()}`);
        if (!response.ok) throw new Error(`HTTP error ${response.status}`);
        
        const wikiIndex = await response.json();

        if (typeof Sidebar !== 'undefined') Sidebar.render(wikiIndex);

        window.addEventListener('hashchange', handleRoute);
        handleRoute();

        // --- LISTEN FOR LIVE UPDATES (SERVER-SENT EVENTS) ---
        const liveReloadStream = new EventSource('/api/live-reload');
        liveReloadStream.onmessage = async (event) => {
            if (event.data === 'reload') {
                console.log("[App] Background changes detected. Updating UI silently...");
                
                // 1. SILENT SIDEBAR REFRESH: Fetch the new index and redraw the menu
                try {
                    const response = await fetch(`/api/wiki-index?t=${Date.now()}`);
                    if (response.ok) {
                        const wikiIndex = await response.json();
                        if (typeof Sidebar !== 'undefined') Sidebar.render(wikiIndex);
                    }
                } catch (e) {
                    console.error("[App] Failed to update sidebar:", e);
                }

                // 2. SILENT DATABASE REFRESH: If the user is looking at the database grid, update it
                if (window.location.hash === '#database' && typeof DatabaseTemplate !== 'undefined') {
                    // Re-render the database without losing the current search filter
                    const searchInput = document.getElementById('db-search-input');
                    const currentFilter = searchInput ? searchInput.value : '';
                    DatabaseTemplate.render(document.getElementById('welcome')).then(() => {
                        DatabaseTemplate.renderUI(currentFilter);
                    });
                }
            }
        };

    } catch (error) {
        console.error('[App] Connection failed with the local server:', error);
        const welcomeEl = document.getElementById('welcome');
        if (welcomeEl) {
            welcomeEl.innerHTML = `
                <div style="padding: 40px; text-align: center;">
                    <h2 style="color: #ef4444; margin-bottom: 10px;">Connection Error</h2>
                    <p style="color: #888;">Ensure that the Node.js server (server.js) is running in the terminal.</p>
                </div>
            `;
        }
    }
});

// ====================================================================
// 4. SUPERVISOR LINK INTERCEPTION
// ====================================================================
document.body.addEventListener('click', (e) => {
    // Check if the click occurred on (or inside) a magic link
    const link = e.target.closest('.wiki-link');
    if (link) {
        e.preventDefault(); 
        const targetPath = link.getAttribute('data-path');
        if (targetPath) {
            // Inject the path into the hash, automatically triggering handleRoute()
            window.location.hash = targetPath;
        }
    }
});

// ====================================================================
// 5. GLOBAL UTILITIES
// ====================================================================

// Attached to the window object so any inline onclick="" button can trigger a server reboot
window.restartServer = async function() {
    if (!confirm("Are you sure you want to reboot the local server?")) return;
    try {
        await fetch('/api/restart', { method: 'POST' });
        console.log("[App] Server restarting...");
        
        // Give the .bat file 3 seconds to boot the server back up, then refresh the page
        setTimeout(() => window.location.reload(), 3000); 
    } catch (e) {
        console.error("[App] Failed to send restart command", e);
    }
};