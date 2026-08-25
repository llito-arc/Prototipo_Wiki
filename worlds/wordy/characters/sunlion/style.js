console.log("☀️ [Theme] Celestial theme loaded for Wiltolion");

// 1. APLICAR COLORES (Tonos aún más oscuros para mayor contraste)
ThemeManager.injectThemeVars({
    '--bg-dark': '#05071096',      // Negro/Azul muy profundo
    '--bg-panel': '#05071096',     // Panel ligeramente más claro
    '--accent': '#fdea47',       // Amarillo de Wiltolion
    '--text-main': '#e6f0fa',    
    '--border': '#1a1a0f',       
    '--text-value': '#fdea47'    
});

// 2. PREPARAR EL ESCENARIO
const contentBox = document.getElementById('content');
if (contentBox) contentBox.style.background = 'transparent';

// 3. CANVAS CELESTIAL
const canvas = document.createElement('canvas');
canvas.id = 'wiltolion-celestial-bg';
canvas.style.position = 'fixed';
canvas.style.top = '0';
canvas.style.left = '0';
canvas.style.width = '100vw';
canvas.style.height = '100vh';
canvas.style.zIndex = '-1'; 
canvas.style.background = 'linear-gradient(to bottom, #000103 0%, #040612 100%)';
document.body.appendChild(canvas);

const ctx = canvas.getContext('2d');
let animationFrameId;
let time = 0;

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// --- ENTIDADES ---
const stars = [];
// Aumentamos a 400 estrellas para llenar más el cielo
for (let i = 0; i < 400; i++) {
    const isRainbow = Math.random() > 0.8;
    const hue = isRainbow ? Math.floor(Math.random() * 360) : 210;
    const saturation = isRainbow ? '80%' : '20%';
    
    stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        radius: Math.random() * 1.5,
        color: `hsl(${hue}, ${saturation}, 80%)`,
        // Velocidad de parpadeo drásticamente reducida
        twinkleSpeed: Math.random() * 0.008, 
        alpha: Math.random()
    });
}

const shootingStars = [];

// --- BUCLE DE ANIMACIÓN ---
function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    time += 0.005;

    // A. Auroras boreales
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        for (let x = 0; x <= canvas.width; x += 50) {
            let y = (canvas.height * 0.2) + Math.sin(x * 0.003 + time + i) * 60;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.lineTo(canvas.width, 0);
        ctx.lineTo(0, 0);
        
        let grad = ctx.createLinearGradient(0, 0, 0, canvas.height * 0.4);
        grad.addColorStop(0, `rgba(45, 220, 180, ${0.04 - (i * 0.01)})`); 
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    // B. Estrellas estáticas
    stars.forEach(star => {
        star.alpha += star.twinkleSpeed;
        if (star.alpha >= 1 || star.alpha <= 0.2) star.twinkleSpeed *= -1;
        
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fillStyle = star.color;
        ctx.globalAlpha = star.alpha;
        ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    // C. Estrellas fugaces
    // Reducida un poco la probabilidad porque ahora duran más en pantalla
    if (Math.random() < 0.01 && shootingStars.length < 3) {
        shootingStars.push({
            x: Math.random() * canvas.width,
            y: 0,
            length: Math.random() * 60 + 30, // Cola ligeramente más corta
            speed: Math.random() * 3 + 3,    // Velocidad drásticamente reducida (caída suave)
            opacity: 1
        });
    }

    for (let i = shootingStars.length - 1; i >= 0; i--) {
        let ss = shootingStars[i];
        ss.x -= ss.speed;
        ss.y += ss.speed;
        // Fade out mucho más lento
        ss.opacity -= 0.006; 

        if (ss.opacity <= 0) {
            shootingStars.splice(i, 1);
            continue;
        }

        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(ss.x + ss.length, ss.y - ss.length);
        
        let ssGrad = ctx.createLinearGradient(ss.x, ss.y, ss.x + ss.length, ss.y - ss.length);
        ssGrad.addColorStop(0, `rgba(253, 234, 71, ${ss.opacity})`); 
        ssGrad.addColorStop(1, 'transparent');
        
        ctx.strokeStyle = ssGrad;
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    animationFrameId = requestAnimationFrame(animate);
}
animate();

// 4. LIMPIEZA
window.unmountCustomTheme = function() {
    console.log("🧹 [Theme] Limpiando el tema celestial de Wiltolion");
    cancelAnimationFrame(animationFrameId);
    window.removeEventListener('resize', resize);
    
    if (contentBox) contentBox.style.background = '';
    
    const bg = document.getElementById('wiltolion-celestial-bg');
    if (bg) bg.remove();
};