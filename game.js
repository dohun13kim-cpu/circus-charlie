const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let gameRunning = true;
let score = 0;
let timeLeft = 120;
let level = 1;
let gameTimer = null;

// 플레이어
const player = {
    x: 80,
    y: 360,
    width: 50,
    height: 50,
    velocityY: 0,
    jumping: false,
    jumpPower: 12,  // 조정: 체공시간 늘리되 고점 유지
    gravity: 0.45,  // 원래보다 낮춤: 체공시간 증가
    groundLevel: 360
};

// 입력
const keys = {};

// 장애물
let obstacles = [];
let nextSpawnTime = 0;

const OBSTACLE_SPEED = 5;
const BASE_SPAWN_DELAY = 2000;
const MIN_SPAWN_DELAY = 800;
const MAX_SPAWN_DELAY = 3500;

function init() {
    gameRunning = true;
    score = 0;
    timeLeft = 120;
    player.y = player.groundLevel;
    player.velocityY = 0;
    obstacles = [];
    nextSpawnTime = Date.now() + getRandomSpawnDelay();

    clearInterval(gameTimer);
    gameTimer = setInterval(() => {
        timeLeft--;
        document.getElementById('time').textContent = timeLeft;
        if (timeLeft <= 0) endGame();
    }, 1000);

    gameLoop();
}

function gameLoop() {
    update();
    draw();
    if (gameRunning) requestAnimationFrame(gameLoop);
}

function update() {
    // 점프 물리
    player.velocityY += player.gravity;
    player.y += player.velocityY;

    if (player.y >= player.groundLevel) {
        player.y = player.groundLevel;
        player.velocityY = 0;
        player.jumping = false;
    }

    if (gameRunning) {
        // 장애물 생성 (랜덤 간격)
        if (Date.now() > nextSpawnTime) {
            spawnObstacle();
            nextSpawnTime = Date.now() + getRandomSpawnDelay();
        }

        // 장애물 업데이트
        for (let i = obstacles.length - 1; i >= 0; i--) {
            obstacles[i].x -= OBSTACLE_SPEED;

            if (checkCollision(player, obstacles[i])) {
                endGame();
                return;
            }

            if (!obstacles[i].passed && player.x > obstacles[i].x) {
                obstacles[i].passed = true;
                score += 1000;
                document.getElementById('score').textContent = score;
            }

            if (obstacles[i].x < -150) {
                obstacles.splice(i, 1);
            }
        }
    }
}

function draw() {
    // === 캔버스 완전히 지우기 (잔상 방지) ===
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // === 배경 그리기 ===
    drawCircusTent();
    drawStage();

    // === 장애물 ===
    for (let obs of obstacles) {
        drawRing(obs.x);
    }

    // === 플레이어 ===
    drawPlayer(player.x, player.y);

    // === HUD ===
    ctx.fillStyle = '#FFFF00';
    ctx.font = 'bold 16px Arial';
    ctx.fillText(`Score: ${score}`, 15, 35);
}

function drawCircusTent() {
    // === 밤하늘 배경 ===
    const grad = ctx.createLinearGradient(0, 0, 0, 200);
    grad.addColorStop(0, '#0a0520');
    grad.addColorStop(1, '#1a1550');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, 200);

    // 별들
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 40; i++) {
        const x = (i * 61) % canvas.width;
        const y = (i * 23) % 150;
        const size = (i % 3 === 0) ? 1 : 0.5;
        ctx.beginPath();
        ctx.arc(x, y + 20, size, 0, Math.PI * 2);
        ctx.fill();
    }

    // === 텐트 상단 (검정-노랑 줄무늬) ===
    const stripeW = 35;
    for (let i = 0; i < canvas.width; i += stripeW) {
        ctx.fillStyle = (Math.floor(i / stripeW) % 2 === 0) ? '#000000' : '#FFDD00';
        ctx.fillRect(i, 150, stripeW, 60);
    }

    // === 텐트 지붕 (빨강) ===
    ctx.fillStyle = '#DD0000';
    ctx.beginPath();
    ctx.moveTo(canvas.width - 100, 140);
    ctx.lineTo(canvas.width - 40, 90);
    ctx.lineTo(canvas.width - 40, 140);
    ctx.closePath();
    ctx.fill();

    // 지붕 라인
    ctx.strokeStyle = '#990000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(canvas.width - 100, 140);
    ctx.lineTo(canvas.width - 40, 90);
    ctx.lineTo(canvas.width - 40, 140);
    ctx.closePath();
    ctx.stroke();

    // === 관중 배경 ===
    // 맨 뒤 관중 (가장 어두움)
    ctx.fillStyle = 'rgba(100, 50, 0, 0.4)';
    for (let i = 0; i < 8; i++) {
        ctx.fillRect(i * 100, 190, 90, 50);
    }

    // 옆쪽 관중석 (양쪽)
    // 왼쪽 관중
    ctx.fillStyle = 'rgba(180, 100, 100, 0.6)';
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            ctx.fillRect(10 + i * 35, 200 + j * 30, 30, 25);
        }
    }

    // 오른쪽 관중
    ctx.fillStyle = 'rgba(100, 100, 180, 0.6)';
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            ctx.fillRect(canvas.width - 115 + i * 35, 200 + j * 30, 30, 25);
        }
    }

    // === 무대 조명 효과 ===
    const lightGrad = ctx.createRadialGradient(canvas.width / 2, 350, 50, canvas.width / 2, 350, 300);
    lightGrad.addColorStop(0, 'rgba(255, 255, 200, 0.15)');
    lightGrad.addColorStop(1, 'rgba(255, 255, 200, 0)');
    ctx.fillStyle = lightGrad;
    ctx.beginPath();
    ctx.arc(canvas.width / 2, 350, 300, 0, Math.PI * 2);
    ctx.fill();
}

function drawAudience() {
    // 이미 drawCircusTent에 포함됨
}

function drawStage() {
    // 무대 (초록색 가로 줄)
    ctx.fillStyle = '#00AA00';
    for (let i = 0; i < 8; i++) {
        ctx.fillRect(0, 320 + i * 12, canvas.width, 8);
    }

    // 무대 테두리 (검정 줄)
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 320 + i * 12);
        ctx.lineTo(canvas.width, 320 + i * 12);
        ctx.stroke();
    }
}

function drawRing(x) {
    // 매우 큰 링 (반지름 60)
    const ringY = 250;
    const ringRadiusX = 25;
    const ringRadiusY = 60;

    // 링 테두리
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(x, ringY, ringRadiusX, ringRadiusY, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 불 - 지면에 붙어있음
    drawFlame(x, 395, 9);
    drawFlame(x - 12, 398, 7);
    drawFlame(x + 12, 398, 7);
}

function drawFlame(x, y, size) {
    ctx.fillStyle = 'rgba(255, 140, 0, 0.6)';
    ctx.beginPath();
    ctx.ellipse(x, y, size * 0.7, size, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.ellipse(x, y, size * 0.5, size * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FF6B00';
    ctx.beginPath();
    ctx.arc(x, y + size * 0.2, size * 0.2, 0, Math.PI * 2);
    ctx.fill();
}

function drawPlayer(x, y) {
    // === 사자 ===

    // 사자 몸 (더 큼)
    ctx.fillStyle = '#FF9800';
    ctx.beginPath();
    ctx.ellipse(x + 22, y + 35, 28, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // 사자 목
    ctx.fillStyle = '#FF9800';
    ctx.beginPath();
    ctx.ellipse(x + 10, y + 18, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // 사자 머리 (더 큼)
    ctx.fillStyle = '#FFA500';
    ctx.beginPath();
    ctx.arc(x + 5, y + 10, 13, 0, Math.PI * 2);
    ctx.fill();

    // 갈기 (더 정교함)
    ctx.fillStyle = '#FF6B35';
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const mx = x + 5 + Math.cos(angle) * 19;
        const my = y + 10 + Math.sin(angle) * 19;
        ctx.beginPath();
        ctx.arc(mx, my, 5, 0, Math.PI * 2);
        ctx.fill();
    }

    // 갈기 안쪽 (더 어두운 색)
    ctx.fillStyle = '#CC4400';
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const mx = x + 5 + Math.cos(angle) * 12;
        const my = y + 10 + Math.sin(angle) * 12;
        ctx.beginPath();
        ctx.arc(mx, my, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    // 코
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(x - 1, y + 12, 2, 0, Math.PI * 2);
    ctx.fill();

    // 눈 (더 크고 표현력 있게)
    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(x + 1, y + 6, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 9, y + 6, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // 눈 반짝임
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(x + 2, y + 5, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 10, y + 5, 1, 0, Math.PI * 2);
    ctx.fill();

    // 입
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x + 4, y + 14, 3, -Math.PI / 4, Math.PI + Math.PI / 4);
    ctx.stroke();

    // 다리 (더 튼튼해 보임)
    ctx.fillStyle = '#E67300';
    for (let i = 0; i < 4; i++) {
        const legX = x + 5 + i * 12;
        ctx.fillRect(legX, y + 50, 8, 14);
        // 발
        ctx.fillStyle = '#333';
        ctx.fillRect(legX - 1, y + 64, 10, 3);
        ctx.fillStyle = '#E67300';
    }

    // === 찰리 (광대) ===

    // 찰리 몸 (더 큼, 더 화려함)
    ctx.fillStyle = '#FF0080';
    ctx.fillRect(x + 16, y + 3, 16, 28);

    // 몸의 스트라이프
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(x + 16, y + 8 + i * 6);
        ctx.lineTo(x + 32, y + 8 + i * 6);
        ctx.stroke();
    }

    // 팔
    ctx.fillStyle = '#FFB6C1';
    ctx.fillRect(x + 12, y + 8, 4, 12);  // 왼팔
    ctx.fillRect(x + 32, y + 8, 4, 12);  // 오른팔

    // 찰리 머리 (더 큼, 더 정교함)
    ctx.fillStyle = '#FFB6C1';
    ctx.beginPath();
    ctx.arc(x + 24, y - 10, 11, 0, Math.PI * 2);
    ctx.fill();

    // 얼굴 페인트 (흰색 얼굴)
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(x + 24, y - 8, 9, 0, Math.PI * 2);
    ctx.fill();

    // 광대 모자 (원뿔 모양)
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.moveTo(x + 24, y - 22);
    ctx.lineTo(x + 19, y - 12);
    ctx.lineTo(x + 29, y - 12);
    ctx.closePath();
    ctx.fill();

    // 모자 끝 동방울
    ctx.fillStyle = '#FF4444';
    ctx.beginPath();
    ctx.arc(x + 24, y - 24, 3, 0, Math.PI * 2);
    ctx.fill();

    // 눈 (크고 흐릿함)
    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(x + 20, y - 10, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 28, y - 10, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // 코 (빨간 동글이)
    ctx.fillStyle = '#FF4444';
    ctx.beginPath();
    ctx.arc(x + 24, y - 5, 3, 0, Math.PI * 2);
    ctx.fill();

    // 입 (웃는 입)
    ctx.strokeStyle = '#FF4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x + 24, y + 1, 5, 0, Math.PI);
    ctx.stroke();

    // 광대 분장 (빨간 뺨)
    ctx.fillStyle = 'rgba(255, 100, 100, 0.5)';
    ctx.beginPath();
    ctx.arc(x + 16, y - 8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 32, y - 8, 4, 0, Math.PI * 2);
    ctx.fill();

    // 모자 장식 (방울)
    ctx.fillStyle = '#FF4444';
    ctx.beginPath();
    ctx.arc(x + 16, y - 17, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#00AA00';
    ctx.beginPath();
    ctx.arc(x + 32, y - 17, 2, 0, Math.PI * 2);
    ctx.fill();
}

function getRandomSpawnDelay() {
    const delayPatterns = [1000, 1200, 2500, 900, 3200, 1500, 2000, 1100];
    const randomDelay = delayPatterns[Math.floor(Math.random() * delayPatterns.length)];
    const levelFactor = Math.max(0.6, 1.0 - (level * 0.1));
    return randomDelay * levelFactor;
}

function spawnObstacle() {
    obstacles.push({
        x: canvas.width + 50,
        passed: false
    });
}

function checkCollision(player, obs) {
    const ringX = obs.x;
    const ringY = 250;
    const ringRadiusX = 25;
    const ringRadiusY = 60;

    // X 범위 겹침 체크
    if (player.x + player.width < ringX - ringRadiusX ||
        player.x > ringX + ringRadiusX) {
        return false;
    }

    // Y 범위 체크 - 링의 중심에서 벗어나면 충돌
    const playerCenterY = player.y + player.height / 2;
    const distance = Math.abs(playerCenterY - ringY);

    // 안전 범위: 링 중심에서 35픽셀 이내
    // 위험 범위: 그 밖
    const safeDistance = 35;

    return distance > safeDistance;
}

function jump() {
    if (!player.jumping && gameRunning) {
        player.velocityY = -player.jumpPower;
        player.jumping = true;
    }
}

function endGame() {
    gameRunning = false;
    clearInterval(gameTimer);
    document.getElementById('gameOverTitle').textContent = '🎪 Game Over! 🎪';
    document.getElementById('finalScore').textContent = score;
    document.getElementById('finalLevel').textContent = '1';
    document.getElementById('gameOver').style.display = 'block';
}

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        jump();
        e.preventDefault();
    }
});

canvas.addEventListener('click', jump);

init();
