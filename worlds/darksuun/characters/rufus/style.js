console.log("🔥 [Theme] Tema animado (Brasas) cargado para Rufus");

// 1. APLICAR COLORES (Usando el motor de inyección)
ThemeManager.injectThemeVars({
    '--bg-dark': '#120406c0',
    '--bg-panel': '#1f080bc0',
    '--accent': '#ff3344',
    '--text-main': '#ffd1d1',
    '--border': '#4a111a',
    '--text-value': '#ff7d7d'
});

// 2. PREPARAR EL ESCENARIO
const contentBox = document.getElementById('content');
// El tema hace transparente el fondo porque sabe que va a poner un canvas debajo
if (contentBox) contentBox.style.background = 'transparent';

// 3. SISTEMA DE PARTÍCULAS
const canvas = document.createElement('canvas');
canvas.id = 'rufus-canvas-bg';
canvas.style.position = 'fixed';
canvas.style.top = '0';
canvas.style.left = '0';
canvas.style.width = '100vw';
canvas.style.height = '100vh';
canvas.style.zIndex = '-1'; 
canvas.style.background = 'radial-gradient(circle at center, #26050a 0%, #080102 100%)';
document.body.appendChild(canvas);

const ctx = canvas.getContext('2d');
let animationFrameId;

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const particles = [];
for (let i = 0; i < 70; i++) {
    particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        radius: Math.random() * 2.5 + 0.5,
        speedX: (Math.random() - 0.5) * 1,
        speedY: (Math.random() * -1) - 0.5, 
        opacity: Math.random(),
        fadeSpeed: (Math.random() * 0.02) + 0.005
    });
}

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
        p.x += p.speedX;
        p.y += p.speedY;
        p.opacity += p.fadeSpeed;
        if (p.opacity >= 1 || p.opacity <= 0) p.fadeSpeed *= -1;
        if (p.y < 0) p.y = canvas.height;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 80, 50, ${Math.abs(p.opacity)})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#ff2200';
        ctx.fill();
    });
    animationFrameId = requestAnimationFrame(animate);
}
animate();

// 4. LIMPIEZA
window.unmountCustomTheme = function() {
    console.log("🧹 [Theme] Destruyendo el tema de Rufus");
    cancelAnimationFrame(animationFrameId);
    window.removeEventListener('resize', resize);
    
    // Restaurar la opacidad del contenedor
    if (contentBox) contentBox.style.background = '';
    
    const bg = document.getElementById('rufus-canvas-bg');
    if (bg) bg.remove();
};