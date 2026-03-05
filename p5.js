let player;
let maze;
let stress = 20;
let maxStress = 100;

let gameState = "start";
let episodeTimer = 0;
let episodeDuration = 240; // 4 seconds at 60fps

let visibilityRadius = 200;
let timer = 90;

let lastSpikeTime = 0;
let spikeInterval;

function setup() {
  createCanvas(800, 600);
  player = new Player(100, 100);
  maze = new Maze();
  spikeInterval = random(8000, 15000);
}

function draw() {
  background(30);

  if (gameState === "start") {
    showStartScreen();
    return;
  }

  if (gameState === "win") {
    showEndScreen("You Reached Your Destination");
    return;
  }

  if (gameState === "lose") {
    showEndScreen("You Lost Control Before Arriving");
    return;
  }

  updateTimer();

  push();
  translate(width / 2 - player.x, height / 2 - player.y);

  maze.display();
  maze.displayCalmZones();

  player.update();
  player.display();

  pop();

  updateStress();
  displayUI();

  if (stress >= 100 && gameState !== "episode") {
    startEpisode();
  }

  if (gameState === "episode") {
    handleEpisode();
  }

  if (player.reachedGoal()) {
    gameState = "win";
  }

  if (timer <= 0) {
    gameState = "lose";
  }
}

function showStartScreen() {
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(32);
  text("Uncertain Path", width / 2, height / 2 - 40);
  textSize(18);
  text("Press ENTER to Start", width / 2, height / 2 + 20);
}

function showEndScreen(message) {
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(24);
  text(message, width / 2, height / 2);
  textSize(16);
  text("Press R to Restart", width / 2, height / 2 + 40);
}

function keyPressed() {
  if (keyCode === ENTER && gameState === "start") {
    gameState = "normal";
  }
  if (key === "r" || key === "R") {
    resetGame();
  }
}

function resetGame() {
  stress = 20;
  timer = 90;
  player = new Player(100, 100);
  gameState = "normal";
}

function updateTimer() {
  if (frameCount % 60 === 0 && gameState !== "episode") {
    timer--;
  }
}

function updateStress() {
  if (gameState === "normal") {
    stress += 0.05;

    if (player.isSprinting) stress += 0.2;
    if (player.collided) stress += 5;

    if (millis() - lastSpikeTime > spikeInterval) {
      stress += 10;
      lastSpikeTime = millis();
      spikeInterval = random(8000, 15000);
    }

    if (player.isStill()) stress -= 0.1;
    if (maze.inCalmZone(player.x, player.y)) stress -= 0.3;
  }

  stress = constrain(stress, 0, maxStress);
}

function startEpisode() {
  gameState = "episode";
  episodeTimer = episodeDuration;
}

function handleEpisode() {
  episodeTimer--;

  if (episodeTimer <= 0) {
    stress = 60;
    gameState = "normal";
  }
}

function displayUI() {
  fill(255);
  textSize(16);
  textAlign(LEFT);
  text("Time: " + timer, 20, 30);

  fill(200);
  rect(20, 50, 200, 15);
  fill(255, 100, 100);
  rect(20, 50, map(stress, 0, 100, 0, 200), 15);

  drawVisibilityMask();
}

function drawVisibilityMask() {
  let radius = visibilityRadius;

  if (stress > 70) {
    radius = map(stress, 70, 100, 200, 120);
  }

  if (gameState === "episode") {
    radius = 100;
  }

  fill(0, 220);
  rect(0, 0, width, height);

  erase();
  circle(width / 2, height / 2, radius * 2);
  noErase();
}

class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.speed = 2;
    this.isSprinting = false;
    this.collided = false;
    this.inputDelay = 0;
  }

  update() {
    this.collided = false;

    if (gameState === "episode") {
      this.inputDelay = 5;
      this.speed = 1;
    } else {
      this.inputDelay = 0;
      this.speed = 2;
    }

    this.isSprinting = keyIsDown(SHIFT);

    let moveSpeed = this.isSprinting ? this.speed * 1.7 : this.speed;

    let dx = 0;
    let dy = 0;

    if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) dx -= moveSpeed;
    if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) dx += moveSpeed;
    if (keyIsDown(UP_ARROW) || keyIsDown(87)) dy -= moveSpeed;
    if (keyIsDown(DOWN_ARROW) || keyIsDown(83)) dy += moveSpeed;

    if (!maze.collides(this.x + dx, this.y + dy)) {
      this.x += dx;
      this.y += dy;
    } else {
      this.collided = true;
    }
  }

  display() {
    fill(100, 200, 255);
    circle(this.x, this.y, 20);
  }

  isStill() {
    return !keyIsPressed;
  }

  reachedGoal() {
    return dist(this.x, this.y, maze.goal.x, maze.goal.y) < 20;
  }
}

class Maze {
  constructor() {
    this.walls = [
      { x: 0, y: 0, w: 2000, h: 20 },
      { x: 0, y: 0, w: 20, h: 2000 },
      { x: 0, y: 1980, w: 2000, h: 20 },
      { x: 1980, y: 0, w: 20, h: 2000 },
      { x: 300, y: 200, w: 20, h: 600 },
      { x: 600, y: 0, w: 20, h: 800 },
    ];

    this.goal = { x: 1800, y: 1800 };

    this.calmZones = [
      { x: 500, y: 1500, r: 100 },
      { x: 1500, y: 400, r: 100 },
    ];
  }

  display() {
    fill(80);
    for (let w of this.walls) {
      rect(w.x, w.y, w.w, w.h);
    }

    fill(0, 255, 0);
    circle(this.goal.x, this.goal.y, 30);
  }

  collides(x, y) {
    for (let w of this.walls) {
      if (x > w.x && x < w.x + w.w && y > w.y && y < w.y + w.h) {
        return true;
      }
    }
    return false;
  }

  displayCalmZones() {
    fill(100, 255, 150, 80);
    for (let z of this.calmZones) {
      circle(z.x, z.y, z.r * 2);
    }
  }

  inCalmZone(x, y) {
    for (let z of this.calmZones) {
      if (dist(x, y, z.x, z.y) < z.r) return true;
    }
    return false;
  }
}
