// Sunset Coast Grand Prix — tuning and track shape.
// All numbers are in world pixels; the camera follows the player car.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TOTAL_LAPS = 3;
export const HALF_WIDTH = 78;
export const CAR_COUNT = 6;

// Arcade handling: speeds are px/s, shown to the player as km/h.
export const PLAYER_TOP_SPEED = 560;
export const PLAYER_ACCEL = 420;
export const PLAYER_BRAKE = 780;
export const PLAYER_REVERSE_TOP = 170;
export const TURN_RATE = 2.0;
export const OFFTRACK_TOP = 210;
export const DRIFT_GRIP = 0.55;

// The coast circuit: a closed loop with a long start straight, a hairpin,
// a fast S-bend and a sweeping final corner. Sampled with Catmull-Rom.
// The loop opens mid-way along the bottom straight, so the start/finish
// line sits on genuinely straight asphalt and a car driving straight
// from the grid stays on the road.
export const TRACK_POINTS = [
  [1180, 1900], [1560, 1720], [1780, 1380], [1700, 980],
  [1380, 700], [1020, 560], [640, 620], [380, 880],
  [300, 1260], [340, 1620], [420, 1880], [760, 1960],
];

// Six cars, told apart by silhouette colour and name. The player is Coral.
export const RACERS = [
  { name: 'YOU', color: '#ff5a3c', roof: '#ffd23e', driver: 'Coral', player: true },
  { name: 'AZU', color: '#2e7dff', roof: '#bfe0ff', driver: 'Azul', player: false },
  { name: 'VER', color: '#22b573', roof: '#d8ffe9', driver: 'Verde', player: false },
  { name: 'VIO', color: '#8e44e8', roof: '#e9d6ff', driver: 'Violeta', player: false },
  { name: 'AMB', color: '#ffb400', roof: '#fff0b3', driver: 'Ambar', player: false },
  { name: 'ROS', color: '#ff4d8d', roof: '#ffd6e7', driver: 'Rosa', player: false },
];

// Grid slots behind the start line, two abreast.
export const GRID_SPACING = 64;
export const GRID_ROW_GAP = 92;

export const BEST_KEY = 'sunset-coast-gp-best-lap-ms';
