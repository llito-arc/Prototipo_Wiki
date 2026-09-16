// 1. APLICAR COLORES (Usando el motor de inyección)
ThemeManager.injectThemeVars({
    '--bg-dark': '#FBE4E4c0',
    '--bg-panel': '#FFF9F9c0',
    '--accent': '#dd4e4e',
    '--text-main': '#7A0F1B',
    '--border': '#dd4e4e',
    '--text-value': '#B4232F'
});

// 2. PREPARAR EL ESCENARIO
const contentBox = document.getElementById('content');
// El tema hace transparente el fondo porque sabe que va a poner un canvas debajo
if (contentBox) contentBox.style.background = 'transparent';

// 3. SISTEMA DE PARTÍCULAS (corazoncitos)
const canvas = document.createElement('canvas');
canvas.id = 'rufus-canvas-bg';
canvas.style.position = 'fixed';
canvas.style.top = '0';
canvas.style.left = '0';
canvas.style.width = '100vw';
canvas.style.height = '100vh';
canvas.style.zIndex = '-1';
canvas.style.background = 'radial-gradient(circle at center, #FFF9F9 0%, #FBE4E4 100%)';
document.body.appendChild(canvas);

const ctx = canvas.getContext('2d');
let animationFrameId;

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// Paleta de corazoncitos: rosas y rojos
const heartColors = ['#dd4e4e', '#B4232F', '#7A0F1B', '#880a14', '#FBE4E4'];

// Dibuja un corazón centrado en (x, y) con tamaño "size" y rotación en radianes
function drawHeart(ctx, x, y, size, rotation, color, opacity) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.beginPath();
    ctx.moveTo(0, size / 4);
    ctx.bezierCurveTo(0, 0, -size / 2, 0, -size / 2, size / 4);
    ctx.bezierCurveTo(-size / 2, size / 2, 0, size * 0.75, 0, size);
    ctx.bezierCurveTo(0, size * 0.75, size / 2, size / 2, size / 2, size / 4);
    ctx.bezierCurveTo(size / 2, 0, 0, 0, 0, size / 4);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = opacity;
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#dd4e4e';
    ctx.fill();
    ctx.restore();
}

const particles = [];
for (let i = 0; i < 55; i++) {
    particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 14 + 6,
        speedX: (Math.random() - 0.5) * 0.6,
        speedY: (Math.random() * -0.6) - 0.2,
        swaySpeed: Math.random() * 0.02 + 0.01,
        swayAmount: Math.random() * 20 + 5,
        angle: Math.random() * Math.PI * 2,
        rotation: (Math.random() - 0.5) * 0.6,
        color: heartColors[Math.floor(Math.random() * heartColors.length)],
        opacity: Math.random(),
        fadeSpeed: (Math.random() * 0.015) + 0.004
    });
}

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
        p.angle += p.swaySpeed;
        p.x += p.speedX + Math.sin(p.angle) * 0.3;
        p.y += p.speedY;
        p.opacity += p.fadeSpeed;
        if (p.opacity >= 1 || p.opacity <= 0) p.fadeSpeed *= -1;
        if (p.y < -p.size) p.y = canvas.height + p.size;
        if (p.x < -p.size) p.x = canvas.width + p.size;
        if (p.x > canvas.width + p.size) p.x = -p.size;

        drawHeart(ctx, p.x, p.y, p.size, p.rotation, p.color, Math.abs(p.opacity));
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