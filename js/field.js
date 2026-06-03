// 1. БАЗОВІ НАЛАШТУВАННЯ СЦЕНИ
const scene = new THREE.Scene();
const skyColor = new THREE.Color(0x7ec0ee); // Блідо-блакитне лімінальне небо
scene.background = skyColor;
scene.fog = new THREE.Fog(skyColor, 20, 100); // Туман зливається з небом

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
document.getElementById('game-container').appendChild(renderer.domElement);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
scene.add(ambientLight);

// 2. ГЕНЕРАЦІЯ ОТОЧЕННЯ (Поле, Стежка, Трава)
// Величезна двостороння площина, щоб ніколи не провалюватись
const groundGeometry = new THREE.PlaneGeometry(2000, 2000); 
const groundMaterial = new THREE.MeshBasicMaterial({ 
    color: 0x2e3b2e, 
    side: THREE.DoubleSide // ЗАПОБІЖНИК ВІД ЗНИКАННЯ ЗЕМЛІ
}); 
const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.position.z = -500; // Посуваємо далеко вперед
scene.add(ground);

// Стежка (тепер вона реально закінчується)
const pathGeo = new THREE.PlaneGeometry(3, 130); 
const pathMat = new THREE.MeshBasicMaterial({ color: 0x4a4233, side: THREE.DoubleSide }); 
const path = new THREE.Mesh(pathGeo, pathMat);
path.rotation.x = -Math.PI / 2;
path.position.set(0, 0.05, -55); // Від Z=10 до Z=-120
scene.add(path);

// ПРОЦЕДУРНА ТРАВА (Без зовнішніх PNG)
function createGrassTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    
    // Темний, кислотно-болотний колір (стиль ПС1)
    ctx.fillStyle = '#476339'; 
    ctx.beginPath();
    ctx.moveTo(10, 64); ctx.lineTo(25, 10); ctx.lineTo(40, 64);
    ctx.fill();
    
    // Світліший акцент
    ctx.fillStyle = '#335524'; 
    ctx.beginPath();
    ctx.moveTo(30, 64); ctx.lineTo(45, 20); ctx.lineTo(60, 64);
    ctx.fill();

    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter; // Робимо піксельним
    return texture;
}

const grassTexture = createGrassTexture();
const grassMaterial = new THREE.SpriteMaterial({ map: grassTexture });
const grassGroup = new THREE.Group();
scene.add(grassGroup);

// Розкидаємо 600 кущів трави
for (let i = 0; i < 600; i++) {
    let grass = new THREE.Sprite(grassMaterial);
    
    let x = (Math.random() - 0.5) * 200; // По ширині
    let z = 10 - Math.random() * 400;    // В глибину поля
    
    // Щоб трава не росла прямо на стежці
    if (Math.abs(x) < 2.5 && z > -120) {
        x += (x > 0 ? 3 : -3);
    }

    let size = 1.5 + Math.random() * 2; // Різний розмір
    grass.scale.set(size, size, 1);
    grass.position.set(x, size / 2, z); // Ставимо точно на землю
    
    grassGroup.add(grass);
}

// Створюємо елемент для примарного шепоту
const whisperText = document.createElement('div');
whisperText.style.position = 'absolute';
whisperText.style.top = '50%';
whisperText.style.left = '50%';
whisperText.style.transform = 'translate(-50%, -50%)';
whisperText.style.color = '#ffffff';
whisperText.style.fontFamily = 'monospace';
whisperText.style.fontSize = '20px';
whisperText.style.textAlign = 'center';
whisperText.style.textShadow = '2px 0 0 red, -2px 0 0 blue'; 
whisperText.style.opacity = '0';
whisperText.style.transition = 'opacity 0s ease-in-out'; // Зробив плавнішу появу
whisperText.style.pointerEvents = 'none'; 
whisperText.style.zIndex = '50';
whisperText.innerHTML = "Ти зупинився, бо зникла лінія під ногами?<br>Тобі завжди був потрібен повідок, щоб розуміти, куди рухатись.<br><br>Роби крок. Під тобою ніколи нічого не було.";
document.body.appendChild(whisperText);

let messageShown = false;

// 3. ЗВУКИ (Поки вимкнено для тесту)
const listener = new THREE.AudioListener();
camera.add(listener);

// 4. СПРАЙТИ (Дерево, Зграя хмарок, Силует Ангела)
const textureLoader = new THREE.TextureLoader();

let treeSprite;
textureLoader.load('assets/textures/tree.png', function(texture) {
    texture.magFilter = THREE.NearestFilter;
    const material = new THREE.SpriteMaterial({ map: texture });
    treeSprite = new THREE.Sprite(material);
    treeSprite.scale.set(15, 15, 1);
    treeSprite.position.set(0, 7.5, -50); 
    scene.add(treeSprite);
});

let cloudsArray = []; 
let cloudsSpawned = false;
let cloudMaterial;

textureLoader.load('assets/textures/eye_cloud.png', function(texture) {
    texture.magFilter = THREE.NearestFilter; 
    cloudMaterial = new THREE.SpriteMaterial({ map: texture, transparent: true, opacity: 0 });

    for(let i = 0; i < 150; i++) {
        let cloud = new THREE.Sprite(cloudMaterial);
        let x = (Math.random() - 0.5) * 400; 
        let y = 15 + Math.random() * 40;     
        let z = -50 - Math.random() * 350;   

        let size = 10 + Math.random() * 20; 
        cloud.scale.set(size * 2, size, 1); 
        cloud.position.set(x, y, z);
        
        cloud.userData = {
            speedX: (Math.random() - 1) * 0.03,
            speedY: (Math.random() - 1) * 0.01
        };

        scene.add(cloud);
        cloudsArray.push(cloud);
    }
});

let angelSilhouette;
textureLoader.load('assets/textures/angel_silhouette.png', function(texture) {
    texture.magFilter = THREE.NearestFilter;
    const material = new THREE.SpriteMaterial({ map: texture, color: 0x000000 }); 
    angelSilhouette = new THREE.Sprite(material);
    angelSilhouette.scale.set(8, 12, 1);
    angelSilhouette.position.set(0, 6, 10); 
    scene.add(angelSilhouette);
});

// 5. ІГРОВА ЛОГІКА ТА МЕХАНІКИ
initControls(camera, renderer.domElement); 

let distanceWalked = 0;
let lastZ = camera.position.z;
let eventTriggered = false;

function triggerJumpscare() {
    eventTriggered = true;
    controls.unlock();
    camera.rotation.y += Math.PI; 
    
    setTimeout(() => {
        if (typeof triggerGlitchEffect === 'function') triggerGlitchEffect();

        setTimeout(() => {
            window.location.href = 'poolrooms.html';
        }, 200);

    }, 300);
}

function animate() {
    requestAnimationFrame(animate);
    
    // Жорсткий запобіжник, щоб камера ніколи не падала під землю
    if (camera.position.y !== 2.0) camera.position.y = 2.0;
    
    if (!eventTriggered && controls && controls.isLocked) {
        updateControls();
        
        let currentZ = camera.position.z;
        if (currentZ < lastZ) {
            distanceWalked += (lastZ - currentZ);
        }
        lastZ = currentZ;

        if (treeSprite) treeSprite.position.z = camera.position.z - 50; 

        if (distanceWalked > 100 && !cloudsSpawned) {
            cloudsSpawned = true;
        }

        // Тригер тексту (коли стежка закінчується)
        if (distanceWalked > 95 && !messageShown) {
            messageShown = true;
            whisperText.style.opacity = '1'; 
            
            setTimeout(() => {
                whisperText.style.opacity = '0';
            }, 10000); // 7 секунд на прочитання
        }

        if (cloudsSpawned && cloudMaterial && cloudMaterial.opacity < 1) {
            cloudMaterial.opacity += 0.005;
        }

        if (cloudsSpawned) {
            cloudsArray.forEach(cloud => {
                cloud.position.x += cloud.userData.speedX;
                cloud.position.y += cloud.userData.speedY;
                cloud.position.y += Math.sin(Date.now() * 0.001 + cloud.position.x) * 0.02; 
            });
        }

        if (distanceWalked > 350) {
            triggerJumpscare();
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

initShaders(renderer, scene, camera);