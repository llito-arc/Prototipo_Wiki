/**
 * SIDEBAR MODULE
 * Handles the generation of the navigation list, grouping by nested folders.
 */
const Sidebar = {
    render(entries) {
        const list = document.getElementById('fileList');
        list.innerHTML = ''; 
        
        // 1. Botón Home Permanente
        const homeLi = document.createElement('li');
        homeLi.innerHTML = `<strong>🏠 Home</strong>`;
        homeLi.style.cursor = 'pointer';
        homeLi.onclick = () => window.location.hash = 'home';
        list.appendChild(homeLi);

        const separator = document.createElement('div');
        separator.style.borderBottom = '1px solid var(--border, #444)';
        separator.style.margin = '10px 0';
        list.appendChild(separator);

        // 2. Carpetas a ignorar
        const ignoredFolders = ['resources', 'config', 'utilidades'];

        // 3. Crear una estructura de "Árbol" (Tree) en memoria
        const tree = { folders: {}, items: [] };

        entries.forEach(entry => {
            const parts = entry.id.split('/'); // Ej: ["darksuun", "characters", "rufus"]
            
            // Quitamos el último elemento (que es la carpeta del personaje en sí)
            // Nos quedamos con la ruta de carpetas padre: ["darksuun", "characters"]
            const folderPath = parts.slice(0, -1);
            
            // Si la ruta está vacía (estaba en la raíz del todo), la metemos en 'General'
            if (folderPath.length === 0) folderPath.push('general');

            // Si alguna carpeta de esta ruta está en la lista de ignorados, saltamos el personaje entero
            if (folderPath.some(f => ignoredFolders.includes(f.toLowerCase()))) return;

            // Navegamos por el árbol creando las subcarpetas que no existan
            let currentNode = tree;
            folderPath.forEach(folder => {
                if (!currentNode.folders[folder]) {
                    currentNode.folders[folder] = { folders: {}, items: [] };
                }
                currentNode = currentNode.folders[folder];
            });

            // Metemos la entrada en su nivel correspondiente final
            currentNode.items.push(entry);
        });

        // 4. Función recursiva para dibujar el árbol HTML
        function renderNode(node, container) {
            // A) Dibujar primero las subcarpetas
            for (const [folderName, subNode] of Object.entries(node.folders)) {
                const folderTitle = folderName.charAt(0).toUpperCase() + folderName.slice(1);

                const details = document.createElement('details');
                details.open = true; // Carpetas abiertas por defecto
                details.style.marginBottom = '5px';

                // Etiqueta de la carpeta
                const summary = document.createElement('summary');
                summary.textContent = `📁 ${folderTitle}`;
                summary.style.cursor = 'pointer';
                summary.style.fontWeight = 'bold';
                summary.style.color = 'var(--accent, #ccc)';
                details.appendChild(summary);

                const childrenContainer = document.createElement('div');
                childrenContainer.style.paddingLeft = '15px'; // Sangría visual para anidar
                childrenContainer.style.marginTop = '5px';
                
                // Llamada recursiva: si dentro hay más carpetas, se dibujarán solas
                renderNode(subNode, childrenContainer);
                
                details.appendChild(childrenContainer);
                container.appendChild(details);
            }

            // B) Dibujar luego los archivos (ítems) que pertenezcan a este nivel
            if (node.items.length > 0) {
                const ul = document.createElement('ul');
                ul.style.listStyleType = 'none';
                ul.style.padding = '0';
                ul.style.margin = '0';

                node.items.forEach(entry => {
                    const li = document.createElement('li');
                    
                    // Extraemos el nombre de la carpeta y ponemos la primera letra en mayúscula
                    const folderName = entry.id.split('/').pop();
                    const displayName = folderName.charAt(0).toUpperCase() + folderName.slice(1);
                    
                    li.textContent = displayName;
                    li.style.cursor = 'pointer';
                    li.style.padding = '3px 0px 3px 5px';
                    
                    li.onclick = () => window.location.hash = entry.id;
                    ul.appendChild(li);
                });
                container.appendChild(ul);
            }
        }

        // 5. Iniciar el dibujado inyectándolo en nuestro HTML
        renderNode(tree, list);
    }
};