// Sunset Coast Grand Prix — screenshot staging.
// A ?shot= URL arranges a real scene of the running game (never a fake
// image): the same world and the same systems, just a chosen moment so
// each screenshot shows the game at its best.
import { pointAt } from './track.js';

export function stageShot(race, track, name) {
  const p = race.player;
  if (name === 'start') {
    // The grid, engines ready, title over the start straight.
    race.time = 0;
    return { screen: 'title', banner: null };
  }
  if (name === 'race') {
    // Lap 2, the pack bunched through the S-bend, the player mid-drift.
    race.time = 74.32;
    const cars = race.cars;
    const spots = [120, 106, 136, 94, 148, 114];
    cars.forEach((car, i) => {
      const [x, y] = pointAt(track, spots[i], i % 2 === 0 ? -24 : 24);
      car.x = x;
      car.y = y;
      car.angle = track.heading[spots[i]];
      car.speed = 380 + (i % 3) * 30;
      car.seg = spots[i];
      car.progress = spots[i] + track.count;
      car.lap = 2;
      car.drifting = car.def.player;
    });
    p.drifting = true;
    for (let k = 0; k < 14; k += 1) {
      race.particles.push({
        x: p.x - Math.cos(p.angle) * (16 + k * 4), y: p.y - Math.sin(p.angle) * (16 + k * 4) + (k % 2 ? 8 : -8),
        vx: 0, vy: 0, life: 0.4, max: 0.5, size: 7, kind: 'smoke',
      });
    }
    race.skids.push(
      { x: p.x - 40, y: p.y + 8, angle: p.angle, life: 2.0 },
      { x: p.x - 70, y: p.y + 10, angle: p.angle, life: 1.6 },
    );
    return { screen: 'play', banner: null };
  }
  if (name === 'finish') {
    // The results board: the player takes P2 after a last-corner pass.
    race.time = 182.47;
    const order = [1, 0, 2, 3, 4, 5];
    race.cars.forEach((car, i) => {
      car.finished = true;
      car.finishTime = 171.2 + order.indexOf(i) * 3.4;
      car.lap = 4;
    });
    race.lapTimes = [58.4, 117.5, 173.4];
    return { screen: 'over', banner: null };
  }
  return { screen: 'title', banner: null };
}
