// Game Configuration
const config = {
    canvas: null,
    ctx: null,
    width: 800,
    height: 600,
    gravity: 0.6,
    jumpStrength: -13,
    moveSpeed: 5,
    enemySpeed: 2,
    enemySpawnInterval: 2000,
    platformHeight: 100
};

// Game State
const gameState = {
    isRunning: false,
    isPaused: false,
    score: 0,
    lives: 3,
    distance: 0,
    frameCount: 0,
    lastEnemySpawn: 0,
    isInvincible: false,
    invincibleTimer: 0
};

// Player Object
const player = {
    x: 100,
    y: 0,
    width: 40,
    height: 50,
    velocityY: 0,
    velocityX: 0,
    isJumping: false,
    onGround: false,
    color: '#FF0000',
    hatColor: '#8B0000'
};

// Arrays
const enemies = [];
const platforms = [];
const coins = [];

// Input Handling
const keys = {
    left: false,
    right: false,
    jump: false
};

// Initialize Game
function init() {
    config.canvas = document.getElementById('gameCanvas');
    config.ctx = config.canvas.getContext('2d');
    config.canvas.width = config.width;
    config.canvas.height = config.height;

    // Create ground platform
    platforms.push({
        x: 0,
        y: config.height - config.platformHeight,
        width: config.width,
        height: config.platformHeight
    });

    // Create floating platforms
    createPlatforms();

    // Event Listeners
    document.getElementById('startBtn').addEventListener('click', startGame);
    document.getElementById('restartBtn').addEventListener('click', restartGame);

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
}

function createPlatforms() {
    // Add some floating platforms
    platforms.push(
        { x: 200, y: 400, width: 150, height: 20 },
        { x: 450, y: 350, width: 150, height: 20 },
        { x: 650, y: 280, width: 120, height: 20 },
        { x: 350, y: 250, width: 100, height: 20 }
    );
}

function handleKeyDown(e) {
    if (e.code === 'ArrowLeft') keys.left = true;
    if (e.code === 'ArrowRight') keys.right = true;
    if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        keys.jump = true;
    }
}

function handleKeyUp(e) {
    if (e.code === 'ArrowLeft') keys.left = false;
    if (e.code === 'ArrowRight') keys.right = false;
    if (e.code === 'Space' || e.code === 'ArrowUp') keys.jump = false;
}

function startGame() {
    document.getElementById('startScreen').classList.add('hidden');
    gameState.isRunning = true;
    player.y = config.height - config.platformHeight - player.height;
    gameLoop();
}

function restartGame() {
    // Reset game state
    gameState.score = 0;
    gameState.lives = 3;
    gameState.distance = 0;
    gameState.frameCount = 0;
    gameState.lastEnemySpawn = 0;
    gameState.isInvincible = false;

    // Reset player
    player.x = 100;
    player.y = config.height - config.platformHeight - player.height;
    player.velocityY = 0;
    player.velocityX = 0;
    player.isJumping = false;

    // Clear arrays
    enemies.length = 0;
    coins.length = 0;

    // Hide game over screen
    document.getElementById('gameOver').classList.add('hidden');

    // Start game
    gameState.isRunning = true;
    gameLoop();
}

function gameLoop() {
    if (!gameState.isRunning) return;

    update();
    draw();

    requestAnimationFrame(gameLoop);
}

function update() {
    gameState.frameCount++;

    // Update distance
    if (gameState.frameCount % 10 === 0) {
        gameState.distance++;
        gameState.score += 1;
        updateHUD();
    }

    // Update player
    updatePlayer();

    // Spawn enemies
    if (Date.now() - gameState.lastEnemySpawn > config.enemySpawnInterval) {
        spawnEnemy();
        gameState.lastEnemySpawn = Date.now();
    }

    // Update enemies
    updateEnemies();

    // Update coins
    updateCoins();

    // Check collisions
    checkCollisions();

    // Update invincibility
    if (gameState.isInvincible) {
        gameState.invincibleTimer--;
        if (gameState.invincibleTimer <= 0) {
            gameState.isInvincible = false;
        }
    }
}

function updatePlayer() {
    // Horizontal movement
    if (keys.left) {
        player.velocityX = -config.moveSpeed;
    } else if (keys.right) {
        player.velocityX = config.moveSpeed;
    } else {
        player.velocityX = 0;
    }

    player.x += player.velocityX;

    // Boundary checking
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > config.width) {
        player.x = config.width - player.width;
    }

    // Jumping
    if (keys.jump && player.onGround) {
        player.velocityY = config.jumpStrength;
        player.isJumping = true;
        player.onGround = false;
    }

    // Apply gravity
    player.velocityY += config.gravity;
    player.y += player.velocityY;

    // Platform collision
    player.onGround = false;
    for (let platform of platforms) {
        if (player.x + player.width > platform.x &&
            player.x < platform.x + platform.width &&
            player.y + player.height >= platform.y &&
            player.y + player.height <= platform.y + 20 &&
            player.velocityY >= 0) {

            player.y = platform.y - player.height;
            player.velocityY = 0;
            player.onGround = true;
            player.isJumping = false;
        }
    }

    // Prevent falling through bottom
    if (player.y + player.height > config.height) {
        player.y = config.height - player.height;
        player.velocityY = 0;
        player.onGround = true;
    }
}

function spawnEnemy() {
    const enemy = {
        x: config.width,
        y: config.height - config.platformHeight - 50,
        width: 35,
        height: 50,
        speed: config.enemySpeed + Math.random() * 2,
        type: Math.random() > 0.5 ? 'ground' : 'flying'
    };

    if (enemy.type === 'flying') {
        enemy.y = config.height - config.platformHeight - 150 - Math.random() * 100;
        enemy.amplitude = 30;
        enemy.frequency = 0.05;
        enemy.offset = 0;
    }

    enemies.push(enemy);
}

function updateEnemies() {
    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        enemy.x -= enemy.speed;

        // Flying enemy oscillation
        if (enemy.type === 'flying') {
            enemy.offset += enemy.frequency;
            enemy.y += Math.sin(enemy.offset) * 2;
        }

        // Remove off-screen enemies
        if (enemy.x + enemy.width < 0) {
            enemies.splice(i, 1);
            gameState.score += 10;
        }
    }
}

function updateCoins() {
    // Coin system could be added here
}

function checkCollisions() {
    if (gameState.isInvincible) return;

    for (let enemy of enemies) {
        if (player.x + player.width > enemy.x &&
            player.x < enemy.x + enemy.width &&
            player.y + player.height > enemy.y &&
            player.y < enemy.y + enemy.height) {

            // Check if player jumped on enemy
            if (player.velocityY > 0 && player.y + player.height - 10 < enemy.y + enemy.height / 2) {
                // Player jumped on enemy
                const index = enemies.indexOf(enemy);
                if (index > -1) {
                    enemies.splice(index, 1);
                    gameState.score += 50;
                    player.velocityY = config.jumpStrength * 0.6;
                }
            } else {
                // Player hit enemy
                loseLife();
            }
        }
    }
}

function loseLife() {
    gameState.lives--;
    gameState.isInvincible = true;
    gameState.invincibleTimer = 120; // 2 seconds of invincibility

    updateHUD();

    if (gameState.lives <= 0) {
        gameOver();
    }
}

function gameOver() {
    gameState.isRunning = false;
    document.getElementById('finalScore').textContent = gameState.score;
    document.getElementById('finalDistance').textContent = gameState.distance;
    document.getElementById('gameOver').classList.remove('hidden');
}

function updateHUD() {
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('lives').textContent = gameState.lives;
    document.getElementById('distance').textContent = gameState.distance;
}

// Drawing Functions
function draw() {
    // Clear canvas
    config.ctx.clearRect(0, 0, config.width, config.height);

    // Draw background
    drawBackground();

    // Draw platforms
    drawPlatforms();

    // Draw enemies
    drawEnemies();

    // Draw player
    drawPlayer();
}

function drawBackground() {
    // Sky
    const gradient = config.ctx.createLinearGradient(0, 0, 0, config.height);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(0.7, '#90EE90');
    gradient.addColorStop(0.7, '#8B7355');
    gradient.addColorStop(1, '#654321');

    config.ctx.fillStyle = gradient;
    config.ctx.fillRect(0, 0, config.width, config.height);

    // Clouds
    drawCloud(150, 80);
    drawCloud(400, 120);
    drawCloud(650, 60);
}

function drawCloud(x, y) {
    config.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    config.ctx.beginPath();
    config.ctx.arc(x, y, 25, 0, Math.PI * 2);
    config.ctx.arc(x + 20, y, 30, 0, Math.PI * 2);
    config.ctx.arc(x + 40, y, 25, 0, Math.PI * 2);
    config.ctx.fill();
}

function drawPlatforms() {
    for (let platform of platforms) {
        // Platform top
        config.ctx.fillStyle = '#8B4513';
        config.ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

        // Platform grass/texture
        config.ctx.fillStyle = '#228B22';
        config.ctx.fillRect(platform.x, platform.y, platform.width, 5);

        // Platform border
        config.ctx.strokeStyle = '#654321';
        config.ctx.lineWidth = 2;
        config.ctx.strokeRect(platform.x, platform.y, platform.width, platform.height);
    }
}

function drawPlayer() {
    if (gameState.isInvincible && gameState.invincibleTimer % 10 < 5) {
        return; // Blinking effect
    }

    config.ctx.save();

    // Body (overalls)
    config.ctx.fillStyle = '#0000FF';
    config.ctx.fillRect(player.x + 10, player.y + 20, 20, 25);

    // Head
    config.ctx.fillStyle = '#FFD1A3';
    config.ctx.fillRect(player.x + 8, player.y + 10, 24, 15);

    // Hat
    config.ctx.fillStyle = player.hatColor;
    config.ctx.fillRect(player.x + 5, player.y + 5, 30, 8);

    // Cap visor
    config.ctx.fillStyle = player.hatColor;
    config.ctx.fillRect(player.x + 2, player.y + 10, 10, 3);

    // Eyes
    config.ctx.fillStyle = '#000';
    config.ctx.fillRect(player.x + 12, player.y + 15, 3, 3);
    config.ctx.fillRect(player.x + 20, player.y + 15, 3, 3);

    // Mustache
    config.ctx.fillStyle = '#654321';
    config.ctx.fillRect(player.x + 10, player.y + 20, 20, 3);

    // Arms
    config.ctx.fillStyle = '#FF0000';
    config.ctx.fillRect(player.x + 5, player.y + 25, 8, 12);
    config.ctx.fillRect(player.x + 27, player.y + 25, 8, 12);

    // Legs
    config.ctx.fillStyle = '#0000FF';
    config.ctx.fillRect(player.x + 12, player.y + 40, 7, 10);
    config.ctx.fillRect(player.x + 21, player.y + 40, 7, 10);

    // Shoes
    config.ctx.fillStyle = '#654321';
    config.ctx.fillRect(player.x + 10, player.y + 47, 10, 3);
    config.ctx.fillRect(player.x + 20, player.y + 47, 10, 3);

    config.ctx.restore();
}

function drawEnemies() {
    for (let enemy of enemies) {
        config.ctx.save();

        if (enemy.type === 'flying') {
            // Flying enemy (simplified angry face)
            config.ctx.fillStyle = '#8B0000';
            config.ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);

            // Wings
            config.ctx.fillStyle = '#A0A0A0';
            config.ctx.beginPath();
            config.ctx.ellipse(enemy.x - 5, enemy.y + 20, 8, 15, 0, 0, Math.PI * 2);
            config.ctx.ellipse(enemy.x + enemy.width + 5, enemy.y + 20, 8, 15, 0, 0, Math.PI * 2);
            config.ctx.fill();
        } else {
            // Ground enemy
            // Body
            config.ctx.fillStyle = '#2C1810';
            config.ctx.fillRect(enemy.x + 5, enemy.y + 15, 25, 30);

            // Head
            config.ctx.fillStyle = '#8B4513';
            config.ctx.fillRect(enemy.x + 7, enemy.y + 5, 20, 15);

            // Bandana
            config.ctx.fillStyle = '#FF0000';
            config.ctx.fillRect(enemy.x + 5, enemy.y + 8, 25, 5);

            // Eyes (angry)
            config.ctx.fillStyle = '#000';
            config.ctx.fillRect(enemy.x + 10, enemy.y + 10, 3, 3);
            config.ctx.fillRect(enemy.x + 20, enemy.y + 10, 3, 3);

            // Machete
            config.ctx.fillStyle = '#C0C0C0';
            config.ctx.fillRect(enemy.x + 28, enemy.y + 20, 12, 3);
            config.ctx.fillStyle = '#8B4513';
            config.ctx.fillRect(enemy.x + 38, enemy.y + 18, 4, 7);

            // Legs
            config.ctx.fillStyle = '#000080';
            config.ctx.fillRect(enemy.x + 10, enemy.y + 40, 6, 10);
            config.ctx.fillRect(enemy.x + 19, enemy.y + 40, 6, 10);
        }

        config.ctx.restore();
    }
}

// Initialize when page loads
window.addEventListener('load', init);
