const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let gameState = "start";
let timer = 90;
let stress = 0;
let episode = false;
let episodeTimer = 0;

const mazeSize = 2000;
const player = {
  x: 100,
  y: 100,
  size: 20,
  speed: 3,
};

let keys = {};
let camera = { x: 0, y: 0 };

const calmZones = [
  { x: 400, y: 400, w: 200, h: 200 },
  { x: 1200, y: 1500, w: 200, h: 200 },
];

const scaryZones = [{ x: 800, y: 800, w: 300, h: 300 }];

const walls = [
  { x: 0, y: 0, w: 50, h: mazeSize }, // outer border left
  { x: mazeSize - 50, y: 0, w: 50, h: mazeSize }, // outer border right
  { x: 0, y: 0, w: mazeSize, h: 50 }, // outer border top
  { x: 0, y: mazeSize - 50, w: mazeSize, h: 50 }, // outer border bottom

  // inner maze walls
  { x: 300, y: 0, w: 50, h: 1500 },
  { x: 600, y: 500, w: 50, h: 1500 },
  { x: 1000, y: 0, w: 50, h: 1500 },
  { x: 1300, y: 800, w: 50, h: 1200 },
  { x: 1600, y: 0, w: 50, h: 1200 },
];

// Exit zone
const exitZone = { x: mazeSize - 150, y: mazeSize - 150, w: 100, h: 100 };

document.addEventListener("keydown", (e) => {
  keys[e.key] = true;

  if (e.key === "Enter" && gameState === "start") {
    gameState = "play";
    document.getElementById("startScreen").style.display = "none";
    startTimer();
  }

  if (e.key === "p") {
    if (gameState === "play") gameState = "pause";
    else if (gameState === "pause") gameState = "play";
  }
  if (e.key === "r") location.reload();
});

document.addEventListener("keyup", (e) => (keys[e.key] = false));

function startTimer() {
  const interval = setInterval(() => {
    if (gameState !== "play") return;
    timer--;
    stress += 0.2;
    document.getElementById("timer").innerText = timer;

    if (timer <= 0) {
      gameState = "lose";
      alert("You lost.");
      location.reload();
    }

    if (stress >= 100) triggerEpisode();
  }, 1000);
}

function triggerEpisode() {
  episode = true;
  episodeTimer = 4;
  stress = 100;

  const epInterval = setInterval(() => {
    episodeTimer--;
    if (episodeTimer <= 0) {
      episode = false;
      stress = 60;
      clearInterval(epInterval);
    }
  }, 1000);
}

function update() {
  if (gameState !== "play") return;

  let moveX = 0;
  let moveY = 0;

  if (keys["ArrowUp"] || keys["w"]) moveY -= 1;
  if (keys["ArrowDown"] || keys["s"]) moveY += 1;
  if (keys["ArrowLeft"] || keys["a"]) moveX -= 1;
  if (keys["ArrowRight"] || keys["d"]) moveX += 1;

  if (episode) {
    moveX *= -1;
    moveY *= -1;
  }

  player.x += moveX * player.speed;
  player.y += moveY * player.speed;

  // Collision with walls
  walls.forEach((w) => {
    if (
      player.x < w.x + w.w &&
      player.x + player.size > w.x &&
      player.y < w.y + w.h &&
      player.y + player.size > w.y
    ) {
      player.x -= moveX * player.speed;
      player.y -= moveY * player.speed;
      stress += 0.5;
    }
  });

  // Stress from zones
  scaryZones.forEach((z) => {
    if (insideZone(z)) stress += 0.5;
  });

  calmZones.forEach((z) => {
    if (insideZone(z)) stress -= 0.5;
  });

  if (!moveX && !moveY) stress -= 0.2;

  // Random micro-spikes
  if (Math.random() < 0.01) stress += 5;

  stress = Math.max(0, Math.min(100, stress));
  document.getElementById("stressBar").style.width = stress + "%";

  if (stress >= 100 && !episode) triggerEpisode();

  camera.x = player.x - canvas.width / 2;
  camera.y = player.y - canvas.height / 2;

  // Check for exit
  if (insideZone(exitZone)) {
    gameState = "win";
    alert("You reached the exit! You win!");
    location.reload();
  }
}

function insideZone(zone) {
  return (
    player.x + player.size / 2 > zone.x &&
    player.x + player.size / 2 < zone.x + zone.w &&
    player.y + player.size / 2 > zone.y &&
    player.y + player.size / 2 < zone.y + zone.h
  );
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  // Maze background (constant darkness)
  ctx.fillStyle = "#222";
  ctx.fillRect(0, 0, mazeSize, mazeSize);

  // Calm zones
  ctx.fillStyle = "rgba(255,200,150,0.3)";
  calmZones.forEach((z) => ctx.fillRect(z.x, z.y, z.w, z.h));

  // Scary zones
  ctx.fillStyle = "rgba(100,0,0,0.4)";
  scaryZones.forEach((z) => ctx.fillRect(z.x, z.y, z.w, z.h));

  // Walls
  ctx.fillStyle = "black";
  walls.forEach((w) => ctx.fillRect(w.x, w.y, w.w, w.h));

  // Exit with glow
  const glowRadius = 60;
  const gradient = ctx.createRadialGradient(
    exitZone.x + exitZone.w / 2,
    exitZone.y + exitZone.h / 2,
    0,
    exitZone.x + exitZone.w / 2,
    exitZone.y + exitZone.h / 2,
    glowRadius,
  );
  gradient.addColorStop(0, "rgba(0,255,0,0.6)");
  gradient.addColorStop(1, "rgba(0,255,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(
    exitZone.x - glowRadius,
    exitZone.y - glowRadius,
    exitZone.w + glowRadius * 2,
    exitZone.h + glowRadius * 2,
  );
  ctx.fillStyle = "green";
  ctx.fillRect(exitZone.x, exitZone.y, exitZone.w, exitZone.h);

  // Player
  ctx.fillStyle = "white";
  ctx.fillRect(player.x, player.y, player.size, player.size);

  ctx.restore();

  // Vision circle
  const radius = Math.max(50, 200 - stress);
  ctx.fillStyle = "rgba(0,0,0,0.9)";
  ctx.beginPath();
  ctx.rect(0, 0, canvas.width, canvas.height);
  ctx.arc(canvas.width / 2, canvas.height / 2, radius, 0, Math.PI * 2, true);
  ctx.fill("evenodd");

  if (episode) {
    canvas.style.transform = `translate(${Math.random() * 10 - 5}px, ${Math.random() * 10 - 5}px)`;
  } else {
    canvas.style.transform = "none";
  }

  // Pause overlay
  if (gameState === "pause") {
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "white";
    ctx.font = "48px Arial";
    ctx.textAlign = "center";
    ctx.fillText("PAUSED", canvas.width / 2, canvas.height / 2);
  }
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

gameLoop();
