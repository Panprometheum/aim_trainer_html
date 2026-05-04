// Scene Setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0a0a);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const pointLight = new THREE.PointLight(0xffffff, 1);
pointLight.position.set(5, 5, 5);
scene.add(pointLight);

// UI Elements
const scoreText = document.getElementById("score-container");
const timerText = document.getElementById("timer-container");
const gameOverScreen = document.getElementById("game-over");
const finalScoreText = document.getElementById("final-score");

let score = 0;
let time = 30;
let isGameOver = false;

// Raycaster for shooting
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const targetMouse = new THREE.Vector2();

// --- CRAFTING THE 3D GUN MODEL ---
const gunGroup = new THREE.Group();
const gunPivot = new THREE.Group(); // Pivot for smooth aiming
scene.add(camera);
camera.add(gunPivot);
gunPivot.add(gunGroup);

// Gun Body
const bodyGeom = new THREE.BoxGeometry(0.2, 0.3, 1);
const bodyMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
const body = new THREE.Mesh(bodyGeom, bodyMat);
gunGroup.add(body);

// Gun Barrel
const barrelGeom = new THREE.CylinderGeometry(0.05, 0.05, 0.8, 16);
barrelGeom.rotateX(Math.PI / 2);
const barrelMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8, roughness: 0.2 });
const barrel = new THREE.Mesh(barrelGeom, barrelMat);
barrel.position.z = -0.6;
gunGroup.add(barrel);

// Gun Grip
const gripGeom = new THREE.BoxGeometry(0.18, 0.5, 0.2);
const gripMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
const grip = new THREE.Mesh(gripGeom, gripMat);
grip.position.y = -0.35;
grip.position.z = 0.3;
grip.rotation.x = -Math.PI / 10;
gunGroup.add(grip);

// Laser Sight
const laserGeom = new THREE.BoxGeometry(0.02, 0.02, 0.4);
const laserMat = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
const laser = new THREE.Mesh(laserGeom, laserMat);
laser.position.set(0.12, 0.1, -0.4);
gunGroup.add(laser);

// Initial gun positioning
gunGroup.position.set(0.5, -0.4, -1); 
gunGroup.rotation.y = -Math.PI / 20;

// Track Mouse Movement
window.addEventListener('mousemove', (event) => {
    // Standardized mouse coordinates (-1 to 1)
    targetMouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    targetMouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    // Update crosshair UI position
    const crosshair = document.getElementById('crosshair');
    crosshair.style.left = event.clientX + 'px';
    crosshair.style.top = event.clientY + 'px';
});

// --- TARGET SYSTEM ---
let currentTarget = null;

function spawnTarget() {
    if (currentTarget) scene.remove(currentTarget);

    const geometry = new THREE.SphereGeometry(0.3, 32, 32);
    const material = new THREE.MeshStandardMaterial({ 
        color: 0xff0000, 
        emissive: 0xff0000,
        emissiveIntensity: 0.5
    });
    currentTarget = new THREE.Mesh(geometry, material);

    // Random position in front of camera
    currentTarget.position.x = (Math.random() - 0.5) * 12;
    currentTarget.position.y = (Math.random() - 0.5) * 8;
    currentTarget.position.z = -15;

    scene.add(currentTarget);

    // Animation entry
    gsap.from(currentTarget.scale, { x: 0, y: 0, z: 0, duration: 0.3, ease: "back.out(1.7)" });
}

// Shooting Logic
function shoot() {
    if (isGameOver) return;

    // Recoil Animation
    gsap.to(gunGroup.position, { z: -0.8, duration: 0.05, yoyo: true, repeat: 1 });
    gsap.to(gunGroup.rotation, { x: -0.2, duration: 0.05, yoyo: true, repeat: 1 });

    // Check hit based on mouse position
    raycaster.setFromCamera(targetMouse, camera);
    const intersects = raycaster.intersectObject(currentTarget);

    if (intersects.length > 0) {
        score++;
        scoreText.innerText = "Score: " + score;
        
        // Target Hit Animation
        gsap.to(currentTarget.scale, { 
            x: 0, y: 0, z: 0, 
            duration: 0.1, 
            onComplete: spawnTarget 
        });
    }
}

window.addEventListener('click', shoot);

// Timer Logic
const countdown = setInterval(() => {
    if (isGameOver) return;
    
    time--;
    timerText.innerText = "Time: " + time;

    if (time <= 0) {
        endGame();
    }
}, 1000);

function endGame() {
    isGameOver = true;
    clearInterval(countdown);
    gameOverScreen.style.display = "block";
    finalScoreText.innerText = "Final Score: " + score;
}

// Resize Handling
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Render Loop
function animate() {
    requestAnimationFrame(animate);

    if (!isGameOver) {
        // Smoothly interpolate mouse values (lerp)
        mouse.x += (targetMouse.x - mouse.x) * 0.1;
        mouse.y += (targetMouse.y - mouse.y) * 0.1;

        // Gun follow cursor rotation
        gunPivot.rotation.y = -mouse.x * 0.2;
        gunPivot.rotation.x = mouse.y * 0.2;

        // Idle gun movement (bobbing)
        const timeValue = Date.now() * 0.002;
        gunGroup.position.y = -0.4 + Math.sin(timeValue) * 0.01;
        gunGroup.position.x = 0.5 + Math.cos(timeValue * 0.5) * 0.005;
    }

    renderer.render(scene, camera);
}

// Start Game
spawnTarget();
animate();
