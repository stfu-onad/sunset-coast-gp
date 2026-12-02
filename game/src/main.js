// Sunset Coast Grand Prix — boot and the one loop.
// Input is read every frame, the race advances in fixed 1/60 s steps, and
// the renderer paints what is there. Screens: title, countdown, play,
// paused, results. ?shot=start|race|finish (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, TOTAL_LAPS } from './config.js';
import { createRandom } from './random.js';
import { buildTrack } from './track.js';
import { createRace } from './cars.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESET, createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  SCREEN_COUNTDOWN, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
  createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const track = buildTrack();
const random = createRandom(seed);
const race = createRace(track, random);
const renderer = createRenderer(canvas, track, random);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best lap then lasts one visit.
  }
}

let bestLapMs = readBest();
let screen = SCREEN_TITLE;
let countdownLeft = 0;
let countdownShown = '';
let banner = null;
let bannerUntil = 0;
let lastLapCount = 1;

function announce(message) {
  status.textContent = message;
}

function bestLapFromRace() {
  if (race.lapTimes.length < 2) return 0;
  let best = Infinity;
  for (let i = 1; i < race.lapTimes.length; i += 1) {
    const lap = (race.lapTimes[i] - race.lapTimes[i - 1]) * 1000;
    if (lap > 0 && lap < best) best = lap;
  }
  return best === Infinity ? 0 : Math.round(best);
}

function refreshBest() {
  const lap = bestLapFromRace();
  if (lap > 0 && (bestLapMs === 0 || lap < bestLapMs)) {
    bestLapMs = lap;
    saveBest(lap);
  }
}

function view() {
  return {
    screen, banner, bestLapMs,
    muted: audio.isMuted(),
    bannerColor: banner === 'GO!' ? '#7CFC9A' : '#ffd23e',
  };
}

function startCountdown() {
  screen = SCREEN_COUNTDOWN;
  countdownLeft = 3.999;
  countdownShown = '3';
  banner = '3';
  audio.unlock();
  audio.countBeep(false);
  announce('Get ready. Three, two, one, go.');
}

function runShot(name) {
  const staged = stageShot(race, track, name);
  screen = staged.screen;
  if (name === 'finish') refreshBest();
  let painted = 0;
  function paint() {
    renderer.draw(race, view());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  function restartRace() {
    const fresh = createRace(track, createRandom(seed + 1));
    // Splice in place: the race's methods close over this same array, so
    // replacing it would leave the physics driving invisible cars.
    race.cars.splice(0, race.cars.length, ...fresh.cars);
    race.particles.length = 0;
    race.skids.length = 0;
    race.time = 0;
    race.lapTimes = [];
    lastLapCount = 1;
    banner = null;
    startCountdown();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESET && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER)) {
      if (screen === SCREEN_OVER) restartRace();
      else race.resetToTrack(race.player);
      return;
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) {
      audio.unlock();
      restartRace();
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_OVER) {
      restartRace();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_COUNTDOWN) {
      countdownLeft -= STEP;
      const shown = countdownLeft > 3 ? '3' : countdownLeft > 2 ? '2' : countdownLeft > 1 ? '1' : 'GO!';
      if (shown !== countdownShown) {
        countdownShown = shown;
        banner = shown;
        audio.countBeep(shown === 'GO!');
      }
      if (countdownLeft <= 0) {
        screen = SCREEN_PLAY;
        banner = 'GO!';
        bannerUntil = race.time + 0.9;
        announce('Go! Lap 1 of 3.');
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    race.step(input, STEP);
    const p = race.player;
    if (p.lap > lastLapCount) {
      lastLapCount = p.lap;
      refreshBest();
      if (p.lap <= TOTAL_LAPS) {
        banner = p.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${p.lap}`;
        bannerUntil = race.time + 1.6;
        audio.lapBeep();
        announce(`Lap ${p.lap} of ${TOTAL_LAPS}.`);
      }
    }
    if (banner && race.time > bannerUntil && banner !== 'GO!') banner = null;
    if (banner === 'GO!' && race.time > bannerUntil) banner = null;
    audio.engine(Math.min(1, Math.abs(p.speed) / 560), p.drifting);
    if (p.finished && screen === SCREEN_PLAY) {
      screen = SCREEN_OVER;
      refreshBest();
      audio.finishBeep();
      announce(`Finished in position ${race.playerPosition()}.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP && (screen === SCREEN_COUNTDOWN || screen === SCREEN_PLAY)) {
      step();
      accumulator -= STEP;
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_PAUSED) accumulator = 0;
    renderer.draw(race, view());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunset Coast Grand Prix. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
