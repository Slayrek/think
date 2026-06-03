// 1. БАЗОВІ НАЛАШТУВАННЯ
const scene = new THREE.Scene();
const poolColor = new THREE.Color(0x07111a); 
scene.background = poolColor;
scene.fog = new THREE.Fog(poolColor, 5, 50); 

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
document.getElementById('game-container').appendChild(renderer.domElement);

const ambientLight = new THREE.AmbientLight(0x223344, 1.5); 
scene.add(ambientLight);

const playerLight = new THREE.PointLight(0x88ccff, 1.2, 40); 
camera.add(playerLight);
scene.add(camera); 

// 2. БЕЗПЕЧНА ГЕНЕРАЦІЯ ЛАБІРИНТУ ТА КОЛІЗІЇ
window.walls = []; // Масив для фізики стін
window.sidewalks = []; // Масив для фізики тротуарів

const floorMat = new THREE.MeshLambertMaterial({ color: 0x113344 }); 
const wallMat = new THREE.MeshLambertMaterial({ color: 0x113344 });

// Підлога та Стеля
const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), floorMat);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), floorMat);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = 10;
scene.add(ceiling);

// ВОДА
const waterGeo = new THREE.PlaneGeometry(200, 200);
const waterMat = new THREE.MeshLambertMaterial({ color: 0x004455, transparent: true, opacity: 0.8 });
const water = new THREE.Mesh(waterGeo, waterMat);
water.rotation.x = -Math.PI / 2;
water.position.y = 0.75; 
scene.add(water);

// ГЕНЕРАЦІЯ ГЛУХИХ СТІН ПО ПЕРИМЕТРУ (Щоб не випасти за карту)
const borderGeo = new THREE.BoxGeometry(200, 15, 2);
const borders = [
    { x: 0, z: -100, rot: 0 },   // Північ
    { x: 0, z: 100, rot: 0 },    // Південь
    { x: 100, z: 0, rot: Math.PI/2 }, // Схід
    { x: -100, z: 0, rot: Math.PI/2 } // Захід
];

borders.forEach(b => {
    let border = new THREE.Mesh(borderGeo, wallMat);
    border.position.set(b.x, 7.5, b.z);
    border.rotation.y = b.rot;
    scene.add(border);
    // Додаємо в колізію (з невеликим запасом товщини)
    let isVertical = b.rot > 0;
    window.walls.push({
        minX: b.x - (isVertical ? 2 : 100), maxX: b.x + (isVertical ? 2 : 100),
        minZ: b.z - (isVertical ? 100 : 2), maxZ: b.z + (isVertical ? 100 : 2)
    });
});

// ГЕНЕРАЦІЯ ВНУТРІШНІХ СТІН І ТРОТУАРІВ
const gridSize = 12; 
const spacing = 16; 
const sidewalkSize = 14; 
const wallSize = 10; 

const sidewalkGeo = new THREE.BoxGeometry(sidewalkSize, 1.5, sidewalkSize); // Тротуар
const wallGeo = new THREE.BoxGeometry(wallSize, 15, wallSize); // Стіна

for (let x = -gridSize/2; x < gridSize/2; x++) {
    for (let z = -gridSize/2; z < gridSize/2; z++) {
        if (Math.abs(x) < 2 && Math.abs(z) < 2) continue; // Місце спавну

        if (Math.random() < 0.3) {
            let px = x * spacing;
            let pz = z * spacing;

            // 1. Тротуар
            let sidewalk = new THREE.Mesh(sidewalkGeo, floorMat);
            sidewalk.position.set(px, 0.75, pz); // Висота 1.5, центр 0.75 -> Верхня кришка на Y=1.5
            scene.add(sidewalk);
            window.sidewalks.push({
                minX: px - sidewalkSize/2, maxX: px + sidewalkSize/2,
                minZ: pz - sidewalkSize/2, maxZ: pz + sidewalkSize/2
            });

            // 2. Стіна (стоїть на тротуарі)
            let wall = new THREE.Mesh(wallGeo, wallMat);
            wall.position.set(px, 7.5, pz); 
            scene.add(wall);
            window.walls.push({
                minX: px - wallSize/2, maxX: px + wallSize/2,
                minZ: pz - wallSize/2, maxZ: pz + wallSize/2
            });
        }
    }
}

// ЗАВАНТАЖЕННЯ ТЕКСТУРИ КАХЛЮ
const textureLoader = new THREE.TextureLoader();
textureLoader.load('assets/textures/tile.png', function(texture) {
    texture.magFilter = THREE.NearestFilter;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    
    const floorTex = texture.clone(); floorTex.repeat.set(50, 50); floorTex.needsUpdate = true;
    const wallTex = texture.clone(); wallTex.repeat.set(2, 2.5); wallTex.needsUpdate = true;

    floorMat.map = floorTex; floorMat.color.setHex(0xaaaaaa); floorMat.needsUpdate = true;
    wallMat.map = wallTex; wallMat.color.setHex(0xaaaaaa); wallMat.needsUpdate = true;
});

// ГЛОБАЛЬНІ ФУНКЦІЇ ДЛЯ ФІЗИКИ
window.checkWallCollision = function(x, z) {
    const r = 0.5; // Радіус гравця
    for (let w of window.walls) {
        if (x + r > w.minX && x - r < w.maxX && z + r > w.minZ && z - r < w.maxZ) return true;
    }
    return false;
};

window.checkSidewalk = function(x, z) {
    const r = 0.1; 
    for (let s of window.sidewalks) {
        if (x + r > s.minX && x - r < s.maxX && z + r > s.minZ && z - r < s.maxZ) return true;
    }
    return false;
};

// 3. ІНІЦІАЛІЗУЄМО УПРАВЛІННЯ І ШЕЙДЕРИ
initControls(camera, renderer.domElement);
initShaders(renderer, scene, camera);
camera.position.set(0, 2.0, 0); // Початкова позиція у воді

// 4. МЕХАНІКА ЧАТУ
let distanceWalked = 0;
let lastZ = camera.position.z;
let lastX = camera.position.x;
let chatTriggered = false;
let chatActive = false;

const chatContainer = document.getElementById('chat-container');
const chatHistory = document.getElementById('chat-history');
const typingIndicator = document.getElementById('typing-indicator');
const replyBtn = document.getElementById('reply-btn');

const dialogueNodes = [
    { angel: "Ти відчуваєш цей запах хлорки? Він мав би очищати. Але тут він лише консервує порожнечу.", reply: "Хто ти?" },
    { angel: "Я уламок чийогось забутого задуму. Вони створили мене, щоб я слухала, але ніколи не дали голосу. Ви, люди, любите створювати монстрів зі своїх несказаних слів.", reply: "Чому ми тут?" },
    { angel: "Бо ти йдеш спиною вперед у своєму житті. Ти шукаєш вихід там, де система циклічна. Знайди сліпу зону, або станеш ще одним пікселем на цьому кахлі.", reply: "[ Кінець зв'язку ]" }
];

let currentNode = 0;

function triggerChat() {
    chatTriggered = true;
    chatActive = true;
    controls.unlock(); 
    chatContainer.style.display = 'block';
    progressChat();
}

function progressChat() {
    replyBtn.style.display = 'none';
    typingIndicator.style.display = 'block';
    
    setTimeout(() => {
        typingIndicator.style.display = 'none';
        
        const msg = document.createElement('div');
        msg.style.marginBottom = '10px';
        msg.innerHTML = `<strong style="color:#ff4444;">Angel:</strong> ${dialogueNodes[currentNode].angel}`;
        chatHistory.appendChild(msg);
        chatHistory.scrollTop = chatHistory.scrollHeight; 
        
        replyBtn.innerText = `[ ${dialogueNodes[currentNode].reply} ]`;
        replyBtn.style.display = 'block';
    }, 2500);
}

if (replyBtn) {
    replyBtn.addEventListener('click', () => {
        const msg = document.createElement('div');
        msg.style.marginBottom = '10px';
        msg.style.color = '#fff';
        msg.innerHTML = `<strong>Ти:</strong> ${dialogueNodes[currentNode].reply}`;
        chatHistory.appendChild(msg);
        
        currentNode++;
        
        if (currentNode < dialogueNodes.length) {
            progressChat();
        } else {
            replyBtn.style.display = 'none';
            typingIndicator.style.display = 'block';
            setTimeout(() => {
                typingIndicator.style.display = 'none';
                chatContainer.style.display = 'none';
                
                // Врубаємо жорсткий гліч на екран
                if (typeof triggerGlitchEffect === 'function') triggerGlitchEffect();
                
                // Чекаємо 300 мілісекунд (щоб гравець встиг злякатися глічу) 
                // і жорстко перекидаємо його в коридор
                setTimeout(() => {
                    window.location.href = 'corridor.html';
                }, 300);
                
            }, 2000);
        }
    });
}

// 5. ІГРОВИЙ ЦИКЛ
function animate() {
    requestAnimationFrame(animate);
    
    if (controls && controls.isLocked && !chatActive) {
        updateControls();
        
        let dx = camera.position.x - lastX;
        let dz = camera.position.z - lastZ;
        distanceWalked += Math.sqrt(dx*dx + dz*dz);
        
        lastX = camera.position.x;
        lastZ = camera.position.z;

        if (distanceWalked > 150 && !chatTriggered) {
            triggerChat();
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