
console.log('game.js loaded and executing!');

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

if (!ctx) {
    console.error('Failed to get 2D rendering context for canvas!');
} else {
    console.log('Canvas context obtained successfully!');
}

const scoreDisplay = document.getElementById('score');
const livesDisplay = document.getElementById('lives');
const messageDisplay = document.getElementById('message');
const restartBtn = document.getElementById('restartBtn');

const TILE_SIZE = 30;
const MAZE_WIDTH = canvas.width / TILE_SIZE;
const MAZE_HEIGHT = canvas.height / TILE_SIZE;

let score = 0;
let lives = 3;
let gameOver = false;
let gameWon = false;

// Maze structure (1: wall, 0: path, 2: dot, 3: power pellet, 4: ghost lair exit)
const initialMaze = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
    [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,2,1],
    [1,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,1],
    [1,1,1,1,2,1,1,2,1,1,1,2,1,1,2,1,1,1,1],
    [1,1,1,1,2,1,2,2,2,4,2,2,2,1,2,1,1,1,1], // Ghost lair exit (4)
    [1,1,1,1,2,1,2,1,1,0,1,1,2,1,2,1,1,1,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
    [1,2,2,2,1,2,2,2,2,2,2,2,2,2,1,2,2,2,1],
    [1,1,2,1,1,1,1,1,2,1,2,1,1,1,1,1,2,1,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];
let maze = JSON.parse(JSON.stringify(initialMaze)); // Deep copy

// Player (Pac-Man)
const pacman = {
    x: 9 * TILE_SIZE,
    y: 13 * TILE_SIZE,
    dx: 0,
    dy: 0,
    radius: TILE_SIZE / 3,
    speed: 3,
    color: 'yellow',
    mouthOpen: 0, // 0 to 1 for mouth animation
    mouthDirection: 1, // 1 for opening, -1 for closing
    angle: 0 // For drawing direction
};

// Ghosts
const ghosts = [
    { x: 9 * TILE_SIZE, y: 8 * TILE_SIZE, dx: 0, dy: 0, speed: 2, color: 'red', scared: false, eaten: false, initialX: 9 * TILE_SIZE, initialY: 8 * TILE_SIZE, targetTile: {x:1,y:1} },
    { x: 8 * TILE_SIZE, y: 8 * TILE_SIZE, dx: 0, dy: 0, speed: 2, color: 'pink', scared: false, eaten: false, initialX: 8 * TILE_SIZE, initialY: 8 * TILE_SIZE, targetTile: {x:17,y:1} },
    { x: 10 * TILE_SIZE, y: 8 * TILE_SIZE, dx: 0, dy: 0, speed: 2, color: 'cyan', scared: false, eaten: false, initialX: 10 * TILE_SIZE, initialY: 8 * TILE_SIZE, targetTile: {x:1,y:14} },
    { x: 9 * TILE_SIZE, y: 7 * TILE_SIZE, dx: 0, dy: 0, speed: 2, color: 'orange', scared: false, eaten: false, initialX: 9 * TILE_SIZE, initialY: 7 * TILE_SIZE, targetTile: {x:17,y:14} }
];

let dotCount = 0;
maze.forEach(row => row.forEach(cell => { if (cell === 2 || cell === 3) dotCount++; }));

function drawRect(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
}

function drawCircle(x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
}

function drawPacman() {
    console.log(`Drawing Pacman at (${pacman.x}, ${pacman.y})`);
    ctx.fillStyle = pacman.color;
    ctx.beginPath();
    let mouthAngle = Math.PI / 8 * pacman.mouthOpen;
    ctx.arc(pacman.x, pacman.y, pacman.radius, pacman.angle + mouthAngle, pacman.angle + Math.PI * 2 - mouthAngle);
    ctx.lineTo(pacman.x, pacman.y);
    ctx.fill();
}

function drawGhost(ghost) {
    console.log(`Drawing ghost (${ghost.color}) at (${ghost.x}, ${ghost.y})`);
    ctx.fillStyle = ghost.scared ? 'blue' : ghost.color;
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y, pacman.radius, Math.PI, Math.PI * 2); // Body top
    ctx.rect(ghost.x - pacman.radius, ghost.y, pacman.radius * 2, pacman.radius * 1.5); // Body bottom
    ctx.fill();

    // Eyes
    ctx.fillStyle = 'white';
    drawCircle(ghost.x - pacman.radius / 2, ghost.y - pacman.radius / 3, pacman.radius / 4, 'white');
    drawCircle(ghost.x + pacman.radius / 2, ghost.y - pacman.radius / 3, pacman.radius / 4, 'white');
    ctx.fillStyle = 'black';
    drawCircle(ghost.x - pacman.radius / 2 + (ghost.dx * 0.5), ghost.y - pacman.radius / 3 + (ghost.dy * 0.5), pacman.radius / 8, 'black');
    drawCircle(ghost.x + pacman.radius / 2 + (ghost.dx * 0.5), ghost.y - pacman.radius / 3 + (ghost.dy * 0.5), pacman.radius / 8, 'black');
}

function drawMaze() {
    for (let row = 0; row < MAZE_HEIGHT; row++) {
        for (let col = 0; col < MAZE_WIDTH; col++) {
            const cell = maze[row][col];
            const x = col * TILE_SIZE;
            const y = row * TILE_SIZE;

            if (cell === 1) { // Wall
                drawRect(x, y, TILE_SIZE, TILE_SIZE, '#00f');
            } else if (cell === 2) { // Dot
                drawCircle(x + TILE_SIZE / 2, y + TILE_SIZE / 2, TILE_SIZE / 8, '#fff');
            } else if (cell === 3) { // Power Pellet
                drawCircle(x + TILE_SIZE / 2, y + TILE_SIZE / 2, TILE_SIZE / 4, '#ff0');
            }
        }
    }
}

function updatePacman() {
    if (gameOver || gameWon) return;

    let newX = pacman.x + pacman.dx * pacman.speed;
    let newY = pacman.y + pacman.dy * pacman.speed;

    let col = Math.floor(newX / TILE_SIZE);
    let row = Math.floor(newY / TILE_SIZE);

    // Check for wall collisions
    // Check all 4 corners
    let canMoveX = true;
    let canMoveY = true;

    // Simulate potential positions for collision detection
    const testPointsX = [
        {x: newX + pacman.radius, y: pacman.y}, // right edge
        {x: newX - pacman.radius, y: pacman.y}  // left edge
    ];
    const testPointsY = [
        {x: pacman.x, y: newY + pacman.radius}, // bottom edge
        {x: pacman.x, y: newY - pacman.radius}  // top edge
    ];

    for (const p of testPointsX) {
        const testCol = Math.floor(p.x / TILE_SIZE);
        const testRow = Math.floor(p.y / TILE_SIZE);
        if (maze[testRow] && maze[testRow][testCol] === 1) {
            canMoveX = false;
            break;
        }
    }

    for (const p of testPointsY) {
        const testCol = Math.floor(p.x / TILE_SIZE);
        const testRow = Math.floor(p.y / TILE_SIZE);
        if (maze[testRow] && maze[testRow][testCol] === 1) {
            canMoveY = false;
            break;
        }
    }

    if (canMoveX) pacman.x = newX;
    if (canMoveY) pacman.y = newY;
    
    // Mouth animation
    pacman.mouthOpen += pacman.mouthDirection * 0.1;
    if (pacman.mouthOpen > 1 || pacman.mouthOpen < 0) {
        pacman.mouthDirection *= -1;
    }

    // Eat dots and power pellets
    let currentTileCol = Math.floor(pacman.x / TILE_SIZE);
    let currentTileRow = Math.floor(pacman.y / TILE_SIZE);

    if (maze[currentTileRow][currentTileCol] === 2) {
        maze[currentTileRow][currentTileCol] = 0;
        score += 10;
        dotCount--;
    } else if (maze[currentTileRow][currentTileCol] === 3) {
        maze[currentTileRow][currentTileCol] = 0;
        score += 50;
        dotCount--;
        // Ghosts become scared
        ghosts.forEach(g => {
            g.scared = true;
            g.speed = 1; // Slow down when scared
            setTimeout(() => {
                g.scared = false;
                g.speed = 2; // Return to normal speed
            }, 5000); // Scared for 5 seconds
        });
    }

    scoreDisplay.textContent = score;

    if (dotCount === 0) {
        gameWon = true;
        messageDisplay.textContent = 'YOU WIN!';
        restartBtn.style.display = 'block';
        gameOver = true;
    }
}

function updateGhosts() {
    if (gameOver || gameWon) return;

    ghosts.forEach(ghost => {
        let ghostTileX = Math.floor(ghost.x / TILE_SIZE);
        let ghostTileY = Math.floor(ghost.y / TILE_SIZE);
        let pacmanTileX = Math.floor(pacman.x / TILE_SIZE);
        let pacmanTileY = Math.floor(pacman.y / TILE_SIZE);

        if (!ghost.eaten) {
            // Blinky's (red) AI: targets Pac-Man directly
            // Pinky's (pink) AI: targets 4 tiles ahead of Pac-Man
            // Inky's (cyan) AI: more complex, but for simplicity, can target intersection point of Pac-Man and Blinky
            // Clyde's (orange) AI: targets Pac-Man if far, scatters if near

            // Simplified ghost AI: target Pac-Man
            let targetX = pacmanTileX;
            let targetY = pacmanTileY;

            if (ghost.scared) {
                // When scared, ghosts run to a corner (scatter target)
                // For simplicity, make them run to a fixed corner based on their initial position
                if (ghost.color === 'red') targetX = 1; targetY = 1;
                if (ghost.color === 'pink') targetX = MAZE_WIDTH - 2; targetY = 1;
                if (ghost.color === 'cyan') targetX = 1; targetY = MAZE_HEIGHT - 2;
                if (ghost.color === 'orange') targetX = MAZE_WIDTH - 2; targetY = MAZE_HEIGHT - 2;
            } else {
                // Determine target based on ghost color for varied behavior (simplified for now)
                if (ghost.color === 'pink') {
                    targetX = pacmanTileX + pacman.dx * 4;
                    targetY = pacmanTileY + pacman.dy * 4;
                }
                // Clamp target to maze boundaries
                targetX = Math.max(0, Math.min(MAZE_WIDTH - 1, targetX));
                targetY = Math.max(0, Math.min(MAZE_HEIGHT - 1, targetY));
            }
            
            ghost.targetTile = {x: targetX, y: targetY};
        }


        // Simple pathfinding: try to move towards target, avoid walls
        let possibleMoves = [];
        const currentCol = Math.floor(ghost.x / TILE_SIZE);
        const currentRow = Math.floor(ghost.y / TILE_SIZE);

        // Check up, down, left, right
        if (maze[currentRow - 1] && maze[currentRow - 1][currentCol] !== 1 && ghost.dy !== 1) possibleMoves.push({dx: 0, dy: -1});
        if (maze[currentRow + 1] && maze[currentRow + 1][currentCol] !== 1 && ghost.dy !== -1) possibleMoves.push({dx: 0, dy: 1});
        if (maze[currentRow][currentCol - 1] !== 1 && ghost.dx !== 1) possibleMoves.push({dx: -1, dy: 0});
        if (maze[currentRow][currentCol + 1] !== 1 && ghost.dx !== -1) possibleMoves.push({dx: 1, dy: 0});

        // Filter moves to prevent immediate 180-degree turns unless no other option
        // This makes movement smoother and less erratic
        possibleMoves = possibleMoves.filter(move => !(move.dx === -ghost.dx && move.dy === -ghost.dy));
        
        if (possibleMoves.length === 0) { // If only 180-degree turn is possible
            possibleMoves.push({dx: -ghost.dx, dy: -ghost.dy});
        }

        let bestMove = {dx: 0, dy: 0};
        let minDistance = Infinity;

        // Choose move that minimizes distance to target
        possibleMoves.forEach(move => {
            const nextX = (currentCol + move.dx) * TILE_SIZE;
            const nextY = (currentRow + move.dy) * TILE_SIZE;
            const dist = Math.sqrt(
                Math.pow((nextX - ghost.targetTile.x * TILE_SIZE), 2) +
                Math.pow((nextY - ghost.targetTile.y * TILE_SIZE), 2)
            );

            if (dist < minDistance) {
                minDistance = dist;
                bestMove = move;
            }
        });
        
        // Ensure ghosts can exit the lair (if maze[row][col] === 4)
        if (maze[currentRow][currentCol] === 4 && ghost.y === 8 * TILE_SIZE && ghost.x === 9 * TILE_SIZE) {
            bestMove = {dx:0, dy:-1}; // Move up out of lair
        }

        ghost.dx = bestMove.dx;
        ghost.dy = bestMove.dy;

        ghost.x += ghost.dx * ghost.speed;
        ghost.y += ghost.dy * ghost.speed;

        // Collision with Pac-Man
        const distance = Math.sqrt(
            Math.pow(pacman.x - ghost.x, 2) +
            Math.pow(pacman.y - ghost.y, 2)
        );

        if (distance < pacman.radius + pacman.radius) { // Collision detected
            if (ghost.scared && !ghost.eaten) {
                score += 200; // Eaten ghost score
                ghost.eaten = true;
                ghost.x = ghost.initialX; // Respawn in lair
                ghost.y = ghost.initialY;
                setTimeout(() => ghost.eaten = false, 3000); // Reappear after 3 seconds
            } else if (!ghost.scared && !ghost.eaten) {
                lives--;
                livesDisplay.textContent = lives;
                if (lives === 0) {
                    gameOver = true;
                    messageDisplay.textContent = 'GAME OVER!';
                    restartBtn.style.display = 'block';
                } else {
                    // Reset Pac-Man and ghosts to initial positions
                    pacman.x = 9 * TILE_SIZE;
                    pacman.y = 13 * TILE_SIZE;
                    pacman.dx = 0;
                    pacman.dy = 0;
                    ghosts.forEach(g => {
                        g.x = g.initialX;
                        g.y = g.initialY;
                        g.dx = 0;
                        g.dy = 0;
                        g.scared = false;
                        g.eaten = false;
                    });
                }
            }
        }
    });
}

function gameLoop() {
    console.log('gameLoop executing!');
    ctx.clearRect(0, 0, canvas.width, canvas.height); // Clear canvas
    drawMaze();
    drawPacman();
    ghosts.forEach(drawGhost);
    updatePacman();
    updateGhosts();

    if (!gameOver && !gameWon) {
        requestAnimationFrame(gameLoop);
    }
}

document.addEventListener('keydown', e => {
    if (gameOver || gameWon) return;

    switch (e.key) {
        case 'ArrowUp':
            pacman.dx = 0;
            pacman.dy = -1;
            pacman.angle = -Math.PI / 2;
            break;
        case 'ArrowDown':
            pacman.dx = 0;
            pacman.dy = 1;
            pacman.angle = Math.PI / 2;
            break;
        case 'ArrowLeft':
            pacman.dx = -1;
            pacman.dy = 0;
            pacman.angle = Math.PI;
            break;
        case 'ArrowRight':
            pacman.dx = 1;
            pacman.dy = 0;
            pacman.angle = 0;
            break;
    }
});

gameLoop();
