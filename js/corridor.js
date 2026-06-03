// 1. БАЗОВІ НАЛАШТУВАННЯ
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020202); // Поглинаюча темрява
scene.fog = new THREE.Fog(0x020202, 2, 25); // Туман тепер ближче і густіший

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
document.getElementById('game-container').appendChild(renderer.domElement);

const ambientLight = new THREE.AmbientLight(0x111111, 0.5); // Дуже тьмяне загальне світло
scene.add(ambientLight);

// Ліхтарик гравця (тепер ледве світить перед собою)
const playerLight = new THREE.PointLight(0xffeeba, 0.6, 12);
camera.add(playerLight);
scene.add(camera);

// 2. ГЕНЕРАЦІЯ ГОТЕЛЬНОГО КОРИДОРУ
const corridorLength = 150;
const width = 8;

// Базові матеріали стін і дверей
const woodMat = new THREE.MeshLambertMaterial({ color: 0x2e0d06 }); // Темне, розкішне червоне дерево
const wallpaperMat = new THREE.MeshLambertMaterial({ color: 0x26331d }); // Дуже темна оливка
const doorMat = new THREE.MeshLambertMaterial({ color: 0x1a0804 });

// ПРОЦЕДУРНИЙ КИЛИМ (Бордовий із золотою окантовкою)
function createCarpetTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    
    // Основний колір килима
    ctx.fillStyle = '#4a0a0a'; 
    ctx.fillRect(0, 0, 128, 128);
    
    // Золоті смуги
    ctx.fillStyle = '#8a6a1c'; 
    ctx.fillRect(10, 0, 8, 128);   // Ліва окантовка
    ctx.fillRect(110, 0, 8, 128);  // Права окантовка

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter; // Шакальність
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, corridorLength / 2); // Тайлінг вздовж коридору
    return tex;
}
const carpetMat = new THREE.MeshLambertMaterial({ map: createCarpetTexture() });

// Підлога
const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, corridorLength), carpetMat);
floor.rotation.x = -Math.PI / 2;
floor.position.z = -corridorLength / 2 + 5;
scene.add(floor);

// Стеля (Тепер з такого ж червоного дерева)
const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, corridorLength), woodMat);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = 8;
ceiling.position.z = -corridorLength / 2 + 5;
scene.add(ceiling);

// Стіни (Ліва і Права)
function buildWall(xOffset) {
    const woodWall = new THREE.Mesh(new THREE.PlaneGeometry(corridorLength, 3), woodMat);
    woodWall.rotation.y = xOffset > 0 ? -Math.PI / 2 : Math.PI / 2;
    woodWall.position.set(xOffset, 1.5, -corridorLength / 2 + 5);
    scene.add(woodWall);

    const paperWall = new THREE.Mesh(new THREE.PlaneGeometry(corridorLength, 5), wallpaperMat);
    paperWall.rotation.y = xOffset > 0 ? -Math.PI / 2 : Math.PI / 2;
    paperWall.position.set(xOffset, 5.5, -corridorLength / 2 + 5);
    scene.add(paperWall);
}
buildWall(width / 2);
buildWall(-width / 2);

// ВЕРТИКАЛЬНІ ПАНЕЛІ (Створюють відчуття руху)
const pillarGeo = new THREE.BoxGeometry(0.2, 8, 0.4);
for (let z = 5; z > -corridorLength; z -= 4) {
    let pL = new THREE.Mesh(pillarGeo, woodMat);
    pL.position.set(-width/2 + 0.1, 4, z);
    scene.add(pL);
    
    let pR = new THREE.Mesh(pillarGeo, woodMat);
    pR.position.set(width/2 - 0.1, 4, z);
    scene.add(pR);
}

// Зачинені двері позаду (Пофікшено шпарину)
const startWallGroup = new THREE.Group();
const startWall = new THREE.Mesh(new THREE.PlaneGeometry(width, 8), wallpaperMat);
startWall.position.set(0, 4, 0);
startWallGroup.add(startWall);

const startDoor = new THREE.Mesh(new THREE.PlaneGeometry(3, 6), doorMat);
startDoor.position.set(0, 3, 0.05); // Трохи виступає
startWallGroup.add(startDoor);

startWallGroup.position.z = 4; // Впритул до спини
startWallGroup.rotation.y = Math.PI; 
scene.add(startWallGroup);

// Світильники (Рідші і тьмяніші)
for (let z = 0; z > -corridorLength; z -= 30) {
    let lampLight = new THREE.PointLight(0xffcc88, 0.8, 15);
    lampLight.position.set(0, 7.5, z);
    scene.add(lampLight);
}

// 3. ПАНІЧНИЙ ТЕКСТ
const panicText = document.createElement('div');
panicText.style.position = 'absolute';
panicText.style.top = '50%';
panicText.style.left = '50%';
panicText.style.transform = 'translate(-50%, -50%)';
panicText.style.color = '#ff0000';
panicText.style.fontFamily = 'monospace';
panicText.style.fontSize = '30px';
panicText.style.fontWeight = 'bold';
panicText.style.textAlign = 'center';
panicText.style.textTransform = 'uppercase';
panicText.style.textShadow = '4px 0 0 blue, -4px 0 0 green'; 
panicText.style.opacity = '0';
panicText.style.zIndex = '50';
panicText.style.pointerEvents = 'none';
panicText.innerHTML = `<style>
    @keyframes jitter {
        0% { transform: translate(-50%, -50%) skew(0deg); }
        20% { transform: translate(-52%, -51%) skew(-5deg); }
        40% { transform: translate(-48%, -49%) skew(5deg); }
        60% { transform: translate(-51%, -48%) skew(-2deg); }
        80% { transform: translate(-49%, -52%) skew(2deg); }
        100% { transform: translate(-50%, -50%) skew(0deg); }
    }
</style>
<div style="animation: jitter 0.1s infinite;">Вона ненавидить твій погляд.<br>Відвернись і йди всліпу.</div>`;
document.body.appendChild(panicText);

// 4. ІНІЦІАЛІЗАЦІЯ
initControls(camera, renderer.domElement);
initShaders(renderer, scene, camera);
camera.position.set(0, 4, 0);

// 5. ЛОГІКА ЗАГАДКИ
let isResetting = false;
let textShown = false;
const viewDirection = new THREE.Vector3();

function failAndReset() {
    isResetting = true;
    if (typeof triggerGlitchEffect === 'function') triggerGlitchEffect();
    setTimeout(() => { location.reload(); }, 300);
}

function successAndProceed() {
    isResetting = true;
    if (typeof triggerGlitchEffect === 'function') triggerGlitchEffect();
    setTimeout(() => { window.location.href = 'void.html'; }, 300);
}

function animate() {
    requestAnimationFrame(animate);
    
    if (controls && controls.isLocked && !isResetting) {
        updateControls();
        
        let pos = camera.position;
        camera.getWorldDirection(viewDirection); 
        
        // --- НОВА ПІДКАЗКА ЗІ СВІТЛОМ ---
        if (viewDirection.z < -0.1) {
            // Гравець дивиться в темряву (-Z) -> світло жорстко глючить і гасне
            playerLight.intensity = Math.random() * 0.3; 
        } else {
            // Гравець дивиться на двері (+Z) -> світло стабільне
            playerLight.intensity = 0.6; 
        }
        // --------------------------------
        
        // Фізичні межі коридору
        if (pos.x > 3) pos.x = 3;
        if (pos.x < -3) pos.x = -3;
        if (pos.z > 3) pos.z = 3; 

        // ЗАГАДКА 1: Невидима стіна
        if (pos.z < -15 && viewDirection.z < 0) {
            pos.z = -15; 
        }

        // ЗАГАДКА 2: Тригер тексту
        if (pos.z < -40 && !textShown) {
            textShown = true;
            panicText.style.opacity = '1';
        }

        // ЗАГАДКА 3: Смертельний погляд
        if (pos.z < -45 && pos.z > -110 && viewDirection.z < -0.2) {
            failAndReset();
        }

        // ФІНАЛ
        if (pos.z < -120) {
            successAndProceed();
        }
    }
    
    if (typeof updateShaders === 'function') updateShaders(0.016); 
    
    if (typeof composer !== 'undefined' && composer) {
        composer.render();
    } else {
        renderer.render(scene, camera);
    }
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});