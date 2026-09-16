/**
 * ====================================================================
 * CORE APPLICATION CONTROLLER & CLIENT-SIDE ROUTER
 * ====================================================================
 * Centraliza la navegación, el estado global y la delegación de plantillas.
 */

window.wikiData = {};

// ====================================================================
// 1. REGISTRO DE PLANTILLAS
// ====================================================================

const staticRoutes = {
    'home': (container) => {
        if (typeof HomeTemplate !== 'undefined') HomeTemplate.render(container);
    },
    'database': (container) => {
        if (typeof DatabaseTemplate !== 'undefined') DatabaseTemplate.render(container);
    }
};

// Ahora el router asigna las plantillas de forma directa, limpia y uniforme.
const dynamicTemplateHandlers = {
    'character': (container, entry) => {
        if (typeof CharacterTemplate !== 'undefined') {
            container.innerHTML = ''; 
            // Personajes usa el orden original: (datos, caja)
            CharacterTemplate.render(entry, container); 
        }
    },
    'lore': (container, entry) => {
        if (typeof LoreTemplate !== 'undefined') {
            container.innerHTML = '';
            // Lore usa el orden inverso: (caja, datos)
            LoreTemplate.render(entry, container);
        }
    },
    'location': (container, entry) => {
        if (typeof LoreTemplate !== 'undefined') {
            container.innerHTML = '';
            LoreTemplate.render(entry, container);
        }
    }
};
// ====================================================================
// 2. MOTOR DE ENRUTAMIENTO Y VISTAS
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
    const hash = (!rawHash || rawHash === '') ? 'home' : rawHash;

    // --- CASO A: RUTAS ESTÁTICAS (Home, Base de Datos) ---
    if (staticRoutes[hash]) {
        if (typeof ThemeManager !== 'undefined') ThemeManager.resetTheme();
        
        setVisibleContainer('welcome');
        const viewContainer = document.getElementById('welcome');
        viewContainer.innerHTML = ''; // Limpieza de seguridad
        
        staticRoutes[hash](viewContainer);
        return;
    }

    // --- CASO B: CONTENIDO DINÁMICO (Personajes, Lore, etc.) ---
    try {
        const response = await fetch(`/api/entry?id=${encodeURIComponent(hash)}`);

        if (response.ok) {
            const entry = await response.json();

            // 1. Aplicamos el tema una sola vez desde aquí
            if (typeof ThemeManager !== 'undefined') ThemeManager.applyTheme(entry);

            // 2. Preparamos el contenedor
            setVisibleContainer('entryView');
            const viewContainer = document.getElementById('entryView');

            // 3. Renderizamos directamente la plantilla adecuada
            const entryType = (entry.data && entry.data.type) ? entry.data.type.toLowerCase() : 'character';
            const renderHandler = dynamicTemplateHandlers[entryType] || dynamicTemplateHandlers['character'];

            renderHandler(viewContainer, entry);
        } else {
            console.warn(`[Router] Entrada no encontrada: "${hash}". Redirigiendo a home.`);
            fallbackToHome();
        }
    } catch (error) {
        console.error(`[Router] Error de red o servidor cargando "${hash}":`, error);
        fallbackToHome();
    }
}

function fallbackToHome() {
    if (typeof ThemeManager !== 'undefined') ThemeManager.resetTheme();
    window.location.hash = 'home';
}

// ====================================================================
// 3. INICIALIZACIÓN DE LA APLICACIÓN
// ====================================================================

document.addEventListener('DOMContentLoaded', async () => {
    // EL ARREGLO: Añadimos 'await' para que la app no arranque hasta tener el diccionario
    if (typeof Supervisor !== 'undefined') await Supervisor.init();

    try {
        const response = await fetch(`/api/wiki-index?t=${Date.now()}`);
        if (!response.ok) throw new Error(`HTTP error ${response.status}`);
        
        const wikiIndex = await response.json();

        if (typeof Sidebar !== 'undefined') Sidebar.render(wikiIndex);

        window.addEventListener('hashchange', handleRoute);
        handleRoute();

    } catch (error) {
        console.error('[App] Fallo de conexión con el servidor local:', error);
        const welcomeEl = document.getElementById('welcome');
        if (welcomeEl) {
            welcomeEl.innerHTML = `
                <div style="padding: 40px; text-align: center;">
                    <h2 style="color: #ef4444; margin-bottom: 10px;">Error de Conexión</h2>
                    <p style="color: #888;">Asegúrate de que el servidor Node.js (server.js) está funcionando en la terminal.</p>
                </div>
            `;
        }
    }
});

// ====================================================================
// 4. INTERCEPCIÓN DE ENLACES DEL SUPERVISOR
// ====================================================================
document.body.addEventListener('click', (e) => {
    // Busca si el clic ocurrió sobre (o dentro de) un enlace mágico
    const link = e.target.closest('.wiki-link');
    if (link) {
        e.preventDefault(); 
        const targetPath = link.getAttribute('data-path');
        if (targetPath) {
            // Inyectamos la ruta en el hash, lo que dispara tu handleRoute() automáticamente
            window.location.hash = targetPath;
        }
    }
});