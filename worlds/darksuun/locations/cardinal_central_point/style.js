// 1. APLICAR COLORES (Usando el motor de inyección)
// Al usar injectThemeVars, respetamos el sidebar y solo afectamos al contenido
ThemeManager.injectThemeVars({
    '--bg-dark': '#111111',
    '--bg-panel': 'rgba(30, 30, 30, 0.4)', // Semitransparente para ver el degradado
    '--accent': '#b0b0b0',
    '--text-main': '#f0f0f0',
    '--border': '#444444'
});

// 2. PREPARAR EL ESCENARIO
const contentBox = document.getElementById('entryView') || document.getElementById('content');
// Hacemos transparente el contenedor principal para que se vea el fondo de abajo
if (contentBox) contentBox.style.background = 'transparent';

// 3. FONDO Y EFECTOS (En lugar de un Canvas, usamos un Div para el degradado)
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

// Aplicamos el desenfoque (blur) a los bloques usando un <style> temporal 
// que destruiremos después, igual que hacemos con el canvas.
const customStyle = document.createElement('style');
customStyle.id = 'lore-blur-style';
customStyle.innerHTML = `
    .split-block {
        backdrop-filter: blur(5px);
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