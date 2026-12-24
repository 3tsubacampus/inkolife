
import * as THREE from "three";

/* =========================================================
   インコのくらし - game.js
   3D生活シミュレーション
   操作：WASD移動 / Jジャンプ / Kアクション
========================================================= */

"use strict";

/* =========================================================
   1. 基本設定・共通データ
========================================================= */

const CONFIG = {
  gameTitle: "インコのくらし",

  // 現実30分 = ゲーム内24時間
  GAME_TIME_MULTIPLIER: 48,

  // ゲーム内1時間あたりの減少量
  HUNGER_DRAIN_PER_GAME_HOUR: 0.5,
  WATER_DRAIN_PER_GAME_HOUR: 1,

  // 体力
  STAMINA_DRAIN_PER_SECOND: 0.08,
  STAMINA_RECOVER_PER_GAME_HOUR: 5,

  // 0の状態が続いた場合の死亡時間
  STARVATION_LIMIT_HOURS: 24,
  DEHYDRATION_LIMIT_HOURS: 12,

  // 年齢
  OLD_AGE_START: 3,
  OLD_AGE_DEATH: 6,

  // 操作
  WALK_SPEED: 2.8,
  RUN_SPEED: 4.0,
  JUMP_POWER: 5.4,
  GRAVITY: 15,

  // 接近判定
  INTERACTION_DISTANCE: 1.15,

  // セーブ
  SAVE_KEY: "inkoLife_saveData_v1",
  COMMON_KEY: "inkoLife_commonData_v1",
  SETTINGS_KEY: "inkoLife_settings_v1",
  RECORD_KEY: "inkoLife_records_v1",

  MAX_SAVE_SLOTS: 3
};

const BIRD_TYPES = [
  {
    id: "budgie-green-yellow",
    name: "ノーマル",
    unlocked: true,
    body: 0x78bd62,
    head: 0xffe45c,
    wing: 0x5c9b52,
    tail: 0x3f9d83,
    cheek: 0x8cc6dd
  },
  {
    id: "budgie-blue",
    name: "ブルー",
    unlocked: false,
    body: 0x64a9d8,
    head: 0xf4f4df,
    wing: 0x4787c0,
    tail: 0x4779a7,
    cheek: 0x9bbee5
  },
  {
    id: "budgie-white",
    name: "ホワイト",
    unlocked: false,
    body: 0xece9dc,
    head: 0xffffff,
    wing: 0xd2d2c8,
    tail: 0xb4c9d5,
    cheek: 0xe8b5c0
  },
  {
    id: "budgie-yellow",
    name: "イエロー",
    unlocked: false,
    body: 0xffd84e,
    head: 0xfff17c,
    wing: 0xe8b93c,
    tail: 0xe3a93c,
    cheek: 0xf3a9a9
  }
];

const DEFAULT_SETTINGS = {
  bgm: 70,
  se: 80
};

const state = {
  currentScreen: "title-screen",
  previousScreen: "title-screen",

  birdType: "budgie-green-yellow",
  birdName: "インコ",

  gameStarted: false,
  gamePaused: true,
  isSleeping: false,
  isEating: false,
  isDrinking: false,
  isDead: false,

  gameMinutes: 7 * 60,
  lifeDays: 1,
  ageDays: 0,

  hunger: 100,
  water: 100,
  stamina: 100,

  hungerZeroHours: 0,
  waterZeroHours: 0,

  food: 100,
  waterSupply: 100,

  windowOpen: false,

  birdPosition: { x: 0, y: 0, z: 0 },
  birdRotation: 0,

  selectedBirdId: "budgie-green-yellow",
  selectedSlot: null,

  lastSaveTimestamp: Date.now(),
  lastActiveTimestamp: Date.now(),

  activeMissionCategory: "survival",

  keys: {},
  joystick: { x: 0, y: 0, active: false },

  velocityY: 0,
  grounded: true,
  lastFlapAt: 0,

  cameraYaw: 0,
  cameraPitch: 0.34,
  cameraDistance: 10.4,

  interactionTarget: null,

  messageTimer: null,

  lastFrameTime: 0,
  lastGameTimeUpdate: 0,
  oldAgeCheckHours: 0,

  settings: { ...DEFAULT_SETTINGS },

  missionProgress: {
    survive7: false,
    survive30: false,
    survive365: false,
    eat: 0,
    drink: 0,
    jump: 0,
    perch: 0,
    ending: {}
  },

  owner: {
    x: 2.5,
    z: 1.5,
    targetX: 2.5,
    targetZ: 1.5,
    action: "idle",
    lastActionChange: 0,
    outside: false,
    visible: true
  }
};


/* =========================================================
   2. DOM取得
========================================================= */

const $ = (id) => document.getElementById(id);

const DOM = {
  title: $("title-screen"),
  birdSelect: $("bird-select-screen"),
  name: $("name-screen"),
  game: $("game-screen"),
  continue: $("continue-screen"),
  settings: $("settings-screen"),
  encyclopedia: $("encyclopedia-screen"),
  missions: $("missions-screen"),
  ending: $("ending-screen"),

  birdNameInput: $("bird-name-input"),

  hungerBar: $("hunger-bar"),
  waterBar: $("water-bar"),
  staminaBar: $("stamina-bar"),

  hungerValue: $("hunger-value"),
  waterValue: $("water-value"),
  staminaValue: $("stamina-value"),

  gameTime: $("hud-game-time"),
  lifeDays: $("hud-life-days"),
  birdName: $("hud-bird-name"),
  birdAge: $("hud-bird-age"),

  message: $("game-message"),

  eat: $("eat-button"),
  drink: $("drink-button"),
  sleep: $("sleep-button"),
  wake: $("wake-button"),

  gameMenu: $("game-menu-panel"),

  notification: $("notification"),

  bgmVolume: $("bgm-volume"),
  seVolume: $("se-volume"),

  bgmOutput: $("bgm-volume-value"),
  seOutput: $("se-volume-value")
};


/* =========================================================
   3. 保存データ
========================================================= */

function loadSaveData() {
  try {
    const data = JSON.parse(
      localStorage.getItem(CONFIG.SAVE_KEY)
    );

    if (Array.isArray(data)) {
      return data;
    }
  } catch (error) {
    console.warn("セーブデータを読み込めませんでした。", error);
  }

  return [null, null, null];
}

let saveSlots = loadSaveData();


function saveAllSlots() {
  localStorage.setItem(
    CONFIG.SAVE_KEY,
    JSON.stringify(saveSlots)
  );
}


function loadCommonData() {
  try {
    const data = JSON.parse(
      localStorage.getItem(CONFIG.COMMON_KEY)
    );

    if (data) {
      BIRD_TYPES.forEach((bird) => {
        if (data.unlocked?.includes(bird.id)) {
          bird.unlocked = true;
        }
      });
    }
  } catch (error) {
    console.warn("共通データの読み込みに失敗しました。", error);
  }
}


function saveCommonData() {
  const unlocked = BIRD_TYPES
    .filter((bird) => bird.unlocked)
    .map((bird) => bird.id);

  localStorage.setItem(
    CONFIG.COMMON_KEY,
    JSON.stringify({ unlocked })
  );
}


function loadSettings() {
  try {
    const data = JSON.parse(
      localStorage.getItem(CONFIG.SETTINGS_KEY)
    );

    if (data) {
      state.settings = {
        ...DEFAULT_SETTINGS,
        ...data
      };
    }
  } catch (error) {
    console.warn("設定を読み込めませんでした。", error);
  }

  updateSettingsUI();
}


function saveSettings() {
  localStorage.setItem(
    CONFIG.SETTINGS_KEY,
    JSON.stringify(state.settings)
  );
}


function loadRecords() {
  try {
    return JSON.parse(
      localStorage.getItem(CONFIG.RECORD_KEY)
    ) || [];
  } catch {
    return [];
  }
}


function saveRecord(record) {
  const records = loadRecords();
  records.push(record);

  localStorage.setItem(
    CONFIG.RECORD_KEY,
    JSON.stringify(records)
  );
}


/* =========================================================
   4. 画面切り替え
========================================================= */

function showScreen(screenId) {
  const screens = document.querySelectorAll(".screen");

  screens.forEach((screen) => {
    screen.classList.remove("active");
    screen.hidden = true;
  });

  const target = $(screenId);

  if (!target) {
    console.error("画面が見つかりません:", screenId);
    return;
  }

  target.hidden = false;
  target.classList.add("active");

  state.previousScreen = state.currentScreen;
  state.currentScreen = screenId;

  const isGame = screenId === "game-screen";

  if (isGame) {
    state.gamePaused = false;
  } else {
    state.gamePaused = true;
    resetInputs();
  }

  if (screenId === "continue-screen") {
    updateSaveSlotsUI();
  }

  if (screenId === "settings-screen") {
    updateSettingsUI();
  }

  if (screenId === "encyclopedia-screen") {
    updateEncyclopedia();
  }

  if (screenId === "missions-screen") {
    updateMissionList();
  }

  if (screenId === "bird-select-screen") {
    updateBirdSelectionUI();
  }

  if (screenId === "name-screen") {
    updateNamePreview();
  }
}


function resetInputs() {
  state.keys = {};
  state.joystick.x = 0;
  state.joystick.y = 0;
  state.joystick.active = false;
}


/* =========================================================
   5. Three.js 初期化
========================================================= */

let renderer;
let scene;
let camera;
let clock;

let birdRoot;
let birdParts = {};

let ownerRoot;
let roomObjects = [];
let roomGroup;
let kitchenGroup;
let fridgeGroup;
let ownerHeldFood;
let mainSun;
let ambientLight;
let windowSky;
let sinkWaterActive = false;
let ownerActionTimer = 0;

let previewRenderer;
let previewScene;
let previewCamera;
let previewBird;

let namePreviewRenderer;
let namePreviewScene;
let namePreviewCamera;
let namePreviewBird;

let encyclopediaRenderer;
let encyclopediaScene;
let encyclopediaCamera;
let encyclopediaBird;

let endingRenderer;
let endingScene;
let endingCamera;
let endingBird;

let floorY = 0;

const obstacles = [];

const roomSize = {
  width: 10,
  depth: 9,
  height: 4.5
};


function initThree() {
  const canvas = $("game-canvas");

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xc8e8e9);
  scene.fog = new THREE.Fog(0xc8e8e9, 15, 32);

  camera = new THREE.PerspectiveCamera(
    55,
    1,
    0.1,
    100
  );

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "low-power"
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 1.5)
  );

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.outputColorSpace = THREE.SRGBColorSpace;

  ambientLight = new THREE.HemisphereLight(0xffffff, 0xa4b4a2, 1.7);
  scene.add(ambientLight);
  mainSun = new THREE.DirectionalLight(0xfff3d6, 1.8);
  mainSun.position.set(-5, 10, 7);
  mainSun.castShadow = true;
  mainSun.shadow.mapSize.set(1024, 1024);
  scene.add(mainSun);

  clock = new THREE.Clock();

  createRoom();
  createBird();
  createOwner();

  resizeGameRenderer();

  window.addEventListener("resize", resizeGameRenderer);
}


function resizeGameRenderer() {
  if (!renderer || !camera) return;

  const canvas = $("game-canvas");
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;

  renderer.setSize(width, height, false);

  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}


/* =========================================================
   6. マテリアル・ブロック生成
========================================================= */

function material(color, roughness = 0.85) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    flatShading: true
  });
}


function makeBox(
  parent,
  width,
  height,
  depth,
  color,
  x,
  y,
  z,
  options = {}
) {
  const geometry = new THREE.BoxGeometry(
    width,
    height,
    depth
  );

  const mesh = new THREE.Mesh(
    geometry,
    material(color)
  );

  mesh.position.set(x, y, z);

  mesh.castShadow = options.castShadow !== false;
  mesh.receiveShadow = true;

  parent.add(mesh);

  return mesh;
}


function makeObstacle(
  parent,
  width,
  height,
  depth,
  color,
  x,
  y,
  z,
  topWalkable = true
) {
  const mesh = makeBox(
    parent,
    width,
    height,
    depth,
    color,
    x,
    y,
    z
  );

  // 親グループの位置・拡大縮小を反映したワールド座標を取得
  mesh.updateWorldMatrix(true, false);

  const worldPosition = new THREE.Vector3();
  const worldScale = new THREE.Vector3();

  mesh.getWorldPosition(worldPosition);
  mesh.getWorldScale(worldScale);

  obstacles.push({
    x: worldPosition.x,
    z: worldPosition.z,

    halfWidth: width * worldScale.x / 2,
    halfDepth: depth * worldScale.z / 2,

    bottom: worldPosition.y - height * worldScale.y / 2,
    top: worldPosition.y + height * worldScale.y / 2,

    topWalkable
  });

  return mesh;
}


/* =========================================================
   7. 部屋の生成
========================================================= */

function createRoom() {
 // 部屋全体をまとめるグループ
  roomGroup = new THREE.Group();
  roomGroup.scale.setScalar(6);
  scene.add(roomGroup);

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(
      roomSize.width,
      0.2,
      roomSize.depth
    ),
    material(0xe9d7b8)
  );

  floor.position.set(0, -0.1, 0);
floor.receiveShadow = true;
roomGroup.add(floor);

  // 壁
  makeBox(
    roomGroup, 10, 4.5, 0.2,
    0xf7ead6,
    0, 2.15, -4.5
  );

  makeBox(
    roomGroup, 0.2, 4.5, 9,
    0xf3e5d0,
    -5, 2.15, 0
  );

  makeBox(
    roomGroup, 0.2, 4.5, 9,
    0xf3e5d0,
    5, 2.15, 0
  );

  // 天井。ジャンプ上限はこの下面に合わせる。
  makeBox(
    roomGroup, 10, 0.14, 9,
    0xf4eadc,
    0, 4.47, 0,
    { castShadow: false }
  );

  // 奥の窓
  windowSky = makeBox(
    roomGroup, 2.8, 1.8, 0.08,
    0x9fd5e5,
    0, 2.65, -4.36,
    { castShadow: false }
  );

  makeBox(
    roomGroup, 2.95, 0.12, 0.12,
    0xffffff,
    0, 3.58, -4.28
  );

  makeBox(
    roomGroup, 2.95, 0.12, 0.12,
    0xffffff,
    0, 1.72, -4.28
  );

  makeBox(
    roomGroup, 0.12, 1.95, 0.12,
    0xffffff,
    -1.45, 2.65, -4.28
  );

  makeBox(
    roomGroup, 0.12, 1.95, 0.12,
    0xffffff,
    1.45, 2.65, -4.28
  );

  makeBox(
    roomGroup, 0.08, 1.8, 0.12,
    0xffffff,
    0, 2.65, -4.25
  );

  makeBox(
    roomGroup, 2.8, 0.08, 0.12,
    0xffffff,
    0, 2.65, -4.25
  );

  // ベッド
  createBed(-3.3, -2.3);

  // 椅子
  createChair(2.7, -1.2);

  // テーブル
  createTable(2.8, 0.5);

  // キッチン
  createKitchen(-3.6, 2.8);

  // 鳥籠
  createCage(0, 2.6);

  // 玄関
  makeBox(
    roomGroup, 1.4, 2.5, 0.12,
    0xb88b69,
    4.25, 1.25, 4.35
  );

  // カーペット
  makeBox(
    roomGroup, 3.0, 0.035, 2.3,
    0xeabdc0,
    0, 0.015, 0.2,
    { castShadow: false }
  );
}


function createBed(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  roomGroup.add(group);

  makeObstacle(
    group,
    2.4, 0.45, 1.5,
    0xb9d5c5,
    0, 0.35, 0,
    true
  );

  makeBox(
    group,
    2.35, 0.18, 1.45,
    0xf8e7dc,
    0, 0.66, 0
  );

  makeBox(
    group,
    0.65, 0.22, 0.5,
    0xffffff,
    -0.7, 0.82, -0.35
  );
}


function createChair(x, z) {
  const group = new THREE.Group();

  group.position.set(x, 0, z);
  roomGroup.add(group);

  makeObstacle(
    group,
    1.2, 0.35, 1.1,
    0xd7b4a0,
    0, 0.65, 0
  );

  makeBox(
    group,
    1.2, 1.0, 0.2,
    0xc99e89,
    0, 1.25, -0.45
  );

  for (const dx of [-0.45, 0.45]) {
    for (const dz of [-0.4, 0.4]) {
      makeBox(
        group,
        0.12, 0.65, 0.12,
        0x96765f,
        dx, 0.3, dz
      );
    }
  }
}


function createTable(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  roomGroup.add(group);

  makeObstacle(
    group,
    1.8, 0.16, 1.2,
    0xc99d76,
    0, 1.15, 0
  );

  for (const dx of [-0.72, 0.72]) {
    for (const dz of [-0.42, 0.42]) {
      makeBox(
        group,
        0.12, 1.1, 0.12,
        0x98745a,
        dx, 0.55, dz
      );
    }
  }
}


function createKitchen(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  roomGroup.add(group);

  makeObstacle(
    group,
    2.1, 1.3, 0.8,
    0xe8e1d5,
    0, 0.65, 0
  );

  makeBox(
    group,
    2.15, 0.12, 0.85,
    0xffffff,
    0, 1.34, 0
  );

  // 凹んだシンク：天板を四辺で囲み、底面を一段下げる
  makeBox(group, 0.78, 0.07, 0.08, 0x9bbdc0, -0.45, 1.43, -0.25);
  makeBox(group, 0.78, 0.07, 0.08, 0x9bbdc0, -0.45, 1.43, 0.25);
  makeBox(group, 0.08, 0.07, 0.42, 0x9bbdc0, -0.80, 1.43, 0);
  makeBox(group, 0.08, 0.07, 0.42, 0x9bbdc0, -0.10, 1.43, 0);
  const sinkBasin = makeBox(group, 0.62, 0.035, 0.36, 0x789da5, -0.45, 1.36, 0);
  const sinkWater = makeBox(group, 0.55, 0.025, 0.29, 0x65c9e8, -0.45, 1.40, 0, {castShadow:false});
  sinkWater.visible = false;
  const faucet = new THREE.Group();
  faucet.position.set(-0.45, 1.48, -0.20);
  group.add(faucet);
  makeBox(faucet, 0.07, 0.34, 0.07, 0xb8c3c7, 0, 0.17, 0);
  makeBox(faucet, 0.07, 0.07, 0.28, 0xb8c3c7, 0, 0.31, 0.11);
  makeBox(faucet, 0.08, 0.08, 0.08, 0x7da9b4, 0, 0.25, 0.24);
  group.userData.sinkWater = sinkWater;
  group.userData.faucet = faucet;
  kitchenGroup = group;

  // コンロ
  makeBox(
    group,
    0.5, 0.06, 0.5,
    0x777777,
    0.6, 1.43, 0
  );

  // 冷蔵庫
  makeObstacle(
    group,
    0.8, 2.0, 0.8,
    0xf4f1e8,
    1.5, 1, -0.1,
    false
  );

  const fridge = new THREE.Group();
  fridge.position.set(1.5, 1, -0.1);
  group.add(fridge);
  const upperDoor = makeBox(fridge, 0.82, 1.05, 0.08, 0xf8f7f1, 0, 0.48, 0.42);
  const lowerDoor = makeBox(fridge, 0.82, 0.88, 0.08, 0xf0eee7, 0, -0.49, 0.42);
  makeBox(fridge, 0.05, 0.42, 0.06, 0xb8b8ae, 0.31, 0.48, 0.48);
  makeBox(fridge, 0.05, 0.38, 0.06, 0xb8b8ae, 0.31, -0.49, 0.48);
  fridge.userData.upperDoor = upperDoor;
  fridge.userData.lowerDoor = lowerDoor;
  group.userData.fridge = fridge;
  fridgeGroup = fridge;
}


/* =========================================================
   8. 鳥籠・餌入れ・水入れ
========================================================= */

const cage = {
  x: 0,
  z: 15.6,
  width: 8.4,
  depth: 5.7,
  floorY: 4.2,

  foodPosition: { x: -2.25, z: 16.5 },
  waterPosition: { x: 2.25, z: 16.5 },
  sleepPosition: { x: 0, z: 13.8 },

  perchPosition: { x: 0, y: 7.65, z: 15.6 }
};


function createCage(x, z) {
  const group = new THREE.Group();
  // 家庭の鳥かごらしく、専用スタンドの上に設置する。
  makeObstacle(roomGroup, 1.8, 0.7, 1.4, 0x9a795b, x, 0.35, z, true);
  group.position.set(x, 0.7, z);
  group.scale.setScalar(0.5); // 部屋の拡大に対して鳥かごの実寸は維持
  roomGroup.add(group);

  // 底板（地面と同じ高さ。障害物判定には登録しない）
  makeBox(
    group,
    2.8, 0.04, 1.9,
    0xc5d4c7,
    0, 0, 0
  );

  // 柱
  const barMaterial = material(0xb5c4c0);

  const barGeometry = new THREE.BoxGeometry(
    0.045, 2.3, 0.045
  );

  const positions = [];

  for (const px of [-1.35, 1.35]) {
    for (const pz of [-0.9, 0.9]) {
      positions.push([px, 1.15, pz]);
    }
  }

  positions.forEach(([px, py, pz]) => {
    const bar = new THREE.Mesh(
      barGeometry,
      barMaterial
    );

    bar.position.set(px, py, pz);
    group.add(bar);
  });

  // 後面・左右の柵
  for (let i = 0; i <= 14; i++) {
    const xPos = -1.3 + i * 0.185;

    makeBox(
      group,
      0.035, 2.3, 0.035,
      0xb5c4c0,
      xPos, 1.15, -0.88
    );
  }

  for (let i = 0; i <= 9; i++) {
    const zPos = -0.85 + i * 0.19;

    for (const xPos of [-1.35, 1.35]) {
      makeBox(
        group,
        0.035, 2.3, 0.035,
        0xb5c4c0,
        xPos, 1.15, zPos
      );
    }
  }

  // 柵の衝突判定。正面中央だけを入口として開ける（入口幅0.9）。
  const cageWall = (w, h, d, x, y, z) => {
    const wp = new THREE.Vector3(x, y, z);
    group.localToWorld(wp);
    const sc = group.getWorldScale(new THREE.Vector3());
    obstacles.push({ x: wp.x, z: wp.z, halfWidth: w * sc.x / 2, halfDepth: d * sc.z / 2,
      bottom: wp.y - h * sc.y / 2, top: 26.35, topWalkable: false });
  };
  cageWall(2.8, 2.3, 0.08, 0, 1.15, -0.92); // 奥
  cageWall(0.08, 2.3, 1.9, -1.38, 1.15, 0); // 左
  cageWall(0.08, 2.3, 1.9, 1.38, 1.15, 0); // 右
  cageWall(0.45, 2.3, 0.08, -1.16, 1.15, 0.92); // 正面左（中央は入口）
  cageWall(0.45, 2.3, 0.08, 1.16, 1.15, 0.92); // 正面右（中央は入口）
  // 入口の見た目：左右の縦枠と上部の枠。中央は開放しておく。
  makeBox(group, 0.06, 2.25, 0.06, 0xb5c4c0, -1.38, 1.15, 0.92);
  makeBox(group, 0.06, 2.25, 0.06, 0xb5c4c0, 1.38, 1.15, 0.92);
  makeBox(group, 2.8, 0.08, 0.06, 0xb5c4c0, 0, 2.26, 0.92);

  // 天井
  makeBox(
    group,
    2.8, 0.1, 1.9,
    0xd8e5dc,
    0, 2.35, 0
  );

  // 止まり木
  makeBox(
    group,
    1.8, 0.12, 0.12,
    0xb58d62,
    0, 1.25, 0
  );

  // 餌入れ
  makeBox(
    group,
    0.48, 0.18, 0.38,
    0xe9c56d,
    -0.75, 0.36, 0.3
  );

  makeBox(
    group,
    0.42, 0.06, 0.32,
    0xf4e3a5,
    -0.75, 0.48, 0.3
  );

  // 水入れ
  makeBox(
    group,
    0.48, 0.18, 0.38,
    0x84c9dc,
    0.75, 0.36, 0.3
  );

  makeBox(
    group,
    0.42, 0.06, 0.32,
    0x9fe0e9,
    0.75, 0.48, 0.3
  );

  // 寝床
  makeBox(
    group,
    0.8, 0.14, 0.65,
    0xf0d6a9,
    0, 0.32, -0.6
  );
}


/* =========================================================
   9. ブロック状インコの生成
========================================================= */

function createBirdModel(typeId) {
  const type = BIRD_TYPES.find(
    (bird) => bird.id === typeId
  ) || BIRD_TYPES[0];

  const root = new THREE.Group();

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const body = makeBox(
    bodyGroup,
    0.72, 0.85, 0.65,
    type.body,
    0, 0.68, 0
  );

  const head = makeBox(
    bodyGroup,
    0.78, 0.68, 0.7,
    type.head,
    0, 1.35, 0
  );

  // 顔の向きは -Z
  // 白目なし。黒くて丸い瞳にする
  const eyeBlackMaterial = material(0x171717);
  const eyes = [];

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.15, 0.07),
      eyeBlackMaterial
    );

    eye.position.set(
      side * 0.22,
      1.42,
      -0.39
    );

    bodyGroup.add(eye);
    eyes.push(eye);

    // 頬
    makeBox(
      bodyGroup,
      0.15, 0.12, 0.04,
      type.cheek,
      side * 0.29,
      1.19,
      -0.36
    );
  }

  // くちばし
  const beak = makeBox(
    bodyGroup,
    0.22, 0.22, 0.24,
    0xe6a34c,
    0, 1.24, -0.48
  );

  // 鼻孔
  makeBox(
    bodyGroup,
    0.035, 0.025, 0.025,
    0x875f3c,
    -0.055, 1.33, -0.61
  );
  // 尾羽
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.45, 0.32);
  bodyGroup.add(tailGroup);

  // 尾羽は背中側（+Z）へ水平に伸ばす。縦向きの板にならない形状。
  makeBox(
    tailGroup,
    0.24, 0.16, 0.72,
    type.tail,
    0, -0.18, 0.38
  );
  // 翼
  const wings = [];

  for (const side of [-1, 1]) {

    // 肩・付け根部分（胴体に固定）
    makeBox(
      bodyGroup,
      0.22, 0.22, 0.5,
      type.wing,
      side * 0.36,
      0.72,
      0
    );

    // 肩の模様
    makeBox(
      bodyGroup,
      0.235, 0.07, 0.48,
      type.head,
      side * 0.4,
      0.75,
      -0.01
    );

    // 下半分だけ動かすための回転軸
    const wingPivot = new THREE.Group();

    wingPivot.position.set(
      side * 0.36,
      0.61,
      0
    );

    bodyGroup.add(wingPivot);

    // 翼の下半分
    makeBox(
      wingPivot,
      0.22, 0.48, 0.5,
      type.wing,
      side * 0.04,
      -0.24,
      0
    );

    // 翼の模様
    for (let i = 0; i < 3; i++) {
      makeBox(
        wingPivot,
        0.235, 0.07, 0.48,
        type.head,
        side * 0.04,
        -0.12 - i * 0.13,
        -0.01
      );
    }

    wings.push({
      pivot: wingPivot,
      side
    });
  }

  // 足
  const feet = [];

  for (const side of [-1, 1]) {
    const foot = makeBox(
      bodyGroup,
      0.13, 0.12, 0.2,
      0xd9a46d,
      side * 0.18,
      0.12,
      -0.02
    );

    feet.push(foot);
  }

  // 頭を上下させるためのグループ
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.05, 0);
  bodyGroup.add(headPivot);

  const headParts = [];

  const headObjects = [
    head,
    beak
  ];

  headObjects.forEach((object) => {
    bodyGroup.remove(object);
    object.position.y -= 1.05;
    headPivot.add(object);
    headParts.push(object);
  });

  // 目と頬は頭の位置に合わせて移動
  bodyGroup.children.slice().forEach((child) => {
    if (
      child !== headPivot &&
      child !== body &&
      child !== tailGroup &&
      !wings.some((wing) => wing.pivot === child)
    ) {
      if (
        child.position.y > 1.05 &&
        child.position.y < 1.6
      ) {
        bodyGroup.remove(child);
        child.position.y -= 1.05;
        headPivot.add(child);
      }
    }
  });

  root.userData = {
    bodyGroup,
    wings,
    feet,
    headPivot,
    eyes,
    tailGroup,
    body,
    typeId
  };

  return root;
}


function createBird() {
  birdRoot = createBirdModel(state.birdType);
  scene.add(birdRoot);

  birdRoot.position.set(0, 0, 0);

  birdParts = birdRoot.userData;
}


/* =========================================================
   10. 飼い主NPC
========================================================= */

function createOwner() {
  ownerRoot = new THREE.Group();
  ownerRoot.userData.armPivots = [];
  ownerRoot.userData.legPivots = [];

  makeBox(
    ownerRoot,
    0.65, 1.15, 0.38,
    0xe7b6a5,
    0, 1.0, 0
  );

  makeBox(
    ownerRoot,
    0.55, 0.55, 0.55,
    0xf0c6a8,
    0, 1.85, 0
  );

  makeBox(
    ownerRoot,
    0.6, 0.18, 0.58,
    0x795d4b,
    0, 2.15, 0
  );

  for (const side of [-1, 1]) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.34, 1.42, 0);
    ownerRoot.add(armPivot);
    makeBox(armPivot, 0.16, 0.62, 0.18, 0xe7b6a5, 0, -0.31, 0);
    ownerRoot.userData.armPivots.push({ pivot: armPivot, side });

    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.18, 0.42, 0);
    ownerRoot.add(legPivot);
    makeBox(legPivot, 0.18, 0.72, 0.2, 0x8d9eb6, 0, -0.30, 0);
    ownerRoot.userData.legPivots.push({ pivot: legPivot, side });
  }

  ownerHeldFood = makeBox(ownerRoot, 0.22, 0.18, 0.2, 0x8dbb65, 0.58, 0.76, 0.12);
  ownerHeldFood.visible = false;

  ownerRoot.position.set(
    state.owner.x,
    0,
    state.owner.z
  );

  // 飼い主は以前の表示サイズの2倍。部屋側の拡大率とは別に適用する。
  ownerRoot.scale.setScalar(1); // 部屋が2倍になった分を相殺し、飼い主の実寸を維持
  roomGroup.add(ownerRoot);
}


/* =========================================================
   11. プレビュー用3D環境
========================================================= */

function createPreview(canvasId) {
  const canvas = $(canvasId);

  if (!canvas) return null;

  const previewSceneLocal = new THREE.Scene();

  previewSceneLocal.background = new THREE.Color(0xdcefe5);

  const previewCameraLocal = new THREE.PerspectiveCamera(
    35,
    1,
    0.1,
    30
  );

  // インコの顔は-Z方向。正面が見える位置からプレビューする。
  previewCameraLocal.position.set(2.0, 2.0, -4.8);
  previewCameraLocal.lookAt(0, 0.9, 0);

  const previewRendererLocal = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power"
  });

  previewRendererLocal.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 1.5)
  );

  previewRendererLocal.outputColorSpace = THREE.SRGBColorSpace;

  previewSceneLocal.add(
    new THREE.HemisphereLight(
      0xffffff,
      0x9caa9c,
      2
    )
  );

  const light = new THREE.DirectionalLight(
    0xffffff,
    2
  );

  light.position.set(3, 5, 4);
  previewSceneLocal.add(light);

  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(8, 0.1, 8),
    material(0xc8dfce)
  );

  ground.position.y = -0.1;
  previewSceneLocal.add(ground);

  const bird = createBirdModel(state.birdType);

  previewSceneLocal.add(bird);

  return {
    scene: previewSceneLocal,
    camera: previewCameraLocal,
    renderer: previewRendererLocal,
    bird,
    rotation: 0
  };
}


function updateBirdPreviewModel(preview, birdId) {
  if (!preview) return;

  if (preview.bird) {
    preview.scene.remove(preview.bird);
  }

  preview.bird = createBirdModel(birdId);
  preview.scene.add(preview.bird);
}


function updateNamePreview() {
  if (!namePreviewRenderer) return;

  updateBirdPreviewModel(
    {
      scene: namePreviewScene,
      bird: namePreviewBird
    },
    state.birdType
  );

  namePreviewBird = namePreviewScene.children.find(
    (child) => child.userData?.typeId === state.birdType
  ) || namePreviewScene.children[namePreviewScene.children.length - 1];
}


function initPreviews() {
  previewRenderer = createPreview("bird-preview-canvas");

  const namePreview = createPreview("name-preview-canvas");

  if (namePreview) {
    namePreviewRenderer = namePreview.renderer;
    namePreviewScene = namePreview.scene;
    namePreviewCamera = namePreview.camera;
    namePreviewBird = namePreview.bird;
  }

  const encyclopedia = createPreview("encyclopedia-canvas");

  if (encyclopedia) {
    encyclopediaRenderer = encyclopedia.renderer;
    encyclopediaScene = encyclopedia.scene;
    encyclopediaCamera = encyclopedia.camera;
    encyclopediaBird = encyclopedia.bird;
  }
}


/* =========================================================
   12. インコ選択
========================================================= */

function updateBirdSelectionUI() {
  const list = $("bird-list");
  if (!list) return;

  list.querySelectorAll(".bird-card").forEach((card) => {
    const birdId = card.dataset.birdId;

    const bird = BIRD_TYPES.find(
      (item) => item.id === birdId
    );

    if (!bird) return;

    card.disabled = !bird.unlocked;
    card.classList.toggle(
      "locked",
      !bird.unlocked
    );

    card.classList.toggle(
      "selected",
      state.selectedBirdId === birdId
    );

    card.setAttribute(
      "aria-pressed",
      state.selectedBirdId === birdId ? "true" : "false"
    );

    const status = card.querySelector(".bird-card-status");

    if (status) {
      status.textContent = bird.unlocked
        ? "選択可能"
        : "未解放";
    }

    const preview = card.querySelector(".bird-card-preview");

    if (preview) {
      preview.textContent = bird.unlocked
        ? "🐦"
        : "🔒";
    }
  });

  const selected = BIRD_TYPES.find(
    (bird) => bird.id === state.selectedBirdId
  );

  $("bird-preview-name").textContent =
    selected?.name || "セキセイインコ";

  updateBirdPreviewModel(
    previewRenderer,
    state.selectedBirdId
  );
}


/* =========================================================
   13. 名前入力・新規ゲーム
========================================================= */

function startNewGame() {
  state.birdType = state.selectedBirdId;
  state.birdName = DOM.birdNameInput.value.trim() || "インコ";

  state.gameMinutes = 7 * 60;
  state.lifeDays = 1;
  state.ageDays = 0;

  state.hunger = 100;
  state.water = 100;
  state.stamina = 100;

  state.hungerZeroHours = 0;
  state.waterZeroHours = 0;

  state.food = 100;
  state.waterSupply = 100;

  state.isSleeping = false;
  state.isEating = false;
  state.isDrinking = false;
  state.isDead = false;

  state.windowOpen = false;
  sinkWaterActive = false;
  if (kitchenGroup?.userData.sinkWater) kitchenGroup.userData.sinkWater.visible = false;

  state.missionProgress = {
    survive7: false,
    survive30: false,
    survive365: false,
    eat: 0,
    drink: 0,
    jump: 0,
    perch: 0,
    ending: {}
  };

  state.birdPosition = {
    x: 0,
    y: 0,
    z: 0
  };

  state.birdRotation = 0;
  state.oldAgeCheckHours = 0;
  state.owner = {
    x: 2.5,
    z: 1.5,
    targetX: 2.5,
    targetZ: 1.5,
    action: "idle",
    lastActionChange: 0,
    outside: false,
    visible: true
  };
  if (ownerRoot) {
    ownerRoot.position.set(state.owner.x, 0, state.owner.z);
    ownerRoot.visible = true;
  }
  state.selectedSlot = findFreeSlot();

  if (state.selectedSlot === null) {
    showNotification("セーブデータがいっぱいです。");
    return;
  }

  state.gameStarted = true;
  state.lastSaveTimestamp = Date.now();
  state.lastActiveTimestamp = Date.now();

  birdRoot.position.set(0, 0, 0);
  birdRoot.rotation.y = 0;

  createBirdForCurrentType();

  saveGame();
  showScreen("game-screen");
  updateHUD();

  showNotification(`${state.birdName}との生活が始まったよ！`);
}


function createBirdForCurrentType() {
  if (birdRoot) {
    scene.remove(birdRoot);
  }

  birdRoot = createBirdModel(state.birdType);
  scene.add(birdRoot);

  birdParts = birdRoot.userData;
}


/* =========================================================
   14. セーブ・ロード
========================================================= */

function findFreeSlot() {
  // 空きがなければ、死亡済みスロットを再利用する。
  // 死亡記録そのものは RECORD_KEY に別保存される。
  const emptyIndex = saveSlots.findIndex((slot) => !slot);
  if (emptyIndex !== -1) return emptyIndex;

  const deadIndex = saveSlots.findIndex((slot) => slot?.isDead);
  return deadIndex === -1 ? null : deadIndex;
}


function getSaveObject() {
  return {
    birdType: state.birdType,
    birdName: state.birdName,

    gameMinutes: state.gameMinutes,
    lifeDays: state.lifeDays,
    ageDays: state.ageDays,

    hunger: state.hunger,
    water: state.water,
    stamina: state.stamina,

    hungerZeroHours: state.hungerZeroHours,
    waterZeroHours: state.waterZeroHours,

    food: state.food,
    waterSupply: state.waterSupply,

    birdPosition: { ...state.birdPosition },
    birdRotation: state.birdRotation,

    owner: { ...state.owner },

    windowOpen: state.windowOpen,
    sinkWaterActive,

    missionProgress: structuredClone(
      state.missionProgress
    ),

    isDead: state.isDead,

    lastSaveTimestamp: Date.now()
  };
}


function saveGame(showNotice = false) {
  if (!state.gameStarted || state.isDead) return;

  // 現在の3D位置をセーブデータへ反映
  syncBirdPosition();

  if (state.selectedSlot === null) {
    state.selectedSlot = findFreeSlot();
  }

  if (state.selectedSlot === null) {
    showNotification("空きスロットがありません。");
    return;
  }

  saveSlots[state.selectedSlot] = getSaveObject();

  state.lastSaveTimestamp = Date.now();

  saveAllSlots();

if (showNotice) {
  showNotification("セーブしました！");
}
}


function loadGame(slotIndex) {
  const data = saveSlots[slotIndex];

  if (!data) return;

  if (data.isDead) {
    showNotification("このインコの生活は終了しています。");
    return;
  }

  Object.assign(state, {
    birdType: data.birdType || "budgie-green-yellow",
    birdName: data.birdName || "インコ",

    gameMinutes: data.gameMinutes ?? 420,
    lifeDays: data.lifeDays ?? 1,
    ageDays: data.ageDays ?? 0,

    hunger: data.hunger ?? 100,
    water: data.water ?? 100,
    stamina: data.stamina ?? 100,

    hungerZeroHours: data.hungerZeroHours ?? 0,
    waterZeroHours: data.waterZeroHours ?? 0,

    food: data.food ?? 100,
    waterSupply: data.waterSupply ?? 100,

    birdPosition: data.birdPosition || { x: 0, y: 0, z: 0 },
    birdRotation: data.birdRotation || 0,

    owner: data.owner || state.owner,

    windowOpen: data.windowOpen || false,

    missionProgress: data.missionProgress || state.missionProgress,

    isDead: false,
    selectedSlot: slotIndex,
    gameStarted: true
  });

  sinkWaterActive = !!data.sinkWaterActive;
  if (kitchenGroup?.userData.sinkWater) kitchenGroup.userData.sinkWater.visible = sinkWaterActive;

  createBirdForCurrentType();

  birdRoot.position.set(
    state.birdPosition.x,
    state.birdPosition.y,
    state.birdPosition.z
  );

  birdRoot.rotation.y = state.birdRotation;

  ownerRoot.position.set(
    state.owner.x,
    0,
    state.owner.z
  );

  applyOfflineProgress(data.lastSaveTimestamp);

  state.lastSaveTimestamp = Date.now();
  state.lastActiveTimestamp = Date.now();

  saveGame();

  showScreen("game-screen");
  updateHUD();

  showNotification(`${state.birdName}が帰ってきたよ！`);
}


function updateSaveSlotsUI() {
  for (let i = 0; i < CONFIG.MAX_SAVE_SLOTS; i++) {
    const slot = saveSlots[i];
    const element = $(`save-slot-${i + 1}`);

    if (!element) continue;

    const name = element.querySelector(".save-bird-name");
    const details = element.querySelector(".save-bird-details");
    const button = element.querySelector(".save-load-button");

    if (!slot) {
      name.textContent = "空きスロット";
      details.textContent = "";
      button.disabled = true;
      button.textContent = "空き";
      continue;
    }

    name.textContent = slot.birdName || "インコ";

    const years = Math.floor((slot.ageDays || 0) / 365);
    const days = Math.floor((slot.ageDays || 0) % 365);

    details.textContent =
      `${years}歳 ${days}日 / 生存 ${slot.lifeDays || 1}日目`;

    button.disabled = !!slot.isDead;
    button.textContent = slot.isDead ? "死亡記録" : "読み込む";
  }
}


/* =========================================================
   15. オフライン進行
========================================================= */

function applyOfflineProgress(lastTimestamp) {
  if (!lastTimestamp) return;

  const elapsedSeconds = Math.max(
    0,
    (Date.now() - lastTimestamp) / 1000
  );

  // 現実1秒 = ゲーム内48秒
  const gameSeconds =
    elapsedSeconds * CONFIG.GAME_TIME_MULTIPLIER;

  const gameMinutes = gameSeconds / 60;

  state.gameMinutes += gameMinutes;
  state.ageDays += gameMinutes / 1440;
  state.lifeDays = Math.floor(state.ageDays) + 1;

  // オフライン中は空腹・水分・死亡判定なし。ただし生存日数の達成報酬は反映する。
  checkMissions();
}


/* =========================================================
   16. 時間・年齢
========================================================= */

function updateGameTime(delta) {
  if (!state.gameStarted || state.isDead) return;

  const gameMinutes =
    delta * CONFIG.GAME_TIME_MULTIPLIER / 60;

  state.gameMinutes += gameMinutes;

  state.ageDays += gameMinutes / 1440;
  state.lifeDays = Math.floor(state.ageDays) + 1;

  const gameHours = gameMinutes / 60;

  // 空腹と水分はプレイ中だけ減少
  if (!state.isSleeping) {
    state.hunger = Math.max(
      0,
      state.hunger -
      CONFIG.HUNGER_DRAIN_PER_GAME_HOUR * gameHours
    );

    state.water = Math.max(
      0,
      state.water -
      CONFIG.WATER_DRAIN_PER_GAME_HOUR * gameHours
    );
  }

  // 0の状態が続いた時間を記録
  if (state.hunger <= 0) {
    state.hungerZeroHours += gameHours;
  } else {
    state.hungerZeroHours = 0;
  }

  if (state.water <= 0) {
    state.waterZeroHours += gameHours;
  } else {
    state.waterZeroHours = 0;
  }

  checkDeathConditions(gameHours);
  checkMissions();
}


/* =========================================================
   17. 死亡判定
========================================================= */

function checkDeathConditions(gameHours = 0) {
  if (state.isDead) return;

  if (
    state.hungerZeroHours >=
    CONFIG.STARVATION_LIMIT_HOURS
  ) {
    endLife("starvation");
    return;
  }

  if (
    state.waterZeroHours >=
    CONFIG.DEHYDRATION_LIMIT_HOURS
  ) {
    endLife("dehydration");
    return;
  }

  // 老衰判定は時間経過に応じて実施
  const age = state.ageDays / 365;

  if (age >= CONFIG.OLD_AGE_DEATH) {
    endLife("old-age");
    return;
  }

  if (age >= CONFIG.OLD_AGE_START && gameHours > 0) {
    // 老衰確率はゲーム内1時間あたりで計算し、フレームレートに左右されないようにする。
    const hourlyProbability = Math.min(
      0.0002 + (age - CONFIG.OLD_AGE_START) * 0.0003,
      0.05
    );
    const intervalProbability =
      1 - Math.pow(1 - hourlyProbability, gameHours);

    if (Math.random() < intervalProbability) {
      endLife("old-age");
    }
  }
}


/* =========================================================
   18. 死亡・エンディング
========================================================= */

function endLife(cause) {
  if (state.isDead) return;

  syncBirdPosition();
  state.isDead = true;
  state.gamePaused = true;

  const causes = {
    starvation: {
      title: "おなかが空いてしまった",
      message: "小さな命の時間が、静かに終わりました。"
    },

    dehydration: {
      title: "水が足りなくなってしまった",
      message: "小さな命の時間が、静かに終わりました。"
    },

    accident: {
      title: "思いがけない事故",
      message: "突然の出来事で、命が終わってしまいました。"
    },

    escape: {
      title: "お外へ飛び立って",
      message: "窓の向こうへ飛び立ち、帰ってきませんでした。"
    },

    "old-age": {
      title: "長い一生を終えて",
      message: "たくさんの時間を一緒に過ごしました。"
    }
  };

  const ending = causes[cause] || causes["old-age"];

  if (endingScene && endingBird) {
    endingScene.remove(endingBird);
    endingBird = createBirdModel(state.birdType);
    endingScene.add(endingBird);
  }

  $("ending-title").textContent = ending.title;
  $("ending-message").textContent = ending.message;

  $("ending-bird-name").textContent = state.birdName;
  $("ending-life-days").textContent = `${state.lifeDays}日`;
  $("ending-age").textContent =
    `${(state.ageDays / 365).toFixed(1)}歳`;

  $("ending-cause").textContent = ending.title;

  state.missionProgress.ending[cause] = true;

  saveRecord({
    birdName: state.birdName,
    birdType: state.birdType,
    lifeDays: state.lifeDays,
    ageDays: state.ageDays,
    cause,
    date: new Date().toISOString()
  });

  if (state.selectedSlot !== null) {
    saveSlots[state.selectedSlot] = null;
    saveAllSlots();
    state.selectedSlot = null;
  }

  saveCommonData();

  showScreen("ending-screen");
}


/* =========================================================
   19. HUD
========================================================= */

function updateHUD() {
  DOM.birdName.textContent = state.birdName;

  const years = Math.floor(state.ageDays / 365);
  const days = Math.floor(state.ageDays % 365);

  DOM.birdAge.textContent = `${years}歳 ${days}日`;

  const totalMinutes = Math.floor(state.gameMinutes);

  const hour = Math.floor(
    ((totalMinutes % 1440) + 1440) % 1440 / 60
  );

  const minute = ((totalMinutes % 60) + 60) % 60;

  DOM.gameTime.textContent =
    `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

  DOM.lifeDays.textContent =
    `生存 ${state.lifeDays}日目`;

  DOM.hungerBar.value = state.hunger;
  DOM.waterBar.value = state.water;
  DOM.staminaBar.value = state.stamina;

  DOM.hungerValue.textContent = Math.round(state.hunger);
  DOM.waterValue.textContent = Math.round(state.water);
  DOM.staminaValue.textContent = Math.round(state.stamina);
}


/* =========================================================
   20. メッセージ
========================================================= */

function showMessage(message, duration = 2500) {
  DOM.message.textContent = message;
  DOM.message.classList.add("visible");

  clearTimeout(state.messageTimer);

  state.messageTimer = setTimeout(() => {
    DOM.message.classList.remove("visible");
  }, duration);
}


function showNotification(message) {
  DOM.notification.textContent = message;
  DOM.notification.hidden = false;

  setTimeout(() => {
    DOM.notification.hidden = true;
  }, 2200);
}


/* =========================================================
   21. 操作入力
========================================================= */

const blockedKeys = [
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  " "
];

window.addEventListener("keydown", (event) => {
  if (blockedKeys.includes(event.key)) {
    event.preventDefault();
  }

  if (state.currentScreen !== "game-screen") return;

  const key = event.key.toLowerCase();

  if (
    ["w", "a", "s", "d", "j", "k"].includes(key)
  ) {
    event.preventDefault();
  }

  if (event.repeat && (key === "k" || event.code === "Space")) {
    return;
  }

  state.keys[key] = true;

  if (key === "j" || event.code === "Space") {
    jump();
  }

  if (key === "k") {
    performAction();
  }
});


window.addEventListener("keyup", (event) => {
  state.keys[event.key.toLowerCase()] = false;
});


window.addEventListener("blur", resetInputs);


document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    resetInputs();
    saveGame();
  } else {
    state.lastActiveTimestamp = Date.now();
  }
});


/* =========================================================
   22. ジョイスティック
========================================================= */

function initJoystick() {
  const area = $("joystick-area");
  const knob = $("joystick-knob");

  if (!area || !knob) return;

  let pointerId = null;

  function updateJoystick(event) {
    const rect = area.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = event.clientX - centerX;
    let dy = event.clientY - centerY;

    const maxDistance = 35;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > maxDistance) {
      dx = dx / distance * maxDistance;
      dy = dy / distance * maxDistance;
    }

    state.joystick.x = dx / maxDistance;
    state.joystick.y = dy / maxDistance;
    state.joystick.active = true;

    knob.style.transform =
      `translate(${dx}px, ${dy}px)`;
  }

  area.addEventListener("pointerdown", (event) => {
    pointerId = event.pointerId;
    area.setPointerCapture(pointerId);
    updateJoystick(event);
  });

  area.addEventListener("pointermove", (event) => {
    if (event.pointerId !== pointerId) return;
    updateJoystick(event);
  });

  function stopJoystick(event) {
    if (event.pointerId !== pointerId) return;

    pointerId = null;

    state.joystick.x = 0;
    state.joystick.y = 0;
    state.joystick.active = false;

    knob.style.transform = "translate(0px, 0px)";
  }

  area.addEventListener("pointerup", stopJoystick);
  area.addEventListener("pointercancel", stopJoystick);
}


/* =========================================================
   23. カメラ操作
========================================================= */

function initCameraTouch() {
  const canvas = $("game-canvas");

  let lastX = 0;
  let lastY = 0;
  let dragging = false;

  canvas.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;

    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!dragging) return;

    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;

    state.cameraYaw -= dx * 0.005;
    state.cameraPitch = THREE.MathUtils.clamp(
      state.cameraPitch + dy * 0.003,
      0.12,
      0.85
    );

    lastX = event.clientX;
    lastY = event.clientY;
  });

  canvas.addEventListener("pointerup", () => {
    dragging = false;
  });

  canvas.addEventListener("pointercancel", () => {
    dragging = false;
  });

  let lastPinchDistance = null;

  canvas.addEventListener("touchmove", (event) => {
    if (event.touches.length !== 2) return;

    event.preventDefault();

    const a = event.touches[0];
    const b = event.touches[1];

    const dx = a.clientX - b.clientX;
    const dy = a.clientY - b.clientY;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (lastPinchDistance !== null) {
      const difference = distance - lastPinchDistance;

      state.cameraDistance = THREE.MathUtils.clamp(
        state.cameraDistance - difference * 0.012,
        2.5,
        9
      );
    }

    lastPinchDistance = distance;
  }, { passive: false });

  canvas.addEventListener("touchend", () => {
    lastPinchDistance = null;
  });
}


function updateCamera() {
  if (!birdRoot) return;

  const target = birdRoot.position.clone();
  target.y += 0.9;

  const horizontalDistance =
    state.cameraDistance *
    Math.cos(state.cameraPitch);

  const verticalDistance =
    state.cameraDistance *
    Math.sin(state.cameraPitch);

  const x = Math.sin(state.cameraYaw) * horizontalDistance;
  const z = Math.cos(state.cameraYaw) * horizontalDistance;

  const desired = new THREE.Vector3(
    target.x + x,
    target.y + verticalDistance,
    target.z + z
  );

desired.x = THREE.MathUtils.clamp(
  desired.x,
  -14,
  14
);

desired.z = THREE.MathUtils.clamp(
  desired.z,
  -12.6,
  12.6
);

  camera.position.lerp(desired, 0.12);
  camera.lookAt(target);
}


/* =========================================================
   24. 移動・衝突
========================================================= */

function isInsideObstacle(x, z, obstacle) {
  return (
    x > obstacle.x - obstacle.halfWidth - 0.35 &&
    x < obstacle.x + obstacle.halfWidth + 0.35 &&
    z > obstacle.z - obstacle.halfDepth - 0.35 &&
    z < obstacle.z + obstacle.halfDepth + 0.35
  );
}


function canMoveTo(x, z, currentY = 0) {
if (
  x < -28 ||
  x > 28 ||
  z < -25.2 ||
  z > 25.2
) {
  return false;
}

  for (const obstacle of obstacles) {
    if (!isInsideObstacle(x, z, obstacle)) {
      continue;
    }

    // 上面に乗っている場合は許可
    if (
      obstacle.topWalkable &&
      Math.abs(currentY - obstacle.top) < 0.3
    ) {
      continue;
    }

    // 地上から障害物へ進むのは不可
    if (currentY < obstacle.top - 0.3) {
      return false;
    }
  }

  return true;
}


function moveBird(delta) {
  if (
    state.gamePaused ||
    state.isSleeping ||
    state.isEating ||
    state.isDrinking ||
    state.isDead
  ) {
    return;
  }

  let forward = 0;
  let sideways = 0;

  if (state.keys.w) forward += 1;
  if (state.keys.s) forward -= 1;
  if (state.keys.a) sideways -= 1;
  if (state.keys.d) sideways += 1;

  if (state.joystick.active) {
    sideways += state.joystick.x;
    forward -= state.joystick.y;
  }

  const length = Math.sqrt(
    forward * forward + sideways * sideways
  );

  if (length > 1) {
    forward /= length;
    sideways /= length;
  }

  if (length < 0.05) {
    return;
  }

  const cameraForward = new THREE.Vector3(
    -Math.sin(state.cameraYaw),
    0,
    -Math.cos(state.cameraYaw)
  );

  const cameraRight = new THREE.Vector3(
    Math.cos(state.cameraYaw),
    0,
    -Math.sin(state.cameraYaw)
  );

  const direction = new THREE.Vector3();

  direction.addScaledVector(cameraForward, forward);
  direction.addScaledVector(cameraRight, sideways);

  if (direction.lengthSq() > 0) {
    direction.normalize();
  }

  const speed = CONFIG.WALK_SPEED;

  const dx = direction.x * speed * delta;
  const dz = direction.z * speed * delta;

  const nextX = birdRoot.position.x + dx;
  const nextZ = birdRoot.position.z + dz;

  if (canMoveTo(nextX, birdRoot.position.z, birdRoot.position.y)) {
    birdRoot.position.x = nextX;
  }

  if (canMoveTo(birdRoot.position.x, nextZ, birdRoot.position.y)) {
    birdRoot.position.z = nextZ;
  }

// インコの顔は-Z方向なので、移動方向に顔を向ける
const targetRotation = Math.atan2(
  -direction.x,
  -direction.z
);

  birdRoot.rotation.y = THREE.MathUtils.lerp(
    birdRoot.rotation.y,
    targetRotation,
    0.2
  );

  state.birdRotation = birdRoot.rotation.y;

  animateBird("walk", delta);
}


/* =========================================================
   25. ジャンプ
========================================================= */

function jump() {
  if (
    state.currentScreen !== "game-screen" ||
    state.gamePaused ||
    state.isSleeping ||
    state.isEating ||
    state.isDrinking ||
    state.isDead ||
    state.stamina < 1
  ) {
    return;
  }

  const now = performance.now();

  if (state.grounded) {
    state.velocityY = CONFIG.JUMP_POWER;
    state.grounded = false;
  } else {
    // 空中でのJ連打は羽ばたきブースト。短い間隔の誤連打だけ抑える。
    if (now - state.lastFlapAt < 160) return;
    state.velocityY = Math.max(state.velocityY, 4.8);
  }

  state.lastFlapAt = now;
  state.stamina = Math.max(0, state.stamina - 1);
  state.missionProgress.jump++;
  playSound("jump");
}


function updateJump(delta) {
  if (state.grounded) return;

  const previousY = birdRoot.position.y;

  // J長押し中は羽ばたき続け、上昇・空中移動できる。
  if (state.keys.j && state.stamina > 0) {
    state.velocityY = Math.max(state.velocityY, 4.2);
    state.stamina = Math.max(0, state.stamina - 2.2 * delta);
  } else {
    state.velocityY -= CONFIG.GRAVITY * delta;
  }

  let nextY = previousY + state.velocityY * delta;
  const ceilingY = 26.35; // 拡大後の部屋の天井下面まで
  nextY = Math.min(nextY, ceilingY);
  if (nextY >= ceilingY) state.velocityY = Math.min(0, state.velocityY);

  // 鳥かごの屋根を通り抜けない。出入りは正面の入口だけ。
  const overCage = Math.abs(birdRoot.position.x - cage.x) < 4.05 &&
    birdRoot.position.z > 12.75 && birdRoot.position.z < 18.45;
  if (overCage && nextY > 10.8) {
    nextY = 10.8;
    state.velocityY = 0;
  }

  // 家具の上面を横切って着地したら、その高さに乗る。
  if (state.velocityY <= 0) {
    for (const obstacle of obstacles) {
      if (!obstacle.topWalkable) continue;

      const withinTop =
        Math.abs(birdRoot.position.x - obstacle.x) <= obstacle.halfWidth - 0.12 &&
        Math.abs(birdRoot.position.z - obstacle.z) <= obstacle.halfDepth - 0.12;

      if (
        withinTop &&
        previousY >= obstacle.top - 0.02 &&
        nextY <= obstacle.top
      ) {
        nextY = obstacle.top;
        state.velocityY = 0;
        state.grounded = true;
        state.missionProgress.perch++;
        playSound("land");
        break;
      }
    }
  }

  if (!state.grounded && nextY <= 0) {
    nextY = 0;
    state.velocityY = 0;
    state.grounded = true;
    playSound("land");
  }

  birdRoot.position.y = nextY;
}


/* =========================================================
   26. アニメーション
========================================================= */

function animateBird(type, delta) {
  if (!birdParts) return;

  const time = performance.now() / 1000;
  const { wings, headPivot, tailGroup, feet, bodyGroup, eyes } = birdParts;

  if (type === "walk") {
    bodyGroup.position.y = Math.sin(time * 13) * 0.045;
    headPivot.rotation.x = 0;
    wings.forEach((wing) => {
      wing.pivot.rotation.z = wing.side * 0.05;
    });
    feet.forEach((foot, index) => {
      foot.position.y = 0.12 + Math.sin(time * 13 + index * Math.PI) * 0.05;
    });
    return;
  }

  if (type === "jump") {
    bodyGroup.position.y = 0.05;
    const flap = Math.sin(time * 24) * 0.65;
    wings.forEach((wing) => {
      wing.pivot.rotation.z = wing.side * flap;
    });
    feet.forEach((foot) => { foot.position.y = 0.08; });
    return;
  }

  if (type === "sleep") {
    bodyGroup.position.y = 0;
    headPivot.rotation.x = 0.35;
    wings.forEach((wing) => {
      wing.pivot.rotation.z = wing.side * 0.15;
    });
    return;
  }

  if (type === "bath") {
    bodyGroup.position.y = Math.abs(Math.sin(time * 13)) * 0.08;
    headPivot.rotation.x = -0.22 + Math.sin(time * 15) * 0.16;
    wings.forEach((wing) => { wing.pivot.rotation.z = wing.side * Math.sin(time * 18) * 0.5; });
    tailGroup.rotation.x = Math.sin(time * 17) * 0.12;
    return;
  }

  if (type === "eat" || type === "drink") {
    // くちばしを餌・水入れへ何度も近づける動き。
    const rate = type === "eat" ? 11 : 7;
    const dip = Math.max(0, Math.sin(time * rate));
    headPivot.rotation.x = -0.12 - dip * (type === "eat" ? 0.34 : 0.25);
    bodyGroup.position.y = Math.sin(time * rate) * 0.018;
    tailGroup.rotation.x = Math.sin(time * rate) * 0.035;
    wings.forEach((wing) => { wing.pivot.rotation.z = 0; });
    return;
  }

  // 待機中の基本姿勢と、数秒ごとに起こる小さなランダム仕草。
  bodyGroup.position.y = Math.sin(time * 2.2) * 0.018;
  headPivot.rotation.x = Math.sin(time * 1.3) * 0.025;
  tailGroup.rotation.x = Math.sin(time * 1.7) * 0.035;
  wings.forEach((wing) => {
    wing.pivot.rotation.z = wing.side * Math.sin(time * 1.2) * 0.025;
  });

  if (birdParts.idleNextAt === undefined) {
    birdParts.idleNextAt = time + 2.5 + Math.random() * 3.5;
    birdParts.idleMotion = "none";
    birdParts.idleMotionEnd = 0;
  }

  if (time >= birdParts.idleNextAt) {
    const motions = ["look-left", "look-right", "look-around", "head-tilt", "tail-flick", "wing-stretch", "preen"];
    birdParts.idleMotion = motions[Math.floor(Math.random() * motions.length)];
    birdParts.idleMotionEnd = time + 0.7 + Math.random() * 0.8;
    birdParts.idleNextAt = birdParts.idleMotionEnd + 2.5 + Math.random() * 4.0;
  }

  if (time < birdParts.idleMotionEnd) {
    const phase = Math.sin(((time - (birdParts.idleMotionEnd - 1.2)) / 1.2) * Math.PI);
    switch (birdParts.idleMotion) {
      case "look-left": headPivot.rotation.y = -0.35 * phase; break;
      case "look-right": headPivot.rotation.y = 0.35 * phase; break;
      case "look-around": headPivot.rotation.y = Math.sin(phase * Math.PI * 2) * 0.42; break;
      case "head-tilt": headPivot.rotation.z = 0.22 * phase; break;
      case "tail-flick": tailGroup.rotation.x += 0.18 * phase; break;
      case "wing-stretch":
        wings.forEach((wing) => { wing.pivot.rotation.z = wing.side * (0.18 + 0.28 * phase); });
        break;
      case "preen": headPivot.rotation.x = -0.22 * phase; break;
    }
  } else {
    headPivot.rotation.y = 0;
    headPivot.rotation.z = 0;
  }

  // まばたき
  // まばたき：不規則な短い瞬き。黒目を縦につぶして自然に見せる。
  const blinkCycle = (time % 4.7);
  const blink = blinkCycle > 0.02 && blinkCycle < 0.16 ||
    (blinkCycle > 2.85 && blinkCycle < 2.98);
  if (eyes) eyes.forEach((eye) => { eye.scale.y = blink ? 0.08 : 1; });
}


/* =========================================================
   27. 接近判定・アクションボタン
========================================================= */

function distanceXZ(a, b) {
  const dx = a.x - b.x;
  const dz = a.z - b.z;

  return Math.sqrt(dx * dx + dz * dz);
}


function updateInteraction() {
  if (
    !state.gameStarted ||
    state.gamePaused ||
    state.isDead ||
    !birdRoot
  ) {
    hideActionButtons();
    return;
  }

  const position = birdRoot.position;

  const foodDistance = distanceXZ(
    position,
    cage.foodPosition
  );

  const waterDistance = distanceXZ(
    position,
    cage.waterPosition
  );

  const sleepDistance = distanceXZ(
    position,
    cage.sleepPosition
  );

const inCage =
  position.y > 3.8 &&
  Math.abs(position.x - cage.x) < 4.05 &&
  position.z > 12.75 &&
  position.z < 18.45;

  let target = null;

  if (inCage && foodDistance < CONFIG.INTERACTION_DISTANCE) {
    target = "eat";
  } else if (
    inCage &&
    waterDistance < CONFIG.INTERACTION_DISTANCE
  ) {
    target = "drink";
  } else if (
    inCage &&
    sleepDistance < CONFIG.INTERACTION_DISTANCE
  ) {
    target = "sleep";
  } else if (sinkWaterActive && Math.abs(position.x + 24.3) < 2.0 && Math.abs(position.z - 16.8) < 2.0) {
    target = "bath";
  }

  state.interactionTarget = target;

  DOM.eat.hidden = target !== "eat";
  DOM.drink.hidden = target !== "drink";

  DOM.sleep.hidden =
    target !== "sleep" || state.isSleeping;

  DOM.wake.hidden = !state.isSleeping;

  if (target === "eat") {
    DOM.eat.disabled = state.food <= 0;
  }

  if (target === "drink") {
    DOM.drink.disabled = state.waterSupply <= 0;
  }
}


function hideActionButtons() {
  DOM.eat.hidden = true;
  DOM.drink.hidden = true;
  DOM.sleep.hidden = true;
  DOM.wake.hidden = true;
}


/* =========================================================
   28. アクション実行
========================================================= */

function performAction() {
  if (state.isSleeping) {
    wakeBird();
    return;
  }

  switch (state.interactionTarget) {
    case "eat":
      eatFood();
      break;

    case "drink":
      drinkWater();
      break;

    case "sleep":
      sleepBird();
      break;
    case "bath":
      if (sinkWaterActive) {
        animateBird("bath", 0);
        showMessage(`${state.birdName}が水浴びしているよ！`, 3000);
        state.water = Math.min(100, state.water + 18);
        setTimeout(() => animateBird("idle", 0), 2600);
      }
      break;

    default:
      showMessage("近くにできることはないみたい。");
      break;
  }
}


function eatFood() {
  if (state.food <= 0) {
    showMessage("餌が空っぽだよ。");
    return;
  }

  if (state.isEating || state.isDrinking) return;

  state.isEating = true;
  state.gamePaused = true;

  showMessage(`${state.birdName}がごはんを食べているよ。`);

  animateBird("eat", 0);

  const amount = Math.min(30, state.food);

  state.food -= amount;
  state.hunger = Math.min(100, state.hunger + amount);

  state.missionProgress.eat++;

  playSound("eat");

  setTimeout(() => {
    state.isEating = false;
    state.gamePaused = false;
    updateHUD();
  }, 1800);
}


function drinkWater() {
  if (state.waterSupply <= 0) {
    showMessage("水入れが空っぽだよ。");
    return;
  }

  if (state.isEating || state.isDrinking) return;

  state.isDrinking = true;
  state.gamePaused = true;

  showMessage(`${state.birdName}がお水を飲んでいるよ。`);

  animateBird("drink", 0);

  const amount = Math.min(35, state.waterSupply);

  state.waterSupply -= amount;
  state.water = Math.min(100, state.water + amount);

  state.missionProgress.drink++;

  playSound("drink");

  setTimeout(() => {
    state.isDrinking = false;
    state.gamePaused = false;
    updateHUD();
  }, 1600);
}


function sleepBird() {
  if (state.isSleeping) return;

  state.isSleeping = true;
  state.gamePaused = false;

  showMessage(`${state.birdName}が眠り始めたよ。`);

  animateBird("sleep", 0);

  hideActionButtons();
}


function wakeBird() {
  if (!state.isSleeping) return;

  state.isSleeping = false;

  showMessage(`${state.birdName}が目を覚ましたよ。`);

  animateBird("idle", 0);
}


/* =========================================================
   29. 餌・水の補充
========================================================= */

function refillFood() {
  if (state.food >= 100) {
    showMessage("餌はまだ十分にあるよ。");
    return;
  }

  state.food = 100;
  showMessage("飼い主が餌を補充したよ。");
}


function refillWater() {
  if (state.waterSupply >= 100) {
    showMessage("お水はまだ十分にあるよ。");
    return;
  }

  state.waterSupply = 100;
  showMessage("飼い主がお水を交換したよ。");
}


/* =========================================================
   30. 飼い主の生活スケジュール
========================================================= */

function getGameHour() {
  return Math.floor(
    ((Math.floor(state.gameMinutes) % 1440) + 1440) % 1440 / 60
  );
}


function isWeekend() {
  // 仮のゲーム内曜日判定
  return ((state.lifeDays - 1) % 7) >= 5;
}


function ownerCanMoveTo(localX, localZ) {
  const world = roomGroup.localToWorld(new THREE.Vector3(localX, 0.1, localZ));
  for (const obstacle of obstacles) {
    if (!isInsideObstacle(world.x, world.z, obstacle)) continue;
    if (obstacle.topWalkable && world.y >= obstacle.top - 0.2) continue;
    return false;
  }
  return true;
}

function updateDayNightLighting() {
  if (!mainSun || !ambientLight || !windowSky) return;
  const hour = getGameHour();
  const away = state.owner.outside;
  const night = hour < 6 || hour >= 19;
  const dawn = hour >= 5 && hour < 8;
  const dusk = hour >= 17 && hour < 20;
  const skyColor = night ? 0x182746 : (dawn || dusk ? 0xe9a77e : 0x9fd5e5);
  windowSky.material.color.setHex(skyColor);
  const daylight = night ? 0.22 : (dawn || dusk ? 0.72 : 1.0);
  mainSun.intensity = daylight * (away ? 0.78 : 0.92);
  ambientLight.intensity = night ? 0.48 : (away ? 1.25 : 1.65);
  mainSun.color.setHex(night ? 0x9bb7ef : (dawn || dusk ? 0xffc28f : 0xfff3d6));
}

function updateOwner(delta) {
  if (!ownerRoot || state.gamePaused || state.isDead) return;

  const hour = getGameHour();
  const weekend = isWeekend();

  const shouldBeOutside = weekend
    ? hour >= 13 && hour < 15
    : hour >= 8 && hour < 18;

  state.owner.outside = shouldBeOutside;
  ownerRoot.visible = !shouldBeOutside;
  updateDayNightLighting();

  if (shouldBeOutside) return;

  state.owner.lastActionChange = (state.owner.lastActionChange || 0) + delta;
  if (state.owner.lastActionChange >= 10) {
    state.owner.lastActionChange = 0;

    const actions = ["idle", "walk", "kitchen", "cage", "fill-sink", "fridge"];
    state.owner.action = actions[Math.floor(Math.random() * actions.length)];

    if (state.owner.action === "cage") {
      // 鳥籠の位置（roomGroup内のローカル座標）へ向かう
      // 鳥かごの外側まで近づく。柵の内側へは入らない。
      state.owner.targetX = cage.x + 2.0;
      state.owner.targetZ = cage.z / 6 - 0.9;
    } else if (state.owner.action === "kitchen" || state.owner.action === "fill-sink" || state.owner.action === "fridge") {
      state.owner.targetX = state.owner.action === "fridge" ? -2.1 : -4.05;
      state.owner.targetZ = 3.8;
    } else if (state.owner.action === "walk") {
      state.owner.targetX = (Math.random() - 0.5) * 6;
      state.owner.targetZ = (Math.random() - 0.5) * 5;
    } else {
      state.owner.targetX = state.owner.x;
      state.owner.targetZ = state.owner.z;
    }
  }

  const dx = state.owner.targetX - state.owner.x;
  const dz = state.owner.targetZ - state.owner.z;

  const distance = Math.sqrt(dx * dx + dz * dz);

  if (distance > 0.15) {
    const speed = 0.7 * delta;
    const stepX = state.owner.x + dx / distance * speed;
    const stepZ = state.owner.z + dz / distance * speed;
    if (ownerCanMoveTo(stepX, state.owner.z)) state.owner.x = stepX;
    if (ownerCanMoveTo(state.owner.x, stepZ)) state.owner.z = stepZ;
  }

  const walking = state.owner.action === "walk" || state.owner.action === "kitchen" || state.owner.action === "cage";
  const walkPhase = performance.now() / 1000 * 7.5;
  ownerRoot.userData.armPivots?.forEach(({pivot, side}) => {
    pivot.rotation.x = walking ? Math.sin(walkPhase + (side < 0 ? Math.PI : 0)) * 0.48 : 0;
  });
  ownerRoot.userData.legPivots?.forEach(({pivot, side}) => {
    pivot.rotation.x = walking ? Math.sin(walkPhase + (side < 0 ? Math.PI : 0)) * 0.32 : 0;
  });

  state.owner.x = THREE.MathUtils.clamp(
    state.owner.x,
    -8,
    8
  );

  state.owner.z = THREE.MathUtils.clamp(
    state.owner.z,
    -7.6,
    7.6
  );

  // 鳥かごの占有範囲（roomGroupのローカル座標）には飼い主を入れない。
  const cageLocalMinX = cage.x - 1.55;
  const cageLocalMaxX = cage.x + 1.55;
  const cageLocalMinZ = 2.6 - 1.12;
  const cageLocalMaxZ = 2.6 + 1.12;
  if (
    state.owner.x > cageLocalMinX && state.owner.x < cageLocalMaxX &&
    state.owner.z > cageLocalMinZ && state.owner.z < cageLocalMaxZ
  ) {
    // 手前側へ押し戻して、柵の中に侵入できないようにする。
    state.owner.z = cageLocalMinZ - 0.18;
  }

  ownerRoot.position.x = state.owner.x;
  ownerRoot.position.z = state.owner.z;

  // ownerRootはroomGroup内のローカル座標なので、ワールド座標に変換して判定する。
  const ownerWorldPosition = new THREE.Vector3();
  ownerRoot.getWorldPosition(ownerWorldPosition);

  // 死亡するのは、歩いている飼い主の足元にインコがほぼ重なった場合だけ。
  // 近くを通っただけ・立ち止まって触れただけでは事故にしない。
  const ownerMovedThisFrame = Math.sqrt(dx * dx + dz * dz) > 0.012;
  if (
    state.owner.action === "walk" &&
    ownerMovedThisFrame &&
    distanceXZ(ownerWorldPosition, birdRoot.position) < 0.42 &&
    birdRoot.position.y < 0.16
  ) {
    endLife("accident");
    return;
  }

  if (distance < 0.28 && state.owner.action === "fill-sink" && kitchenGroup?.userData.sinkWater) {
    sinkWaterActive = true;
    kitchenGroup.userData.sinkWater.visible = true;
    showMessage("飼い主がシンクに水をためたよ。水浴びができるよ！", 3200);
    state.owner.action = "idle";
  }
  if (distance < 0.28 && state.owner.action === "fridge" && fridgeGroup) {
    fridgeGroup.userData.upperDoor.rotation.y = -0.9;
    fridgeGroup.userData.lowerDoor.rotation.y = -0.9;
    if (ownerHeldFood) ownerHeldFood.visible = true;
    showMessage("飼い主が冷蔵庫を開けて食べ物を取り出したよ。");
    setTimeout(() => {
      if (fridgeGroup) {
        fridgeGroup.userData.upperDoor.rotation.y = 0;
        fridgeGroup.userData.lowerDoor.rotation.y = 0;
      }
      if (ownerHeldFood) ownerHeldFood.visible = false;
    }, 1800);
    state.owner.action = "idle";
  }

  // 餌・水の補充
  if (
    state.owner.action === "cage" &&
    distanceXZ(ownerWorldPosition, cage) < 2.4
  ) {
    refillFood();
    refillWater();
    state.owner.action = "idle";
  }
}


/* =========================================================
   31. ミッション
========================================================= */

const MISSIONS = {
  survival: [
    {
      id: "survive7",
      title: "7日間いっしょに暮らそう",
      description: "生存日数7日を達成する",
      target: 7
    },
    {
      id: "survive30",
      title: "30日間いっしょに暮らそう",
      description: "生存日数30日を達成する",
      target: 30
    },
    {
      id: "survive365",
      title: "1年間いっしょに暮らそう",
      description: "生存日数365日を達成する",
      target: 365
    }
  ],

  action: [
    {
      id: "eat",
      title: "ごはんを食べよう",
      description: "食事を1回行う",
      target: 1
    },
    {
      id: "drink",
      title: "お水を飲もう",
      description: "飲水を1回行う",
      target: 1
    },
    {
      id: "jump",
      title: "ジャンプ！",
      description: "ジャンプを5回行う",
      target: 5
    }
  ],

  ending: [
    {
      id: "ending-old",
      title: "長生きの記録",
      description: "老衰エンディングを見る",
      target: 1
    }
  ],

  secret: [
    {
      id: "secret",
      title: "秘密のミッション",
      description: "特別な条件を見つけよう",
      target: 1
    }
  ]
};


function checkMissions() {
  if (state.lifeDays >= 7) {
    state.missionProgress.survive7 = true;
  }

  if (state.lifeDays >= 30) {
    state.missionProgress.survive30 = true;
  }

  if (state.lifeDays >= 365) {
    state.missionProgress.survive365 = true;
  }

  // ミッション報酬の解放
  if (
    state.missionProgress.survive7 &&
    !BIRD_TYPES[1].unlocked
  ) {
    BIRD_TYPES[1].unlocked = true;
    saveCommonData();
    showNotification("ブルーのインコが解放されたよ！");
  }

  if (
    state.missionProgress.survive30 &&
    !BIRD_TYPES[2].unlocked
  ) {
    BIRD_TYPES[2].unlocked = true;
    saveCommonData();
    showNotification("ホワイトのインコが解放されたよ！");
  }

  if (
    state.missionProgress.survive365 &&
    !BIRD_TYPES[3].unlocked
  ) {
    BIRD_TYPES[3].unlocked = true;
    saveCommonData();
    showNotification("イエローのインコが解放されたよ！");
  }
}


function updateMissionList() {
  const list = $("mission-list");
  if (!list) return;

  list.innerHTML = "";

  const missions =
    MISSIONS[state.activeMissionCategory] || [];

  missions.forEach((mission) => {
    const item = document.createElement("div");
    item.className = "mission-item";

    let progress = 0;

    if (mission.id.startsWith("survive")) {
      progress = state.lifeDays;
    } else if (mission.id === "ending-old") {
      progress = state.missionProgress.ending?.["old-age"] ? 1 : 0;
    } else {
      progress = state.missionProgress[mission.id] || 0;
    }

    const completed =
      mission.id.startsWith("survive")
        ? progress >= mission.target
        : progress >= mission.target;

    item.innerHTML = `
      <h3>${mission.title}</h3>
      <p>${mission.description}</p>
      <p>${completed ? "達成！" : `${Math.min(progress, mission.target)} / ${mission.target}`}</p>
      <div class="mission-progress">
        <div class="mission-progress-fill"
          style="width:${Math.min(100, progress / mission.target * 100)}%">
        </div>
      </div>
    `;

    list.appendChild(item);
  });
}


/* =========================================================
   32. 図鑑
========================================================= */

function updateEncyclopedia() {
  const list = $("encyclopedia-list");
  if (!list) return;

  list.innerHTML = "";

  BIRD_TYPES.forEach((bird) => {
    const card = document.createElement("button");

    card.className = "bird-card";
    card.type = "button";
    card.disabled = !bird.unlocked;

    card.innerHTML = `
      <span class="bird-card-preview">
        ${bird.unlocked ? "🐦" : "🔒"}
      </span>
      <span class="bird-card-name">
        ${bird.unlocked ? bird.name : "？？？"}
      </span>
      <span class="bird-card-status">
        ${bird.unlocked ? "解放済み" : "未解放"}
      </span>
    `;

    card.addEventListener("click", () => {
      if (!bird.unlocked) return;

      updateBirdPreviewModel(
        {
          scene: encyclopediaScene,
          bird: encyclopediaBird
        },
        bird.id
      );

      encyclopediaBird = encyclopediaScene.children.find(
        (child) => child.userData?.typeId === bird.id
      );
    });

    list.appendChild(card);
  });
}


/* =========================================================
   33. 設定
========================================================= */

function updateSettingsUI() {
  if (!DOM.bgmVolume) return;

  DOM.bgmVolume.value = state.settings.bgm;
  DOM.seVolume.value = state.settings.se;

  DOM.bgmOutput.value = state.settings.bgm;
  DOM.seOutput.value = state.settings.se;
}


function initSettings() {
  DOM.bgmVolume.addEventListener("input", () => {
    state.settings.bgm = Number(DOM.bgmVolume.value);
    DOM.bgmOutput.value = state.settings.bgm;
    saveSettings();
    updateAudioVolume();
  });

  DOM.seVolume.addEventListener("input", () => {
    state.settings.se = Number(DOM.seVolume.value);
    DOM.seOutput.value = state.settings.se;
    saveSettings();
    updateAudioVolume();
  });
}


/* =========================================================
   34. 音声
========================================================= */

let audioContext = null;
let masterGain = null;
let bgmGain = null;
let seGain = null;
let bgmOscillator = null;


function initAudio() {
  if (audioContext) {
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }
    return;
  }

  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) return;

  audioContext = new AudioContextClass();

  masterGain = audioContext.createGain();
  bgmGain = audioContext.createGain();
  seGain = audioContext.createGain();

  bgmGain.connect(masterGain);
  seGain.connect(masterGain);
  masterGain.connect(audioContext.destination);

  updateAudioVolume();
}


function updateAudioVolume() {
  if (!audioContext) return;

  bgmGain.gain.value =
    state.settings.bgm / 100 * 0.15;

  seGain.gain.value =
    state.settings.se / 100 * 0.3;
}


function playSound(type) {
  initAudio();

  if (!audioContext || state.settings.se <= 0) return;

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  const sounds = {
    jump: [440, 660],
    land: [180, 120],
    eat: [330, 400],
    drink: [500, 620],
    click: [600, 700]
  };

  const frequencies = sounds[type] || [440, 520];

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(
    frequencies[0],
    audioContext.currentTime
  );

  oscillator.frequency.linearRampToValueAtTime(
    frequencies[1],
    audioContext.currentTime + 0.12
  );

  gain.gain.setValueAtTime(
    0.0001,
    audioContext.currentTime
  );

  gain.gain.exponentialRampToValueAtTime(
    0.15,
    audioContext.currentTime + 0.02
  );

  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    audioContext.currentTime + 0.2
  );

  oscillator.connect(gain);
  gain.connect(seGain);

  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.22);
}


/* =========================================================
   35. BGM
========================================================= */

function startBGM() {
  initAudio();

  if (!audioContext || bgmOscillator) return;

  bgmOscillator = audioContext.createOscillator();

  const gain = audioContext.createGain();

  bgmOscillator.type = "triangle";
  bgmOscillator.frequency.value = 220;

  gain.gain.value = 0.035;

  bgmOscillator.connect(gain);
  gain.connect(bgmGain);

  bgmOscillator.start();
}


function stopBGM() {
  if (!bgmOscillator) return;

  try {
    bgmOscillator.stop();
  } catch {}

  bgmOscillator = null;
}


/* =========================================================
   36. ゲームメニュー
========================================================= */

function openGameMenu() {
  state.gamePaused = true;
  resetInputs();

  DOM.gameMenu.hidden = false;
}


function closeGameMenu() {
  DOM.gameMenu.hidden = true;

  state.gamePaused = false;
  resetInputs();
}


/* =========================================================
   37. 確認ダイアログ
========================================================= */

function showConfirm(message, onConfirm) {
  $("confirm-message").textContent = message;
  $("confirm-dialog").hidden = false;

  const ok = $("confirm-ok");
  const cancel = $("confirm-cancel");

  const close = () => {
    $("confirm-dialog").hidden = true;
    ok.removeEventListener("click", confirmHandler);
    cancel.removeEventListener("click", cancelHandler);
  };

  const confirmHandler = () => {
    close();
    onConfirm?.();
  };

  const cancelHandler = () => {
    close();
  };

  ok.addEventListener("click", confirmHandler);
  cancel.addEventListener("click", cancelHandler);
}


/* =========================================================
   38. ボタンイベント
========================================================= */

function initButtons() {
  $("new-game-button").addEventListener("click", () => {
    initAudio();
    state.selectedBirdId = "budgie-green-yellow";
    showScreen("bird-select-screen");
  });

  $("continue-button").addEventListener("click", () => {
    showScreen("continue-screen");
  });

  $("title-settings-button").addEventListener("click", () => {
    showScreen("settings-screen");
  });

  $("bird-select-back").addEventListener("click", () => {
    showScreen("title-screen");
  });

  $("bird-select-confirm").addEventListener("click", () => {
    const bird = BIRD_TYPES.find(
      (item) => item.id === state.selectedBirdId
    );

    if (!bird?.unlocked) return;

    state.birdType = state.selectedBirdId;

    DOM.birdNameInput.value = "";

    showScreen("name-screen");
  });

  $("name-screen-back").addEventListener("click", () => {
    showScreen("bird-select-screen");
  });

  $("start-game-button").addEventListener("click", () => {
    startNewGame();
  });

  DOM.birdNameInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      startNewGame();
    }
  });

  document.querySelectorAll(".bird-card[data-bird-id]").forEach((card) => {
    card.addEventListener("click", () => {
      const bird = BIRD_TYPES.find(
        (item) => item.id === card.dataset.birdId
      );

      if (!bird?.unlocked) return;

      state.selectedBirdId = bird.id;

      updateBirdSelectionUI();
    });
  });

  document.querySelectorAll(".save-load-button").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.slot) - 1;
      loadGame(index);
    });
  });

  $("continue-back").addEventListener("click", () => {
    showScreen("title-screen");
  });

  $("settings-back").addEventListener("click", () => {
    if (state.gameStarted && state.previousScreen === "game-screen") {
      showScreen("game-screen");
    } else {
      showScreen("title-screen");
    }
  });

  $("game-menu-button").addEventListener("click", openGameMenu);

  $("resume-button").addEventListener("click", closeGameMenu);

  $("manual-save-button").addEventListener("click", () => {
    saveGame(true);
  });

  $("return-title-button").addEventListener("click", () => {
    showConfirm(
      "タイトルに戻る？",
      () => {
        saveGame();
        DOM.gameMenu.hidden = true;
        showScreen("title-screen");
      }
    );
  });

  $("game-settings-button").addEventListener("click", () => {
    DOM.gameMenu.hidden = true;
    state.gamePaused = true;
    state.previousScreen = "game-screen";
    showScreen("settings-screen");
  });

  $("encyclopedia-button").addEventListener("click", () => {
    DOM.gameMenu.hidden = true;
    showScreen("encyclopedia-screen");
  });

  $("missions-button").addEventListener("click", () => {
    DOM.gameMenu.hidden = true;
    showScreen("missions-screen");
  });

  $("change-name-button").addEventListener("click", () => {
    DOM.gameMenu.hidden = true;

    showConfirm(
      "名前を変更する？",
      () => {
        const newName = prompt(
          "新しい名前を入力してね。",
          state.birdName
        );

        if (newName && newName.trim()) {
          state.birdName = newName.trim();
          updateHUD();
          saveGame();
        }
      }
    );
  });

  $("eat-button").addEventListener("click", eatFood);
  $("drink-button").addEventListener("click", drinkWater);
  $("sleep-button").addEventListener("click", sleepBird);
  $("wake-button").addEventListener("click", wakeBird);

  $("jump-button").addEventListener("pointerdown", (event) => {
    event.preventDefault();
    jump();
  });

  document.querySelectorAll(".mission-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".mission-tab").forEach((item) => {
        item.classList.remove("active");
      });

      tab.classList.add("active");

      state.activeMissionCategory = tab.dataset.category;

      updateMissionList();
    });
  });

  $("encyclopedia-back").addEventListener("click", () => {
    showScreen("game-screen");
  });

  $("missions-back").addEventListener("click", () => {
    showScreen("game-screen");
  });

  $("ending-record-button").addEventListener("click", () => {
    const records = loadRecords();

    const latest = records[records.length - 1];

    if (!latest) return;

    showNotification(
      `${latest.birdName}：生存${latest.lifeDays}日`
    );
  });

  $("new-bird-after-ending").addEventListener("click", () => {
    showScreen("title-screen");
  });
}


/* =========================================================
   39. メニュー・入力時の誤操作防止
========================================================= */

document.addEventListener("contextmenu", (event) => {
  if (event.target.closest("#app")) {
    event.preventDefault();
  }
});

document.addEventListener("selectstart", (event) => {
  if (
    event.target.tagName !== "INPUT" &&
    event.target.tagName !== "TEXTAREA"
  ) {
    event.preventDefault();
  }
});


/* =========================================================
   40. ゲーム内時間・自動セーブ
========================================================= */

let autoSaveTimer = 0;
let hudTimer = 0;

function updatePeriodicSystems(delta) {
  autoSaveTimer += delta;
  hudTimer += delta;

  if (autoSaveTimer >= 30) {
    autoSaveTimer = 0;
    saveGame();
  }

  if (hudTimer >= 0.25) {
    hudTimer = 0;
    updateHUD();
  }
}


/* =========================================================
   41. 鳥の位置を保存
========================================================= */

function syncBirdPosition() {
  if (!birdRoot) return;

  state.birdPosition = {
    x: birdRoot.position.x,
    y: birdRoot.position.y,
    z: birdRoot.position.z
  };

  state.birdRotation = birdRoot.rotation.y;
}


/* =========================================================
   42. プレビュー回転操作
========================================================= */

function initPreviewRotation() {
  const canvas = $("bird-preview-canvas");
  if (!canvas || !previewRenderer) return;

  let dragging = false;
  let lastX = 0;

  canvas.addEventListener("pointerdown", (event) => {
    dragging = true;
    lastX = event.clientX;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!dragging || !previewRenderer?.bird) return;

    const dx = event.clientX - lastX;

    previewRenderer.bird.rotation.y += dx * 0.01;

    lastX = event.clientX;
  });

  canvas.addEventListener("pointerup", () => {
    dragging = false;
  });

  canvas.addEventListener("pointercancel", () => {
    dragging = false;
  });

  let startDistance = null;

  canvas.addEventListener("touchmove", (event) => {
    if (event.touches.length !== 2) return;

    event.preventDefault();

    const dx =
      event.touches[0].clientX -
      event.touches[1].clientX;

    const dy =
      event.touches[0].clientY -
      event.touches[1].clientY;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (startDistance !== null) {
      const difference = distance - startDistance;

      previewRenderer.camera.position.z =
        THREE.MathUtils.clamp(
          previewRenderer.camera.position.z -
          difference * 0.015,
          2.5,
          7
        );
    }

    startDistance = distance;
  }, { passive: false });

  canvas.addEventListener("touchend", () => {
    startDistance = null;
  });
}


/* =========================================================
   43. プレビュー描画
========================================================= */

function renderPreviews() {
  if (previewRenderer) {
    const canvas = $("bird-preview-canvas");

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (width > 0 && height > 0) {
      previewRenderer.renderer.setSize(width, height, false);
      previewRenderer.camera.aspect = width / height;
      previewRenderer.camera.updateProjectionMatrix();

      previewRenderer.renderer.render(
        previewRenderer.scene,
        previewRenderer.camera
      );
    }
  }

  if (namePreviewRenderer) {
    const canvas = $("name-preview-canvas");

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (width > 0 && height > 0) {
      namePreviewRenderer.setSize(width, height, false);
      namePreviewCamera.aspect = width / height;
      namePreviewCamera.updateProjectionMatrix();

      namePreviewRenderer.render(
        namePreviewScene,
        namePreviewCamera
      );
    }
  }

  if (encyclopediaRenderer) {
    const canvas = $("encyclopedia-canvas");

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (width > 0 && height > 0) {
      encyclopediaRenderer.setSize(width, height, false);
      encyclopediaCamera.aspect = width / height;
      encyclopediaCamera.updateProjectionMatrix();

      encyclopediaRenderer.render(
        encyclopediaScene,
        encyclopediaCamera
      );
    }
  }
}


/* =========================================================
   44. エンディング用シーン
========================================================= */

function initEndingScene() {
  const canvas = $("ending-canvas");
  if (!canvas) return;

  endingScene = new THREE.Scene();
  endingScene.background = new THREE.Color(0xe9e8dc);

  endingCamera = new THREE.PerspectiveCamera(
    40,
    1,
    0.1,
    20
  );

  endingCamera.position.set(0, 2, 5);
  endingCamera.lookAt(0, 0.8, 0);

  endingRenderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true
  });

  endingRenderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 1.5)
  );

  endingScene.add(
    new THREE.HemisphereLight(0xffffff, 0xaaa999, 2)
  );

  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(2, 5, 4);
  endingScene.add(light);

  endingBird = createBirdModel(state.birdType);
  endingScene.add(endingBird);

  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(5, 0.1, 5),
    material(0xd8dfd1)
  );
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  endingScene.add(ground);
}


/* =========================================================
   45. ゲームループ
========================================================= */

function gameLoop(timestamp) {
  requestAnimationFrame(gameLoop);

  if (!state.lastFrameTime) {
    state.lastFrameTime = timestamp;
  }

  const delta = Math.min(
    (timestamp - state.lastFrameTime) / 1000,
    0.05
  );

  state.lastFrameTime = timestamp;

  // ジャンプ中以外は、プレイの一時停止中も含めて0.5秒ごとに1回復。
  if (state.currentScreen === "game-screen" && state.grounded && !state.isDead) {
    state.stamina = Math.min(100, state.stamina + delta * 2);
  }

  if (state.currentScreen === "game-screen") {
    if (!state.gamePaused && !state.isDead) {
      moveBird(delta);
      updateJump(delta);

      if (
        !state.isSleeping &&
        !state.isEating &&
        !state.isDrinking
      ) {
        animateBird(
          state.grounded ? "idle" : "jump",
          delta
        );
      } else if (state.isSleeping) {
        animateBird("sleep", delta);
      }

      updateGameTime(delta);
      updateOwner(delta);
      updateDayNightLighting();
      updateInteraction();
      updatePeriodicSystems(delta);
    } else if (state.isEating || state.isDrinking) {
      animateBird(state.isEating ? "eat" : "drink", delta);
    }

    updateCamera();

    if (renderer && scene && camera) {
      renderer.render(scene, camera);
    }
  }

  renderPreviews();

  if (
    endingRenderer &&
    state.currentScreen === "ending-screen"
  ) {
    const canvas = $("ending-canvas");

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (width > 0 && height > 0) {
      endingRenderer.setSize(width, height, false);

      endingCamera.aspect = width / height;
      endingCamera.updateProjectionMatrix();

      endingRenderer.render(
        endingScene,
        endingCamera
      );
    }
  }
}


/* =========================================================
   46. 初期化
========================================================= */

function initGame() {
  loadCommonData();
  loadSettings();

  initThree();
  initPreviews();
  initEndingScene();

  initButtons();
  initJoystick();
  initCameraTouch();
  initSettings();
  initPreviewRotation();

  showScreen("title-screen");

  updateHUD();

  startBGM();

  requestAnimationFrame(gameLoop);

  console.log("インコのくらし：初期化完了");
}


/* =========================================================
   47. 起動
========================================================= */

try {
  initGame();
} catch (error) {
  console.error("ゲームの初期化に失敗しました。", error);

  const notification = $("notification");

  if (notification) {
    notification.textContent =
      "ゲームの起動に失敗しました。ブラウザのコンソールを確認してください。";

    notification.hidden = false;
  }
}
