/**
 * UI RENDERER ORCHESTRATOR
 * Acts as an index, delegating views to specific template modules.
 */
const UIRenderer = {
    showHome() {
        document.getElementById('welcome').classList.add('hidden');
        const view = document.getElementById('entryView');
        view.classList.remove('hidden');
        
        // Delegate rendering to the Home Template
        HomeTemplate.render(view);
    },
    
    showEntry(entry) {
        document.getElementById('welcome').classList.add('hidden');
        const view = document.getElementById('entryView');
        view.classList.remove('hidden');
        view.innerHTML = ''; 
        
        // Procesar los temas ANTES de dibujar
        ThemeManager.applyTheme(entry);

        const type = (entry.data.type || entry.data.tipo || 'lore').toLowerCase();

        if (type === 'character' || type === 'personaje') {
            // Eliminamos la llamada al SchemaManager que causaba el crash
            CharacterTemplate.render(entry, view);
        } else {
            LoreTemplate.render(entry, view);
        }
    }
};