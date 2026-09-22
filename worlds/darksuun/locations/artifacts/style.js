// 1. APLICAR COLORES 
ThemeManager.injectThemeVars({
    '--bg-dark': '#111111',
    '--bg-panel': 'rgba(30, 30, 30, 0.4)', // Semitransparente para que pase la luz
    '--accent': '#b0b0b0',
    '--text-main': '#f0f0f0',
    '--border': '#444444'
});

// 2. PREPARAR EL ESCENARIO
// ¡FIX 1!: Hacemos transparente el contenedor padre real (#content)
const contentBox = document.getElementById('content');
if (contentBox) contentBox.style.background = 'transparent';

// 3. FONDO Y EFECTOS (Div para el degradado)
const bgDiv = document.createElement('div');
bgDiv.id = 'lore-gradient-bg';
bgDiv.style.position = 'fixed';
bgDiv.style.top = '0';
bgDiv.style.left = '0';
bgDiv.style.width = '100vw';
bgDiv.style.height = '100vh';
bgDiv.style.zIndex = '-1'; 
bgDiv.style.background = 'linear-gradient(to bottom, #2b2b2b 0%, #000000 100%)';
document.body.appendChild(bgDiv);

// ¡FIX 2!: Forzamos el fondo del panel para anular los "bg1.png" del data.json
const customStyle = document.createElement('style');
customStyle.id = 'lore-blur-style';
customStyle.innerHTML = `
    .lore-block {
        background: var(--bg-panel); /* El !important machaca la imagen inline */
        backdrop-filter: blur(5px);
        -webkit-backdrop-filter: blur(5px);
    }
`;
document.head.appendChild(customStyle);

// 4. LIMPIEZA
window.unmountCustomTheme = function() {
    // Restaurar el contenedor
    if (contentBox) contentBox.style.background = '';
    
    // Eliminar el fondo degradado
    const bg = document.getElementById('lore-gradient-bg');
    if (bg) bg.remove();
    
    // Eliminar el estilo de desenfoque
    const style = document.getElementById('lore-blur-style');
    if (style) style.remove();
};