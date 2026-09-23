const EntityPicker = {
    async open(query = {}) {
        return new Promise((resolve) => {
            const overlay = document.createElement('div');
            overlay.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.85); backdrop-filter:blur(5px); z-index:9999; display:flex; justify-content:center; align-items:center;';
            
            const modal = document.createElement('div');
            modal.style.cssText = 'background:var(--bg-dark, #1e1e1e); width:90%; max-width:1200px; height:85vh; border-radius:12px; border:1px solid var(--accent, #569cd6); overflow-y:auto; position:relative; box-shadow: 0 25px 50px rgba(0,0,0,0.8);';
            
            // Only apply the theme classes to the wrappers if we want to absorb the current character's colors
            if (!query.useGlobalTheme) {
                overlay.className = 'theme-target'; 
                modal.className = 'theme-target'; 
            }
            
            const closeBtn = document.createElement('button');
            closeBtn.innerHTML = '&times; Cancel';
            closeBtn.style.cssText = 'position:absolute; top:20px; right:20px; background:var(--bg-panel, #222); border:1px solid #ff4444; color:#ff4444; padding:5px 15px; border-radius:6px; cursor:pointer; font-weight:bold; z-index:10; transition: 0.2s;';
            closeBtn.onmouseover = () => closeBtn.style.background = 'rgba(255, 0, 0, 0.1)';
            closeBtn.onmouseout = () => closeBtn.style.background = 'var(--bg-panel, #222)';
            closeBtn.onclick = () => { overlay.remove(); resolve(null); };

            modal.appendChild(closeBtn);
            
            const dbContainer = document.createElement('div');
            modal.appendChild(dbContainer);
            overlay.appendChild(modal);
            document.body.appendChild(overlay);

            // Pass the useGlobalTheme flag down so the DatabaseTemplate knows whether to render its own theme classes
            DatabaseTemplate.render(dbContainer, {
                onSelect: (selectedId) => {
                    overlay.remove();
                    resolve(selectedId);
                },
                useGlobalTheme: query.useGlobalTheme 
            });
        });
    }
};