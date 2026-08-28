// 1. APLICAR COLORES (Usando el motor de inyección)
ThemeManager.injectThemeVars({
    '--bg-dark': '#0a0104c0',     /* Negro abisal con tinte magenta */
    '--bg-panel': '#1a0409c0',    /* Paneles oscuros rojizos */
    '--accent': '#ff3381',        /* El fucsia identificativo del dragón */
    '--text-main': '#ffd1e3',     /* Blanco tintado de rosa para legibilidad */
    '--border': '#4a0920',        /* Borde magenta oscuro */
    '--text-value': '#ff7db5'     /* Fucsia claro para los valores/stats */
});

// 2. PREPARAR EL ESCENARIO
const contentBox = document.getElementById('content');
// El tema hace transparente el fondo porque sabe que va a poner un canvas debajo
if (contentBox) contentBox.style.background = 'transparent';

// 3. SISTEMA DE PARTÍCULAS (Ascuas fucsias)
const canvas = document.createElement('canvas');
canvas.id = 'ganymede-canvas-bg';
canvas.style.position = 'fixed';
canvas.style.top = '0';
canvas.style.left = '0';
canvas.style.width = '100vw';
canvas.style.height = '100vh';
canvas.style.zIndex = '-1'; 
// Un gradiente radial en el fondo para dar sensación de calor en el centro
canvas.style.background = 'radial-gradient(circle at center, #260211 0%, #080103 100%)';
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
// 80 partículas para un fuego un poco más denso
for (let i = 0; i < 80; i++) {
    particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        radius: Math.random() * 2.5 + 0.5,
        speedX: (Math.random() - 0.5) * 1.5,
        // Ascenso más rápido que las brasas normales para simular llamas intensas
        speedY: (Math.random() * -2) - 1, 
        opacity: Math.random(),
        fadeSpeed: (Math.random() * 0.03) + 0.008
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
        // Color #ff3381 en formato RGB (255, 51, 129) con opacidad variable
        ctx.fillStyle = `rgba(255, 51, 129, ${Math.abs(p.opacity)})`;
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#ff0055'; // Glow intenso alrededor de cada partícula
        ctx.fill();
    });
    animationFrameId = requestAnimationFrame(animate);
}
animate();

// 4. LIMPIEZA
window.unmountCustomTheme = function() {
    console.log("🧹 [Theme] Destruyendo el tema de Ganymede");
    cancelAnimationFrame(animationFrameId);
    window.removeEventListener('resize', resize);
    
    // Restaurar la opacidad del contenedor
    if (contentBox) contentBox.style.background = '';
    
    const bg = document.getElementById('ganymede-canvas-bg');
    if (bg) bg.remove();
};