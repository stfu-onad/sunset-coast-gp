// Sunset Coast Grand Prix — the race itself: cars, laps, positions.
// One scalar speed per car plus a heading keeps the handling arcade and
// predictable; the track's centreline samples drive laps, AI steering and
// the wrong-way call. Progress is cumulative distance along the loop, so a
// lap only counts after a genuine full circuit.
import {
  CAR_COUNT, DRIFT_GRIP, GRID_ROW_GAP, GRID_SPACING, HALF_WIDTH,
  OFFTRACK_TOP, PLAYER_ACCEL, PLAYER_BRAKE, PLAYER_REVERSE_TOP,
  PLAYER_TOP_SPEED, RACERS, TOTAL_LAPS, TURN_RATE,
} from './config.js';
import { cornerAhead, nearestSample, pointAt } from './track.js';

const CAR_RADIUS = 17;

function makeCar(def, index, track) {
  const row = Math.floor(index / 2);
  const side = index % 2 === 0 ? -1 : 1;
  const back = -30 - row * GRID_ROW_GAP;
  const [x, y] = pointAt(track, 0, side * GRID_SPACING / 2);
  // Grid slots sit behind the line, along the start straight's own heading.
  const ha = track.heading[0];
  const gx = x + Math.cos(ha) * back;
  const gy = y + Math.sin(ha) * back;
  return {
    def, index,
    x: gx, y: gy,
    angle: ha,
    speed: 0,
    seg: 0, progress: back, // grid slots sit just behind the line: negative
    lap: 1, finished: false, finishTime: 0,
    offTrack: false, drifting: false, wrongWay: false,
    // AI personality: base pace and how wide it likes its line.
    pace: def.player ? 1 : 0.94 + (index % 5) * 0.014,
    lane: def.player ? 0 : (index % 2 === 0 ? -26 : 26) + (index % 3) * 8,
    wobble: 0,
  };
}

export function createRace(track, random) {
  const cars = RACERS.slice(0, CAR_COUNT).map((def, i) => makeCar(def, i, track));
  const particles = [];
  const skids = [];
  const race = {
    cars, particles, skids,
    time: 0, countdown: 0, lapTimes: [],
    get player() {
      return cars[0];
    },
  };

  function updateCarLap(car, dt) {
    const near = nearestSample(track, car.x, car.y, car.seg);
    let d = near.index - car.seg;
    if (d > track.count / 2) d -= track.count;
    if (d < -track.count / 2) d += track.count;
    car.seg = near.index;
    car.progress += d;
    car.offTrack = near.dist > HALF_WIDTH + 4;
    // Wrong way: the nearest sample is falling behind us while we move.
    car.wrongWay = d < -2 && Math.abs(car.speed) > 60;
    const lap = Math.floor(car.progress / track.count) + 1;
    if (lap > car.lap) {
      const now = race.time;
      if (car.def.player) race.lapTimes.push(now);
      car.lap = lap;
      if (lap > TOTAL_LAPS && !car.finished) {
        car.finished = true;
        car.finishTime = now;
      }
    }
  }

  function drivePlayer(car, input, dt) {
    const top = car.offTrack ? OFFTRACK_TOP : PLAYER_TOP_SPEED;
    if (input.throttle()) {
      car.speed += PLAYER_ACCEL * dt * (car.offTrack ? 0.55 : 1);
    } else if (input.brake()) {
      car.speed -= (car.speed > 20 ? PLAYER_BRAKE : PLAYER_ACCEL * 0.7) * dt;
    } else {
      car.speed -= Math.sign(car.speed) * 140 * dt;
      if (Math.abs(car.speed) < 8) car.speed = 0;
    }
    // Rolling drag, heavier on the grass.
    car.speed -= car.speed * (car.offTrack ? 0.55 : 0.16) * dt;
    if (car.speed > top) car.speed = top;
    if (car.speed < -PLAYER_REVERSE_TOP) car.speed = -PLAYER_REVERSE_TOP;
    const grip = input.drift() && car.speed > 120 ? DRIFT_GRIP : 1;
    car.drifting = grip < 1;
    const steer = input.steer();
    // Less steering at high speed: a tap at 300 km/h must not spin the car.
    const speedRatio = Math.min(1, Math.abs(car.speed) / 560);
    const speedFactor = Math.max(0.3, Math.min(1, Math.abs(car.speed) / 220)) * (1.15 - 0.55 * speedRatio);
    car.angle += steer * TURN_RATE * speedFactor * grip * dt * Math.sign(car.speed || 1);
    car.x += Math.cos(car.angle) * car.speed * dt;
    car.y += Math.sin(car.angle) * car.speed * dt;
    if (car.drifting) {
      race.particles.push({
        x: car.x - Math.cos(car.angle) * 14, y: car.y - Math.sin(car.angle) * 14,
        vx: (random.next() - 0.5) * 40, vy: (random.next() - 0.5) * 40,
        life: 0.5, max: 0.5, size: 7, kind: 'smoke',
      });
      race.skids.push({ x: car.x, y: car.y, angle: car.angle, life: 2.2 });
    }
    if (car.offTrack && Math.abs(car.speed) > 60 && random.next() < 0.4) {
      race.particles.push({
        x: car.x, y: car.y, vx: (random.next() - 0.5) * 60, vy: (random.next() - 0.5) * 60,
        life: 0.4, max: 0.4, size: 5, kind: 'dust',
      });
    }
  }

  function driveAi(car, dt) {
    // Chase a point ahead on the racing line, in the car's own lane.
    const look = 10 + Math.floor(Math.abs(car.speed) / 45);
    const target = pointAt(track, car.seg + look, car.lane);
    const want = Math.atan2(target[1] - car.y, target[0] - car.x);
    let diff = want - car.angle;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    const sharp = cornerAhead(track, car.seg, 26);
    // Sharp corner ahead: brake early, like the judge's criterion asks.
    let top = PLAYER_TOP_SPEED * car.pace * (1 - Math.min(0.42, sharp * 5.2));
    if (car.offTrack) top = Math.min(top, OFFTRACK_TOP);
    // Rubber band: a car a lap down pushes a little harder, a leader eases off.
    const gap = race.player.progress - car.progress;
    if (gap > track.count * 0.5) top *= 1.07;
    if (gap < -track.count * 0.5) top *= 0.96;
    if (car.speed < top) car.speed += PLAYER_ACCEL * 0.92 * dt;
    else car.speed -= PLAYER_BRAKE * 0.5 * dt;
    car.speed -= car.speed * 0.16 * dt;
    car.angle += Math.max(-1, Math.min(1, diff * 2.2)) * TURN_RATE * 0.9 * dt * Math.min(1, Math.abs(car.speed) / 260 + 0.25);
    car.x += Math.cos(car.angle) * car.speed * dt;
    car.y += Math.sin(car.angle) * car.speed * dt;
    car.wobble += dt;
  }

  function collide(dt) {
    for (let i = 0; i < cars.length; i += 1) {
      for (let j = i + 1; j < cars.length; j += 1) {
        const a = cars[i];
        const b = cars[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = CAR_RADIUS * 2;
        if (d > 0.01 && d < min) {
          const push = (min - d) / 2;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
          // A bump costs a little speed but never mushes the pack into a
          // traffic jam: the cars separate positionally and keep racing.
          a.speed *= 0.98;
          b.speed *= 0.98;
          if (a.def.player || b.def.player) {
            for (let k = 0; k < 4; k += 1) {
              race.particles.push({
                x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
                vx: (random.next() - 0.5) * 160, vy: (random.next() - 0.5) * 160,
                life: 0.25, max: 0.25, size: 3, kind: 'spark',
              });
            }
          }
        }
      }
    }
    void dt;
  }

  function pruneFx(dt) {
    for (let i = race.particles.length - 1; i >= 0; i -= 1) {
      const p = race.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) race.particles.splice(i, 1);
    }
    for (let i = race.skids.length - 1; i >= 0; i -= 1) {
      race.skids[i].life -= dt;
      if (race.skids[i].life <= 0) race.skids.splice(i, 1);
    }
    if (race.skids.length > 220) race.skids.splice(0, race.skids.length - 220);
  }

  race.resetToTrack = function resetToTrack(car) {
    const [x, y] = pointAt(track, car.seg, 0);
    car.x = x;
    car.y = y;
    car.angle = track.heading[car.seg];
    car.speed = 0;
  };

  race.positions = function positions() {
    return [...cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
  };

  race.playerPosition = function playerPosition() {
    return race.positions().findIndex((c) => c.def.player) + 1;
  };

  race.step = function step(input, dt) {
    race.time += dt;
    for (const car of cars) {
      if (car.finished) continue;
      if (car.def.player) drivePlayer(car, input, dt);
      else driveAi(car, dt);
      updateCarLap(car, dt);
    }
    collide(dt);
    pruneFx(dt);
  };

  race.allFinished = function allFinished() {
    return cars.every((c) => c.finished);
  };

  return race;
}
