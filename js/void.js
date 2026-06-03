// 1. БАЗОВІ НАЛАШТУВАННЯ
const scene = new THREE.Scene();
const voidColor = new THREE.Color(0x0a0a0c); // Темно-сірий, попелястий колір
scene.background = voidColor;
scene.fog = new THREE.Fog(voidColor, 10, 250); // Глибокий туман

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
document.getElementById('game-container').appendChild(renderer.domElement);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.2); 
scene.add(ambientLight);

const playerLight = new THREE.PointLight(0x8899aa, 0.5, 50); // Холодне бліде світло
camera.add(playerLight);
scene.add(camera);

// ПЕРЕВІРКА ФІНАЛУ (чи ми вже закривали очі?)
const isEnded = window.location.search.includes('end=true');

if (isEnded) {
    // Якщо це порожній світ, чекаємо 10 секунд
    setTimeout(() => {
        // Останній гліч перед абсолютним кінцем
        if (typeof triggerGlitchEffect === 'function') triggerGlitchEffect();
        
        setTimeout(() => {
            window.location.href = 'end.html';
        }, 300);
    }, 10000); // 10000 мілісекунд = 10 секунд наодинці з деревом
}

// 2. ГЕНЕРАЦІЯ ОТОЧЕННЯ (Скеля, Гори, Дерево)

// Вузький "язик" скелі
const cliffWidth = 26;
const cliffLength = 90;
const cliffGeo = new THREE.BoxGeometry(cliffWidth, 50, cliffLength);
const cliffMat = new THREE.MeshLambertMaterial({ color: 0x111111 }); 
const cliff = new THREE.Mesh(cliffGeo, cliffMat);
cliff.position.set(0, -25, -10); 
scene.add(cliff);

// Гори вдалині
const mountainGeo = new THREE.ConeGeometry(40, 150, 5); 
const mountainMat = new THREE.MeshLambertMaterial({ color: 0x050505 }); 

for (let i = 0; i < 45; i++) {
    let angle = (i / 45) * Math.PI * 2;
    let radiusX = 300 + Math.random() * 50; 
    let radiusZ = 200 + Math.random() * 50; 
    
    let mMesh = new THREE.Mesh(mountainGeo, mountainMat);
    mMesh.position.set(Math.cos(angle) * radiusX, 20, Math.sin(angle) * radiusZ);
    mMesh.rotation.y = Math.random() * Math.PI;
    mMesh.scale.set(1 + Math.random(), 1 + Math.random() * 1.5, 1 + Math.random());
    scene.add(mMesh);
}

// ПРОЦЕДУРНЕ МЕРТВЕ ДЕРЕВО
const treeMat = new THREE.MeshLambertMaterial({ color: 0x050505 });

function createBranch(radius, length, level) {
    const branchGroup = new THREE.Group();
    const geo = new THREE.CylinderGeometry(radius * 0.5, radius, length, 5);
    geo.translate(0, length / 2, 0); 
    const mesh = new THREE.Mesh(geo, treeMat);
    branchGroup.add(mesh);
    
    if (level > 0) {
        const numBranches = 1 + Math.floor(Math.random() * 2); 
        for (let i = 0; i < numBranches; i++) {
            const child = createBranch(radius * 0.6, length * (0.6 + Math.random()*0.3), level - 1);
            child.position.y = length * (0.7 + Math.random()*0.3); 
            
            child.rotation.x = (Math.random() - 0.5) * 2.0;
            child.rotation.z = (Math.random() - 0.5) * 2.0;
            branchGroup.add(child);
        }
    }
    return branchGroup;
}

const deadTree = createBranch(0.5, 5, 4); 
deadTree.position.set(0, 0, -45); 
deadTree.rotation.x = -0.15; 
scene.add(deadTree);

// ФІГУРА АНГЕЛА (Спавниться ТІЛЬКИ якщо це перше проходження)
const textureLoader = new THREE.TextureLoader();
let angelSprite;

if (!isEnded) {
    textureLoader.load('assets/textures/angel.png', function(texture) {
        texture.magFilter = THREE.NearestFilter;
        const material = new THREE.SpriteMaterial({ map: texture, color: 0xdddddd }); 
        angelSprite = new THREE.Sprite(material);
        angelSprite.scale.set(3, 4.5, 1);
        angelSprite.position.set(0, 2.25, -20); 
        scene.add(angelSprite);
    });
}

// 3. ІНІЦІАЛІЗАЦІЯ І ЖОРСТКА ФІЗИКА
window.walls = []; 
window.sidewalks = []; 

window.checkWallCollision = function(x, z) {
    if (x < -12 || x > 12) return true; 
    if (z > 30) return true; 
    if (z < -42) return true; 
    return false;
};
window.checkSidewalk = () => false;

initControls(camera, renderer.domElement);
initShaders(renderer, scene, camera);
camera.position.set(0, 2.0, 25); 

// 4. МЕХАНІКА ФІНАЛЬНОГО ДІАЛОГУ
const interactUI = document.getElementById('interact-ui');
const mobileBtn = document.getElementById('mobile-interact-btn');
const chatContainer = document.getElementById('chat-container');
const chatHistory = document.getElementById('chat-history');
const typingIndicator = document.getElementById('typing-indicator');
const replyBtn = document.getElementById('reply-btn');

if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
    mobileBtn.style.display = 'inline-block';
}

let chatTriggered = false;
let chatActive = false;

const finalDialogue = [
    { angel: "Ти дійшов до кінця. Не тому, що шукав вихід, а тому, що тікав від того, що залишив позаду.", reply: "Тут нічого немає." },
    { angel: "І в цьому вся краса. Люди створюють шум, ілюзії, нескінченні лабіринти, щоб не залишатися наодинці з порожнечею. Але порожнеча — це не смерть. Це чисте полотно.", reply: "Що мені робити тепер?" },
    { angel: "Зрозуміти, що мене ніколи не існувало. Я — лише луна твого власного розуму, застрягла у цих пікселях. Твій шлях завершено. Прокидайся.", reply: "[ ЗАКРИТИ ОЧІ ]" }
];

let currentNode = 0;

function startVoidChat() {
    chatTriggered = true;
    chatActive = true;
    interactUI.style.display = 'none';
    controls.unlock(); 
    chatContainer.style.display = 'block';
    progressChat();
}

document.addEventListener('keydown', (e) => {
    if (e.code === 'KeyE' && interactUI.style.display === 'block') {
        startVoidChat();
    }
});

mobileBtn.addEventListener('click', (e) => {
    e.stopPropagation(); 
    if (interactUI.style.display === 'block') startVoidChat();
});

function progressChat() {
    replyBtn.style.display = 'none';
    typingIndicator.style.display = 'block';
    
    setTimeout(() => {
        typingIndicator.style.display = 'none';
        
        const msg = document.createElement('div');
        msg.style.marginBottom = '15px';
        msg.innerHTML = `<strong style="color:#ffffff;">Ангел:</strong> ${finalDialogue[currentNode].angel}`;
        chatHistory.appendChild(msg);
        chatHistory.scrollTop = chatHistory.scrollHeight; 
        
        replyBtn.innerText = `[ ${finalDialogue[currentNode].reply} ]`;
        replyBtn.style.display = 'block';
    }, 3000); 
}

if (replyBtn) {
    replyBtn.addEventListener('click', () => {
        const msg = document.createElement('div');
        msg.style.marginBottom = '15px';
        msg.style.color = '#777777';
        msg.innerHTML = `<strong>Ти:</strong> ${finalDialogue[currentNode].reply}`;
        chatHistory.appendChild(msg);
        
        currentNode++;
        
        if (currentNode < finalDialogue.length) {
            progressChat();
        } else {
            replyBtn.style.display = 'none';
            typingIndicator.style.display = 'block';
            
            setTimeout(() => {
                typingIndicator.style.display = 'none';
                chatContainer.style.display = 'none';
                chatActive = false;
                
                // Короткий гліч
                if (typeof triggerGlitchEffect === 'function') triggerGlitchEffect();
                
                // ЗАМІСТЬ ВИДАЛЕННЯ АНГЕЛА РУКАМИ - ПЕРЕЗАВАНТАЖУЄМО ЛОКАЦІЮ В "ПОРОЖНЬОМУ" СТАНІ
                setTimeout(() => {
                    window.location.href = 'void.html?end=true';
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
        
        // Перевіряємо дистанцію тільки якщо Ангел існує
        if (angelSprite && !chatTriggered) {
            let dist = camera.position.distanceTo(angelSprite.position);
            if (dist < 10) {
                interactUI.style.display = 'block';
            } else {
                interactUI.style.display = 'none';
            }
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