// Кастомний шейдер для VHS ефекту
const VHSShader = {
    uniforms: {
        "tDiffuse": { value: null }, // Сюди передається сама гра (рендер сцени)
        "time": { value: 0.0 },      // Час для анімації шуму
        "glitchIntensity": { value: 0.0 } // 0 - спокійний шум, 1 і більше - жорсткий гліч
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float time;
        uniform float glitchIntensity;
        varying vec2 vUv;

        // Генератор псевдовипадкового шуму
        float rand(vec2 co){
            return fract(sin(dot(co.xy ,vec2(12.9898,78.233))) * 43758.5453);
        }

        void main() {
            vec2 uv = vUv;

            // 1. Хроматична аберація (RGB shift)
            // Чим вищий glitchIntensity, тим сильніше роз'їжджаються кольори
            float rgbShift = 0.002 + (glitchIntensity * 0.05);
            vec4 cr = texture2D(tDiffuse, uv + vec2(rgbShift, 0.0));
            vec4 cg = texture2D(tDiffuse, uv);
            vec4 cb = texture2D(tDiffuse, uv - vec2(rgbShift, 0.0));
            vec4 color = vec4(cr.r, cg.g, cb.b, cg.a);

            // 2. Сканлайни (смуги старого кінескопа)
            float scanline = sin(uv.y * 800.0) * 0.04;
            color.rgb -= scanline;

            // 3. Динамічний шум (плівка)
            float noise = (rand(uv + time) - 0.5) * (0.1 + glitchIntensity * 0.8);
            color.rgb += noise;

            gl_FragColor = color;
        }
    `
};

// Глобальні змінні для пост-обробки
let composer;
let vhsPass;

// Функція ініціалізації (викликатимемо її в field.js)
function initShaders(renderer, scene, camera) {
    composer = new THREE.EffectComposer(renderer);
    
    // Перший пас - рендер нашої сцени
    const renderPass = new THREE.RenderPass(scene, camera);
    composer.addPass(renderPass);

    // Другий пас - накладання ВХС шейдера
    vhsPass = new THREE.ShaderPass(VHSShader);
    vhsPass.renderToScreen = true;
    composer.addPass(vhsPass);
}

// Функція для оновлення часу (щоб шум "рухався")
function updateShaders(deltaTime) {
    if (vhsPass) {
        vhsPass.uniforms["time"].value += deltaTime;
    }
}

// Функція для скрімеру (викликаємо перед переходом на іншу локу)
function triggerGlitchEffect() {
    if (vhsPass) {
        vhsPass.uniforms["glitchIntensity"].value = 1.5; // Екран розірве від шуму
    }
}