import { useState, useRef, useEffect } from "react";
import "./Game.css";
import Player from "./Player";
import Button from "../../base-components/Button/Button";
import useGame from "../../hooks/useGame";

const STARTING_LIVES = 3;
const HIT_PENALTY = 100;
// after a hit you're safe for a moment, so one critter can't hit twice
const INVINCIBLE_MS = 1000;
// critters cross the whole game area in about this long (scales with screen width)
const CROSSING_SECONDS = 2.2;
const MIN_SPAWN_MS = 1100;
const MAX_SPAWN_MS = 2400;
// must match .enemy in Game.css
const ENEMY_WIDTH = 26;
const ENEMY_HEIGHT = 22;
const GROUND_OFFSET = 4;
// a little forgiveness so near misses don't count
const HITBOX_PADDING = 5;

function GrassBunch() {
  return (
    <div className="grass-bunch">
      <div className="grass-small" />
      <div className="grass" />
    </div>
  );
}

function BackGround({ isActive }) {
  return (
    <div className={isActive ? "move-forward background" : "background"}>
      <GrassBunch />
      <GrassBunch />
      <GrassBunch />
      <GrassBunch />
      <GrassBunch />
    </div>
  );
}

function Enemy({ x }) {
  return <div className="enemy" style={{ transform: `translateX(${x}px)` }} />;
}

function Lives({ lives }) {
  return (
    <span className="game-lives" aria-label={`${lives} lives left`}>
      {Array.from({ length: STARTING_LIVES }, (_, i) => (
        <span key={i} className={i < lives ? "heart" : "heart empty"}>
          ♥
        </span>
      ))}
    </span>
  );
}

function randomSpawnDelay() {
  return MIN_SPAWN_MS + Math.random() * (MAX_SPAWN_MS - MIN_SPAWN_MS);
}

export default function Game() {
  const [isActive, setIsActive] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [enemies, setEnemies] = useState([]);
  const [lives, setLives] = useState(STARTING_LIVES);
  const [isHit, setIsHit] = useState(false);
  const containerRef = useRef(null);
  const playerRef = useRef(null);
  const buttonRef = useRef(null);
  const { startGame, endGame, losePoints, currentScore } = useGame();

  useEffect(() => {
    // initialize with focus on start button to allow access via keys
    buttonRef.current.focus();
  }, []);

  // game loop: move critters, spawn new ones, check for hits
  useEffect(() => {
    if (!isActive) return;

    let frameId;
    let lastTime = performance.now();
    let elapsedSeconds = 0;
    let nextSpawnAt = lastTime + 800;
    let invincibleUntil = 0;
    let livesLeft = STARTING_LIVES;
    let nextEnemyId = 0;
    let enemyList = [];

    const tick = (now) => {
      const container = containerRef.current;
      const player = playerRef.current;
      if (!container || !player) return;

      const dt = (now - lastTime) / 1000;
      lastTime = now;
      elapsedSeconds += dt;

      // speeds up slowly, topping out at 1.75x after a minute
      const width = container.clientWidth;
      const speed =
        (width / CROSSING_SECONDS) * (1 + Math.min(elapsedSeconds / 80, 0.75));

      if (now >= nextSpawnAt) {
        enemyList.push({ id: nextEnemyId++, x: width });
        nextSpawnAt = now + randomSpawnDelay();
      }

      enemyList = enemyList
        .map((enemy) => ({ ...enemy, x: enemy.x - speed * dt }))
        .filter((enemy) => enemy.x > -ENEMY_WIDTH);

      if (now >= invincibleUntil) {
        const containerRect = container.getBoundingClientRect();
        const playerRect = player.getBoundingClientRect();
        const groundY =
          containerRect.bottom - container.clientTop - GROUND_OFFSET;

        const hitEnemy = enemyList.find((enemy) => {
          const left = containerRect.left + container.clientLeft + enemy.x;
          const right = left + ENEMY_WIDTH;
          const top = groundY - ENEMY_HEIGHT;
          return (
            left + HITBOX_PADDING < playerRect.right &&
            right - HITBOX_PADDING > playerRect.left &&
            top + HITBOX_PADDING < playerRect.bottom
          );
        });

        if (hitEnemy) {
          enemyList = enemyList.filter((enemy) => enemy !== hitEnemy);
          livesLeft -= 1;
          invincibleUntil = now + INVINCIBLE_MS;
          setLives(livesLeft);
          losePoints(HIT_PENALTY);

          if (livesLeft <= 0) {
            endGame();
            setEnemies([]);
            setIsHit(false);
            setIsActive(false);
            setIsGameOver(true);
            return;
          }
        }
      }

      setEnemies(enemyList);
      setIsHit(now < invincibleUntil);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isActive]);

  const handleToggleStart = () => {
    if (isActive) {
      setIsActive(false);
      setEnemies([]);
      setIsHit(false);
      playerRef.current.blur();
      endGame();
    } else {
      setLives(STARTING_LIVES);
      setIsGameOver(false);
      setIsActive(true);
      playerRef.current.focus();
      startGame();
    }
  };

  return (
    <div style={{ textAlign: "center" }}>
      <div
        ref={containerRef}
        className={
          isHit
            ? "game-container primary-content player-hit"
            : "game-container primary-content"
        }
      >
        <h4>
          {isGameOver
            ? `Game over! Final score: ${currentScore}`
            : `Your Score: ${currentScore}`}{" "}
          <Lives lives={lives} />
        </h4>
        <Button
          ref={buttonRef}
          className="game-start"
          onClick={handleToggleStart}
        >
          {isActive ? "Exit" : isGameOver ? "Play again" : "Start"}{" "}
        </Button>
        <Player ref={playerRef} />
        {enemies.map((enemy) => (
          <Enemy key={enemy.id} x={enemy.x} />
        ))}
        <BackGround isActive={isActive} />
      </div>
      <div>
        Press <span className="space-text">Space</span> or{" "}
        <span className="space-text">Tap</span> to jump over the critters! Each
        hit costs a heart and {HIT_PENALTY} points.
      </div>
    </div>
  );
}
