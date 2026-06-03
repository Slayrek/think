let controls;
let moveForward = false, moveBackward = false, moveLeft = false, moveRight = false;
const velocity = new THREE.Vector3();
const direction = new THREE.Vector3();

// Швидкість гравця
const speed = 15.0; 

function initControls(camera, domElement) {
    controls = new THREE.PointerLockControls(camera, document.body);

    // Тепер ми слухаємо клік по всьому документу, а не по конкретній кнопці
    document.addEventListener('click', function () {
        // Перевіряємо, чи це телефон (там PointerLock не працює)
        if (!/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
            // Якщо чат відкритий, ми не блокуємо мишу при кліку!
            if (typeof chatActive !== 'undefined' && chatActive) return;
            
            controls.lock(); 
        }
    });

    // Слухачі клавіатури (WASD) залишаються без змін
    const onKeyDown = function (event) {
        switch (event.code) {
            case 'KeyW': moveForward = true; break;
            case 'KeyA': moveLeft = true; break;
            case 'KeyS': moveBackward = true; break;
            case 'KeyD': moveRight = true; break;
        }
    };

    const onKeyUp = function (event) {
        switch (event.code) {
            case 'KeyW': moveForward = false; break;
            case 'KeyA': moveLeft = false; break;
            case 'KeyS': moveBackward = false; break;
            case 'KeyD': moveRight = false; break;
        }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
}

function updateControls() {
    if (controls && controls.isLocked === true) {
        const delta = 0.016; // Приблизно 60 FPS

        velocity.x -= velocity.x * 10.0 * delta;
        velocity.z -= velocity.z * 10.0 * delta;

        direction.z = Number(moveForward) - Number(moveBackward);
        direction.x = Number(moveRight) - Number(moveLeft);
        direction.normalize();

        if (moveForward || moveBackward) velocity.z -= direction.z * speed * delta;
        if (moveLeft || moveRight) velocity.x -= direction.x * speed * delta;

        let pos = controls.getObject().position;

        // Зберігаємо старі координати перед кроком
        let oldX = pos.x;
        let oldZ = pos.z;

        // Застосовуємо рух
        controls.moveRight(-velocity.x * delta);
        controls.moveForward(-velocity.z * delta);

        let newX = pos.x;
        let newZ = pos.z;

        // ФІЗИКА ЗІТКНЕНЬ ІЗ КОВЗАННЯМ ПО СТІНАХ
        if (typeof checkWallCollision === 'function') {
            // Перевіряємо вісь X
            if (checkWallCollision(newX, oldZ)) {
                pos.x = oldX; // Відкидаємо назад тільки X
                velocity.x = 0;
            }
            // Перевіряємо вісь Z (з уже безпечним X)
            if (checkWallCollision(pos.x, newZ)) {
                pos.z = oldZ; // Відкидаємо назад тільки Z
                velocity.z = 0;
            }
        }

        // ФІЗИКА ПІДЙОМУ НА ТРОТУАР
        // Перевіряємо, чи є функція перевірки (щоб не ламалося на рівні Поля)
        if (typeof checkSidewalk === 'function') {
            if (checkSidewalk(pos.x, pos.z)) {
                // Висота гравця на тротуарі
                pos.y += (3.0 - pos.y) * 0.1; // Плавний підйом
            } else {
                // Висота гравця у воді
                pos.y += (2.0 - pos.y) * 0.1; // Плавний спуск
            }
        }
    }
}