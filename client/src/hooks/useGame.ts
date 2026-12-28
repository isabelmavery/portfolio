import { useState, useRef, useEffect } from "react";
const SEVEN_HUNDRED_MS = 700;

export default function useGame() {
  const [currentScore, setCurrentScore] = useState<number>(0);
  // a ref (not state) so endGame always sees the current interval,
  // even when called from inside the game loop
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const endGame = () => {
    if (!intervalRef.current) return;
    clearInterval(intervalRef.current);
    intervalRef.current = null;
  };

  // On start game initialize an interval
  // You gain 20  points for every 700ms  you "survive" the game
  const startGame = () => {
    endGame();
    // initialize score
    setCurrentScore(0);

    intervalRef.current = setInterval(() => {
      setCurrentScore((prevScore) => prevScore + 20);
    }, SEVEN_HUNDRED_MS);
  };

  const losePoints = (points: number) => {
    setCurrentScore((prevScore) => Math.max(0, prevScore - points));
  };

  // stop scoring if the player leaves the page mid-game
  useEffect(() => endGame, []);

  return {
    startGame,
    endGame,
    losePoints,
    currentScore,
  };
}
