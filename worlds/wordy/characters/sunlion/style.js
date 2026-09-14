console.log("☀️ [Theme] Celestial theme loaded for Wiltolion");


/* =========================================================
   1. COLORES
   ========================================================= */

ThemeManager.injectThemeVars({

    '--bg-dark': '#0507107a',
    '--bg-panel': '#0507103e',
    '--accent': '#fdea47',
    '--text-main': '#e6f0fa',
    '--border': '#1a1a0f',
    '--text-value': '#fdea47'

});


/* =========================================================
   2. ESCENARIO
   ========================================================= */

const contentBox = document.getElementById('content');

if (contentBox) {
    contentBox.style.background = 'transparent';
}


/* Evita duplicados */

const existingCanvas = document.getElementById(
    'wiltolion-celestial-bg'
);

if (existingCanvas) {
    existingCanvas.remove();
}


/* =========================================================
   3. CANVAS
   ========================================================= */

const canvas = document.createElement('canvas');

canvas.id = 'wiltolion-celestial-bg';

Object.assign(canvas.style, {

    position: 'fixed',
    top: '0',
    left: '0',

    width: '100vw',
    height: '100vh',

    zIndex: '-1',

    pointerEvents: 'none',

    background: `
        radial-gradient(
            ellipse at 50% -10%,
            rgba(25, 35, 80, 0.18),
            transparent 60%
        ),
        linear-gradient(
            to bottom,
            #000103 0%,
            #02030a 50%,
            #050713 100%
        )
    `
});

document.body.appendChild(canvas);


const ctx = canvas.getContext('2d', {
    alpha: true,
    desynchronized: true
});


/* =========================================================
   4. CONFIGURACIÓN
   ========================================================= */

const CONFIG = {

    /* Nunca permitimos que una pantalla 4K destruya el rendimiento */
    maxPixelRatio: 1,

    /* Estrellas */
    starsDesktop: 330,
    starsMobile: 170,

    /* Tintineo */
    twinkleStrength: 0.30,

    /* Estrellas fugaces */
    maxShootingStars: 3,

    shootingStarMinDelay: 3500,
    shootingStarMaxDelay: 11000,

    /* EVENTOS */
    eventMinDelay: 25000,
    eventMaxDelay: 60000,

    /* Meteor storm */
    meteorStormDuration: 11000,

    /* Comet */
    cometDuration: 14000,

    /* Aurora */
    auroraDuration: 17000,

    /* Nova */
    novaDuration: 6500

};


/* =========================================================
   5. ESTADO
   ========================================================= */

let width = 0;
let height = 0;
let pixelRatio = 1;

let animationFrameId = 0;

let elapsed = 0;
let lastTime = performance.now();

let nextSpecialEvent = 0;
let nextShootingStar = 0;


/* =========================================================
   6. COLECCIONES
   ========================================================= */

const stars = [];
const shootingStars = [];
const events = [];
const particles = [];


/* =========================================================
   7. UTILIDADES
   ========================================================= */

function random(min, max) {
    return min + Math.random() * (max - min);
}


function randomInt(min, max) {
    return Math.floor(
        random(min, max + 1)
    );
}


function clamp(value, min, max) {
    return Math.max(
        min,
        Math.min(max, value)
    );
}


function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}


/* =========================================================
   8. RESIZE
   ========================================================= */

function resize() {

    width = window.innerWidth;
    height = window.innerHeight;

    pixelRatio = Math.min(
        window.devicePixelRatio || 1,
        CONFIG.maxPixelRatio
    );


    canvas.width =
        Math.floor(width * pixelRatio);

    canvas.height =
        Math.floor(height * pixelRatio);


    ctx.setTransform(
        pixelRatio,
        0,
        0,
        pixelRatio,
        0,
        0
    );


    buildAmbientAuroraGradients();

    createStars();
}


/*
 * Debounce del resize: al arrastrar/redimensionar la ventana,
 * el navegador dispara decenas de eventos 'resize' por segundo.
 * Sin esto, se reconstruían todas las estrellas y gradientes
 * en cada uno de esos eventos, lo cual era muy costoso.
 */
let resizeTimeout = null;

function onWindowResize() {

    clearTimeout(resizeTimeout);

    resizeTimeout = setTimeout(
        resize,
        150
    );
}

window.addEventListener(
    'resize',
    onWindowResize
);


/* =========================================================
   9. ESTRELLAS
   ========================================================= */

function createStars() {

    stars.length = 0;

    const amount =
        width < 700
            ? CONFIG.starsMobile
            : CONFIG.starsDesktop;


    for (let i = 0; i < amount; i++) {

        const rareColor =
            Math.random() < 0.09;


        let color = '#dce8ff';


        if (rareColor) {

            const colors = [

                '#ffffff',
                '#c4d9ff',
                '#b5fff1',
                '#d4c7ff',
                '#ffe9ad',
                '#f7dfff'

            ];

            color =
                colors[
                    randomInt(
                        0,
                        colors.length - 1
                    )
                ];
        }


        stars.push({

            x:
                Math.random() *
                width,

            y:
                Math.random() *
                height,

            radius:
                random(
                    0.35,
                    1.45
                ),

            baseAlpha:
                random(
                    0.28,
                    0.95
                ),

            twinkleSpeed:
                random(
                    0.0007,
                    0.0024
                ),

            phase:
                Math.random() *
                Math.PI *
                2,

            color

        });
    }
}


/* =========================================================
   10. ESTRELLAS
   ========================================================= */

function drawStars() {

    for (const star of stars) {

        /*
         * Tintineo individual.
         *
         * Cada estrella tiene:
         * - una velocidad diferente
         * - una fase diferente
         * - una intensidad ligeramente diferente
         *
         * Esto recupera la sensación de tu versión original.
         */

        const wave =
            Math.sin(
                elapsed *
                star.twinkleSpeed +
                star.phase
            );


        const alpha =
            clamp(
                star.baseAlpha +
                wave *
                CONFIG.twinkleStrength *
                star.baseAlpha,
                0.05,
                1
            );


        ctx.globalAlpha =
            alpha;


        ctx.fillStyle =
            star.color;


        ctx.beginPath();

        ctx.arc(
            star.x,
            star.y,
            star.radius,
            0,
            Math.PI * 2
        );

        ctx.fill();


        /*
         * Algunas estrellas tienen un pequeño destello.
         * Muy pocas llegan aquí, así que es barato.
         */

        if (
            star.radius > 1.15 &&
            alpha > 0.75
        ) {

            const glow =
                (alpha - 0.75) *
                2.5;


            ctx.globalAlpha =
                glow * 0.18;


            ctx.fillRect(
                star.x - 4,
                star.y - 0.35,
                8,
                0.7
            );


            ctx.fillRect(
                star.x - 0.35,
                star.y - 4,
                0.7,
                8
            );
        }
    }


    ctx.globalAlpha = 1;
}


/* =========================================================
   11. AURORA NORMAL
   ========================================================= */

/*
 * Los gradientes solo dependen de `height`, no de cada frame.
 * Se recrean una vez por resize() en vez de 2 veces por frame
 * (a 60fps eso son ~120 gradientes/segundo ahorrados).
 */
let ambientAuroraGradients = [];

function buildAmbientAuroraGradients() {

    ambientAuroraGradients = [0, 1].map((band) => {

        const gradient =
            ctx.createLinearGradient(
                0,
                0,
                0,
                height * 0.4
            );

        gradient.addColorStop(
            0,
            band === 0
                ? 'rgba(40,220,180,0.035)'
                : 'rgba(100,80,255,0.022)'
        );

        gradient.addColorStop(
            1,
            'rgba(0,0,0,0)'
        );

        return gradient;
    });
}


function drawAmbientAurora() {

    ctx.save();

    ctx.globalCompositeOperation =
        'lighter';


    const baseY =
        height * 0.17;


    for (let band = 0; band < 2; band++) {

        ctx.beginPath();


        /*
         * Pocos puntos.
         * Muchísimo más barato que recalcular
         * curvas cada pocos píxeles.
         */

        const segments = 18;

        for (
            let i = 0;
            i <= segments;
            i++
        ) {

            const x =
                (i / segments) *
                width;


            const wave =
                Math.sin(
                    i * 0.55 +
                    elapsed * 0.00045 +
                    band * 2
                ) *
                (30 + band * 10);


            const y =
                baseY +
                band * 25 +
                wave;


            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }


        ctx.lineTo(
            width,
            0
        );

        ctx.lineTo(
            0,
            0
        );

        ctx.closePath();


        ctx.fillStyle =
            ambientAuroraGradients[band];

        ctx.fill();
    }


    ctx.restore();
}


/* =========================================================
   12. ESTRELLAS FUGACES
   ========================================================= */

function scheduleShootingStar() {

    nextShootingStar =
        elapsed +
        random(
            CONFIG.shootingStarMinDelay,
            CONFIG.shootingStarMaxDelay
        );
}


function spawnShootingStar(
    storm = false
) {

    if (
        shootingStars.length >=
        (storm ? 10 : CONFIG.maxShootingStars)
    ) {
        return;
    }


    const angle =
        random(
            Math.PI * 0.67,
            Math.PI * 0.80
        );


    shootingStars.push({

        x:
            storm
                ? random(
                    width * 0.2,
                    width
                )
                : random(
                    width * 0.55,
                    width
                ),

        y:
            random(
                0,
                height * 0.35
            ),

        speed:
            storm
                ? random(500, 900)
                : random(380, 650),

        angle,

        /* Cacheados: el ángulo no cambia durante la vida de la estrella */
        cosAngle: Math.cos(angle),
        sinAngle: Math.sin(angle),

        length:
            storm
                ? random(55, 140)
                : random(60, 115),

        width:
            storm
                ? random(1, 2.5)
                : random(1, 2),

        life: 0,

        maxLife:
            random(650, 1300)

    });
}


function updateShootingStars(
    dt
) {

    if (
        elapsed >= nextShootingStar &&
        shootingStars.length <
        CONFIG.maxShootingStars
    ) {

        spawnShootingStar();

        scheduleShootingStar();
    }


    for (
        let i =
            shootingStars.length - 1;
        i >= 0;
        i--
    ) {

        const star =
            shootingStars[i];


        star.life += dt;


        star.x +=
            star.cosAngle *
            star.speed *
            dt /
            1000;


        star.y +=
            star.sinAngle *
            star.speed *
            dt /
            1000;


        if (
            star.life >=
            star.maxLife
        ) {

            shootingStars.splice(
                i,
                1
            );

            continue;
        }


        const progress =
            star.life /
            star.maxLife;


        const fade =
            Math.sin(
                progress * Math.PI
            );


        const tailX =
            star.x -
            star.cosAngle *
            star.length;


        const tailY =
            star.y -
            star.sinAngle *
            star.length;


        ctx.save();

        ctx.globalCompositeOperation =
            'lighter';

        ctx.globalAlpha =
            fade;


        const gradient =
            ctx.createLinearGradient(
                star.x,
                star.y,
                tailX,
                tailY
            );


        gradient.addColorStop(
            0,
            'rgba(255,255,255,0.95)'
        );


        gradient.addColorStop(
            0.15,
            'rgba(253,234,71,0.8)'
        );


        gradient.addColorStop(
            1,
            'rgba(253,234,71,0)'
        );


        ctx.strokeStyle =
            gradient;

        ctx.lineWidth =
            star.width;


        ctx.beginPath();

        ctx.moveTo(
            star.x,
            star.y
        );

        ctx.lineTo(
            tailX,
            tailY
        );

        ctx.stroke();


        ctx.restore();
    }
}


/* =========================================================
   13. COMETA GIGANTE
   ========================================================= */

function spawnComet() {

    const angle =
        random(
            Math.PI * 0.68,
            Math.PI * 0.80
        );

    events.push({

        type: 'comet',

        life: 0,

        duration:
            CONFIG.cometDuration,

        x:
            width * 1.1,

        y:
            random(
                height * 0.05,
                height * 0.25
            ),

        speed:
            random(300, 450),

        angle,

        /* Se cachean para no recalcularlos cada frame */
        cosAngle: Math.cos(angle),
        sinAngle: Math.sin(angle),

        size:
            random(7, 13),

        particles: []

    });
}


function drawComet(
    comet,
    dt
) {

    comet.life += dt;


    comet.x +=
        comet.cosAngle *
        comet.speed *
        dt /
        1000;


    comet.y +=
        comet.sinAngle *
        comet.speed *
        dt /
        1000;


    /*
     * Partículas de la cola.
     */

    if (
        Math.random() <
        dt * 0.025
    ) {

        comet.particles.push({

            x: comet.x,
            y: comet.y,

            life: 0,

            maxLife:
                random(
                    500,
                    1200
                ),

            size:
                random(
                    0.6,
                    2.2
                ),

            drift:
                random(
                    -15,
                    15
                )

        });
    }


    for (
        let i =
            comet.particles.length - 1;
        i >= 0;
        i--
    ) {

        const p =
            comet.particles[i];


        p.life += dt;


        p.x -=
            comet.cosAngle *
            120 *
            dt /
            1000;


        p.y -=
            comet.sinAngle *
            120 *
            dt /
            1000;


        p.x +=
            p.drift *
            dt /
            1000;


        if (
            p.life >=
            p.maxLife
        ) {

            comet.particles.splice(
                i,
                1
            );

            continue;
        }


        const alpha =
            1 -
            p.life /
            p.maxLife;


        ctx.globalAlpha =
            alpha *
            0.8;


        ctx.fillStyle =
            '#fdea47';


        ctx.beginPath();

        ctx.arc(
            p.x,
            p.y,
            p.size,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }


    const progress =
        comet.life /
        comet.duration;


    const fade =
        progress < 0.1
            ? progress / 0.1
            : progress > 0.82
                ? 1 -
                  (progress - 0.82) /
                  0.18
                : 1;


    const tailLength =
        comet.size * 13;


    const tailX =
        comet.x -
        comet.cosAngle *
        tailLength;


    const tailY =
        comet.y -
        comet.sinAngle *
        tailLength;


    ctx.save();

    ctx.globalCompositeOperation =
        'lighter';

    ctx.globalAlpha =
        clamp(
            fade,
            0,
            1
        );


    /*
     * Cola principal
     */

    const gradient =
        ctx.createLinearGradient(
            comet.x,
            comet.y,
            tailX,
            tailY
        );


    gradient.addColorStop(
        0,
        'rgba(255,255,255,0.95)'
    );


    gradient.addColorStop(
        0.15,
        'rgba(253,234,71,0.75)'
    );


    gradient.addColorStop(
        0.55,
        'rgba(130,180,255,0.25)'
    );


    gradient.addColorStop(
        1,
        'rgba(70,100,255,0)'
    );


    ctx.strokeStyle =
        gradient;

    ctx.lineWidth =
        comet.size * 1.8;


    ctx.beginPath();

    ctx.moveTo(
        comet.x,
        comet.y
    );

    ctx.lineTo(
        tailX,
        tailY
    );

    ctx.stroke();


    /*
     * Núcleo.
     *
     * Antes usaba ctx.shadowBlur, que es una de las
     * operaciones más caras que existen en Canvas2D (recalcula
     * un desenfoque de toda la forma en cada frame). Un
     * gradiente radial da un resultado visualmente muy similar
     * a una fracción del coste.
     */

    const coreGlow =
        ctx.createRadialGradient(
            comet.x,
            comet.y,
            0,
            comet.x,
            comet.y,
            comet.size * 2.2
        );

    coreGlow.addColorStop(
        0,
        'rgba(255,255,255,0.9)'
    );

    coreGlow.addColorStop(
        0.4,
        'rgba(253,234,71,0.55)'
    );

    coreGlow.addColorStop(
        1,
        'rgba(253,234,71,0)'
    );

    ctx.fillStyle =
        coreGlow;

    ctx.beginPath();

    ctx.arc(
        comet.x,
        comet.y,
        comet.size * 2.2,
        0,
        Math.PI * 2
    );

    ctx.fill();


    ctx.fillStyle =
        '#ffffff';


    ctx.beginPath();

    ctx.arc(
        comet.x,
        comet.y,
        comet.size,
        0,
        Math.PI * 2
    );

    ctx.fill();


    ctx.restore();

    ctx.globalAlpha = 1;
}


/* =========================================================
   14. AURORA GIGANTE
   ========================================================= */

function spawnGiantAurora() {

    const hue =
        random(
            110,
            190
        );

    const curtains = 5;

    /*
     * Los stops de color de cada cortina no cambian con el
     * tiempo (solo el trazado ondulante lo hace), así que
     * el gradiente se calcula una única vez aquí en vez de
     * 5 veces por frame durante los ~17s que dura el evento.
     */
    const curtainGradients = [];

    for (let c = 0; c < curtains; c++) {

        const curtainHue =
            (hue + c * 35) % 360;

        const gradient =
            ctx.createLinearGradient(
                0,
                0,
                0,
                height * 0.7
            );

        gradient.addColorStop(
            0,
            `hsla(${curtainHue},100%,65%,0.18)`
        );

        gradient.addColorStop(
            0.35,
            `hsla(${curtainHue + 25},100%,65%,0.11)`
        );

        gradient.addColorStop(
            0.8,
            'rgba(0,0,0,0)'
        );

        curtainGradients.push(gradient);
    }


    events.push({

        type: 'giantAurora',

        life: 0,

        duration:
            CONFIG.auroraDuration,

        intensity:
            random(
                0.7,
                1
            ),

        hue,

        curtainGradients

    });
}


function drawGiantAurora(
    aurora,
    dt
) {

    aurora.life += dt;


    const progress =
        aurora.life /
        aurora.duration;


    const fade = clamp(
        progress < 0.12
            ? progress / 0.12
            : progress > 0.83
                ? 1 -
                  (progress - 0.83) /
                  0.17
                : 1,
        0,
        1
    );


    ctx.save();

    ctx.globalCompositeOperation =
        'lighter';

    ctx.globalAlpha =
        fade *
        aurora.intensity;


    /*
     * Cortinas verticales.
     */

    const curtains = 5;

    for (
        let c = 0;
        c < curtains;
        c++
    ) {

        ctx.beginPath();


        const segments = 20;

        for (
            let i = 0;
            i <= segments;
            i++
        ) {

            const x =
                (i / segments) *
                width;


            const wave1 =
                Math.sin(
                    i * 0.6 +
                    elapsed * 0.0005 +
                    c
                ) *
                80;


            const wave2 =
                Math.sin(
                    i * 0.18 -
                    elapsed * 0.00025
                ) *
                35;


            const y =
                height * 0.05 +
                wave1 +
                wave2 +
                c * 18;


            if (i === 0) {
                ctx.moveTo(
                    x,
                    y
                );
            } else {
                ctx.lineTo(
                    x,
                    y
                );
            }
        }


        /*
         * Bajamos la cortina hasta
         * bastante más abajo.
         */

        ctx.lineTo(
            width,
            height * 0.7
        );

        ctx.lineTo(
            0,
            height * 0.7
        );

        ctx.closePath();


        ctx.fillStyle =
            aurora.curtainGradients[c];

        ctx.fill();
    }


    /*
     * Línea brillante superior.
     */

    ctx.globalAlpha =
        fade *
        aurora.intensity *
        0.45;


    ctx.strokeStyle =
        `hsla(${aurora.hue},100%,75%,0.5)`;


    ctx.lineWidth = 2;


    ctx.beginPath();


    for (
        let i = 0;
        i <= 30;
        i++
    ) {

        const x =
            (i / 30) *
            width;


        const y =
            height * 0.1 +
            Math.sin(
                i * 0.7 +
                elapsed * 0.0007
            ) *
            55;


        if (i === 0) {
            ctx.moveTo(
                x,
                y
            );
        } else {
            ctx.lineTo(
                x,
                y
            );
        }
    }


    ctx.stroke();


    ctx.restore();
}


/* =========================================================
   15. LLUVIA DE METEOROS
   ========================================================= */

function spawnMeteorStorm() {

    events.push({

        type: 'meteorStorm',

        life: 0,

        duration:
            CONFIG.meteorStormDuration,

        timer: 0

    });
}


function updateMeteorStorm(
    event,
    dt
) {

    event.life += dt;

    event.timer += dt;


    /*
     * Una estrella cada ~120ms.
     */

    if (
        event.timer > 120
    ) {

        event.timer = 0;

        spawnShootingStar(true);
    }
}


/* =========================================================
   16. HALO LUNAR
   ========================================================= */

function spawnMoonHalo() {

    events.push({

        type: 'moon',

        life: 0,

        duration: 12000,

        x:
            random(
                width * 0.65,
                width * 0.85
            ),

        y:
            random(
                height * 0.12,
                height * 0.28
            ),

        radius:
            random(
                70,
                120
            )

    });
}


function drawMoonHalo(
    moon,
    dt
) {

    moon.life += dt;


    const progress =
        moon.life /
        moon.duration;


    const fade = clamp(
        progress < 0.15
            ? progress / 0.15
            : progress > 0.8
                ? 1 -
                  (progress - 0.8) /
                  0.2
                : 1,
        0,
        1
    );


    ctx.save();

    ctx.globalCompositeOperation =
        'lighter';


    ctx.globalAlpha =
        fade *
        0.25;


    /*
     * Anillos concéntricos.
     */

    for (
        let ring = 0;
        ring < 3;
        ring++
    ) {

        ctx.strokeStyle =
            ring === 0
                ? 'rgba(255,255,255,0.6)'
                : 'rgba(140,180,255,0.25)';


        ctx.lineWidth =
            ring === 0
                ? 2
                : 5;


        ctx.beginPath();

        ctx.arc(
            moon.x,
            moon.y,
            moon.radius *
                (0.6 + ring * 0.25),
            0,
            Math.PI * 2
        );

        ctx.stroke();
    }


    /*
     * Luna central.
     */

    const glow =
        ctx.createRadialGradient(
            moon.x,
            moon.y,
            2,
            moon.x,
            moon.y,
            moon.radius * 0.45
        );


    glow.addColorStop(
        0,
        'rgba(255,255,255,0.85)'
    );

    glow.addColorStop(
        0.35,
        'rgba(210,225,255,0.25)'
    );

    glow.addColorStop(
        1,
        'rgba(120,160,255,0)'
    );


    ctx.fillStyle =
        glow;


    ctx.beginPath();

    ctx.arc(
        moon.x,
        moon.y,
        moon.radius * 0.45,
        0,
        Math.PI * 2
    );

    ctx.fill();


    ctx.restore();
}


/* =========================================================
   17. NOVA
   Evento MUY raro
   ========================================================= */

function spawnNova() {

    events.push({

        type: 'nova',

        life: 0,

        duration:
            CONFIG.novaDuration,

        x:
            random(
                width * 0.25,
                width * 0.75
            ),

        y:
            random(
                height * 0.10,
                height * 0.38
            )

    });
}


function drawNova(
    nova,
    dt
) {

    nova.life += dt;


    const progress =
        nova.life /
        nova.duration;


    const radius =
        15 +
        easeOutCubic(
            Math.min(
                progress * 1.7,
                1
            )
        ) *
        180;


    const fade = clamp(
        progress < 0.15
            ? progress / 0.15
            : progress > 0.65
                ? 1 -
                  (progress - 0.65) /
                  0.35
                : 1,
        0,
        1
    );


    ctx.save();

    ctx.globalCompositeOperation =
        'lighter';


    /*
     * Onda de energía.
     */

    ctx.globalAlpha =
        fade * 0.25;


    ctx.strokeStyle =
        '#fdea47';


    ctx.lineWidth = 3;


    ctx.beginPath();

    ctx.arc(
        nova.x,
        nova.y,
        radius,
        0,
        Math.PI * 2
    );

    ctx.stroke();


    /*
     * Flash.
     */

    const glow =
        ctx.createRadialGradient(
            nova.x,
            nova.y,
            0,
            nova.x,
            nova.y,
            radius * 0.65
        );


    glow.addColorStop(
        0,
        `rgba(255,255,255,${fade})`
    );


    glow.addColorStop(
        0.12,
        `rgba(253,234,71,${fade * 0.8})`
    );


    glow.addColorStop(
        0.5,
        `rgba(140,180,255,${fade * 0.15})`
    );


    glow.addColorStop(
        1,
        'rgba(0,0,0,0)'
    );


    ctx.fillStyle =
        glow;


    ctx.beginPath();

    ctx.arc(
        nova.x,
        nova.y,
        radius * 0.65,
        0,
        Math.PI * 2
    );

    ctx.fill();


    ctx.restore();
}


/* =========================================================
   18. EVENTOS ESPECIALES
   ========================================================= */

function scheduleNextEvent() {

    nextSpecialEvent =
        elapsed +
        random(
            CONFIG.eventMinDelay,
            CONFIG.eventMaxDelay
        );
}


/*
 * Probabilidades:
 *
 * 30%  Cometa
 * 25%  Aurora gigante
 * 20%  Lluvia de meteoros
 * 15%  Halo lunar
 *  8%  Nova
 *  2%  Tormenta celestial
 */

function triggerSpecialEvent() {

    const roll =
        Math.random();


    if (roll < 0.30) {

        spawnComet();

    } else if (roll < 0.55) {

        spawnGiantAurora();

    } else if (roll < 0.75) {

        spawnMeteorStorm();

    } else if (roll < 0.90) {

        spawnMoonHalo();

    } else if (roll < 0.98) {

        spawnNova();

    } else {

        /*
         * ⭐ EVENTO ULTRA RARO ⭐
         *
         * Aurora gigantesca +
         * lluvia de meteoros +
         * cometa.
         */

        spawnGiantAurora();


        setTimeout(() => {

            spawnMeteorStorm();

        }, 1800);


        setTimeout(() => {

            spawnComet();

        }, 4000);
    }


    scheduleNextEvent();
}


/* =========================================================
   19. EVENTOS
   ========================================================= */

function updateEvents(
    dt
) {

    if (
        elapsed >=
        nextSpecialEvent
    ) {

        triggerSpecialEvent();
    }


    for (
        let i =
            events.length - 1;
        i >= 0;
        i--
    ) {

        const event =
            events[i];


        switch (
            event.type
        ) {

            case 'comet':

                drawComet(
                    event,
                    dt
                );

                break;


            case 'giantAurora':

                drawGiantAurora(
                    event,
                    dt
                );

                break;


            case 'meteorStorm':

                updateMeteorStorm(
                    event,
                    dt
                );

                break;


            case 'moon':

                drawMoonHalo(
                    event,
                    dt
                );

                break;


            case 'nova':

                drawNova(
                    event,
                    dt
                );

                break;
        }


        if (
            event.life >=
            event.duration
        ) {

            events.splice(
                i,
                1
            );
        }
    }
}


/* =========================================================
   20. ANIMACIÓN
   ========================================================= */

/*
 * Si la pestaña está en segundo plano, requestAnimationFrame ya
 * se limita solo, pero seguimos calculando todo por detrás y al
 * volver se acumula un `dt` enorme. Pausamos del todo el bucle
 * y, al volver, reseteamos el reloj para evitar un salto brusco.
 */
function handleVisibilityChange() {

    if (document.hidden) {

        cancelAnimationFrame(
            animationFrameId
        );

    } else {

        lastTime = performance.now();

        animationFrameId =
            requestAnimationFrame(
                animate
            );
    }
}

document.addEventListener(
    'visibilitychange',
    handleVisibilityChange
);


function animate(now) {

    const dt =
        Math.min(
            now - lastTime,
            50
        );


    lastTime = now;

    elapsed += dt;


    ctx.clearRect(
        0,
        0,
        width,
        height
    );


    /*
     * Orden de render:
     */

    drawAmbientAurora();

    drawStars();

    updateShootingStars(dt);

    updateEvents(dt);


    animationFrameId =
        requestAnimationFrame(
            animate
        );
}


/* =========================================================
   21. INICIO
   ========================================================= */

resize();

scheduleNextEvent();

scheduleShootingStar();

requestAnimationFrame(
    animate
);


/* =========================================================
   22. LIMPIEZA
   ========================================================= */

window.unmountCustomTheme = function () {

    console.log(
        "🧹 [Theme] Limpiando el tema celestial de Wiltolion"
    );


    cancelAnimationFrame(
        animationFrameId
    );


    window.removeEventListener(
        'resize',
        onWindowResize
    );

    clearTimeout(resizeTimeout);

    document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
    );


    if (contentBox) {
        contentBox.style.background = '';
    }


    const bg =
        document.getElementById(
            'wiltolion-celestial-bg'
        );


    if (bg) {
        bg.remove();
    }


    stars.length = 0;
    shootingStars.length = 0;
    events.length = 0;
    particles.length = 0;
};