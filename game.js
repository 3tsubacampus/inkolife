import * as THREE from "three";

/* =========================================================
   いんこらいふ - game.js
   3D生活シミュレーション
   操作：WASD移動 / Jジャンプ / Kアクション
========================================================= */

"use strict";

/* =========================================================
   1. 基本設定・共通データ
========================================================= */

// 公開版では false に変更する。デバッグ設定・無料購入の両方を無効化。
const DEVELOPMENT_BUILD = true;
const BIRD_SCALE = 2 / 3;
const BIRD_RADIUS = 0.31;
const BIRD_HEIGHT = 1.13;
const ROOM_SCALE = 6;
const COLLISION_EPS = 0.025;
const OUTFIT_STORAGE_KEY = "inkoLife_outfitCommon_v1";

const CONFIG = {
  gameTitle: "いんこらいふ",

  // 現実1秒 = ゲーム内2分
  GAME_TIME_MULTIPLIER: 120,

  // ゲーム内1時間あたりの減少量
  HUNGER_DRAIN_PER_GAME_HOUR: 1,
  WATER_DRAIN_PER_GAME_HOUR: 2,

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
  WALK_SPEED: 4.2,
  RUN_SPEED: 8.4,
  DASH_TAP_MS: 320,
  DASH_DRAIN_INTERVAL: .2,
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
  },
  {id:"budgie-sky",name:"スカイブルー",unlocked:true,body:0x9cdbf3,head:0xf8fcff,wing:0x6daed5,tail:0x5a9fbb,cheek:0xa4c8ee},
  {id:"budgie-violet",name:"バイオレット",unlocked:true,body:0x9a86d9,head:0xf9f4ff,wing:0x7261ad,tail:0x594c9a,cheek:0xc3a0e5},
  {id:"budgie-olive",name:"オリーブ",unlocked:true,body:0x82934e,head:0xded36f,wing:0x626f39,tail:0x516645,cheek:0x95b5bc},
  {id:"budgie-mint",name:"ミント",unlocked:true,body:0x95d7bc,head:0xfff7d4,wing:0x60bba4,tail:0x479f95,cheek:0xb4d5e9},
  {id:"budgie-cobalt",name:"コバルト",unlocked:true,body:0x3b70b7,head:0xeef5f5,wing:0x315890,tail:0x254d78,cheek:0x879ee1},
  {id:"budgie-cream",name:"クリーム",unlocked:true,body:0xf2e3a9,head:0xfff7de,wing:0xd8c789,tail:0xc5ae79,cheek:0xf2c0b6},
  {id:"budgie-grey",name:"グレー",unlocked:true,body:0x9da6b2,head:0xf0f0ea,wing:0x686e78,tail:0x777e8a,cheek:0xb2b4cb},
  {id:"budgie-lime",name:"ライム",unlocked:true,body:0xb9d96a,head:0xffef89,wing:0x85b64c,tail:0x639b63,cheek:0x8ac4d6},
  {id:"budgie-pearl",name:"パール",unlocked:true,body:0xf5ecec,head:0xffffff,wing:0xc9c2d9,tail:0xa9b4cf,cheek:0xe2bfd7},
  {id:"budgie-aqua",name:"アクア",unlocked:true,body:0x49c3cc,head:0xffe7a9,wing:0x2998ac,tail:0x247d95,cheek:0x9fafe6}
];

// 旧色のデータは過去の記録・既存スロット再現専用に残す。
const NEW_BIRDS=[
 {id:"lovebird",name:"コザクラインコ",species:"lovebird",body:0x79aa49,head:0xf5a354,wing:0x56863b,tail:0x62934e,cheek:0xf4b16a,price:15},
 {id:"cockatiel",name:"オカメインコ",species:"cockatiel",body:0x92918c,head:0xe8d979,wing:0x777a78,tail:0x77736e,cheek:0xf28a32,price:20},
 {id:"ringneck",name:"ワカケホンセイインコ",species:"ringneck",body:0x84be61,head:0x8ec86e,wing:0x60994c,tail:0x488b63,cheek:0x88c068,price:25},
 {id:"cockatoo",name:"キバタン",species:"cockatoo",body:0xf8f3eb,head:0xfffcf4,wing:0xe6e3db,tail:0xe2ded4,cheek:0xfff5e1,price:30},
 {id:"conure",name:"コガネメキシコインコ",species:"conure",body:0xf2c94f,head:0xf29a48,wing:0x5eaa62,tail:0x49856d,cheek:0xf3964b,price:20},
 {id:"parrotlet",name:"マメルリハ",species:"parrotlet",body:0x86c6bb,head:0x92d2c4,wing:0x429bb1,tail:0x5089a8,cheek:0xa5d7c6,price:15},
 {id:"monk",name:"オキナインコ",species:"monk",body:0x86b45e,head:0xbabeb6,wing:0x5e9754,tail:0x559458,cheek:0xd5d7cf,price:25},
 {id:"macaw",name:"ルリコンゴウインコ",species:"macaw",body:0xf1c44c,head:0x4799ba,wing:0x317ba6,tail:0x316c99,cheek:0xf0ede3,price:30}
];
BIRD_TYPES.push(...NEW_BIRDS);
const INITIAL_BIRD_IDS=["budgie-green-yellow","budgie-blue","budgie-white"];
const SELECTABLE_BIRDS=BIRD_TYPES.filter(b=>INITIAL_BIRD_IDS.includes(b.id)||["budgie-yellow","budgie-sky","budgie-violet"].includes(b.id)||b.species);
let purchasedBirds=[];
for(const b of BIRD_TYPES){b.unlocked=INITIAL_BIRD_IDS.includes(b.id);b.price=b.price??10;}
const DEFAULT_SETTINGS = {
  bgm: 70,
  se: 80,
  cameraMode: "third",
  debugMode: false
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
  isBathing: false,
  bathRemaining: 0,
  isMoving: false,
  dashActive: false,
  mobileDashEnabled: false,
  dashCharge: 0,
  dashTaps: {},
  joystickDirection: null,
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
  curtainOpen: true,
  stoveOn: false,
  faucetOn: false,
  fridgeDoorOpen: false,
  fridgeUpperOpen:false, fridgeLowerOpen:false,
  hotSeconds:0, burning:false, burnSeconds:0, wetSeconds:0,
  entranceDoorOpen: false,
  roomLightOn:true, equippedOutfit:null, ownerOutfit:null, burnWaterCharge:0,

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
  cageDoorOpen: false,
  sinkFilledAt: null,
  sinkDrainAt: null,
  tvOn: false,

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
      return Array.from({length:CONFIG.MAX_SAVE_SLOTS},(_,i)=>data[i]||null);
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
    const data=JSON.parse(localStorage.getItem(CONFIG.COMMON_KEY)||"null");
    purchasedBirds=Array.isArray(data?.purchasedBirds)?[...new Set(data.purchasedBirds.filter(id=>SELECTABLE_BIRDS.some(b=>b.id===id)&&!INITIAL_BIRD_IDS.includes(id)))]:[];
  }catch(error){console.warn("共通データの読み込みに失敗しました。",error);}
  BIRD_TYPES.forEach(b=>b.unlocked=INITIAL_BIRD_IDS.includes(b.id)||purchasedBirds.includes(b.id));
  readOutfitCommon();migrateMissionHistory();
}
function saveCommonData(){
  localStorage.setItem(CONFIG.COMMON_KEY,JSON.stringify({unlocked:BIRD_TYPES.filter(b=>b.unlocked).map(b=>b.id),purchasedBirds}));
  saveOutfitCommon();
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

  state.settings.cameraMode = state.settings.cameraMode === "first" ? "first" : "third";
  state.settings.debugMode = DEVELOPMENT_BUILD && state.settings.debugMode === true;
  if (!DEVELOPMENT_BUILD) state.settings.debugMode = false;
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
    const records=JSON.parse(localStorage.getItem(CONFIG.RECORD_KEY));
    return Array.isArray(records)?records:[];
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
  if(!isGame&&(!state.gameStarted||state.isDead))stopBath();

  if (isGame) {
    state.gamePaused = state.isEating || state.isDrinking;
    hideActionButtons();
    checkChristmasFirstLogin();
    if (pendingChristmasPopup) showChristmasPopup();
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


let cancelJoystickInput=null;
function syncMobileDashButton(){
  const button=$("mobile-dash-button");if(!button)return;
  button.classList.toggle("active",state.mobileDashEnabled);
  button.setAttribute("aria-pressed",String(state.mobileDashEnabled));
  button.textContent=state.mobileDashEnabled?"ダッシュ ON":"ダッシュ";
}
function setMobileDash(enabled){
  state.mobileDashEnabled=!!enabled && state.stamina>=1 && !state.gamePaused && !state.isDead;
  if(!state.mobileDashEnabled){state.dashActive=false;state.dashCharge=0;}
  syncMobileDashButton();
}
function resetDash(){
  state.dashActive=false;state.mobileDashEnabled=false;state.dashCharge=0;state.dashTaps={};state.joystickDirection=null;
  syncMobileDashButton();
}
function registerDirectionTap(direction,now=performance.now()){
  const previous=state.dashTaps[direction];
  if(previous!==undefined&&now-previous>=0&&now-previous<=CONFIG.DASH_TAP_MS&&state.stamina>=1){
    state.dashActive=true;state.dashCharge=0;state.dashTaps={};
  }else{state.dashTaps[direction]=now;}
}
function resetInputs() {
  if(cancelJoystickInput)cancelJoystickInput();
  resetDash();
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
let ownerRoute = [];
let ownerRouteGoal = "";
let ownerMotion = null;
let tvScreen = null;
let tvChair = null;
let bedGroup = null;
let entranceDoorPivot = null;
let curtainPanels = [];
let stoveFlames = null;
let stoveKnob = null;
let faucetLever = null;
let petCooldown=0;
let ownerPose="standing";
const BED_LAYOUT = {x:-3.75,z:-2.0,length:3.85,width:1.66,surfaceY:.79,approachX:-2.35,approachZ:-1.9};
let genericActionButton = null;
const TV_POSITION = {x:3.85,z:-3.74};
const TABLE_LAYOUT={x:2.04,z:-1.22};
const TV_CHAIR = {x:3.68,z:TABLE_LAYOUT.z,seatY:.78,approachX:3.65,approachZ:.25};
const CHAIR_ANGLE=Math.atan2(TABLE_LAYOUT.x-TV_CHAIR.x,TABLE_LAYOUT.z-TV_CHAIR.z);
let ownerBlanket, ownerPhone, ownerPan, tableMeal, birdFire, endingTransition=null, whiteout;
let ceilingLamp, ceilingLight, switchRocker, windowBackdrop;
const LIGHT_SWITCH_POS=new THREE.Vector3(3.26,1.65,4.29);
let mealContents,panContents,backgroundSimulating=false;
const ENTRY={x:4.25,insideZ:3.68,outsideZ:5.75};
let ownerBodyColliders=[];
let sinkBasin = null;
let cageGroup = null;
let bathSource = null;
let pendingChristmasPopup = "";
let consumption = null;
let notificationTimer = null;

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
let cageDoorPivot = null;
let cageDoorObstacle = null;


const obstacles = [];

const roomSize = {
  width: 10,
  depth: 9,
  height: 5.4
};


function initThree() {
  const canvas = $("game-canvas");

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xc8e8e9);
  scene.fog = null; // 遠景をぼかさず、部屋の奥まで鮮明に表示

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
  mainSun.position.set(-25, 60, 35);
  mainSun.castShadow = true;
  mainSun.shadow.mapSize.set(1024, 1024);
  Object.assign(mainSun.shadow.camera, {left:-36,right:36,top:36,bottom:-36,near:.5,far:150});
  mainSun.shadow.camera.updateProjectionMatrix();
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


function addMeshCollider(mesh, topWalkable = true, tag = "") {
  mesh.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(mesh);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const obstacle = {
    x: center.x, z: center.z,
    halfWidth: size.x / 2, halfDepth: size.z / 2,
    bottom: box.min.y, top: box.max.y,
    topWalkable, tag
  };
  obstacles.push(obstacle);
  return obstacle;
}

function addLocalCollider(group, width, height, depth, x, y, z, topWalkable = true, tag = "") {
  group.updateWorldMatrix(true, false);
  const lo = new THREE.Vector3(Infinity, Infinity, Infinity);
  const hi = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  for (const dx of [-width / 2, width / 2]) {
    for (const dy of [-height / 2, height / 2]) {
      for (const dz of [-depth / 2, depth / 2]) {
        const point = group.localToWorld(new THREE.Vector3(x + dx, y + dy, z + dz));
        lo.min(point); hi.max(point);
      }
    }
  }
  const obstacle = {
    x: (lo.x + hi.x) / 2, z: (lo.z + hi.z) / 2,
    halfWidth: (hi.x - lo.x) / 2, halfDepth: (hi.z - lo.z) / 2,
    bottom: lo.y, top: hi.y, topWalkable, tag
  };
  obstacles.push(obstacle);
  return obstacle;
}

function makeObstacle(parent, width, height, depth, color, x, y, z, topWalkable = true, tag = "") {
  const mesh = makeBox(parent, width, height, depth, color, x, y, z);
  addMeshCollider(mesh, topWalkable, tag);
  return mesh;
}

/* =========================================================
   7. 部屋の生成
========================================================= */

function createRoom() {
 // 部屋全体をまとめるグループ
  roomGroup = new THREE.Group();
  roomGroup.scale.setScalar(ROOM_SCALE);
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
  // 窓の開口を残した壁。
  for(const side of [-1,1])makeBox(roomGroup,3.55,roomSize.height,.2,0xf7ead6,side*3.225,roomSize.height/2-.1,-4.5);
  makeBox(roomGroup,2.9,1.66,.2,0xf7ead6,0,.83,-4.5);
  makeBox(roomGroup,2.9,roomSize.height-3.64-.1,.2,0xf7ead6,0,(roomSize.height+3.64-.1)/2,-4.5);

  makeBox(
    roomGroup, 0.2, roomSize.height, 9,
    0xf3e5d0,
    -5, roomSize.height / 2 - 0.1, 0
  );

  makeBox(
    roomGroup, 0.2, roomSize.height, 9,
    0xf3e5d0,
    5, roomSize.height / 2 - 0.1, 0
  );

  // 玄関壁は開口を残して左右・上部に分割。
  makeBox(roomGroup,8.55,roomSize.height,.2,0xf7ead6,-.725,roomSize.height/2-.1,4.5);
  makeBox(roomGroup,.05,roomSize.height,.2,0xf7ead6,4.975,roomSize.height/2-.1,4.5);
  makeBox(roomGroup,1.4,roomSize.height-3.57-.1,.2,0xf7ead6,4.25,(roomSize.height+3.57-.1)/2,4.5);
  // 扉の向こうは小さな室内玄関スペース（探索範囲は従来どおり室内）。
  makeBox(roomGroup,1.4,.16,1.05,0xbaa990,4.25,-.08,4.97);
  makeBox(roomGroup,4,.12,3,0xa7b9a2,4.25,-.075,6.15);
  // 窓の外は時間帯に応じた無地の空色だけ。
  windowBackdrop=new THREE.Mesh(new THREE.PlaneGeometry(14,9),new THREE.MeshBasicMaterial({color:0x9fd5e5,side:THREE.DoubleSide}));
  windowBackdrop.position.set(0,3,-5.2);roomGroup.add(windowBackdrop);

  // 天井。ジャンプ上限はこの下面に合わせる。
  makeBox(
    roomGroup, 10, 0.14, 9,
    0xf4eadc,
    0, 4.47 * 1.2, 0,
    { castShadow: false }
  );

  // 奥の窓
  windowSky = makeObstacle(
    roomGroup, 2.8, 1.8, 0.08,
    0x9fd5e5,
    0, 2.65, -4.36,
    false, "window-pane"
  );
  windowSky.material.transparent=true;windowSky.material.opacity=.20;

  makeObstacle(
    roomGroup, 2.95, 0.12, 0.12,
    0xffffff,
    0, 3.58, -4.28
  );

  makeObstacle(
    roomGroup, 2.95, 0.12, 0.12,
    0xffffff,
    0, 1.72, -4.28
  );

  makeObstacle(
    roomGroup, 0.12, 1.95, 0.12,
    0xffffff,
    -1.45, 2.65, -4.28
  );

  makeObstacle(
    roomGroup, 0.12, 1.95, 0.12,
    0xffffff,
    1.45, 2.65, -4.28
  );

  windowSky.userData.bars=[
    makeBox(roomGroup,.08,1.8,.12,0xffffff,0,2.65,-4.25),
    makeBox(roomGroup,2.8,.08,.12,0xffffff,0,2.65,-4.25)
  ];

  createCurtains();
  // 長手方向をZ軸に変更。人が横になれる長さを確保。
  createBed(BED_LAYOUT.x,BED_LAYOUT.z);

  // 椅子の正面に机。そのさらに奥にテレビを置き、双方に向く配置。
  createChair(TV_CHAIR.x,TV_CHAIR.z,CHAIR_ANGLE);
  createTable(TABLE_LAYOUT.x,TABLE_LAYOUT.z);

  // 窓の下に横長・縦3段の木製タンス。
  createDresser(0, -3.86);

  // キッチン
  // キッチンと冷蔵庫の背面は左壁の内面 x=-4.9 に密着。
  createKitchen(-4.475, 2.8);
  createTelevision(TV_POSITION.x, TV_POSITION.z);

  // 鳥籠
  createCage(0, 2.6);

  createEntranceDoor();
  createRoomLighting();

  // カーペット
  makeObstacle(
    roomGroup, 3.0, 0.035, 2.3,
    0xeabdc0,
    0, 0.015, 0.2,
    true
  );
}


function createBed(x, z) {
  const group=new THREE.Group();
  group.position.set(x,0,z);roomGroup.add(group);bedGroup=group;
  const w=BED_LAYOUT.width,l=BED_LAYOUT.length;
  // 木製の脚付きフレーム、厚みのあるマットレス、シーツ、掛け布団、枕。
  for(const xx of [-w/2+.11,w/2-.11])for(const zz of [-l/2+.13,l/2-.13])
    makeObstacle(group,.13,.28,.13,0x755138,xx,.14,zz);
  makeObstacle(group,w,.23,l,0x9e7858,0,.33,0);
  makeObstacle(group,w-.08,.28,l-.14,0xf5eee4,0,.585,0);
  makeObstacle(group,w-.06,.065,l-.10,0xffffff,0,.7575,0);
  makeObstacle(group,w-.12,.07,l*.63,0xafc4cf,0,.825,-l*.135);
  makeObstacle(group,w-.09,.025,.12,0x8ba4b3,0,.875,l*.18);
  ownerBlanket=makeBox(group,w-.08,.61,l*.79,0x9eb7c6,0,1.145,-l*.075);ownerBlanket.visible=false;
  const pillow=makeObstacle(group,w*.73,.16,.57,0xfbf8f1,0,.87,l/2-.46);
  makeObstacle(group,w+.06,.78,.13,0x967253,0,.65,l/2-.04);
  makeObstacle(group,w+.04,.38,.12,0x967253,0,.38,-l/2+.03);
}

function createCurtains() {
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,3.24,12),material(0x9b8b78));
  rod.rotation.z=Math.PI/2;rod.position.set(0,3.75,-4.12);roomGroup.add(rod);
  rod.castShadow=true;
  curtainPanels=[];
  for(const side of [-1,1]){
    const panel=new THREE.Group();
    panel.userData.side=side;roomGroup.add(panel);
    for(let i=0;i<10;i++){
      const x=(i-4.5)*.145;
      makeBox(panel,.15,2.06,(i%2===0?.105:.07),i%2===0?0xd0bfa4:0xe3d6bf,x,2.68,(i%2)*.045);
      makeBox(panel,.145,.045,.115,0xb5a184,x,1.66,(i%2)*.045);
    }
    curtainPanels.push(panel);
  }
  setCurtain(true);
}

function setCurtain(open) {
  state.curtainOpen=!!open;
  removeColliders("curtain");
  for(const panel of curtainPanels){
    const side=panel.userData.side;
    panel.scale.x=open?.25:1;
    panel.position.set(side*(open?1.45:.725),0,-4.08);
    addLocalCollider(panel,1.45,2.10,.14,0,2.68,.025,false,"curtain");
  }
}

function createEntranceDoor() {
  makeObstacle(roomGroup,.075,3.57,.13,0x8d674c,3.52,1.785,4.31);
  makeObstacle(roomGroup,.075,3.57,.13,0x8d674c,4.98,1.785,4.31);
  makeObstacle(roomGroup,1.53,.075,.13,0x8d674c,4.25,3.53,4.31);
  entranceDoorPivot=new THREE.Group();
  entranceDoorPivot.position.set(4.92,0,4.31);entranceDoorPivot.scale.y=1.39;roomGroup.add(entranceDoorPivot);
  makeBox(entranceDoorPivot,1.35,2.50,.09,0xb88b69,-.675,1.25,0);
  for(const yy of [.58,1.74]){
    makeBox(entranceDoorPivot,1.06,.89,.035,0xa87a56,-.675,yy,-.057);
    makeBox(entranceDoorPivot,.93,.76,.026,0xc09a78,-.675,yy,-.08);
  }
  makeBox(entranceDoorPivot,.10,.22,.035,0x917950,-1.15,1.15,-.06);
  makeBox(entranceDoorPivot,.21,.05,.09,0xc4af87,-1.12,1.15,-.10);
  entranceDoorPivot.userData.handle=new THREE.Vector3(-1.12,1.15,-.1);
  setEntranceDoor(false);
}

function createRoomLighting(){
  const fixture=new THREE.Group();roomGroup.add(fixture);fixture.position.set(0,5.25,0);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.58,.63,.11,32),material(0xaea9a0));fixture.add(base);
  ceilingLamp=new THREE.Mesh(new THREE.CylinderGeometry(.60,.53,.15,32),new THREE.MeshStandardMaterial({color:0xfff5db,emissive:0xffeac3,emissiveIntensity:1.1,roughness:.75}));
  ceilingLamp.position.y=-.10;fixture.add(ceilingLamp);addMeshCollider(ceilingLamp,false,"ceiling-light");
  ceilingLight=new THREE.PointLight(0xffedcf,850,65,2);
  ceilingLight.position.set(0,30.1,0);scene.add(ceilingLight);
  // 玄関右手の壁面にある押しスイッチ。
  makeObstacle(roomGroup,.20,.24,.065,0xf0ede4,3.26,1.65,4.36,false,"light-switch");
  switchRocker=makeBox(roomGroup,.11,.145,.055,0xd3d1c9,3.26,1.65,4.30);
  setRoomLight(true);
}
function setRoomLight(on){
  state.roomLightOn=!!on;
  if(ceilingLight)ceilingLight.visible=state.roomLightOn;
  if(ceilingLamp){ceilingLamp.material.emissiveIntensity=on?1.2:0;ceilingLamp.material.color.setHex(on?0xfff5db:0xbabab4);}
  if(switchRocker)switchRocker.rotation.x=on?.16:-.16;
  updateDayNightLighting();
}
function removeColliders(tag) {
  for(let i=obstacles.length-1;i>=0;i--)if(obstacles[i].tag===tag)obstacles.splice(i,1);
}

function setEntranceDoor(open) {
  state.entranceDoorOpen=!!open;
  if(!entranceDoorPivot)return;
  entranceDoorPivot.rotation.y=open?-Math.PI/2:0;
  removeColliders("entrance-door");
  entranceDoorPivot.traverse(mesh=>{if(mesh.isMesh)addMeshCollider(mesh,true,"entrance-door");});
}

function toggleSafeFurniture(setter,previous,tag){
  setter(!previous);
  const p=birdRoot.position;
  if(obstacles.some(o=>o.tag===tag&&intersectsBody(p.x,p.z,p.y,o))){
    setter(previous);return false;
  }
  return true;
}

function createChair(x, z, rotation = 0) {
  const group = new THREE.Group();

  group.position.set(x, 0, z);
  group.rotation.y = rotation;
  roomGroup.add(group);
  tvChair = group;

  makeObstacle(
    group,
    1.2, .15, 1.1,
    0xd7b4a0,
    0, .67, 0
  );

  makeObstacle(
    group,
    1.2, 1.0, 0.135,
    0xc99e89,
    0, 1.25, -0.45
  );

  for (const dx of [-0.45, 0.45]) {
    for (const dz of [-0.4, 0.4]) {
      makeObstacle(
        group,
        0.10, .61, 0.10,
        0x96765f,
        dx, .305, dz
      );
    }
  }
  // 座った際に足を置ける前側の横桟。
  makeObstacle(group, .94, .065, .10, 0x96765f, 0, .32, .32);
  makeObstacle(group,1.1,.035,.95,0xe0c5b3,0,.7625,.015);
}


function createDresser(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  roomGroup.add(group);
  // 窓枠下端1.66より低く、天板にもインコが乗れる形状。
  makeObstacle(group, 2.78, 1.19, .84, 0x855a39, 0, .635, 0);
  makeObstacle(group, 2.94, .13, .92, 0xa8744b, 0, 1.295, 0);
  makeObstacle(group, 2.66, .09, .75, 0x65442e, 0, .045, 0);
  for (let i=0; i<3; i++) {
    const y=.29+i*.345;
    makeObstacle(group, 2.63, .305, .075, 0xa8754c, 0, y, .455);
    for (const xx of [-.76,.76]) {
      makeObstacle(group, .31, .065, .095, 0x6b4b35, xx, y, .525);
      makeObstacle(group, .055, .09, .06, 0xbda17d, xx-.125, y, .49);
      makeObstacle(group, .055, .09, .06, 0xbda17d, xx+.125, y, .49);
    }
  }
}


const MEAL_RECIPES=[
 ["hamburg","ハンバーグ"],["curry","カレーライス"],["salmon","焼き鮭定食"],["omelet","オムライス"],["pasta","ナポリタン"],
 ["friedrice","チャーハン"],["ramen","ラーメン"],["gyoza","焼き餃子"],["steak","ステーキ"],["salad","チキンサラダ"]
];
function clearMeal(group){
  if(!group)return;
  for(const c of [...group.children]){group.remove(c);c.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}
}
function makeRealFood(group,id,plate=true){
  if(!group)return;clearMeal(group);
  const mat=(color,roughness=.75)=>new THREE.MeshStandardMaterial({color,roughness,flatShading:false});
  function oval(x,y,z,rx,ry,rz,c,rough=.75){
    const o=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),mat(c,rough));o.scale.set(rx,ry,rz);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;group.add(o);return o;
  }
  function disc(x,y,z,rad,h,c){const m=new THREE.Mesh(new THREE.CylinderGeometry(rad,rad,h,28),mat(c));m.position.set(x,y,z);group.add(m);m.castShadow=true;return m;}
  function strand(points,c,width=.006){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,12,width,5,false),mat(c,.45));group.add(mesh);return mesh;}
  let seed=[...id].reduce((a,b)=>a+b.charCodeAt(0),0);
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const rice=(x,z,rx=.095,rz=.10,color=0xfff4d8)=>{
    oval(x,.048,z,rx,.047,rz,color);
    for(let i=0;i<45;i++){const a=rand()*Math.PI*2,r=Math.sqrt(rand())*.90;const o=oval(x+Math.cos(a)*rx*r,.054+.035*Math.sqrt(1-r*r),z+Math.sin(a)*rz*r,.014,.007,.008,i%4===0?0xe7d5b0:color);o.rotation.y=rand()*6.28;}
  };
  const veg=(x,z)=>{for(let i=0;i<7;i++){const a=rand()*6.28;oval(x+Math.cos(a)*.045,.039+rand()*.02,z+Math.sin(a)*.035,.023,.014,.024,i%2?0x639541:0x8cbb50);}for(let i=0;i<3;i++)oval(x-.03+i*.03,.047,z+.045,.02,.012,.018,0xe65f43);};
  const browned=(x,z,rx,rz,color)=>{oval(x,.052,z,rx,.043,rz,color,.5);for(let i=0;i<13;i++){const a=rand()*6.28,r=rand()*.77;oval(x+Math.cos(a)*rx*r,.066+.027*Math.sqrt(1-r*r),z+Math.sin(a)*rz*r,.009,.003,.005,0x70402b,.55);}};
  if(plate){disc(0,-.003,0,.215,.025,0xfffdf5);const rim=new THREE.Mesh(new THREE.TorusGeometry(.198,.012,8,36),mat(0xe6e3dc,.35));rim.rotation.x=Math.PI/2;rim.position.y=.011;group.add(rim);}
  if(id==="hamburg"||id==="steak"){browned(-.064,-.012,.109,.080,id==="steak"?0xa45e3c:0x98603b);if(id==="steak"){for(let i=0;i<5;i++)strand([[-.145+i*.037,.082,-.062],[-.12+i*.037,.095,0],[-.10+i*.037,.083,.045]],0x593523,.004);}else oval(-.059,.092,-.01,.077,.008,.058,0x69402a,.25);veg(.104,-.005);rice(.04,.127,.07,.045);}
  else if(id==="curry"){rice(-.09,0,.108,.135);oval(.085,.035,0,.115,.032,.15,0x9c5b28,.35);for(let i=0;i<9;i++){const x=.025+rand()*.12,z=(rand()-.5)*.20;const c=[0xd98c3f,0xe3bf70,0x8b5835][i%3];oval(x,.063,z,.022,.019,.026,c);}}
  else if(id==="salmon"){const fish=oval(-.06,.053,-.018,.12,.039,.062,0xe99874,.45);fish.rotation.y=.25;for(let i=0;i<5;i++)strand([[-.143+i*.034,.078,-.052],[-.12+i*.034,.091,-.012],[-.10+i*.034,.076,.020]],0xf3c1a0,.004);strand([[-.165,.046,.035],[-.06,.05,.048],[.044,.039,.029]],0x594c47,.008);rice(.07,.115,.08,.06);veg(.12,-.07);}
  else if(id==="omelet"){oval(0,.058,0,.15,.057,.102,0xf2c846,.42);for(let i=0;i<3;i++)strand([[-.103,.087,-.029+i*.022],[-.05,.111,.007+i*.022],[.02,.111,-.021+i*.022],[.095,.087,.012+i*.022]],0xc7432b,.006);veg(.135,.09);}
  else if(id==="pasta"||id==="ramen"){
    if(id==="ramen"){disc(0,.015,0,.177,.055,0xe7e8e2);disc(0,.047,0,.161,.012,0xb17b42);}
    for(let i=0;i<18;i++){const a=rand()*6.28,rx=.045+rand()*.095,rz=.04+rand()*.085;let pts=[];for(let j=0;j<10;j++){const t=a+j*.39;pts.push([Math.cos(t)*rx,.06+rand()*.014,Math.sin(t)*rz]);}strand(pts,id==="ramen"?0xf3d798:0xd78343,.006);}
    if(id==="ramen"){oval(-.10,.085,-.075,.047,.014,.038,0xf7efe2);oval(-.10,.100,-.075,.022,.012,.019,0xeeb342);for(let i=0;i<2;i++)oval(.09+i*.035,.074,.03,.042,.012,.035,0xb37d61);for(let i=0;i<8;i++)oval((rand()-.5)*.13,.085,(rand()-.5)*.12,.011,.004,.008,0x629941);}
    else for(let i=0;i<13;i++)oval((rand()-.5)*.26,.081,(rand()-.5)*.22,.02,.009,.012,i%2?0xb64a38:0x68934c);}
  else if(id==="friedrice"){rice(0,0,.146,.13,0xe8c899);for(let i=0;i<23;i++)oval((rand()-.5)*.20,.084+rand()*.008,(rand()-.5)*.16,.013,.006,.008,[0xefca55,0xb76c4d,0x6d9d49][i%3]);}
  else if(id==="gyoza"){for(let i=0;i<5;i++){const x=-.12+i*.06,z=.02+Math.sin(i)*.035;oval(x,.050,z,.039,.037,.068,0xeacfa7);oval(x,.029,z-.022,.032,.008,.052,0xb77d40);for(let j=0;j<5;j++)oval(x-.025+j*.012,.078,z-.017,.007,.006,.019,0xf1dcb9);}disc(.097,.012,.115,.049,.016,0x7a442d);}
  else{for(let i=0;i<20;i++){const a=rand()*6.28,r=rand()*.143;const o=oval(Math.cos(a)*r,.03+rand()*.025,Math.sin(a)*r,.039,.010,.025,i%2?0x83b654:0x4e8e46);o.rotation.y=a;}for(let i=0;i<5;i++){const o=oval(-.095+i*.044,.066,-.018+rand()*.07,.036,.017,.026,0xc99967);o.rotation.y=.5;}for(let i=0;i<6;i++)oval((rand()-.5)*.23,.061,(rand()-.5)*.19,.022,.012,.021,0xe66b4b);}
}
function prepareOwnerMeal(random=false){
  if(random||!MEAL_RECIPES.some(([id])=>id===state.owner.mealId))state.owner.mealId=MEAL_RECIPES[Math.floor(Math.random()*MEAL_RECIPES.length)][0];
  makeRealFood(mealContents,state.owner.mealId,true);makeRealFood(panContents,state.owner.mealId,false);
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

  tableMeal=new THREE.Group(); group.add(tableMeal);tableMeal.position.set(.68,1.25,0);
  mealContents=new THREE.Group();tableMeal.add(mealContents);tableMeal.visible=false;
  makeObstacle(group,1.64,.13,.105,0xa47b56,0,1.005,.46);
  makeObstacle(group,1.64,.13,.105,0xa47b56,0,1.005,-.46);
  for (const dx of [-0.72, 0.72]) {
    for (const dz of [-0.42, 0.42]) {
      makeObstacle(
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
  group.rotation.y = Math.PI / 2; // 背面(-Z)を左壁へ、正面(+Z)を室内へ
  roomGroup.add(group);
  kitchenGroup = group;

  // 底のある凹型シンク。上面を一枚の箱で塞がず、左右・前後の天板を独立させる。
  makeObstacle(group, 2.1, 1.10, 0.85, 0xe8e1d5, 0, 0.55, 0);
  for(const xx of [-.55,.53]){
    makeObstacle(group,.91,.82,.035,0xd7c4ab,xx,.61,.442);
    makeObstacle(group,.18,.055,.065,0x8d8173,xx,.92,.49);
  }
  makeObstacle(group,2.05,.10,.06,0xc2b09a,0,.12,.45);
  const sinkX = -0.45;
  const sinkWidth = 0.70;
  const sinkDepth = 0.43;
  const left = sinkX - sinkWidth / 2;
  const right = sinkX + sinkWidth / 2;
  const slab = (w, d, cx, cz) => makeObstacle(group, w, 0.30, d, 0xffffff, cx, 1.25, cz);
  slab(left + 1.075, 0.85, (-1.075 + left) / 2, 0);
  slab(1.075 - right, 0.85, (right + 1.075) / 2, 0);
  const rimDepth = (0.85 - sinkDepth) / 2;
  slab(sinkWidth, rimDepth, sinkX, -(sinkDepth + rimDepth) / 2);
  slab(sinkWidth, rimDepth, sinkX, (sinkDepth + rimDepth) / 2);
  // シンク底と四辺の金属面（沈み込みと飛び出しを物理で処理）。
  sinkBasin = makeObstacle(group, sinkWidth, 0.045, sinkDepth, 0x789da5, sinkX, 1.1225, 0, true, "sink-floor");
  makeObstacle(group, sinkWidth + 0.04, 0.04, 0.035, 0x9bbdc0, sinkX, 1.42, -sinkDepth / 2);
  makeObstacle(group, sinkWidth + 0.04, 0.04, 0.035, 0x9bbdc0, sinkX, 1.42, sinkDepth / 2);
  makeObstacle(group, 0.035, 0.04, sinkDepth, 0x9bbdc0, left, 1.42, 0);
  makeObstacle(group, 0.035, 0.04, sinkDepth, 0x9bbdc0, right, 1.42, 0);
  const water = makeBox(group, sinkWidth - 0.065, 0.025, sinkDepth - 0.065, 0x65c9e8, sinkX, 1.28, 0, {castShadow:false});
  water.material.transparent = true;
  water.material.opacity = 0.77;
  water.visible = false;
  group.userData.sinkWater = water;
  group.userData.sinkCenter = new THREE.Vector3(sinkX, 1.145, 0);
  group.userData.ownerSink = new THREE.Vector3(sinkX, 0, 0.93);

  // 天板に自立する混合水栓。台座から立ち上がり、吐水口がシンク中央を向く。
  const faucet = new THREE.Group();
  faucet.position.set(sinkX, 1.40, -0.315);
  group.add(faucet);
  makeObstacle(faucet, .16, .055, .15, 0xa3b3b8, 0, .0275, 0);
  makeObstacle(faucet, .075, .32, .075, 0xc3cdd1, 0, .18, 0);
  makeObstacle(faucet, .075, .075, .32, 0xc3cdd1, 0, .34, .145);
  makeObstacle(faucet, .08, .12, .08, 0x8b9aa0, 0, .29, .29);
  // レバーは水栓上部の横に取り付ける。
  faucetLever = new THREE.Group();
  faucetLever.position.set(.035,.27,-.025);faucet.add(faucetLever);
  makeBox(faucetLever,.16,.04,.055,0xd0d7da,.08,0,0);
  group.userData.faucet = faucet;
  // 吐水口の真下と水面を結ぶ。壁から水が出ない。
  const stream = makeBox(group, .055, .35, .055, 0x8fdff5, sinkX, 1.455, -.025, {castShadow:false});
  stream.material.transparent = true;
  stream.material.opacity = .65;
  stream.visible = false;
  group.userData.stream = stream;

  // 一口コンロ。バーナーと五徳を中央、点火つまみは室内側の垂直な側面へ。
  const bx=.57;
  makeObstacle(group,.88,.145,.69,0x292b2d,bx,1.4725,0);
  const burner=new THREE.Mesh(new THREE.CylinderGeometry(.21,.23,.045,20),material(0x5e6364));
  burner.position.set(bx,1.567,-.045);group.add(burner);
  burner.castShadow=burner.receiveShadow=true;addMeshCollider(burner,true,"stove-burner");
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.035,20),material(0x222526));
  cap.position.set(bx,1.605,-.045);group.add(cap);addMeshCollider(cap,true,"stove-cap");
  for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
    const grate=makeBox(group,.095,.055,.18,0x151819,bx+Math.sin(angle)*.21,1.63,-.045+Math.cos(angle)*.21);
    grate.rotation.y=angle;addMeshCollider(grate,true,"stove-grate");
  }
  stoveKnob=new THREE.Group();
  stoveKnob.position.set(bx,1.47,.365);group.add(stoveKnob);
  const knob=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.056,16),material(0xb9b8b3));
  knob.rotation.x=Math.PI/2;stoveKnob.add(knob);
  makeBox(stoveKnob,.018,.06,.015,0x202426,0,.01,.035);
  addLocalCollider(stoveKnob,.115,.115,.08,0,0,0,true,"stove-knob");
  stoveFlames=new THREE.Group();stoveFlames.position.set(bx,1.61,-.045);group.add(stoveFlames);
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    const flame=new THREE.Mesh(new THREE.ConeGeometry(.038,.16,7),new THREE.MeshBasicMaterial({color:0x4fafff,transparent:true,opacity:.85}));
    flame.position.set(Math.sin(angle)*.16,.065,Math.cos(angle)*.16);
    flame.rotation.z=Math.sin(angle)*.20;flame.rotation.x=-Math.cos(angle)*.20;
    stoveFlames.add(flame);
  }
  stoveFlames.visible=false;
  ownerPan=new THREE.Group();ownerPan.position.set(bx,1.72,-.045);group.add(ownerPan);
  const panBase=new THREE.Mesh(new THREE.CylinderGeometry(.23,.20,.07,20),material(0x33373a));ownerPan.add(panBase);
  const panRim=new THREE.Mesh(new THREE.TorusGeometry(.22,.025,8,20),material(0x484d50));panRim.rotation.x=Math.PI/2;panRim.position.y=.045;ownerPan.add(panRim);
  makeBox(ownerPan,.09,.045,.35,0x292b2e,0,.035,.37);
  panContents=new THREE.Group();ownerPan.add(panContents);panContents.position.y=.055;panContents.scale.setScalar(.85);ownerPan.visible=false;
  group.userData.ownerStove=new THREE.Vector3(bx,0,.96);
  group.userData.stoveControl=new THREE.Vector3(bx,1.56,.33);

  // 冷蔵庫の本体と扉。背面はキッチンと同じ壁面。
  const fridge = new THREE.Group();
  fridge.position.set(1.53, 1, -0.025);
  group.add(fridge);
  makeObstacle(fridge,.8,2.0,.075,0xe7e6dd,0,0,-.3625);
  for(const xx of [-.366,.366])makeObstacle(fridge,.068,2.0,.80,0xf4f1e8,xx,0,0);
  for(const yy of [-.965,-.04,.965])makeObstacle(fridge,.8,.07,.80,0xf4f1e8,0,yy,0);
  for(const yy of [.26,.62,-.53])makeObstacle(fridge,.64,.038,.64,0xd6e8e9,0,yy,.02);
  makeObstacle(fridge,.52,.19,.57,0xbfd5d8,0,-.81,.015);
  makeObstacle(fridge,.13,.24,.13,0xcddebb,-.18,.43,.025);
  makeObstacle(fridge,.17,.15,.18,0xdfb47d,.16,.39,.05);
  const upperPivot = new THREE.Group();
  upperPivot.position.set(-0.41, 0.48, 0.4);
  fridge.add(upperPivot);
  const lowerPivot = new THREE.Group();
  lowerPivot.position.set(-0.41, -0.49, 0.4);
  fridge.add(lowerPivot);
  makeBox(upperPivot, 0.82, 1.05, 0.08, 0xf8f7f1, 0.41, 0, 0.04);
  makeBox(lowerPivot, 0.82, 0.88, 0.08, 0xf0eee7, 0.41, 0, 0.04);
  makeBox(upperPivot, 0.05, 0.42, 0.06, 0xb8b8ae, 0.72, 0, 0.10);
  makeBox(lowerPivot, 0.05, 0.38, 0.06, 0xb8b8ae, 0.72, 0, 0.10);
  fridge.userData.upperDoor = upperPivot;
  fridge.userData.lowerDoor = lowerPivot;
  group.userData.fridge = fridge;
  group.userData.ownerFridge = new THREE.Vector3(1.53, 0, 1.0);
  group.userData.fridgeControl = new THREE.Vector3(1.53,1.04,.47);
  fridgeGroup = fridge;
  updateFridgeColliders();
}

function updateFridgeColliders() {
  for (let i = obstacles.length - 1; i >= 0; i--) {
    if (obstacles[i].tag === "fridge-door") obstacles.splice(i, 1);
  }
  if (!fridgeGroup) return;
  for (const pivot of [fridgeGroup.userData.upperDoor, fridgeGroup.userData.lowerDoor]) {
    pivot.traverse(mesh => { if (mesh.isMesh) addMeshCollider(mesh, true, "fridge-door"); });
  }
}

function createTelevision(x, z) {
  // 木製のローテレビボードと薄型テレビ。右奥の角に配置。
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  roomGroup.add(group);
  makeObstacle(group, 2.0, 0.52, 1.12, 0xb68d66, 0, 0.26, 0);
  makeObstacle(group, 2.10, 0.10, 1.16, 0xd1aa80, 0, 0.57, 0);
  makeObstacle(group, 0.85, 0.38, 0.055, 0x9d7652, -0.49, 0.30, 0.58);
  makeObstacle(group, 0.85, 0.38, 0.055, 0x9d7652, 0.49, 0.30, 0.58);
  makeObstacle(group, 0.18, 0.04, 0.055, 0xe6cfab, -0.49, 0.33, 0.63);
  makeObstacle(group, 0.18, 0.04, 0.055, 0xe6cfab, 0.49, 0.33, 0.63);
  makeObstacle(group, 0.82, 0.08, 0.33, 0x36373b, 0, 0.66, 0);
  makeObstacle(group, 0.12, 0.28, 0.12, 0x36373b, 0, 0.82, 0);
  makeObstacle(group, 1.65, 0.92, 0.13, 0x282b30, 0, 1.26, 0);
  tvScreen = makeBox(group, 1.53, 0.81, 0.02, 0x131923, 0, 1.26, 0.077);
  addMeshCollider(tvScreen, true, "tv-screen");
  tvScreen.material.emissive = new THREE.Color(0x000000);
}

function setTv(on) {
  state.tvOn = !!on;
  if (tvScreen) {
    tvScreen.material.color.setHex(on ? 0x467d9a : 0x131923);
    tvScreen.material.emissive.setHex(on ? 0x28566a : 0x000000);
    tvScreen.material.emissiveIntensity = on ? 0.8 : 0;
  }
}


/* =========================================================
   8. 鳥籠・餌入れ・水入れ
========================================================= */

const cage = {
  x: 0, z: 15.6, width: 8.4, depth: 5.7,
  floorY: 4.26, roofY: 11.4, scale: 3,
  foodPosition: { x: -2.25, z: 16.5, y: 4.26 },
  waterPosition: { x: 2.25, z: 16.5, y: 4.26 },
  sleepPosition: { x: 0, z: 13.8, y: 4.26 },
  perchPosition: { x: 0, y: 8.13, z: 15.6 },
  doorPosition: { x: 0, y: 7.65, z: 12.78 }
};

function createCage(x, z) {
  makeObstacle(roomGroup, 1.8, 0.7, 1.4, 0x9a795b, x, 0.35, z, true, "cage-stand");
  const group = new THREE.Group();
  group.position.set(x, 0.7, z);
  group.scale.setScalar(0.5);
  roomGroup.add(group);
  cageGroup = group;

  // 底板の上面と屋根。ケージ内部を単一の箱で塞がない。
  const bottom = makeObstacle(group, 2.8, 0.04, 1.9, 0xc5d4c7, 0, 0, 0, true, "cage-floor");
  makeObstacle(group, 2.8, 0.10, 1.9, 0xd8e5dc, 0, 2.35, 0, true, "cage-roof");
  const bar = 0xb5c4c0;
  const width = 2.76;
  const h = 2.3;
  const frontZ = -0.92;
  const doorW = width / 3;
  const doorH = h / 3;
  const doorBottom = h / 3;
  const doorTop = h * 2 / 3;
  const wall = (w, hh, d, xx, yy, zz) => addLocalCollider(group, w, hh, d, xx, yy, zz, false, "cage-wall");

  // 後面と側面は、柵の柵間をすり抜けない薄い壁として扱う。高さと幅は実物のみ。
  for (let i = 0; i <= 14; i++) {
    const xx = -1.38 + i * 2.76 / 14;
    makeBox(group, .04, h, .04, bar, xx, h / 2, -frontZ);
  }
  for (let i = 0; i <= 10; i++) {
    const zz = -frontZ + i * (2 * frontZ / 10);
    for (const xx of [-1.38, 1.38]) makeBox(group, .04, h, .04, bar, xx, h / 2, zz);
  }
  wall(2.80, h, .04, 0, h / 2, -frontZ);
  wall(.04, h, 1.88, -1.38, h / 2, 0);
  wall(.04, h, 1.88, 1.38, h / 2, 0);

  // 正面は3列×3段。中央の1マスだけ開閉式の扉。
  for (let col = 0; col < 3; col++) {
    for (let row = 0; row < 3; row++) {
      if (col === 1 && row === 1) continue;
      const cx = (col - 1) * doorW;
      const cy = (row + .5) * doorH;
      for (let j = 0; j <= 4; j++) {
        makeBox(group, .035, doorH, .035, bar, cx - doorW / 2 + j * doorW / 4, cy, frontZ);
      }
      wall(doorW, doorH, .045, cx, cy, frontZ);
    }
  }
  for (const y of [0.035, doorBottom, doorTop, h - .035]) makeBox(group, width, .045, .05, bar, 0, y, frontZ);
  for (const xx of [-1.38, -doorW / 2, doorW / 2, 1.38]) makeBox(group, .045, h, .05, bar, xx, h / 2, frontZ);

  cageDoorPivot = new THREE.Group();
  cageDoorPivot.position.set(doorW / 2, doorBottom, frontZ - .02);
  group.add(cageDoorPivot);
  for (let i = 0; i <= 5; i++) {
    makeBox(cageDoorPivot, .035, doorH - .055, .035, bar, -(doorW - .055) * i / 5 - .0275, doorH / 2, 0);
  }
  for (const yy of [.025, doorH - .025]) makeBox(cageDoorPivot, doorW - .045, .045, .045, bar, -doorW / 2, yy, 0);
  makeBox(cageDoorPivot, .12, .10, .10, 0xb58d62, -doorW + .09, doorH / 2, -.045);
  cageDoorPivot.userData.doorWidth = doorW - .015;
  cageDoorPivot.userData.doorHeight = doorH - .015;
  cageDoorPivot.userData.isOpen = false;
  updateCageDoorCollision();

  makeObstacle(group, 1.8, .12, .12, 0xb58d62, 0, 1.25, 0, true, "cage-perch");
  // 餌入れ・水入れ・寝床：底板の上面 y=.02 に接地。
  function bowl(xx, base, fill, tag) {
    makeObstacle(group, .48, .10, .38, base, xx, .07, .3, true, tag);
    makeObstacle(group, .42, .04, .32, fill, xx, .14, .3, true, tag);
  }
  bowl(-.75, 0xe9c56d, 0xf4e3a5, "cage-food");
  bowl(.75, 0x84c9dc, 0x9fe0e9, "cage-water");
  makeObstacle(group, .80, .14, .65, 0xf0d6a9, 0, .09, -.6, true, "cage-bed");
  cage.floorY = new THREE.Box3().setFromObject(bottom).max.y;
  cage.roofY = roomGroup.localToWorld(new THREE.Vector3(x, .7 + 2.4 * .5, z)).y;
  cage.x = roomGroup.localToWorld(new THREE.Vector3(x, 0, z)).x;
  cage.z = roomGroup.localToWorld(new THREE.Vector3(x, 0, z)).z;
  const worldDoor = group.localToWorld(new THREE.Vector3(0, (doorBottom + doorTop) / 2, frontZ - .02));
  cage.doorPosition = {x:worldDoor.x, y:worldDoor.y, z:worldDoor.z};
}

/* =========================================================
   9. ブロック状インコの生成
========================================================= */

function createBirdModel(typeId) {
  const type = BIRD_TYPES.find(
    (bird) => bird.id === typeId
  ) || BIRD_TYPES[0];

  if(type.species)return createSpeciesBird(type);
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

    // 一枚につながった翼。肩の回転軸を胴体の内側に置き、
    // 羽ばたいても肩と翼の境界がぱっくり離れないようにする。
    const wingPivot = new THREE.Group();
    wingPivot.position.set(side * .30, .79, 0);
    bodyGroup.add(wingPivot);

    const outline = new THREE.Shape();
    outline.moveTo(-.075,.025);
    outline.lineTo(.09,.055);
    outline.quadraticCurveTo(.20,.02,.19,-.14);
    outline.lineTo(.145,-.49);
    outline.quadraticCurveTo(.09,-.61,-.02,-.59);
    outline.lineTo(-.075,-.49);
    outline.closePath();
    const wingGeometry = new THREE.ExtrudeGeometry(outline,{
      depth:.43, bevelEnabled:true, bevelThickness:.025, bevelSize:.025,
      bevelSegments:2, steps:1, curveSegments:5
    });
    wingGeometry.translate(0,0,-.215);
    const wingMesh = new THREE.Mesh(wingGeometry,material(type.wing));
    if(side<0)wingMesh.scale.x=-1;
    wingMesh.castShadow=wingMesh.receiveShadow=true;
    wingPivot.add(wingMesh);

    // 翼表面の細い模様も同じ回転軸で動かす（肩だけ別パーツにしない）。
    for(let i=0;i<3;i++){
      const stripe=makeBox(wingPivot,.012,.050,.34-i*.035,type.head,
        side*(.212-i*.016),-.12-i*.14,0);
      stripe.rotation.z=side*-.12;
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

  root.scale.setScalar(BIRD_SCALE);
  // モデルの足裏をローカル y=0 へ合わせる。
  bodyGroup.position.y = -0.06;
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


// 種ごとに頭部・くちばし・体型・尾羽・冠羽を別形状で造形する。
function createSpeciesBird(type){
  const root=new THREE.Group(),bodyGroup=new THREE.Group();root.add(bodyGroup);
  const kind=type.species;
  const compact=["lovebird","parrotlet"].includes(kind),large=["cockatoo","macaw"].includes(kind),crest=["cockatiel","cockatoo"].includes(kind),slim=["ringneck","cockatiel","conure"].includes(kind);
  const bw=compact?.79:large?.81:slim?.60:.70;
  const bh=compact?.78:large?.91:.87;
  const bd=compact?.70:large?.72:.62;
  const body=makeBox(bodyGroup,bw,bh,bd,type.body,0,.67,0);
  const headPivot=new THREE.Group();headPivot.position.set(0,1.02,0);bodyGroup.add(headPivot);
  const hw=compact?.78:large?.74:slim?.65:.70;
  const hh=crest?.55:compact?.61:.64;
  const hd=compact?.69:large?.67:.62;
  const headY=.30,headZ=-.045,headTop=headY+hh/2;
  const head=makeBox(headPivot,hw,hh,hd,type.head,0,headY,headZ);
  const front=headZ-hd/2;
  const eyes=[];
  for(const side of [-1,1]){
    const eyeX=side*hw*.29;
    if(["lovebird","macaw","conure","ringneck"].includes(kind)){
      const ringColor=kind==="ringneck"?0xe1dfb7:0xf6ede0;
      makeBox(headPivot,.19,.19,.035,ringColor,eyeX,.36,front-.025);
    }
    if(kind==="macaw")makeBox(headPivot,.18,.24,.035,0xf3ead6,side*hw*.31,.24,front-.018);
    if(kind==="cockatiel")makeBox(headPivot,.15,.13,.045,type.cheek,side*hw*.34,.16,front-.025);
    if(kind==="lovebird")makeBox(headPivot,.13,.15,.035,0xf39351,side*hw*.34,.17,front-.02);
    const e=makeBox(headPivot,.12,.13,.055,0x201d1b,eyeX,.36,front-.052);eyes.push(e);
  }
  if(kind==="monk")makeBox(bodyGroup,bw*.66,.55,.075,0xc9cdc3,0,.75,-bd/2-.018);
  if(kind==="conure")makeBox(bodyGroup,bw*.60,.39,.055,0xf0a44e,0,.86,-bd/2-.018);
  const beakColor=kind==="macaw"||kind==="cockatoo"||kind==="conure"?0x343530:kind==="ringneck"?0xc53d37:kind==="lovebird"?0xe77c52:0xd8b37e;
  const beakW=large?.29:compact?.23:.19,beakH=large?.25:.17;
  makeBox(headPivot,beakW,beakH,.19,beakColor,0,.19,front-.115);
  const hook=makeBox(headPivot,beakW*.63,.15,.13,beakColor,0,.095,front-.20);hook.rotation.x=-.16;
  makeBox(headPivot,beakW*.72,.07,.13,kind==="macaw"?0xb3a294:0x9d7952,0,.075,front-.065);
  if(kind==="ringneck"){
    makeBox(headPivot,hw*.92,.065,hd*.86,0x363a2d,0,.012,-.015);
    makeBox(headPivot,hw*.94,.038,hd*.88,0xe4a3ab,0,.066,-.015);
  }
  const crestGroup=new THREE.Group();crestGroup.position.set(0,headTop-.045,.075);headPivot.add(crestGroup);
  if(crest){
    for(let i=0;i<4;i++){
      const height=(kind==="cockatoo"?.34:.29)-i*.034;
      const feather=makeBox(crestGroup,kind==="cockatoo"?.13:.085,height,.085,kind==="cockatoo"?0xf1cf49:0xe6c75c,(i%2?1:-1)*.025,height*.43,i*.055);
      feather.rotation.x=.20+i*.17;
    }
  }
  const wings=[],feet=[],tailGroup=new THREE.Group();tailGroup.position.set(0,.41,bd*.41);bodyGroup.add(tailGroup);
  const tail=compact?.34:kind==="macaw"?1.05:kind==="ringneck"?.91:kind==="cockatiel"?.78:.56;
  for(const [x,length] of [[-.09,tail*.75],[0,tail],[.09,tail*.75]]){
    const m=makeBox(tailGroup,.12,.105,length,type.tail,x,-.15,length*.43);m.rotation.x=.11;
  }
  for(const side of [-1,1]){
    const pivot=new THREE.Group();pivot.position.set(side*bw*.42,.84,.035);bodyGroup.add(pivot);
    const wing=makeBox(pivot,.18,.60,bd*.74,type.wing,side*.065,-.25,.025);wing.rotation.x=-.10;
    for(let j=0;j<3;j++){
      const stripe=makeBox(pivot,.018,.077,bd*(.53-j*.055),kind==="macaw"?0x245e84:kind==="conure"?0x367e6e:kind==="cockatiel"?0xe1e1dc:type.tail,side*.16,-.14-j*.14,.01+j*.025);
      stripe.rotation.z=side*-.10;
    }
    wings.push({pivot,side});
    const foot=makeBox(bodyGroup,.13,.12,.21,0xbda18a,side*.17,.12,-.04);feet.push(foot);
    for(let j=-1;j<=1;j++)makeBox(foot,.035,.045,.10,0xbda18a,j*.04,0,-.11);
  }
  root.scale.setScalar(BIRD_SCALE);bodyGroup.position.y=-.06;
  root.userData={bodyGroup,wings,feet,headPivot,eyes,tailGroup,body,typeId:type.id,crestGroup,hatHeight:headTop,hatScale:hw/.78,hatCenterZ:headZ};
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

const OWNER_OUTFITS=[
 {id:"casual-default",name:"いつもの服",price:0,top:0x8aa2a0,pants:0x8d9eb6,trim:0xeee8de,shoe:0x58616b,style:"shirt"},
 {id:"santa-suit",name:"サンタ服",unlock:"christmas",limited:true,description:"12月限定プレゼント",top:0xc72f39,pants:0xc72f39,trim:0xfff6e6,shoe:0x2c2528,style:"santa"},
 ...[
 ["white-shirt","白シャツ",10,0xf3eee4,0x536374,0x667d94,0x473f39,"shirt"],
 ["navy-knit","紺のニット",12,0x3f536b,0xb29a78,0x7991a1,0x51463c,"knit"],
 ["pink-cardigan","ピンクのカーディガン",15,0xd39caa,0x8e8d9b,0xffefdc,0x79555c,"cardigan"],
 ["striped","ボーダーシャツ",12,0xf2ebd9,0x557c9a,0x607d94,0x4e5661,"stripe"],
 ["green-hoodie","緑のパーカー",15,0x7b9d74,0x3d4650,0xdbe8cd,0xeee5d8,"hoodie"],
 ["denim","デニムジャケット",15,0x5a789d,0xcbb997,0xf0e3cb,0x554d44,"jacket"],
 ["apron","エプロン",15,0xe4d4b9,0x71827e,0xb17b52,0x534b43,"apron"],
 ["pajama","パジャマ",10,0xb9c8db,0xb9c8db,0xf6e7bd,0x9facae,"pajama"],
 ["sport","スポーツウェア",15,0xd77f64,0x384652,0xf5eddc,0xe8e3d8,"sport"],
 ["winter","冬のセーター",20,0x997d66,0x50555c,0xe6d2aa,0x574538,"winter"]
 ].map(([id,name,price,top,pants,trim,shoe,style])=>({id,name,price,top,pants,trim,shoe,style}))
];
function applyOwnerOutfit(){
  if(!ownerRoot)return;
  const item=OWNER_OUTFITS.find(o=>o.id===state.ownerOutfit)||OWNER_OUTFITS[0],parts=ownerRoot.userData.clothes;
  if(!parts)return;
  for(const [key,arr] of Object.entries(parts))for(const mesh of arr)mesh.material.color.setHex(item[key]??item.top);
  for (const name of ["owner-clothes-detail", "owner-hat-detail"]) {
    const old = ownerRoot.getObjectByName(name);
    if (!old) continue;
    old.removeFromParent();
    old.traverse(part => {
      part.geometry?.dispose();
      part.material?.dispose();
    });
  }
  const detail=new THREE.Group();detail.name="owner-clothes-detail";ownerRoot.add(detail);
  const box=(w,h,d,c,x,y,z)=>makeBox(detail,w,h,d,c,x,y,z);
  if(["stripe","pajama","winter","knit"].includes(item.style)){
    for(const y of [.97,1.16,1.35])box(.65,.07,.015,item.trim,0,y,-.21);
    if(item.style==="winter")for(let i=0;i<5;i++){const m=box(.06,.06,.018,0xf1e4c8,-.24+i*.12,1.23,-.222);m.rotation.z=Math.PI/4;}
  }
  if(["cardigan","jacket","shirt"].includes(item.style)){box(.055,.68,.028,item.trim,0,1.19,-.218);for(const y of [1.06,1.23,1.40])box(.033,.033,.02,0x655b52,.005,y,-.24);}
  if(item.style==="hoodie"){box(.43,.15,.17,item.top,0,1.57,.20);box(.38,.17,.035,item.trim,0,.98,-.217);for(const x of [-.065,.065])box(.024,.23,.025,item.trim,x,1.45,-.23);}
  if(item.style==="apron"){box(.44,.64,.035,item.trim,0,1.18,-.23);for(const x of [-.20,.20])box(.055,.19,.02,item.trim,x,1.60,-.21);box(.32,.18,.04,0xc79671,0,.99,-.26);}
  if(item.style==="sport"){for(const x of [-.26,.26])box(.075,.68,.025,item.trim,x,1.20,-.214);}
  if (item.style === "santa") {
    box(.67,.09,.43,item.trim,0,.88,0);
    box(.075,.66,.035,item.trim,0,1.22,-.212);
    box(.67,.13,.44,0x2c2528,0,1.03,0);
    box(.16,.11,.045,0xe4b850,0,1.03,-.228);
    box(.095,.055,.02,0x2c2528,0,1.03,-.252);

    const hat = new THREE.Group();
    hat.name = "owner-hat-detail";
    ownerRoot.userData.head.add(hat);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.10,12),material(item.trim));
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.33,.48,12),material(item.top));
    const pom = new THREE.Mesh(new THREE.SphereGeometry(.083,10,8),material(item.trim));
    brim.position.set(0,.61,0);
    cone.position.set(-.045,.88,0);
    cone.rotation.z = .25;
    pom.position.set(-.105,1.11,0);
    hat.add(brim,cone,pom);
  }
}
function createOwner() {
  ownerRoot=new THREE.Group();
  ownerRoot.userData.armPivots=[];ownerRoot.userData.legPivots=[];ownerRoot.userData.eyes=[];
  const clothes=ownerRoot.userData.clothes={top:[],pants:[],trim:[],shoe:[]};
  // 正面は -Z。服、襟、顔、髪、靴で前後の違いをはっきりさせる。
  clothes.top.push(makeBox(ownerRoot,.65,.78,.40,0x8aa2a0,0,1.20,0));
  clothes.top.push(makeBox(ownerRoot,.59,.12,.41,0x728c8c,0,.85,0));
  makeBox(ownerRoot,.20,.12,.11,0xf0c6a8,0,1.62,-.01);
  const ownerHead=new THREE.Group();ownerHead.position.set(0,1.65,0);ownerRoot.add(ownerHead);ownerRoot.userData.head=ownerHead;
  makeBox(ownerHead,.55,.53,.52,0xf0c6a8,0,.27,0);
  makeBox(ownerHead,.59,.17,.55,0x795d4b,0,.51,.015);
  makeBox(ownerHead,.57,.39,.14,0x795d4b,0,.29,.235);
  makeBox(ownerHead,.55,.10,.09,0x795d4b,0,.455,-.245);
  for(const side of [-1,1]){
    makeBox(ownerHead,.055,.11,.105,0xeebd9b,side*.289,.27,0);
    ownerRoot.userData.eyes.push(makeBox(ownerHead,.058,.065,.022,0x35302c,side*.11,.325,-.272));
    makeBox(ownerHead,.07,.018,.025,0x795d4b,side*.11,.395,-.27);
  }
  makeBox(ownerHead,.065,.075,.06,0xe5ad8b,0,.26,-.28);
  makeBox(ownerHead,.12,.018,.025,0xa96c62,0,.185,-.268);
  clothes.trim.push(makeBox(ownerRoot,.21,.11,.025,0xeee8de,0,1.54,-.211));
  for(const y of [1.43,1.22,1.01])makeBox(ownerRoot,.035,.035,.014,0x566f70,0,y,-.207);
  clothes.top.push(makeBox(ownerRoot,.15,.16,.018,0xaec1bd,-.16,1.26,-.212));
  for(const side of [-1,1]){
    const armPivot=new THREE.Group();armPivot.position.set(side*.34,1.48,0);ownerRoot.add(armPivot);
    clothes.top.push(makeBox(armPivot,.19,.27,.22,0x8aa2a0,0,-.125,0));
    const elbow=new THREE.Group();elbow.position.set(0,-.28,0);armPivot.add(elbow);
    makeBox(elbow,.15,.32,.17,0xf0c6a8,0,-.125,0);
    makeBox(elbow,.16,.13,.19,0xf0c6a8,0,-.315,-.015);
    ownerRoot.userData.armPivots.push({pivot:armPivot,elbow,side});
    if(side===1){
      ownerPhone=new THREE.Group();elbow.add(ownerPhone);ownerPhone.position.set(0,-.34,-.105);
      makeBox(ownerPhone,.15,.25,.045,0x252b32,0,0,0);
      makeBox(ownerPhone,.125,.218,.008,0x7798a9,0,0,-.026);ownerPhone.visible=false;
    }
    // ひざ関節を持たせ、座ったときは太腿が水平、すねが下向きになる。
    const legPivot=new THREE.Group();legPivot.position.set(side*.17,.82,0);ownerRoot.add(legPivot);
    clothes.pants.push(makeBox(legPivot,.23,.40,.24,0x8d9eb6,0,-.20,0));
    const knee=new THREE.Group();knee.position.set(0,-.40,0);legPivot.add(knee);
    clothes.pants.push(makeBox(knee,.20,.35,.21,0x8d9eb6,0,-.17,0));
    clothes.shoe.push(makeBox(knee,.22,.09,.29,0x58616b,0,-.375,-.055));
    ownerRoot.userData.legPivots.push({pivot:legPivot,knee,side});
  }
  ownerHeldFood=makeBox(ownerRoot,.22,.18,.2,0x8dbb65,.48,.82,-.14);ownerHeldFood.visible=false;
  ownerRoot.position.set(state.owner.x,0,state.owner.z);
  ownerRoot.scale.set(1,1.5,1);roomGroup.add(ownerRoot);
  ownerRoot.userData.collisionMeshes=[];ownerRoot.traverse(obj=>{if(obj.isMesh&&obj!==ownerHeldFood&&!ownerPhone.children.includes(obj))ownerRoot.userData.collisionMeshes.push(obj);});
  applyOwnerOutfit();refreshOwnerColliders(false);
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
  previewCameraLocal.position.set(2.0 * BIRD_SCALE, 2.0 * BIRD_SCALE, -4.8 * BIRD_SCALE);
  previewCameraLocal.lookAt(0, 0.9 * BIRD_SCALE, 0);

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

function updateBirdSelectionUI(){
  const list=$("bird-list");if(!list)return;
  for(const card of list.querySelectorAll(".bird-card")){
    const bird=SELECTABLE_BIRDS.find(b=>b.id===card.dataset.birdId);if(!bird)continue;
    card.disabled=false;card.classList.toggle("locked",!bird.unlocked);
    card.classList.toggle("selected",state.selectedBirdId===bird.id);
    card.setAttribute("aria-pressed",String(state.selectedBirdId===bird.id));
    card.querySelector(".bird-card-status").textContent=bird.unlocked?"解放済み":bird.price+" コイン";
  }
  const selected=SELECTABLE_BIRDS.find(b=>b.id===state.selectedBirdId)||SELECTABLE_BIRDS[0];
  $("bird-preview-name").textContent=selected.name;
  const confirm=$("bird-select-confirm");
  confirm.textContent=selected.unlocked?"このインコに決める":selected.price+" コインで解放";
  confirm.disabled=!selected.unlocked&&outfitCommon.coins<selected.price;
  const balance=$("bird-select-coins");if(balance)balance.textContent="所持コイン："+outfitCommon.coins;
  updateBirdPreviewModel(previewRenderer,selected.id);
}
function unlockBird(bird){
  if(!bird||bird.unlocked||outfitCommon.coins<bird.price)return false;
  outfitCommon.coins-=bird.price;bird.unlocked=true;purchasedBirds.push(bird.id);
  saveCommonData();updateBirdSelectionUI();updateHUD();playSound("click");return true;
}

/* =========================================================
   13. 名前入力・新規ゲーム
========================================================= */

function startNewGame() {
  if (state.currentScreen !== "name-screen") return;
  const slot = findFreeSlot();
  if (slot === null) { showNotification("セーブデータがいっぱいです。"); return; }
  resetSession();
  state.equippedOutfit=null;state.ownerOutfit=null;applyOwnerOutfit();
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

  setWindow(false);
  setSinkWater(false);
  state.sinkFilledAt = null;
  state.sinkDrainAt = null;
  setTv(false);
  setCageDoor(false);
  setCurtain(true);setStove(false);setFaucet(false);setFridgeDoor(false);setEntranceDoor(false);setRoomLight(true);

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
  state.selectedSlot = slot;

  state.gameStarted = true;
  state.lastSaveTimestamp = Date.now();
  state.lastActiveTimestamp = Date.now();

  birdRoot.position.set(0, 0, 0);
  birdRoot.rotation.y = 0;

  createBirdForCurrentType();
  restoreOwnerPosition();
  restoreBirdPosition({x:0,y:0,z:0});

  saveGame();
  showScreen("game-screen");
  updateHUD();

  showNotification(`${state.birdName}との生活が始まったよ！`);
}


function createBirdForCurrentType() {
  if (birdRoot) scene.remove(birdRoot);
  birdRoot = createBirdModel(state.birdType);
  scene.add(birdRoot);
  birdParts = birdRoot.userData;
  birdFire=null;
  applyEquippedOutfit();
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
    equippedOutfit:state.equippedOutfit,ownerOutfit:state.ownerOutfit,roomLightOn:state.roomLightOn,burnWaterCharge:state.burnWaterCharge,

    windowOpen: state.windowOpen,
    curtainOpen:state.curtainOpen,stoveOn:state.stoveOn,faucetOn:state.faucetOn,
    fridgeDoorOpen:state.fridgeDoorOpen,fridgeUpperOpen:state.fridgeUpperOpen,fridgeLowerOpen:state.fridgeLowerOpen,entranceDoorOpen:state.entranceDoorOpen,
    hotSeconds:state.hotSeconds,burning:state.burning,burnSeconds:state.burnSeconds,wetSeconds:state.wetSeconds,
    sinkWaterActive,
    sinkFilledAt: state.sinkFilledAt,
    sinkDrainAt: state.sinkDrainAt,
    cageDoorOpen: state.cageDoorOpen,
    tvOn: state.tvOn,
    isSleeping: state.isSleeping,
    cameraMode: state.settings.cameraMode,
    cameraYaw: state.cameraYaw,
    cameraPitch: state.cameraPitch,
    cameraDistance: state.cameraDistance,
    saveVersion: 3,

    missionProgress: structuredClone(
      state.missionProgress
    ),

    isDead: state.isDead,

    lastSaveTimestamp: Date.now()
  };
}


function saveGame(showNotice = false) {
  if (!state.gameStarted || state.isDead || endingTransition) return;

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

  resetSession();
  const savedOwnerOutfit = OWNER_OUTFITS.find(item => item.id === data.ownerOutfit);
  Object.assign(state, {
    equippedOutfit:Object.prototype.hasOwnProperty.call(data,"equippedOutfit")?data.equippedOutfit:outfitCommon.equipped,
    ownerOutfit:savedOwnerOutfit && isOwnerOutfitOwned(savedOwnerOutfit) ? savedOwnerOutfit.id : null,burnWaterCharge:Number(data.burnWaterCharge)||0,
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

    owner: { x:2.5,z:1.5,targetX:2.5,targetZ:1.5,action:"idle",lastActionChange:0,outside:false,visible:true,...(data.owner || {}) },

    windowOpen: data.windowOpen || false,

    missionProgress: { survive7:false,survive30:false,survive365:false,eat:0,drink:0,jump:0,perch:0,...(data.missionProgress || {}),ending:{...(data.missionProgress?.ending || {})} },
    isSleeping: !!data.isSleeping,

    isDead: false,
    selectedSlot: slotIndex,
    gameStarted: true
  });

  if(state.equippedOutfit&&!outfitCommon.unlocked.includes(state.equippedOutfit))state.equippedOutfit=null;
  setSinkWater(!!data.sinkWaterActive);
  // 旧版には排水時刻がない。読込時刻を基準に1日後へ補完する。
  state.sinkFilledAt = Number.isFinite(data.sinkFilledAt) ? data.sinkFilledAt : (sinkWaterActive ? state.gameMinutes : null);
  state.sinkDrainAt = Number.isFinite(data.sinkDrainAt) ? data.sinkDrainAt : (sinkWaterActive ? state.sinkFilledAt + 1440 : null);
  setCageDoor(!!data.cageDoorOpen);
  setCurtain(data.curtainOpen!==false);
  setStove(!!data.stoveOn);
  setFaucet(!!data.faucetOn);
  setFridgeDoor(!!(data.fridgeUpperOpen??data.fridgeDoorOpen),"upper");
  setFridgeDoor(!!(data.fridgeLowerOpen??data.fridgeDoorOpen),"lower");
  setWindow(!!data.windowOpen);
  state.hotSeconds=Number(data.hotSeconds)||0;state.burning=!!data.burning;state.burnSeconds=Number(data.burnSeconds)||0;state.wetSeconds=Number(data.wetSeconds)||0;
  setEntranceDoor(!!data.entranceDoorOpen);
  setRoomLight(data.roomLightOn!==false);applyOwnerOutfit();
  setTv(!!data.tvOn);
  state.settings.cameraMode = data.cameraMode === "first" ? "first" : data.cameraMode === "third" ? "third" : state.settings.cameraMode;
  state.cameraYaw = Number.isFinite(data.cameraYaw) ? data.cameraYaw : 0;
  state.cameraPitch = THREE.MathUtils.clamp(Number.isFinite(data.cameraPitch) ? data.cameraPitch : .34,-1.48,1.48);
  state.cameraDistance = THREE.MathUtils.clamp(Number.isFinite(data.cameraDistance) ? data.cameraDistance : 10.4,2.5,10.4);

  createBirdForCurrentType();

  restoreOwnerPosition();
  restoreBirdPosition(state.birdPosition);
  birdRoot.rotation.y = state.birdRotation;
  applyOfflineProgress(data.lastSaveTimestamp);
  if(ownerNeedsSleep()&&!state.owner.outside&&!state.owner.travelPhase){
    setOwnerAction("bed");
  }
  if (state.isSleeping && !state.grounded) state.isSleeping=false;
  updateCamera();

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
    const deleteButton = element.querySelector(".save-delete-button");
    if (deleteButton) deleteButton.disabled = !slot;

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

  // 現実1秒 = ゲーム内2分
  const gameSeconds =
    elapsedSeconds * CONFIG.GAME_TIME_MULTIPLIER;

  const gameMinutes = gameSeconds / 60;

  state.gameMinutes += gameMinutes;
  state.ageDays += gameMinutes / 1440;
  state.lifeDays = Math.floor(state.ageDays) + 1;

  // オフライン中は空腹・水分・死亡判定なし。ただし生存日数の達成報酬は反映する。
  expireSinkOffline();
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
  stopBath();
  clearConsumption();
  dismissConfirmDialog();
  DOM.gameMenu.hidden=true;$("outfit-panel").hidden=true;$("christmas-dialog").hidden=true;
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
      title: "脱走エンド",
      message: "家の外へ出て、そのまま帰ってきませんでした。"
    },

    yakitori:{title:"やきとりエンド",message:"火を消すことができず、インコの生活は終わりました。"},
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
    applyEquippedOutfit(endingBird.userData,state.equippedOutfit,true);
  }

  $("ending-title").textContent = ending.title;
  $("ending-message").textContent = ending.message;

  $("ending-bird-name").textContent = state.birdName;
  $("ending-life-days").textContent = `${state.lifeDays}日`;
  $("ending-age").textContent =
    `${(state.ageDays / 365).toFixed(1)}歳`;

  $("ending-cause").textContent = ending.title;

  state.missionProgress.ending[cause] = true;
  markCommonMissionProgress();

  saveRecord({
    birdName: state.birdName,
    birdType: state.birdType,
    lifeDays: state.lifeDays,
    ageDays: state.ageDays,
    cause,
    outfitId:state.equippedOutfit,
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
  DOM.birdName.title = state.birdName;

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
    `${state.lifeDays}日目`;

  DOM.hungerBar.value = state.hunger;
  DOM.waterBar.value = state.water;
  DOM.staminaBar.value = state.stamina;

  DOM.hungerValue.textContent = Math.round(state.hunger);
  DOM.waterValue.textContent = Math.round(state.water);
  DOM.staminaValue.textContent = Math.round(state.stamina);
  const coins = $("hud-coins");
  if (coins) coins.textContent = `${outfitCommon.coins} コイン`;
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

  clearTimeout(notificationTimer);
  notificationTimer = setTimeout(() => {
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

// 矢印キーでのカメラ操作は、マウスなどの精密ポインターを使うPCでのみ有効にする。
const desktopPointerQuery = window.matchMedia("(pointer: fine)");

window.addEventListener("keydown", (event) => {
  if (state.currentScreen !== "game-screen" || event.target?.matches?.("input,textarea,select")) return;
  if (blockedKeys.includes(event.key)) event.preventDefault();

  const key = event.key.toLowerCase();

  if (
    ["w", "a", "s", "d", "j", "k", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)
  ) {
    event.preventDefault();
  }

  if (event.repeat && (key === "k" || event.code === "Space")) {
    return;
  }

  if(["w","a","s","d"].includes(key)&&!event.repeat&&!state.keys[key]&&!state.gamePaused)registerDirectionTap(key);
  state.keys[key] = true;
  if (event.code === "Space") state.keys.j = true;

  if (key === "j" || event.code === "Space") {
    jump();
  }

  if (key === "k") {
    performAction();
  }
});


window.addEventListener("keyup", (event) => {
  state.keys[event.key.toLowerCase()] = false;
  if(!["w","a","s","d"].some(k=>state.keys[k])&&!state.joystick.active){state.dashActive=false;state.dashCharge=0;}
  if (event.code === "Space") state.keys.j = false;
});


window.addEventListener("blur", resetInputs);


let hiddenAt=null,backgroundTick=null;
function advanceBackground(now=Date.now()){
  if(hiddenAt===null)return;
  const elapsed=Math.max(0,(now-hiddenAt)/1000);hiddenAt=now;
  if(!state.gameStarted||state.isDead||endingTransition||elapsed<=0)return;
  backgroundSimulating=true;
  try{
    // OSによる長時間停止時は年齢と時刻は全量、NPCは直近2分間を再現する。
    const replay=Math.min(elapsed,120),skip=elapsed-replay;
    if(skip>0){state.gameMinutes+=skip*CONFIG.GAME_TIME_MULTIPLIER/60;state.ageDays+=skip*CONFIG.GAME_TIME_MULTIPLIER/86400;}
    for(let left=replay;left>1e-7;){
      const step=Math.min(.25,left);left-=step;
      state.gameMinutes+=step*CONFIG.GAME_TIME_MULTIPLIER/60;state.ageDays+=step*CONFIG.GAME_TIME_MULTIPLIER/86400;
      state.lifeDays=Math.floor(state.ageDays)+1;
      updateOwner(step);
    }
    checkMissions();refreshOwnerColliders(false);updateDayNightLighting();
  }finally{backgroundSimulating=false;}
}
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){
    resetInputs();stopBath();hiddenAt=state.gameStarted&&!state.isDead?Date.now():null;saveGame();
    if(backgroundTick!==null)clearInterval(backgroundTick);
    if(hiddenAt!==null)backgroundTick=setInterval(()=>{advanceBackground();if(state.gameStarted&&!state.isDead)saveGame();},1000);
  }else{
    if(backgroundTick!==null){clearInterval(backgroundTick);backgroundTick=null;}
    advanceBackground();hiddenAt=null;saveGame();updateHUD();
    state.lastActiveTimestamp=Date.now();state.lastFrameTime=0;
  }
});
window.addEventListener("pagehide",()=>{advanceBackground();saveGame();});

/* =========================================================
   22. ジョイスティック
========================================================= */

// 複数指のブラウザズームを抑止すると、一部端末は2本目の指のclickを生成しない。
// タッチはPointerEventから直接実行し、PCやキーボードのclickは従来通りにする。
function bindMobileTap(button,action){
  let touchPointer=null,lastTouch=-Infinity;
  button.addEventListener("pointerdown",event=>{
    if(event.pointerType!=="touch"&&event.pointerType!=="pen")return;
    if(button.disabled||touchPointer!==null)return;
    event.preventDefault();touchPointer=event.pointerId;button.setPointerCapture(event.pointerId);
  });
  button.addEventListener("pointerup",event=>{
    if(event.pointerId!==touchPointer)return;
    touchPointer=null;lastTouch=performance.now();event.preventDefault();
    const r=button.getBoundingClientRect();
    if(!button.disabled&&event.clientX>=r.left&&event.clientX<=r.right&&event.clientY>=r.top&&event.clientY<=r.bottom)action();
  });
  const cancel=event=>{if(event.pointerId===touchPointer)touchPointer=null;};
  button.addEventListener("pointercancel",cancel);button.addEventListener("lostpointercapture",cancel);
  button.addEventListener("click",event=>{
    if(event&&(event.pointerType==="touch"||event.pointerType==="pen"||(event.detail>0&&performance.now()-lastTouch<600)))return;
    if(!button.disabled)action();
  });
}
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

    const maxDistance = Math.max(24, Math.min(35, rect.width * .31));
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > maxDistance) {
      dx = dx / distance * maxDistance;
      dy = dy / distance * maxDistance;
    }

    state.joystick.x = dx / maxDistance;
    state.joystick.y = dy / maxDistance;
    state.joystick.active = true;
    const magnitude=Math.hypot(state.joystick.x,state.joystick.y);
    if(magnitude<.20){
      state.joystickDirection=null;
      if(!["w","a","s","d"].some(k=>state.keys[k])){state.dashActive=false;state.dashCharge=0;}
    }else if(magnitude>.45){
      const dir=Math.abs(dx)>Math.abs(dy)?(dx>0?"d":"a"):(dy>0?"s":"w");
      state.joystickDirection=dir;
    }

    knob.style.transform =
      `translate(${dx}px, ${dy}px)`;
  }

  area.addEventListener("pointerdown", (event) => {
    if (pointerId!==null || state.gamePaused || state.isDead || (event.pointerType==="mouse"&&event.button!==0))return;
    event.preventDefault();
    pointerId = event.pointerId;
    area.setPointerCapture(pointerId);
    updateJoystick(event);
  });

  area.addEventListener("pointermove", (event) => {
    if (event.pointerId !== pointerId || state.gamePaused) return;
    event.preventDefault();
    updateJoystick(event);
  });

  function stopJoystick(event) {
    if (event && event.pointerId !== pointerId) return;
    const captured=pointerId;
    pointerId = null;
    if(captured!==null&&area.hasPointerCapture?.(captured))area.releasePointerCapture(captured);

    state.joystick.x = 0;
    state.joystick.y = 0;
    state.joystick.active = false;
    state.joystickDirection=null;
    if(!["w","a","s","d"].some(k=>state.keys[k])){state.dashActive=false;state.dashCharge=0;}

    knob.style.transform = "translate(0px, 0px)";
  }

  area.addEventListener("pointerup", stopJoystick);
  area.addEventListener("pointercancel", stopJoystick);
  area.addEventListener("lostpointercapture", stopJoystick);
  cancelJoystickInput=()=>stopJoystick();
}


/* =========================================================
   23. カメラ操作
========================================================= */

function installPlayTouchProtection(){
  // Safari は viewport の拡大禁止だけでは複数指のズームを抑止できないことがある。
  // ゲーム画面のみブラウザのピンチを抑え、メニューの1本指スクロールは残す。
  const viewport=document.querySelector?.('meta[name="viewport"]');
  if(viewport)viewport.setAttribute("content","width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover");
  const inPlay=()=>state.currentScreen==="game-screen";
  const preventPinch=event=>{if(inPlay()&&event.touches?.length>1&&event.cancelable)event.preventDefault();};
  document.addEventListener("touchstart",preventPinch,{capture:true,passive:false});
  document.addEventListener("touchmove",preventPinch,{capture:true,passive:false});
  for(const type of ["gesturestart","gesturechange","gestureend"]){
    document.addEventListener(type,event=>{if(inPlay()&&event.cancelable)event.preventDefault();},{capture:true,passive:false});
  }
  // スティックのタップ・長押し中にOSジェスチャー/ダブルタップズームを起こさない。
  const joystick=$("joystick-area");
  if(joystick)for(const type of ["touchstart","touchmove"]){
    joystick.addEventListener(type,event=>{if(event.cancelable)event.preventDefault();},{passive:false});
  }
}

function initCameraTouch() {
  const canvas=$("game-canvas");
  if(!canvas)return;
  const pointers=new Map();
  const clampPitch=()=>{state.cameraPitch=THREE.MathUtils.clamp(state.cameraPitch,-1.48,1.48);};
  canvas.addEventListener("pointerdown",event=>{
    if(state.gamePaused || (event.pointerType==="mouse"&&event.button!==0))return;
    event.preventDefault();
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove",event=>{
    const prev=pointers.get(event.pointerId);
    if(!prev||state.gamePaused)return;
    event.preventDefault();
    const next={x:event.clientX,y:event.clientY};
    if(pointers.size===1){
      state.cameraYaw-=(next.x-prev.x)*.006;
      state.cameraPitch+=(next.y-prev.y)*.006;
      clampPitch();
    }else if(pointers.size===2){
      const other=[...pointers.entries()].find(([id])=>id!==event.pointerId)?.[1];
      if(other&&!state.joystick.active&&state.settings.cameraMode!=="first"){
        const oldDistance=Math.hypot(prev.x-other.x,prev.y-other.y);
        const newDistance=Math.hypot(next.x-other.x,next.y-other.y);
        state.cameraDistance=THREE.MathUtils.clamp(state.cameraDistance-(newDistance-oldDistance)*.012,2.5,10.4);
      }
    }
    pointers.set(event.pointerId,next);
  });
  const stop=event=>pointers.delete(event.pointerId);
  canvas.addEventListener("pointerup",stop);
  canvas.addEventListener("pointercancel",stop);
  canvas.addEventListener("lostpointercapture",stop);
  window.addEventListener("blur",()=>pointers.clear());
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pointers.clear();});
}

function updateCameraKeyboard(delta) {
  if (!desktopPointerQuery.matches) return;
  let yaw = 0, pitch = 0;
  if (state.keys.arrowleft) yaw += 1;
  if (state.keys.arrowright) yaw -= 1;
  if (state.keys.arrowup) pitch -= 1;
  if (state.keys.arrowdown) pitch += 1;
  state.cameraYaw += yaw * 2.0 * delta;
  state.cameraPitch = THREE.MathUtils.clamp(state.cameraPitch + pitch * 1.6 * delta, -1.48, 1.48);
}


function updateCamera() {
  if (!birdRoot || !camera) return;
  const first = state.settings.cameraMode === "first";
  birdRoot.visible = !first;
  if (first) {
    // インコの眼の位置。頭の左右を見渡す待機アニメーションで視点は揺らさない。
    camera.position.copy(birdRoot.position);
    camera.position.y += 1.42 * BIRD_SCALE;
    const direction = new THREE.Vector3(
      -Math.sin(state.cameraYaw) * Math.cos(state.cameraPitch),
      -Math.sin(state.cameraPitch),
      -Math.cos(state.cameraYaw) * Math.cos(state.cameraPitch)
    );
    camera.lookAt(camera.position.clone().add(direction));
  } else {
    const target = birdRoot.position.clone();
    target.y += 0.9 * BIRD_SCALE;
    const horizontal = state.cameraDistance * Math.cos(state.cameraPitch);
    const desired = new THREE.Vector3(
      target.x + Math.sin(state.cameraYaw) * horizontal,
      target.y + state.cameraDistance * Math.sin(state.cameraPitch),
      target.z + Math.cos(state.cameraYaw) * horizontal
    );
    // ルーム外へカメラが抜けるのを防ぐが、カメラの旋回角度は固定しない。
    const offset = desired.clone().sub(target);
    let fraction = 1;
    const limits = [
      ["x", -(roomSize.width / 2 - .12) * ROOM_SCALE, (roomSize.width / 2 - .12) * ROOM_SCALE],
      ["z", -(roomSize.depth / 2 - .12) * ROOM_SCALE, (roomSize.depth / 2 - .12) * ROOM_SCALE],
      ["y", .16, ceilingFootY() + BIRD_HEIGHT - .16]
    ];
    for (const [axis, lo, hi] of limits) {
      if (offset[axis] > 0) fraction = Math.min(fraction, (hi - target[axis]) / offset[axis]);
      if (offset[axis] < 0) fraction = Math.min(fraction, (lo - target[axis]) / offset[axis]);
    }
    const next = target.clone().addScaledVector(offset, Math.max(.10, Math.min(1, fraction)));
    camera.position.copy(next);
    camera.lookAt(target);
  }
  camera.updateMatrixWorld(true);
}

function ceilingFootY() {
  return (4.47 * 1.2 - .07) * ROOM_SCALE - BIRD_HEIGHT;
}


/* =========================================================
   24. 移動・衝突
========================================================= */

function isInsideObstacle(x, z, obstacle, radius = BIRD_RADIUS) {
  // 円と箱の水平接触。角の外側に、見た目にない四角い壁を作らない。
  const dx = Math.max(0, Math.abs(x - obstacle.x) - obstacle.halfWidth);
  const dz = Math.max(0, Math.abs(z - obstacle.z) - obstacle.halfDepth);
  return dx * dx + dz * dz < radius * radius;
}

function standsOn(x, z, obstacle) {
  return obstacle.topWalkable && isInsideObstacle(x, z, obstacle, BIRD_RADIUS);
}

function supportHeight(x, z, footY, tolerance = COLLISION_EPS) {
  let y = 0;
  for (const obstacle of [...obstacles,...ownerBodyColliders]) {
    if (standsOn(x, z, obstacle) && obstacle.top <= footY + tolerance) y = Math.max(y, obstacle.top);
  }
  return y;
}

function intersectsBody(x, z, footY, obstacle, radius = BIRD_RADIUS, height = BIRD_HEIGHT) {
  return isInsideObstacle(x, z, obstacle, radius) &&
    footY < obstacle.top - COLLISION_EPS &&
    footY + height > obstacle.bottom + COLLISION_EPS;
}


function refreshOwnerColliders(resolve=true){
  ownerBodyColliders=[];
  if(!ownerRoot?.visible)return;
  ownerRoot.updateWorldMatrix(true,true);
  for(const mesh of ownerRoot.userData.collisionMeshes||[]){
    const box=new THREE.Box3().setFromObject(mesh),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
    ownerBodyColliders.push({x:center.x,z:center.z,halfWidth:size.x/2,halfDepth:size.z/2,bottom:box.min.y,top:box.max.y,topWalkable:true,tag:"owner-body"});
  }
  if(!resolve||!birdRoot||state.isDead)return;
  const p=birdRoot.position;
  if(!ownerBodyColliders.some(o=>intersectsBody(p.x,p.z,p.y,o)))return;
  // 飼い主が歩いて接触した場合、最寄りの空いた位置へ小さく押し出す。
  for(let radius=.12;radius<=3.8;radius+=.12){
    for(let i=0;i<24;i++){
      const angle=i*Math.PI/12,x=p.x+radius*Math.cos(angle),z=p.z+radius*Math.sin(angle);
      if(canMoveTo(x,z,p.y)){
        p.x=x;p.z=z;return;
      }
    }
  }
}
function canMoveTo(x, z, currentY = 0) {
  const boundX = (roomSize.width / 2 - .1) * ROOM_SCALE - BIRD_RADIUS;
  const boundZ = (roomSize.depth / 2 - .1) * ROOM_SCALE - BIRD_RADIUS;
  if(Math.abs(x)>boundX)return false;
  if(Math.abs(z)>boundZ){
    const entrance=state.entranceDoorOpen&&z>0&&z<29.5&&x>3.55*ROOM_SCALE+BIRD_RADIUS&&x<4.95*ROOM_SCALE-BIRD_RADIUS&&currentY+BIRD_HEIGHT<3.49*ROOM_SCALE;
    const window=state.windowOpen&&state.curtainOpen&&z<0&&z>-29.5&&Math.abs(x)<1.32*ROOM_SCALE-BIRD_RADIUS&&currentY>1.79*ROOM_SCALE&&currentY+BIRD_HEIGHT<3.52*ROOM_SCALE;
    if(!entrance&&!window)return false;
  }
  for (const obstacle of [...obstacles,...ownerBodyColliders]) {
    if (intersectsBody(x, z, currentY, obstacle)) return false;
  }
  return true;
}

function tryBirdStep(x, z) {
  const p = birdRoot.position;
  if (canMoveTo(x, z, p.y)) {
    p.x = x; p.z = z;
    return true;
  }
  // ごく薄いカーペット等だけを歩いて乗り越える。シンク縁・家具・柵はジャンプ必須。
  if (state.grounded) {
    const stepY = supportHeight(x, z, p.y, .205);
    if (stepY > p.y + COLLISION_EPS && canMoveTo(x, z, stepY)) {
      p.set(x, stepY, z);
      return true;
    }
  }
  return false;
}



function moveBird(delta) {
  state.isMoving = false;
  if (state.gamePaused || state.isSleeping || state.isEating || state.isDrinking || state.isBathing || state.isDead || !birdRoot) return;
  let forward = (state.keys.w ? 1 : 0) - (state.keys.s ? 1 : 0);
  let sideways = (state.keys.d ? 1 : 0) - (state.keys.a ? 1 : 0);
  if (state.joystick.active) {
    sideways += state.joystick.x;
    forward -= state.joystick.y;
  }
  const length = Math.hypot(forward, sideways);
  if (length < .05) {state.dashActive=false;state.dashCharge=0;return;}
  if (length > 1) { forward /= length; sideways /= length; }
  const cameraForward = camera.getWorldDirection(new THREE.Vector3());
  cameraForward.y = 0;
  cameraForward.normalize();
  const cameraRight = new THREE.Vector3().crossVectors(cameraForward, new THREE.Vector3(0, 1, 0)).normalize();
  const direction = new THREE.Vector3().addScaledVector(cameraForward, forward).addScaledVector(cameraRight, sideways);
  const old = birdRoot.position.clone();
  // タッチ版はワンタップでダッシュモードを保持。スティックを離すと通常通り体力回復。
  if(state.stamina<=0){state.dashActive=false;state.dashCharge=0;if(state.mobileDashEnabled)setMobileDash(false);}
  if(state.joystick.active)state.dashActive=state.mobileDashEnabled;
  const running=state.dashActive&&state.grounded&&state.stamina>0;
  const step=(running?CONFIG.RUN_SPEED:CONFIG.WALK_SPEED)*delta;
  // ダッシュでも薄い壁や家具をすり抜けないよう小分けに進める。
  const segments=Math.max(1,Math.ceil(step/.14));
  for(let i=0;i<segments;i++){
    const p=birdRoot.position;
    tryBirdStep(p.x+direction.x*step/segments,p.z);
    tryBirdStep(p.x,p.z+direction.z*step/segments);
  }
  if(running){
    state.dashCharge+=delta;
    while(state.dashCharge+1e-9>=CONFIG.DASH_DRAIN_INTERVAL&&state.stamina>0){
      state.dashCharge=Math.max(0,state.dashCharge-CONFIG.DASH_DRAIN_INTERVAL);
      state.stamina=Math.max(0,state.stamina-1);
    }
    if(state.stamina<=0){state.dashActive=false;state.dashCharge=0;setMobileDash(false);}
  }
  state.isMoving = Math.hypot(birdRoot.position.x - old.x, birdRoot.position.z - old.z) > .0001;
  if (state.isMoving) {
    const target = Math.atan2(-direction.x, -direction.z);
    const diff = Math.atan2(Math.sin(target - birdRoot.rotation.y), Math.cos(target - birdRoot.rotation.y));
    birdRoot.rotation.y += diff * Math.min(1, delta * 12);
    state.birdRotation = birdRoot.rotation.y;
  }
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
    state.isBathing ||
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
  addCommonMissionProgress("jump", 1);
  playSound("jump");
}


function updateJump(delta) {
  if (!birdRoot) return;
  const p = birdRoot.position;
  if (state.grounded) {
    const support = supportHeight(p.x, p.z, p.y);
    if (Math.abs(support - p.y) <= COLLISION_EPS) {
      p.y = support;
      return;
    }
    // 足元から足場がなくなったので、次のフレームを待たず重力を適用。
    state.grounded = false;
    state.velocityY = 0;
  }
  const previousY = p.y;
  if (!state.gamePaused && state.keys.j && state.stamina > 0 && !state.isBathing && !state.isSleeping && !state.isEating && !state.isDrinking) {
    state.velocityY = Math.max(state.velocityY, 4.2);
    state.stamina = Math.max(0, state.stamina - 2.2 * delta);
  } else {
    state.velocityY -= CONFIG.GRAVITY * delta;
  }
  let nextY = previousY + state.velocityY * delta;
  if (state.velocityY > 0) {
    // 頭が家具底面・屋根下面に当たる位置で止める。
    let maxY = ceilingFootY();
    for (const o of [...obstacles,...ownerBodyColliders]) {
      if (!isInsideObstacle(p.x, p.z, o)) continue;
      const limit = o.bottom - BIRD_HEIGHT;
      if (previousY <= limit + COLLISION_EPS && nextY >= limit) maxY = Math.min(maxY, limit);
    }
    if (nextY >= maxY) {
      nextY = Math.max(previousY, maxY);
      state.velocityY = 0;
    }
  } else {
    // 一フレームで横切った足場のうち、最も高い上面を採用する。
    let landing = 0;
    for (const o of [...obstacles,...ownerBodyColliders]) {
      if (standsOn(p.x, p.z, o) && previousY >= o.top - COLLISION_EPS && nextY <= o.top) {
        landing = Math.max(landing, o.top);
      }
    }
    if (nextY <= landing) {
      nextY = landing;
      state.velocityY = 0;
      state.grounded = true;
      if (landing > .25) state.missionProgress.perch = (state.missionProgress.perch || 0) + 1;
      playSound("land");
    }
  }
  p.y = Math.max(0, nextY);
}


/* =========================================================
   26. アニメーション
========================================================= */

function animateBird(type, delta, animationTime=performance.now()/1000) {
  if (!birdParts) return;

  const time = animationTime;
  const { wings, headPivot, tailGroup, feet, bodyGroup, eyes, body } = birdParts;
  const breath=Math.sin(time*2*Math.PI/2.8);
  if(body)body.scale.set(1+breath*.013,1+breath*.016,1+breath*.024);
  bodyGroup.rotation.set(0,0,0);bodyGroup.position.z=0;
  eyes.forEach(e=>e.scale.y=1);
  headPivot.rotation.y = 0; headPivot.rotation.z = 0;
  if (type !== "walk") feet.forEach(foot => { foot.position.y = .12; });

  if (type === "walk") {
    const pace=state.dashActive?29:19.5;
    bodyGroup.position.y = -.06 + Math.sin(time * pace) * 0.045;
    headPivot.rotation.x = 0;
    wings.forEach((wing) => {
      wing.pivot.rotation.z = wing.side * 0.05;
    });
    feet.forEach((foot, index) => {
      foot.position.y = 0.12 + Math.sin(time * pace + index * Math.PI) * 0.05;
    });
    return;
  }

  if (type === "jump") {
    bodyGroup.position.y = -.01;
    const flap = Math.sin(time * 24) * 0.65;
    wings.forEach((wing) => {
      wing.pivot.rotation.z = wing.side * flap;
    });
    feet.forEach((foot) => { foot.position.y = 0.08; });
    return;
  }

  if (type === "sleep") {
    bodyGroup.rotation.x=Math.PI/2;
    bodyGroup.position.set(0,.40+breath*.012,-.78);
    eyes.forEach(e=>e.scale.y=.08);
    headPivot.rotation.x = 0.10+breath*.008;
    tailGroup.rotation.x=.02+breath*.012;
    wings.forEach((wing) => {
      wing.pivot.rotation.z = wing.side * (0.15+breath*.018);
    });
    return;
  }

  if (type === "bath") {
    bodyGroup.position.y = -.06 + Math.abs(Math.sin(time * 13)) * 0.08;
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
    bodyGroup.position.y = -.06 + Math.sin(time * rate) * 0.018;
    tailGroup.rotation.x = Math.sin(time * rate) * 0.035;
    wings.forEach((wing) => { wing.pivot.rotation.z = 0; });
    return;
  }

  // 待機中の基本姿勢と、数秒ごとに起こる小さなランダム仕草。
  bodyGroup.position.y = -.06 + Math.sin(time * 2.2) * 0.018;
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
  hideActionButtons();
  state.interactionTarget = null;
  if (!state.gameStarted || state.gamePaused || state.isDead || !birdRoot) return;
  if (state.isBathing || state.isEating || state.isDrinking) return;
  if (state.isSleeping) { setGenericActionAvailable(true); return; }
  const p = birdRoot.position;
  const inside = Math.abs(p.x - cage.x) < cage.width / 2 - .08 &&
    Math.abs(p.z - cage.z) < cage.depth / 2 - .08 &&
    p.y >= cage.floorY - .10 &&
    p.y + BIRD_HEIGHT < cage.roofY - .04;
  const floorAction = inside && state.grounded && p.y <= cage.floorY + .75;

  const near = (target) => distanceXZ(p, target) <= CONFIG.INTERACTION_DISTANCE;
  if (floorAction && near(cage.foodPosition)) state.interactionTarget = "eat";
  else if (floorAction && near(cage.waterPosition)) state.interactionTarget = "drink";
  else if (floorAction && near(cage.sleepPosition)) state.interactionTarget = "sleep";
  else if (sinkWaterActive && isBirdInSink() && state.grounded) state.interactionTarget = "bath";
  else if (distanceXZ(p, cage.doorPosition) < 2.0 &&
    p.y >= cage.floorY - .12 && p.y + BIRD_HEIGHT < cage.roofY - .04) {
    state.interactionTarget = "cage-door";
  }

  if(!state.interactionTarget){
    const candidates=[];
    const add=(id,world,distance=1.75)=>{
      if(!world)return;
      const d=Math.hypot(p.x-world.x,p.z-world.z,(p.y+BIRD_HEIGHT*.55-world.y)*.8);
      if(d<=distance)candidates.push({id,d});
    };
    const local=(g,v)=>g?g.localToWorld(v.clone()):null;
    if(kitchenGroup){
      add("stove",local(kitchenGroup,kitchenGroup.userData.stoveControl),1.95);
      add("faucet",local(kitchenGroup,new THREE.Vector3(-.45,1.67,-.315)),1.9);
    }
    if(fridgeGroup){
      for(const which of ["upper","lower"]){
        const door=fridgeGroup.userData[which+"Door"];
        add("fridge-"+which,local(door,new THREE.Vector3(.71,0,.10)),2.10);
        add("fridge-"+which,local(door,new THREE.Vector3(.4,0,.05)),1.65);
      }
      // ドアを上階でも下階でも操作できる。床付近は冷蔵庫の前だけ。
      add("fridge-lower",local(fridgeGroup,new THREE.Vector3(0,-.82,.55)),1.8);
    }
    add("room-light",local(roomGroup,LIGHT_SWITCH_POS),1.8);
    if(entranceDoorPivot){
      add("entrance",local(entranceDoorPivot,entranceDoorPivot.userData.handle),2.0);
      add("entrance",local(entranceDoorPivot,new THREE.Vector3(-.65,.20,-.12)),1.6);
      add("entrance",local(roomGroup,new THREE.Vector3(4.25,.18,4.05)),1.6);
    }
    // タンスに乗って裾または横の布へ近づけば操作できる。
    for(const xx of [-1.25,0,1.25])add("curtain",local(roomGroup,new THREE.Vector3(xx,1.66,-3.98)),2.0);
    if(state.curtainOpen)for(const xx of [-.65,.65])add("window",local(roomGroup,new THREE.Vector3(xx,2.26,-4.18)),2.35);
    candidates.sort((a,b)=>a.d-b.d);
    if(candidates.length)state.interactionTarget=candidates[0].id;
  }
  const available = !!state.interactionTarget &&
    (state.interactionTarget !== "eat" || state.food > 0) &&
    (state.interactionTarget !== "drink" || state.waterSupply > 0);
  setGenericActionAvailable(available);
}

function isBirdInSink() {
  if (!sinkBasin || !birdRoot) return false;
  const box = new THREE.Box3().setFromObject(sinkBasin);
  const p = birdRoot.position;
  return p.x >= box.min.x + .04 && p.x <= box.max.x - .04 &&
    p.z >= box.min.z + .04 && p.z <= box.max.z - .04 &&
    Math.abs(p.y - box.max.y) <= .20;
}


function setGenericActionAvailable(available) {
  if(genericActionButton) genericActionButton.disabled=!available;
}

function hideActionButtons() {
  setGenericActionAvailable(false);
  for (const button of [DOM.eat, DOM.drink, DOM.sleep, DOM.wake, $("bath-button"), $("cage-door-button")]) {
    if (button) button.hidden = true;
  }
}


/* =========================================================
   28. アクション実行
========================================================= */

function performAction() {
  if (state.currentScreen !== "game-screen" || state.gamePaused || state.isDead || state.isBathing) return;
  if (state.isSleeping) { wakeBird(); return; }
  updateInteraction();
  switch (state.interactionTarget) {
    case "cage-door": toggleCageDoor(); break;
    case "eat":
    case "drink": startConsumption(state.interactionTarget); break;
    case "sleep": sleepBird(); break;
    case "bath": startBath(); break;
    case "stove":setStove(!state.stoveOn);addCommonMissionProgress("stove-use",1);saveGame();playSound("click");break;
    case "faucet":toggleFaucet();addCommonMissionProgress("faucet-use",1);saveGame();playSound("click");break;
    case "fridge-upper":case "fridge-lower":{
      const which=state.interactionTarget.split("-")[1],key=which==="upper"?"fridgeUpperOpen":"fridgeLowerOpen";
      const previous=state[key],actual=Math.abs(fridgeGroup.userData[which+"Door"].rotation.y)>.1;
      setFridgeDoor(!actual,which);
      const p=birdRoot.position;
      if(obstacles.some(o=>o.tag==="fridge-door"&&intersectsBody(p.x,p.z,p.y,o)))setFridgeDoor(previous,which);
      else{addCommonMissionProgress("fridge-use",1);saveGame();playSound("click");}
      break;
    }
    case "window":{
      const previous=state.windowOpen;setWindow(!previous);
      const p=birdRoot.position;
      if(obstacles.some(o=>o.tag==="window-pane"&&intersectsBody(p.x,p.z,p.y,o)))setWindow(previous);
      else{saveGame();playSound("click");}break;
    }

    case "room-light":setRoomLight(!state.roomLightOn);saveGame();playSound("click");break;
    case "entrance":if(state.owner.travelPhase)return;if(toggleSafeFurniture(setEntranceDoor,state.entranceDoorOpen,"entrance-door")){saveGame();playSound("click");}break;
    case "curtain":if(toggleSafeFurniture(setCurtain,state.curtainOpen,"curtain")){saveGame();playSound("click");}break;
  }
}

function startBath() {
  if (state.gamePaused || state.isBathing || !sinkWaterActive || !isBirdInSink() || !state.grounded) return;
  state.isBathing = true;
  addCommonMissionProgress("bath-five",1);
  state.bathRemaining = 2.6;
  state.water = Math.min(100, state.water + 18);
  hideActionButtons();
  startBathSound();
}

function stopBath() {
  state.isBathing = false;
  state.bathRemaining = 0;
  if (bathSource) {
    try { bathSource.stop(); } catch {}
    bathSource = null;
  }
}

// オリジナル効果音：ノイズを帯域フィルターで整え、細かい水しぶきの振幅変動を付ける。
function startBathSound() {
  initAudio();
  if (!audioContext || !seGain || state.settings.se <= 0 || bathSource) return;
  const sampleRate = audioContext.sampleRate;
  const duration = 2.6;
  const buffer = audioContext.createBuffer(1, Math.ceil(sampleRate * duration), sampleRate);
  const data = buffer.getChannelData(0);
  let fast = 0, slow = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / sampleRate;
    const white = Math.random() * 2 - 1;
    fast += (white - fast) * .30;
    slow += (white - slow) * .018;
    const splash = .24 + .64 * Math.pow(Math.abs(Math.sin(t * Math.PI * 5.8)), 2);
    const envelope = Math.min(1, t * 20, (duration - t) * 12);
    data[i] = (fast - slow) * splash * Math.max(0, envelope) * .8;
  }
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.connect(seGain);
  source.onended = () => { if (bathSource === source) bathSource = null; source.disconnect(); };
  bathSource = source;
  source.start();
}


const CONSUMPTION_ACTIONS = {
  eat: { meter: "hunger", supply: "food", duration: 1.8 },
  drink: { meter: "water", supply: "waterSupply", duration: 1.6 }
};
const CONSUMPTION_INTERVAL = 0.5;
const CONSUMPTION_RECOVERY = 2;

function startConsumption(action) {
  const { meter, supply, duration } = CONSUMPTION_ACTIONS[action];
  if (state.gamePaused || consumption || state[supply] <= 0 || state[meter] >= 100) return;

  consumption = { action, meter, supply, duration, elapsed: 0, recorded: false };
  state.isEating = action === "eat";
  state.isDrinking = action === "drink";
  state.gamePaused = true;

  animateBird(action, 0);
  playSound(action);
}

function clearConsumption() {
  consumption = null;
  state.isEating = false;
  state.isDrinking = false;
}

function updateConsumption(delta) {
  if (!consumption) return;

  const { action, meter, supply, duration, elapsed } = consumption;
  consumption.elapsed = Math.min(duration, elapsed + delta);
  const previousTicks = Math.floor((elapsed + 1e-9) / CONSUMPTION_INTERVAL);
  const currentTicks = Math.floor((consumption.elapsed + 1e-9) / CONSUMPTION_INTERVAL);
  const amount = Math.min((currentTicks - previousTicks) * CONSUMPTION_RECOVERY, state[supply], 100 - state[meter]);
  if (amount > 0) {
    state[supply] -= amount;
    state[meter] += amount;
    if (!consumption.recorded) {
      consumption.recorded = true;
      state.missionProgress[action]++;
      addCommonMissionProgress(action, 1);
    }
    updateHUD();
  }

  if (consumption.elapsed >= duration - 1e-9) {
    clearConsumption();
    state.gamePaused = state.currentScreen !== "game-screen" || !DOM.gameMenu.hidden;
  }
}


function sleepBird() {
  if (state.isSleeping || state.gamePaused || state.interactionTarget !== "sleep") return;

  state.isSleeping = true;
  const bed=cage.sleepPosition;
  const top=supportHeight(bed.x,bed.z,cage.floorY,.8);
  birdRoot.position.set(bed.x,top,bed.z);state.grounded=true;state.velocityY=0;
  addCommonMissionProgress("nap",1);
  resetDash();
  state.gamePaused = false;


  animateBird("sleep", 0);
  saveGame();
  hideActionButtons();
}


function wakeBird() {
  if (!state.isSleeping) return;

  state.isSleeping = false;
  animateBird("idle", 0);
  saveGame();
}


/* =========================================================
   29. 餌・水の補充
========================================================= */

function refillFood() {
  if (state.food >= 100) {
    return;
  }

  state.food = 100;
}


function refillWater() {
  if (state.waterSupply >= 100) {
    return;
  }

  state.waterSupply = 100;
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
  const radius = .43 * ROOM_SCALE;
  const world = roomGroup.localToWorld(new THREE.Vector3(localX, 0, localZ));
  const doorway=state.entranceDoorOpen&&!!state.owner.travelPhase&&localZ>=ENTRY.insideZ-.05&&localZ<=ENTRY.outsideZ+.15&&Math.abs(localX-ENTRY.x)<.24;
  if(Math.abs(localX)>roomSize.width/2-.1-.43||(!doorway&&Math.abs(localZ)>roomSize.depth/2-.1-.43))return false;
  for (const obstacle of obstacles) {
    // 薄い敷物は歩行可能。人の幅・全身の高さで家具との重なりを判定。
    if (obstacle.top <= .22) continue;
    if (intersectsBody(world.x, world.z, .03, obstacle, radius, 2.24 * 1.5 * ROOM_SCALE)) return false;
  }
  return true;
}

function nearestOwnerPoint(x, z) {
  if (ownerCanMoveTo(x, z)) return {x,z};
  for (let r = .15; r <= 5; r += .15) {
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI * 2 / 32;
      const xx = x + Math.cos(a) * r, zz = z + Math.sin(a) * r;
      if (ownerCanMoveTo(xx, zz)) return {x:xx,z:zz};
    }
  }
  return {x:0,z:0};
}

// 0.25単位グリッドの幅優先探索。椅子や机を直線ですり抜けず、通れる場所を経由する。
function planOwnerRoute(targetX, targetZ) {
  const cell = .25;
  const start = nearestOwnerPoint(state.owner.x, state.owner.z);
  state.owner.x = start.x; state.owner.z = start.z;
  const target = nearestOwnerPoint(targetX, targetZ);
  const key = (x,z) => `${x},${z}`;
  const point = (x,z) => ({x:x*cell,z:z*cell});
  const from = {x:Math.round(start.x / cell),z:Math.round(start.z / cell)};
  const goal = {x:Math.round(target.x / cell),z:Math.round(target.z / cell)};
  // スタート周囲で衝突しないグリッドを起点にする。
  const valid = (x,z) => ownerCanMoveTo(x*cell,z*cell);
  const clearSegment = (a,b) => {
    const n = Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.10));
    for(let i=1;i<=n;i++) if(!ownerCanMoveTo(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n)) return false;
    return true;
  };
  if (clearSegment(start,target)) return [target];
  let startCell = null;
  for(let r=0;r<=5 && !startCell;r++) {
    for(let dx=-r;dx<=r && !startCell;dx++) for(let dz=-r;dz<=r && !startCell;dz++) {
      const x=from.x+dx,z=from.z+dz;
      if(valid(x,z) && clearSegment(start,point(x,z))) startCell={x,z};
    }
  }
  if(!startCell) return [];
  const queue=[startCell], prev=new Map([[key(startCell.x,startCell.z),null]]);
  let end=startCell, best=Infinity;
  for(let i=0;i<queue.length;i++) {
    const cur=queue[i];
    const dist=Math.hypot(cur.x-goal.x,cur.z-goal.z);
    if(dist<best){best=dist;end=cur;}
    if(dist<=1 && clearSegment(point(cur.x,cur.z),target)){end=cur;break;}
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x=cur.x+dx,z=cur.z+dz,k=key(x,z);
      if(prev.has(k)||!valid(x,z)||!clearSegment(point(cur.x,cur.z),point(x,z)))continue;
      prev.set(k,cur);queue.push({x,z});
    }
  }
  const route=[];
  for(let cur=end;cur;cur=prev.get(key(cur.x,cur.z))) route.push(point(cur.x,cur.z));
  route.reverse();
  if(clearSegment(route.at(-1)||start,target))route.push(target);
  // 直線で到達できる経由点をまとめ、滑らかな歩き方にする。
  const smooth=[]; let anchor=start;
  for(let i=0;i<route.length;) {
    let j=route.length-1;
    while(j>i && !clearSegment(anchor,route[j])) j--;
    smooth.push(route[j]); anchor=route[j]; i=j+1;
  }
  return smooth;
}

function roomLocalPoint(group, local) {
  return roomGroup.worldToLocal(group.localToWorld(local.clone()));
}

function setOwnerAction(action) {
  const owner = state.owner;
  if (owner.action !== action && ownerPose!=="standing")clearOwnerSeatedPose();
  if(owner.action==="tv"&&action!=="tv")setTv(false);
  if(owner.action==="cook"&&action!=="cook"&&ownerHeldFood)ownerHeldFood.visible=false;
  owner.action = action;
  owner.lastActionChange = 0;
  ownerRoute = [];
  ownerRouteGoal = "";
  let point = {x:owner.x,z:owner.z};
  if(action === "cage") point = {x:0,z:1.27};
  else if(["kitchen","fill-sink","drain-sink"].includes(action)) {
    point = roomLocalPoint(kitchenGroup, kitchenGroup.userData.ownerSink);
  } else if(action === "fridge") point = roomLocalPoint(kitchenGroup, kitchenGroup.userData.ownerFridge);
  else if(["cook","turn-stove-off"].includes(action)) point=roomLocalPoint(kitchenGroup,kitchenGroup.userData.ownerStove);
  else if(action==="turn-faucet-off")point=roomLocalPoint(kitchenGroup,kitchenGroup.userData.ownerSink);
  else if(action==="turn-light-on")point={x:LIGHT_SWITCH_POS.x,z:3.64};
  else if(["tv","chair-phone","chair-meal"].includes(action)) point = {x:TV_CHAIR.approachX,z:TV_CHAIR.approachZ};
  else if(["bed","bed-phone","phone-call"].includes(action)) point = {x:BED_LAYOUT.approachX,z:BED_LAYOUT.approachZ};
  else if(action === "walk") point = {x:(Math.random()-.5)*7,z:(Math.random()-.5)*6};
  const valid = nearestOwnerPoint(point.x,point.z);
  owner.targetX=valid.x; owner.targetZ=valid.z;
}

function updateOwnerRoute(delta) {
  const owner = state.owner;
  const goal = `${owner.targetX.toFixed(3)},${owner.targetZ.toFixed(3)}`;
  if (ownerRouteGoal !== goal) {
    ownerRoute = planOwnerRoute(owner.targetX, owner.targetZ);
    ownerRouteGoal = goal;
  }
  let moved = false;
  let remaining = .70 * delta;
  while (ownerRoute.length && remaining > .00001) {
    const next = ownerRoute[0];
    const dx = next.x - owner.x, dz = next.z - owner.z;
    const dist = Math.hypot(dx,dz);
    if (dist < .005) {ownerRoute.shift();continue;}
    const step = Math.min(dist,remaining);
    const nx = owner.x + dx/dist*step, nz = owner.z + dz/dist*step;
    if (!ownerCanMoveTo(nx,nz)) {ownerRouteGoal="";ownerRoute=[];break;}
    owner.x=nx;owner.z=nz;
    ownerRoot.rotation.y = Math.atan2(-dx,-dz);
    moved=true; remaining-=step;
    if (step >= dist - .00001) ownerRoute.shift();
  }
  return moved;
}

function faceOwnerToward(local) {
  ownerRoot.rotation.y = Math.atan2(state.owner.x-local.x,state.owner.z-local.z);
}

function clearOwnerSeatedPose() {
  if(!ownerRoot)return;
  ownerPose="standing";
  if(ownerBlanket){ownerBlanket.visible=false;removeColliders("owner-blanket");}
  if(ownerPhone){ownerPhone.visible=false;ownerPhone.rotation.set(0,0,0);}
  if(tableMeal)tableMeal.visible=false;
  ownerRoot.userData.eyes?.forEach(e=>e.scale.y=1);
  if(ownerRoot.userData.head)ownerRoot.userData.head.rotation.set(0,0,0);
  ownerRoot.position.set(state.owner.x,0,state.owner.z);
  ownerRoot.rotation.x=ownerRoot.rotation.z=0;
  ownerRoot.userData.legPivots?.forEach(({pivot,knee})=>{
    pivot.rotation.x=0;
    if(knee)knee.rotation.x=0;
  });
  ownerRoot.userData.armPivots?.forEach(({pivot,elbow})=>{pivot.rotation.set(0,0,0);if(elbow)elbow.rotation.set(0,0,0);});
}

function seatOwnerForTv() {
  if(!ownerRoot||!tvChair)return;
  const seat=roomLocalPoint(tvChair,new THREE.Vector3(0,TV_CHAIR.seatY,0));
  ownerPose="seated";
  ownerRoot.position.set(seat.x,seat.y-.82*1.5+.06,seat.z);
  ownerRoot.rotation.set(0,CHAIR_ANGLE+Math.PI,0);
  if(ownerRoot.userData.head)ownerRoot.userData.head.rotation.y=state.owner.action==="tv"?THREE.MathUtils.clamp(Math.atan2(Math.sin(Math.atan2(seat.x-TV_POSITION.x,seat.z-TV_POSITION.z)-ownerRoot.rotation.y),Math.cos(Math.atan2(seat.x-TV_POSITION.x,seat.z-TV_POSITION.z)-ownerRoot.rotation.y)),-1.35,1.35):0;

  ownerRoot.userData.legPivots?.forEach(({pivot,knee})=>{
    pivot.rotation.x=Math.PI/2;
    if(knee)knee.rotation.x=-Math.PI/2;
  });
  ownerRoot.userData.armPivots?.forEach(({pivot})=>pivot.rotation.x=.45);
}

function lieOwnerInBed(){
  if(!ownerRoot||!bedGroup)return;
  ownerPose="sleeping";
  ownerRoot.position.set(BED_LAYOUT.x,.79+.25,BED_LAYOUT.z-BED_LAYOUT.length/2+.16);
  if(ownerBlanket&&!ownerBlanket.visible){ownerBlanket.visible=true;addMeshCollider(ownerBlanket,true,"owner-blanket");}
  ownerRoot.userData.eyes?.forEach(e=>e.scale.y=.08);
  ownerRoot.rotation.set(Math.PI/2,0,0);
  ownerRoot.userData.legPivots?.forEach(({pivot,knee})=>{pivot.rotation.x=0;if(knee)knee.rotation.x=0;});
  ownerRoot.userData.armPivots?.forEach(({pivot})=>pivot.rotation.x=0);
}
function seatOwnerOnBed(){
  ownerPose="seated";ownerRoot.position.set(BED_LAYOUT.x+.58,.86-.82*1.5+.06,BED_LAYOUT.z);
  ownerRoot.rotation.set(0,-Math.PI/2,0);
  ownerRoot.userData.legPivots.forEach(({pivot,knee})=>{pivot.rotation.x=Math.PI/2;knee.rotation.x=-Math.PI/2;});
}
function ownerNeedsSleep(){
  const h=getGameHour();return h>=23||h<7;
}
function startPetMotion(){
  if(!birdRoot||ownerPose!=="standing")return;
  const p=roomGroup.worldToLocal(birdRoot.position.clone());
  faceOwnerToward(p);
  ownerMotion={kind:"pet",time:0,duration:2.2};
  petCooldown=8;
}

function setStove(on){
  state.stoveOn=!!on;
  if(stoveFlames)stoveFlames.visible=state.stoveOn;
  if(stoveKnob)stoveKnob.rotation.z=on?-.85:0;
}
function setFaucet(on){
  state.faucetOn=!!on;
  if(faucetLever)faucetLever.rotation.z=on?.45:0;
  if(kitchenGroup?.userData.stream)kitchenGroup.userData.stream.visible=state.faucetOn;
}
function toggleFaucet(){
  setFaucet(!(kitchenGroup?.userData.stream?.visible||state.faucetOn));
  if(state.faucetOn&&!sinkWaterActive){
    setSinkWater(true);
    state.sinkFilledAt=state.gameMinutes;
    state.sinkDrainAt=state.gameMinutes+1440;
  }
}
function setFridgeVisual(upper=state.fridgeUpperOpen,lower=state.fridgeLowerOpen){
  if(!fridgeGroup)return;
  fridgeGroup.userData.upperDoor.rotation.y=upper?-Math.PI/2:0;
  fridgeGroup.userData.lowerDoor.rotation.y=lower?-Math.PI/2:0;
  updateFridgeColliders();
}
function setFridgeDoor(open,which="both"){
  if(which!=="lower")state.fridgeUpperOpen=!!open;
  if(which!=="upper")state.fridgeLowerOpen=!!open;
  state.fridgeDoorOpen=state.fridgeUpperOpen||state.fridgeLowerOpen;
  setFridgeVisual();
}
function setWindow(open){
  state.windowOpen=!!open;
  if(!windowSky)return;
  windowSky.visible=!open;
  windowSky.userData.bars?.forEach(m=>m.visible=!open);
  for(let i=obstacles.length-1;i>=0;i--)if(obstacles[i].tag==="window-pane")obstacles.splice(i,1);
  if(!open)addMeshCollider(windowSky,false,"window-pane");
}

function setSinkWater(active) {
  sinkWaterActive = !!active;
  if (kitchenGroup?.userData.sinkWater) kitchenGroup.userData.sinkWater.visible = sinkWaterActive;
  if (!sinkWaterActive) stopBath();
}

function startOwnerMotion(kind) {
  ownerMotion = {kind, time:0, duration:kind === "fridge" ? 1.8 : 2.2};
  state.owner.lastActionChange = 0;
  if(["turn-stove-off","turn-faucet-off","turn-light-on"].includes(kind)){
    const target=kind==="turn-light-on"?LIGHT_SWITCH_POS:roomLocalPoint(kitchenGroup,kind==="turn-stove-off"?kitchenGroup.userData.stoveControl:kitchenGroup.userData.sinkCenter);
    faceOwnerToward(target);ownerMotion.duration=1.15;
  } else if (kind === "fill-sink" || kind === "drain-sink") {
    faceOwnerToward(roomLocalPoint(kitchenGroup,kitchenGroup.userData.sinkCenter));
    if (kind === "fill-sink") {
      state.sinkFilledAt = state.gameMinutes;
      state.sinkDrainAt = state.sinkFilledAt + 1440;
      setSinkWater(true);
      kitchenGroup.userData.stream.visible = true;
      saveGame();
    } else {
      setFaucet(false);setSinkWater(false);
      state.sinkDrainAt=null;
      saveGame();
    }
  } else if (kind === "fridge") {
    faceOwnerToward(roomLocalPoint(kitchenGroup,kitchenGroup.userData.ownerFridge));
    setFridgeVisual(true,state.fridgeLowerOpen);prepareOwnerMeal(true);
    ownerHeldFood.material.color.setHex([0xb5a26a,0xd69673,0x80aa60][Math.floor(Math.random()*3)]);ownerHeldFood.visible=true;
  } else if(kind==="cook"){
    faceOwnerToward(roomLocalPoint(kitchenGroup,new THREE.Vector3(.57,1.5,0)));
    prepareOwnerMeal();ownerHeldFood.visible=false;ownerPan.visible=true;setStove(true);
    addLocalCollider(ownerPan,.45,.09,.45,0,0,0,true,"owner-pan");
    ownerMotion.duration=6;
  } else if(["bed-phone","phone-call","chair-phone","chair-meal"].includes(kind)){
    if(kind==="bed-phone"||kind==="phone-call")seatOwnerOnBed();else seatOwnerForTv();
    ownerMotion.duration=8+Math.random()*5;
    if(kind==="chair-meal"){prepareOwnerMeal();tableMeal.visible=true;}else ownerPhone.visible=true;
  }
}

function finishOwnerMotion() {
  clearOwnerSeatedPose();
  if(kitchenGroup?.userData.stream) kitchenGroup.userData.stream.visible=state.faucetOn;
  if(fridgeGroup) setFridgeVisual();
  if(ownerPan?.visible){ownerPan.visible=false;removeColliders("owner-pan");if(ownerMotion?.kind==="cook")setStove(false);}
  if(ownerHeldFood)ownerHeldFood.visible=false;
  ownerMotion=null;
}

function expireSinkOffline() {
  if(sinkWaterActive && Number.isFinite(state.sinkDrainAt) && state.gameMinutes >= state.sinkDrainAt) {
    setFaucet(false);setSinkWater(false);
    state.sinkDrainAt=null;
    return true;
  }
  return false;
}

function ownerTravelWalk(delta,targetZ){
  const owner=state.owner;
  const dz=targetZ-owner.z;
  const step=Math.sign(dz)*Math.min(Math.abs(dz),.84*delta);
  if(Math.abs(step)>0&&ownerCanMoveTo(ENTRY.x,owner.z+step)){
    owner.x=ENTRY.x;owner.z+=step;ownerRoot.rotation.y=dz>0?Math.PI:0;
  }
  ownerRoot.position.set(owner.x,0,owner.z);
  ownerWalkPose(Math.abs(step)>.00001);
  return Math.abs(owner.z-targetZ)<.008;
}
function ownerWalkPose(moving){
  const phase=performance.now()/1000*7.5;
  ownerRoot.userData.legPivots?.forEach(({pivot,side,knee})=>{pivot.rotation.x=moving?Math.sin(phase+(side<0?Math.PI:0))*.43:0;if(knee)knee.rotation.x=0;});
  ownerRoot.userData.armPivots?.forEach(({pivot,elbow,side})=>{pivot.rotation.x=moving?Math.sin(phase+(side<0?Math.PI:0))*.35:0;if(elbow)elbow.rotation.x=0;});
}
function closeOwnerEntrance(){
  if(!birdRoot){setEntranceDoor(false);return;}
  // インコが扉の中にいるときは閉じ込めず、開けたままにする。
  toggleSafeFurniture(setEntranceDoor,true,"entrance-door");
}
function updateOwnerTravel(delta,wantOutside){
  const owner=state.owner;
  if(!owner.travelPhase){
    if(wantOutside&&!owner.outside){
      finishOwnerMotion();setOwnerAction("leave-home");
      owner.travelPhase="to-door";owner.targetX=ENTRY.x;owner.targetZ=ENTRY.insideZ;ownerRouteGoal="";
    }else if(!wantOutside&&owner.outside){
      owner.travelPhase="returning";ownerRoot.visible=true;setEntranceDoor(true);
      ownerRoot.position.set(owner.x,0,owner.z);
    }else if(owner.outside){ownerRoot.visible=false;return true;}else return false;
  }
  if(owner.travelPhase==="to-door"){
    ownerRoot.visible=true;
    const moved=updateOwnerRoute(delta);ownerRoot.position.set(owner.x,0,owner.z);ownerWalkPose(moved);
    if(Math.hypot(owner.x-ENTRY.x,owner.z-ENTRY.insideZ)<.035){
      owner.x=ENTRY.x;owner.z=ENTRY.insideZ;setEntranceDoor(true);owner.travelPhase="leaving";
    }
  }else if(owner.travelPhase==="leaving"){
    if(!state.entranceDoorOpen)setEntranceDoor(true);
    if(ownerTravelWalk(delta,ENTRY.outsideZ)){
      owner.outside=true;ownerRoot.visible=false;closeOwnerEntrance();owner.travelPhase=null;owner.action="idle";
    }
  }else if(owner.travelPhase==="returning"){
    if(!state.entranceDoorOpen)setEntranceDoor(true);ownerRoot.visible=true;
    if(ownerTravelWalk(delta,ENTRY.insideZ)){
      owner.outside=false;owner.travelPhase=null;closeOwnerEntrance();setOwnerAction("idle");
    }
  }
  updateDayNightLighting();return true;
}
function updateOwner(delta) {
  if(!ownerRoot || !state.gameStarted || state.isDead)return;
  const owner=state.owner;
  const hour=getGameHour(), weekend=isWeekend();
  petCooldown=Math.max(0,petCooldown-delta);
  const sleepTime=ownerNeedsSleep();
  const scheduledAway=weekend ? hour>=13&&hour<15 : hour>=8&&hour<18;
  const dueSoon= sinkWaterActive&&Number.isFinite(state.sinkDrainAt)&&state.sinkDrainAt-state.gameMinutes<=30;
  const safetyActions=["turn-stove-off","turn-faucet-off","turn-light-on"];
  const dark=!state.roomLightOn&&(hour>=18||hour<7||!state.curtainOpen);
  const priority=!owner.outside&&!owner.travelPhase?(state.stoveOn&&ownerMotion?.kind!=="cook"?"turn-stove-off":state.faucetOn?"turn-faucet-off":dark&&!sleepTime?"turn-light-on":null):null;
  const safetyActive=safetyActions.includes(owner.action)&&!!ownerMotion;
  if(priority&&!safetyActive&&owner.action!==priority){finishOwnerMotion();setOwnerAction(priority);}
  const safetyPending=!!priority||safetyActive;
  if(!safetyPending&&updateOwnerTravel(delta,scheduledAway&&!sleepTime&&!dueSoon))return;
  if(sleepTime&&!safetyPending){
    if(Number.isFinite(state.sinkDrainAt)&&state.gameMinutes>=state.sinkDrainAt){
      setFaucet(false);setSinkWater(false);state.sinkDrainAt=null;saveGame();
    }
    if(owner.action!=="bed"){
      if(ownerMotion)finishOwnerMotion();
      setOwnerAction("bed");
    }
    if(ownerPose==="sleeping"){lieOwnerInBed();updateDayNightLighting();return;}
    const moving=updateOwnerRoute(delta);
    ownerRoot.position.set(owner.x,0,owner.z);
    const phase=performance.now()/1000*7.5;
    ownerRoot.userData.legPivots?.forEach(({pivot,side})=>pivot.rotation.x=moving?Math.sin(phase+(side<0?Math.PI:0))*.48:0);
    ownerRoot.userData.armPivots?.forEach(({pivot,side})=>pivot.rotation.x=moving?Math.sin(phase+(side<0?Math.PI:0))*.38:0);
    if(Math.hypot(owner.targetX-owner.x,owner.targetZ-owner.z)<.17)lieOwnerInBed();
    updateDayNightLighting();return;
  }
  if(owner.action==="bed"){clearOwnerSeatedPose();setOwnerAction("idle");}
  // 排水の30ゲーム分前から流し台に向かい、前日と同じゲーム内時刻を優先。
  const untilDrain=Number.isFinite(state.sinkDrainAt) ? state.sinkDrainAt-state.gameMinutes : Infinity;
  const drainPending=sinkWaterActive && untilDrain<=30;
  if(drainPending && !safetyPending && owner.action!=="drain-sink") {
    finishOwnerMotion();
    setOwnerAction("drain-sink");
  }
  ownerRoot.visible=true;
  updateDayNightLighting();

  if(ownerMotion) {
    ownerMotion.time+=delta;
    const phase=ownerMotion.time * 9;
    if(safetyActions.includes(ownerMotion.kind)){
      ownerRoot.userData.armPivots.forEach(({pivot,elbow,side})=>{pivot.rotation.x=side>0?.9+.15*Math.sin(phase):.1;if(elbow)elbow.rotation.x=side>0?.25:0;});
      if(ownerMotion.time>=ownerMotion.duration){
        const kind=ownerMotion.kind;
        if(kind==="turn-stove-off")setStove(false);else if(kind==="turn-faucet-off")setFaucet(false);else setRoomLight(true);
        finishOwnerMotion();setOwnerAction("idle");saveGame();
      }
      return;
    }
    if(ownerMotion.kind==="pet"){
      ownerRoot.position.y=-.16;
      ownerRoot.userData.armPivots?.forEach(({pivot,side})=>pivot.rotation.x=side>0?1.10+Math.sin(phase)*.23:.12);
      ownerRoot.userData.legPivots?.forEach(({pivot,knee})=>{pivot.rotation.x=.25;if(knee)knee.rotation.x=-.5;});
      if(ownerMotion.time>=ownerMotion.duration){finishOwnerMotion();setOwnerAction("idle");}
      return;
    }
    if(["bed-phone","phone-call","chair-phone","chair-meal"].includes(ownerMotion.kind)){
      const kind=ownerMotion.kind;
      ownerRoot.userData.armPivots.forEach(({pivot,elbow,side})=>{
        const phoneView=kind==="bed-phone"||kind==="chair-phone";
        pivot.rotation.x=kind==="phone-call"?(side>0?1.25:.10):kind==="chair-meal"?(side>0?.5+.33*Math.max(0,Math.sin(phase*.32)):.25):(side>0?.25:.20);
        pivot.rotation.z=phoneView?-side*.18:kind==="phone-call"&&side>0?-.30:0;
        if(elbow)elbow.rotation.x=kind==="phone-call"&&side>0?1.5:kind==="chair-meal"&&side>0?.60+.45*Math.max(0,Math.sin(phase*.32)):phoneView?.73+Math.sin(phase)*.035:0;
        if(phoneView&&side===1&&ownerPhone)ownerPhone.rotation.set(-1.55,Math.PI,0);
      });
      if(ownerRoot.userData.head)ownerRoot.userData.head.rotation.x=(kind==="bed-phone"||kind==="chair-phone")?-.43:kind==="chair-meal"?-.16:0;
      if(ownerMotion.time>=ownerMotion.duration){finishOwnerMotion();setOwnerAction("idle");}
      return;
    }
    ownerRoot.userData.armPivots?.forEach(({pivot,side})=>{
      pivot.rotation.x = side>0 ? .9 + Math.sin(phase)*.20 : .28;
    });
    ownerRoot.userData.legPivots?.forEach(({pivot})=>pivot.rotation.x=0);
    if(ownerMotion.time>=ownerMotion.duration) {
      const kind=ownerMotion.kind;finishOwnerMotion();
      if(kind==="fridge"&&Math.random()<.72){setOwnerAction("cook");ownerHeldFood.visible=true;}
      else if(kind==="cook")setOwnerAction("chair-meal");
      else setOwnerAction("idle");
    }
    return;
  }

  owner.lastActionChange=(owner.lastActionChange||0)+delta;
  const arrivedBeforeStep=Math.hypot(owner.targetX-owner.x,owner.targetZ-owner.z)<.17;
  if(owner.lastActionChange>=10 && !safetyPending && !drainPending && !["drain-sink","cook"].includes(owner.action) &&
    (owner.action==="idle" || arrivedBeforeStep || owner.lastActionChange>=35)) {
    const actions=["idle","walk","kitchen","cage","fridge","tv","bed-phone","phone-call","chair-phone","chair-meal"];
    if(!sinkWaterActive)actions.push("fill-sink");
    if(state.tvOn)setTv(false);
    setOwnerAction(actions[Math.floor(Math.random()*actions.length)]);
  }

  if(owner.action==="tv"&&ownerPose==="seated"){seatOwnerForTv();if(!state.tvOn)setTv(true);return;}
  const moved = updateOwnerRoute(delta);
  ownerRoot.position.set(owner.x,0,owner.z);
  const phase=performance.now()/1000*7.5;
  ownerRoot.userData.armPivots?.forEach(({pivot,side})=>pivot.rotation.x=moved?Math.sin(phase+(side<0?Math.PI:0))*.48:0);
  ownerRoot.userData.legPivots?.forEach(({pivot,side})=>pivot.rotation.x=moved?Math.sin(phase+(side<0?Math.PI:0))*.32:0);
  const p=ownerRoot.getWorldPosition(new THREE.Vector3());
  if(!backgroundSimulating&&owner.action==="walk"&&moved&&distanceXZ(p,birdRoot.position)<.42&&birdRoot.position.y<.25) {
    endLife("accident");return;
  }
  if(!safetyPending&&!drainPending&&!backgroundSimulating&&["idle","walk","kitchen"].includes(owner.action)&&petCooldown<=0&&
    distanceXZ(p,birdRoot.position)<3.5&&birdRoot.position.y<8&&Math.random()<delta*.30){
    startPetMotion();return;
  }
  const atTarget=Math.hypot(owner.targetX-owner.x,owner.targetZ-owner.z)<.17;
  if(safetyPending){
    if(atTarget&&safetyActions.includes(owner.action))startOwnerMotion(owner.action);
    return;
  }
  if(!moved&&ownerPose==="standing"&&ownerRoot.userData.head&&birdRoot){
    const head=ownerRoot.userData.head,local=ownerRoot.worldToLocal(birdRoot.position.clone());
    const dx=local.x-head.position.x,dz=local.z-head.position.z,dy=local.y-head.position.y-.25;
    const close=Math.hypot(dx,dz)<1.05;
    head.rotation.y=close?THREE.MathUtils.clamp(Math.atan2(-dx,-dz),-1.4,1.4):0;
    head.rotation.x=close?THREE.MathUtils.clamp(Math.atan2(dy,Math.hypot(dx,dz)),-.65,.40):0;
  }else if(ownerRoot.userData.head&&ownerPose==="standing")ownerRoot.userData.head.rotation.set(0,0,0);
  // 到達できなかった場合も排水時刻を過ぎた水は残さない。モーションは到達後に行う。
  if(drainPending && untilDrain<=0) {
    setFaucet(false);setSinkWater(false);
    state.sinkDrainAt=null;
    if(atTarget)startOwnerMotion("drain-sink");
    else { saveGame(); }
    return;
  }
  if(!atTarget)return;
  if(owner.action==="drain-sink" && !sinkWaterActive) {startOwnerMotion("drain-sink");return;}
  if(owner.action==="fill-sink"&&!sinkWaterActive) {startOwnerMotion("fill-sink");return;}
  if(owner.action==="fridge") {startOwnerMotion("fridge");return;}
  if(["cook","bed-phone","phone-call","chair-phone","chair-meal"].includes(owner.action)){startOwnerMotion(owner.action);return;}
  if(owner.action==="cage") {refillFood();refillWater();setOwnerAction("idle");return;}
  if(owner.action==="tv") {
    seatOwnerForTv();
    if(!state.tvOn){setTv(true);owner.lastActionChange=0;}
    return;
  }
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
  if(windowBackdrop)windowBackdrop.material.color.setHex(skyColor);
  if(scene?.background?.setHex)scene.background.setHex(skyColor);
  const daylight = (night ? 0.22 : (dawn || dusk ? 0.72 : 1.0))*(state.curtainOpen?1:.65);
  mainSun.intensity = daylight * (away ? 0.78 : 0.92);
  ambientLight.intensity = (night ? .26 : (away ? 1.05 : 1.35))+(state.roomLightOn?.60:0);
  mainSun.color.setHex(night ? 0x9bb7ef : (dawn || dusk ? 0xffc28f : 0xfff3d6));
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
    { id:"christmas-login", title:"メリークリスマス！", description:"12月中に初めてゲーム画面を開く", target:1 },
    {
      id: "secret",
      title: "秘密のミッション",
      description: "特別な条件を見つけよう",
      target: 1
    }
  ]
};

MISSIONS.survival.push({id:"survive14",title:"ふたりの2週間",description:"14日生きる",target:14},{id:"survive60",title:"季節を越えて",description:"60日生きる",target:60});
MISSIONS.action.push(
 {id:"eat-ten",title:"食いしん坊",description:"食事を10回する",target:10},
 {id:"drink-ten",title:"水分補給マスター",description:"水を10回飲む",target:10},
 {id:"jump-more",title:"空への一歩",description:"ジャンプを25回する",target:25},
 {id:"bath-five",title:"水浴び大好き",description:"水浴びを5回する",target:5},
 {id:"nap",title:"お昼寝上手",description:"ベッドで3回眠る",target:3},
 {id:"fridge-use",title:"冷蔵庫探検",description:"冷蔵庫を5回操作する",target:5},
 {id:"faucet-use",title:"水道の達人",description:"蛇口を5回操作する",target:5},
 {id:"stove-use",title:"キッチン探検",description:"コンロを5回操作する",target:5});
function checkMissions() {
  if (state.lifeDays >= 7) state.missionProgress.survive7 = true;
  if (state.lifeDays >= 30) state.missionProgress.survive30 = true;
  if (state.lifeDays >= 365) state.missionProgress.survive365 = true;
  markCommonMissionProgress();


}


function updateMissionList() {
  const list=$("mission-list");
  if (!list) return;
  list.replaceChildren();
  for (const mission of MISSIONS[state.activeMissionCategory] || []) {
    const item=document.createElement("div");
    item.className="mission-item";
    const progress=Number(outfitCommon.progress[mission.id] || 0);
    const completed=!!outfitCommon.completed[mission.id];
    const reward=missionReward(mission.id);
    item.innerHTML=`<h3>${mission.title}</h3><p>${mission.description}</p><p>${completed?"達成！":`${Math.min(progress,mission.target)} / ${mission.target}`}${reward? ` ／ 報酬 ${reward}コイン` : ""}</p><div class="mission-progress"><div class="mission-progress-fill" style="width:${Math.min(100,progress/mission.target*100)}%"></div></div>`;
    list.appendChild(item);
  }
  if ($("mission-coins")) $("mission-coins").textContent=`所持コイン：${outfitCommon.coins}`;
}


/* =========================================================
   32. 図鑑
========================================================= */

function updateEncyclopedia() {
  const list=$("encyclopedia-list");if(!list)return;
  list.replaceChildren();
  const records=loadRecords().slice().reverse();
  const causes={starvation:"空腹",dehydration:"水不足",accident:"事故",escape:"脱走",yakitori:"やきとり","old-age":"老衰"};
  const select=record=>{
    if(!encyclopediaScene)return;
    if(encyclopediaBird)encyclopediaScene.remove(encyclopediaBird);
    encyclopediaBird=createBirdModel(record.birdType);encyclopediaScene.add(encyclopediaBird);
    applyEquippedOutfit(encyclopediaBird.userData,record.outfitId,true);
  };
  list.style.gridTemplateColumns="repeat(2,minmax(0,1fr))";
  if(!records.length){
    const msg=document.createElement("p");msg.textContent="まだ記録されたインコはいません。";list.appendChild(msg);
    if(encyclopediaScene&&encyclopediaBird){encyclopediaScene.remove(encyclopediaBird);encyclopediaBird=null;}return;
  }
  for(const record of records){
    const card=document.createElement("button");card.type="button";card.className="bird-card";
    const type=BIRD_TYPES.find(b=>b.id===record.birdType);
    const age=Math.max(0,Math.floor(Number(record.ageDays)||0));
    const outfit=OUTFIT_DEFINITIONS.find(o=>o.id===record.outfitId);
    for(const [cls,str] of [["bird-card-name",record.birdName||"インコ"],["bird-card-status",(type?.name||"不明")+" ／ "+Math.floor(age/365)+"歳 "+age%365+"日"],["bird-card-status","生存日数："+(record.lifeDays??"不明")+"日"],["bird-card-status","死因："+(causes[record.cause]||record.cause||"不明")],["bird-card-status","着せ替え："+(outfit?.name||"なし・記録なし")]]){
      const span=document.createElement("span");span.className=cls;span.textContent=str;card.appendChild(span);
    }
    card.addEventListener("click",()=>{select(record);for(const c of list.children)c.classList.toggle("selected",c===card);});list.appendChild(card);
  }
  select(records[0]);list.children[0].classList.add("selected");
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
  if ($("camera-mode")) $("camera-mode").value=state.settings.cameraMode;
  if ($("debug-setting")) $("debug-setting").hidden=!DEVELOPMENT_BUILD;
  if ($("debug-mode")) $("debug-mode").checked=DEVELOPMENT_BUILD && !!state.settings.debugMode;
}


function initSettings() {
  $("camera-mode").addEventListener("change", () => {
    state.settings.cameraMode=$("camera-mode").value === "first" ? "first" : "third";
    saveSettings();
    if (state.gameStarted) saveGame();
    updateCamera();
  });
  $("debug-mode").addEventListener("change", () => {
    state.settings.debugMode=DEVELOPMENT_BUILD && $("debug-mode").checked;
    saveSettings();
    updateSettingsUI();
  });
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
  if (state.gamePaused || state.isDead) return;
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

let dismissActiveConfirm=null;
function dismissConfirmDialog(){
  if(dismissActiveConfirm)dismissActiveConfirm();
  else if($("confirm-dialog"))$("confirm-dialog").hidden=true;
}
function showConfirm(message,onConfirm){
  dismissConfirmDialog();
  const dialog=$("confirm-dialog"),ok=$("confirm-ok"),cancel=$("confirm-cancel");
  $("confirm-message").textContent=message;
  dialog.hidden=false;
  const close=()=>{
    dialog.hidden=true;
    ok.removeEventListener("click",confirmHandler);
    cancel.removeEventListener("click",cancelHandler);
    if(dismissActiveConfirm===close)dismissActiveConfirm=null;
  };
  const confirmHandler=()=>{close();onConfirm?.();};
  const cancelHandler=()=>close();
  dismissActiveConfirm=close;
  ok.addEventListener("click",confirmHandler);
  cancel.addEventListener("click",cancelHandler);
}

/* =========================================================
   38. ボタンイベント
========================================================= */

function initButtons() {
  $("new-game-button").addEventListener("click", () => {
    initAudio();
    if (findFreeSlot() === null) { showNotification("セーブデータがいっぱいです。つづきからで削除できます。"); return; }
    state.selectedBirdId = "budgie-green-yellow";
    showScreen("bird-select-screen");
  });

  $("continue-button").addEventListener("click", () => {
    initAudio();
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

    if(!bird)return;
    if(!bird.unlocked){
      if(outfitCommon.coins>=bird.price)showConfirm(bird.name+"を"+bird.price+"コインで解放する？",()=>unlockBird(bird));
      return;
    }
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

  const birdList=$("bird-list");
  birdList.replaceChildren();
  const balance=document.createElement("span");balance.id="bird-select-coins";balance.textContent="所持コイン："+outfitCommon.coins;
  birdList.parentElement.insertBefore(balance,birdList);
  for(const bird of SELECTABLE_BIRDS){
    const card=document.createElement("button");card.type="button";card.className="bird-card";card.dataset.birdId=bird.id;
    const swatch=document.createElement("span");swatch.className="bird-card-preview bird-color-swatch";
    swatch.style.backgroundColor="#"+bird.body.toString(16).padStart(6,"0");swatch.style.borderTopColor="#"+bird.head.toString(16).padStart(6,"0");
    const title=document.createElement("span");title.className="bird-card-name";title.textContent=bird.name;
    const status=document.createElement("span");status.className="bird-card-status";
    card.append(swatch,title,status);birdList.appendChild(card);
    card.addEventListener("click",()=>{state.selectedBirdId=bird.id;updateBirdSelectionUI();});
  }


  document.querySelectorAll(".save-load-button").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.slot) - 1;
      loadGame(index);
    });
  });

  document.querySelectorAll(".save-delete-button").forEach(button => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.slot) - 1;
      if (!saveSlots[index]) return;
      const data=saveSlots[index];
      showConfirm(`「${data.birdName || "インコ"}」のセーブデータを削除する？この操作は元に戻せません。`, () => {
        if (state.selectedSlot === index) {
          state.gameStarted=false;
          state.selectedSlot=null;
          clearConsumption();
        }
        saveSlots[index]=null;
        saveAllSlots();
        updateSaveSlotsUI();
        showNotification("セーブデータを削除しました。");
      });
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
  DOM.gameMenu.addEventListener("click",event=>{if(event.target===DOM.gameMenu)closeGameMenu();});
  document.addEventListener("pointerdown",event=>{
    const panel=$("outfit-panel");
    if(!panel.hidden&&$("confirm-dialog").hidden&&!panel.contains(event.target)&&!$("outfit-open-button").contains(event.target)){
      panel.hidden=true;state.gamePaused=state.isDead||!!endingTransition||state.isEating||state.isDrinking;resetInputs();
      event.preventDefault();event.stopPropagation();
    }
  },true);

  $("manual-save-button").addEventListener("click", () => {
    saveGame(true);
  });

  $("return-title-button").addEventListener("click", () => {
    showConfirm(
      "タイトルに戻りますか？",
      () => {
        saveGame();
        stopBath();
        state.gameStarted=false;
        state.selectedSlot=null;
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
        closeGameMenu();
      }
    );
  });

  // 行動名のポップアップは廃止。PCはK、スマホは固定の○ボタンで全アクション。
  genericActionButton = document.createElement("button");
  genericActionButton.id = "generic-action-button";
  genericActionButton.type = "button";
  genericActionButton.className = "jump-button";
  genericActionButton.textContent = "○";
  genericActionButton.setAttribute("aria-label","アクション");
  genericActionButton.disabled = true;
  $("interaction-area").hidden = true;
  genericActionButton.style.width = "58px";
  genericActionButton.style.height = "58px";
  genericActionButton.style.flexShrink = "0";
  bindMobileTap(genericActionButton,performAction);
  const mobile=$("mobile-controls"),jumpControl=$("jump-button");
  const rightControls=document.createElement("div");rightControls.id="mobile-right-controls";
  const dashButton=document.createElement("button");
  dashButton.id="mobile-dash-button";dashButton.type="button";dashButton.className="mobile-dash-button";
  dashButton.setAttribute("aria-label","ダッシュ切り替え");
  dashButton.setAttribute("aria-pressed","false");dashButton.textContent="ダッシュ";
  bindMobileTap(dashButton,()=>{if(!state.gamePaused&&!state.isDead)setMobileDash(!state.mobileDashEnabled);});
  rightControls.append(dashButton,genericActionButton,jumpControl);
  mobile.appendChild(rightControls);
  syncMobileDashButton();
  $("pc-controls-help").textContent="WASD：移動・2度押しでダッシュ　Space / J：ジャンプ　K：アクション";

  $("eat-button").addEventListener("click", performAction);
  $("drink-button").addEventListener("click", performAction);
  $("sleep-button").addEventListener("click", performAction);
  $("wake-button").addEventListener("click", performAction);

  $("bath-button").addEventListener("click", performAction);
  $("cage-door-button").addEventListener("click", performAction);
  const jumpButton=$("jump-button");
  jumpButton.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    jumpButton.setPointerCapture(event.pointerId);
    state.keys.j=true;
    jump();
  });
  const endJump=()=>{state.keys.j=false;};
  jumpButton.addEventListener("pointerup",endJump);
  jumpButton.addEventListener("pointercancel",endJump);
  jumpButton.addEventListener("lostpointercapture",endJump);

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
    showScreen(state.isDead?"ending-screen":"game-screen");
  });

  $("missions-back").addEventListener("click", () => {
    showScreen("game-screen");
  });

  $("ending-record-button").textContent="飼育記録を見る";
  $("ending-record-button").addEventListener("click",()=>showScreen("encyclopedia-screen"));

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

      const target = new THREE.Vector3(0, .9 * BIRD_SCALE, 0);
      const offset = previewRenderer.camera.position.clone().sub(target);
      offset.setLength(THREE.MathUtils.clamp(offset.length()-difference*.010,1.7,5));
      previewRenderer.camera.position.copy(target.add(offset));
      previewRenderer.camera.lookAt(0,.9*BIRD_SCALE,0);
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

  endingCamera.position.set(0, 2 * BIRD_SCALE, 5 * BIRD_SCALE);
  endingCamera.lookAt(0, 0.8 * BIRD_SCALE, 0);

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

function beginCinematicEnding(cause){
  if(state.isDead||endingTransition)return;
  dismissConfirmDialog();
  DOM.gameMenu.hidden=true;$("outfit-panel").hidden=true;$("christmas-dialog").hidden=true;
  if(state.currentScreen!=="game-screen")showScreen("game-screen");
  endingTransition={cause,elapsed:0,animationTime:performance.now()/1000};resetInputs();stopBath();state.gamePaused=true;
  if(!whiteout){whiteout=document.createElement("div");whiteout.style.cssText="position:fixed;inset:0;background:#fff;opacity:0;pointer-events:auto;z-index:99999;";DOM.game.appendChild(whiteout);}
  whiteout.style.display="block";whiteout.style.opacity="0";
}
function updateBirdHazards(delta,timestamp){
  const p=birdRoot.position;
  if(Math.abs(p.z)>27.4){beginCinematicEnding("escape");return;}
  const local=kitchenGroup.worldToLocal(p.clone());
  const onStove=state.stoveOn&&state.grounded&&Math.abs(local.x-.57)<.43&&Math.abs(local.z)<.34&&local.y>=1.54&&local.y<1.98;
  let justIgnited=false;
  if(!state.burning){
    state.hotSeconds=onStove?state.hotSeconds+delta:0;
    if(state.hotSeconds>=3-1e-5){state.burning=true;state.burnSeconds=0;state.wetSeconds=0;state.burnWaterCharge=0;justIgnited=true;saveGame();}
  }
  if(!state.burning){if(birdFire)birdFire.visible=false;return;}
  if(!birdFire){
    birdFire=new THREE.Group();birdRoot.add(birdFire);
    for(let i=0;i<9;i++){const a=i*Math.PI*2/9;const flame=new THREE.Mesh(new THREE.ConeGeometry(.15,.55,7),new THREE.MeshBasicMaterial({color:i%2?0xffa42c:0xf46629,transparent:true,opacity:.78}));flame.position.set(Math.cos(a)*.4,.7+Math.sin(i)*.19,Math.sin(a)*.35);birdFire.add(flame);}
  }
  birdFire.visible=true;birdFire.children.forEach((flame,i)=>flame.scale.y=.7+.32*Math.sin(timestamp*.014+i));
  const inWater=sinkWaterActive&&isBirdInSink();
  const inStream=!!kitchenGroup.userData.stream.visible&&Math.abs(local.x+.45)<.12&&Math.abs(local.z+.025)<.12&&local.y<=1.63&&local.y+BIRD_HEIGHT/ROOM_SCALE>1.28;
  state.wetSeconds=inWater||inStream?state.wetSeconds+delta:0;
  if(!justIgnited){state.burnSeconds+=delta;state.burnWaterCharge+=delta;while(state.burnWaterCharge>=.5-1e-7){state.burnWaterCharge=Math.max(0,state.burnWaterCharge-.5);state.water=Math.max(0,state.water-5);}}
  if(state.wetSeconds>=3-1e-5){state.burning=false;state.hotSeconds=state.burnSeconds=state.wetSeconds=state.burnWaterCharge=0;birdFire.visible=false;saveGame();return;}
  if(state.burnSeconds>=10-1e-5)beginCinematicEnding("yakitori");
}
function gameLoop(timestamp) {
  requestAnimationFrame(gameLoop);

  if (!state.lastFrameTime) {
    state.lastFrameTime = timestamp;
  }

  const realDelta=Math.max(0,(timestamp-state.lastFrameTime)/1000);
  const delta=Math.min(realDelta,.05);

  state.lastFrameTime = timestamp;
  if (document.hidden) return;
  if(endingTransition){
    endingTransition.elapsed+=Math.max(0,(timestamp-(endingTransition.lastTimestamp??timestamp))/1000);
    endingTransition.lastTimestamp=timestamp;
    whiteout.style.opacity=String(Math.min(1,endingTransition.elapsed/2));
    // 進行を止め、インコと炎の小さな動きのみを低速で続ける。
    if(birdRoot){
      const slow=delta*.20;endingTransition.animationTime+=slow;
      if(endingTransition.cause==="escape"){
        birdRoot.position.z+=Math.sign(birdRoot.position.z)*CONFIG.WALK_SPEED*slow;
        animateBird(state.grounded?"walk":"jump",slow,endingTransition.animationTime);
      }else{
        animateBird("idle",slow,endingTransition.animationTime);
        if(birdFire)birdFire.children.forEach((flame,i)=>flame.scale.y=.7+.32*Math.sin(endingTransition.animationTime*14+i));
      }
    }
    if(renderer&&scene&&camera){updateCamera();renderer.render(scene,camera);}
    if(endingTransition.elapsed>=2){const cause=endingTransition.cause;endingTransition=null;whiteout.style.display="none";endLife(cause);}
    return;
  }

  // メニューやショップ、図鑑・設定中も生活は続く。gamePaused は入力のロック専用。
  if(state.gameStarted&&!state.isDead){
    if(state.grounded&&!state.dashActive){
      state.stamina=Math.min(100,state.stamina+realDelta*(state.isSleeping?4:2));
    }
    if(state.currentScreen==="game-screen"&&!state.gamePaused)updateCameraKeyboard(delta);
    updateCamera();
    moveBird(delta);
    updateJump(delta);
    updateBirdHazards(realDelta,timestamp);
    if(endingTransition)return;
    if(state.isBathing){
      state.bathRemaining-=realDelta;
      if(state.bathRemaining<=0||!sinkWaterActive||!isBirdInSink())stopBath();
    }
    const motion=state.isBathing?"bath":state.isSleeping?"sleep":
      state.isEating?"eat":state.isDrinking?"drink":
      !state.grounded?"jump":state.isMoving?"walk":"idle";
    animateBird(motion,delta);
    updateConsumption(realDelta);
    if(stoveFlames?.visible){
      for(let i=0;i<stoveFlames.children.length;i++)stoveFlames.children[i].scale.y=.80+.25*Math.sin(timestamp*.014+i*1.62);
    }
    updateGameTime(realDelta);
    if(!state.isDead){
      updateOwner(delta);refreshOwnerColliders();updateDayNightLighting();
      if(state.currentScreen==="game-screen")updateInteraction();
      updatePeriodicSystems(realDelta);
    }
  }
  if(state.currentScreen==="game-screen"){
    updateCamera();
    if(renderer&&scene&&camera)renderer.render(scene,camera);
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

function installCompactPlayHUD(){
  const hud=$("game-hud"),top=hud?.querySelector(".hud-top"),status=hud?.querySelector(".status-panel");
  if(!top||!status)return;
  const bird=top.querySelector(".hud-bird-info");
  if(bird)bird.appendChild(DOM.lifeDays);
  top.insertBefore($("outfit-open-button"),$("game-menu-button"));
  top.appendChild(status);
  $("game-menu-button").setAttribute("title","メニュー");
}
function installHandmadeUI(){
  const style=document.createElement("style");style.id="inko-paper-ui";
  style.textContent=`
  :root{--color-text:#302e27;--color-muted:#726b5d;--color-panel:#f4efdf;--color-green:#587047;--color-green-dark:#4c6940;--color-border:#c6baa2;--radius-small:4px;--radius-medium:7px;--radius-large:10px;--shadow-soft:none;--shadow-card:none;--font-main:"Yu Gothic","Hiragino Kaku Gothic ProN",Meiryo,sans-serif}
  #app,body,.screen,#bird-select-screen,#name-screen,#settings-screen,#continue-screen,#missions-screen,#encyclopedia-screen,#ending-screen{background:#f2eddf;color:#332e26}
  #title-screen{background:#e6dfc9;background-image:repeating-linear-gradient(0deg,transparent 0,transparent 29px,#74624613 30px)}
  #title-screen::before,#title-screen::after{display:none}
  #title-screen .title-content{width:min(88%,430px);gap:39px;align-items:stretch;padding:22px 21px 28px;background:#f5f0e1;border:1px solid #b9a98b;box-shadow:5px 6px 0 #786b4a24;transform:rotate(-.35deg)}
  #game-title{font-family:"Yu Mincho","Hiragino Mincho ProN",serif;font-size:clamp(29px,7.8vw,49px);font-weight:700;color:#3e5035;letter-spacing:.04em;text-shadow:none;line-height:1.35;padding:22px 0 20px;border-bottom:1px solid #a79e83}
  .title-menu{max-width:none;gap:10px}
  .menu-button,.primary-button,.action-button,.title-menu .menu-button,.panel-content .menu-button{border-radius:4px;box-shadow:none;border:1px solid #a79d87;font-size:15px;font-weight:600;letter-spacing:.02em;background:#faf7ec;color:#37382e;min-height:47px}
  .title-menu .menu-button{justify-content:space-between;padding:14px 19px;min-height:55px}
  .title-menu .menu-button::after{content:"›";font-family:serif;font-size:23px;color:#847961}
  #new-game-button,.primary-button,#resume-button{background:#526b46;color:#fff9e9;border-color:#526b46}
  #new-game-button::after{color:#fff9e9}
  .screen-header,#continue-screen .screen-header{width:100%;position:relative;border-bottom:1px solid #c8bfaa;min-height:65px;flex-shrink:0}
  .screen-header h2{font-size:19px;font-weight:600;letter-spacing:.04em}
  .back-button,#continue-back{position:absolute;left:max(12px,env(safe-area-inset-left));top:max(12px,env(safe-area-inset-top));transform:none;background:transparent;border:1px solid #a99d87;border-radius:4px;box-shadow:none;font-size:13px;padding:8px 11px}
  .back-button:active{transform:none}
  .save-slot-list{margin-top:20px}
  .save-slot,.bird-card,.mission-item,.setting-item,.ending-record,.preview-area,.outfit-item{border:1px solid #c4b79c;border-radius:5px;box-shadow:none;background:#faf6e9}
  .save-slot-number{font-weight:500;color:#686453}.save-load-button,.save-delete-button{border-radius:4px;box-shadow:none}
  .save-load-button{background:#526b46;color:#fff}.save-delete-button{background:#f4e8df;color:#8b433e;border:1px solid #c9a79b}
  .bird-card{font-size:12px;min-height:84px;padding:7px 4px}.bird-card.selected{border:2px solid #587047;background:#e4e8d8;box-shadow:none}.bird-card.locked{opacity:1;background:#eee8d9}
  .bird-card-status{color:#69614f;font-weight:500;line-height:1.4}.bird-card-name{font-weight:600;overflow-wrap:anywhere}
  .bird-color-swatch{display:block;width:28px;height:30px;border:1px solid #74695355;border-top:11px solid;border-radius:45% 45% 35% 35%;box-shadow:none;margin:2px auto}
  #bird-select-coins{align-self:flex-end;font-size:12px;color:#645538;margin-top:-5px;margin-bottom:2px}
  .bird-list-area{min-height:140px;max-height:41%;gap:5px}.preview-area{background:#e2e6d7}
  .hud-top{gap:4px;left:10px;right:10px;align-items:stretch}
  .hud-bird-info,.hud-time-info{background:rgba(32,34,29,.82);color:#f6f0de;border:1px solid #b1a78b73;border-radius:4px;box-shadow:none;padding:7px 10px;font-weight:500;gap:2px;font-size:11px}
  #hud-bird-name{font-size:15px;font-weight:600;letter-spacing:.02em}#hud-bird-age,#hud-life-days{color:#ded7c6;font-size:11px}
  #hud-game-time{font-size:22px;line-height:1.05;font-weight:600;letter-spacing:.04em;font-variant-numeric:tabular-nums}
  #hud-coins{color:#e5ca85;font-size:11px}
  .icon-button{background:rgba(32,34,29,.86);color:#f6f0de;border:1px solid #b1a78b73;border-radius:4px;box-shadow:none}
  #game-hud .status-panel{top:calc(max(10px,env(safe-area-inset-top)) + 76px);left:10px;background:rgba(32,34,29,.79);color:#f3ecdb;border:1px solid #b1a78b73;border-radius:4px;box-shadow:none;padding:9px;gap:7px;width:min(138px,36vw)}
  .status-item{font-size:11px;font-weight:500;font-variant-numeric:tabular-nums;gap:3px}
  .status-item progress,.status-item progress::-webkit-progress-bar{height:5px;border-radius:0;background:#645f53}.status-item progress::-webkit-progress-value{border-radius:0;background:#a8bb7f}.status-item progress::-moz-progress-bar{border-radius:0;background:#a8bb7f}
  #water-bar::-webkit-progress-value{background:#84b7c1}#stamina-bar::-webkit-progress-value{background:#d1ae75}
  #outfit-open-button{background:#f2eddf;color:#39382f;border:1px solid #a79d87;border-radius:4px;box-shadow:none;font-weight:600}
  .overlay-panel{background:#1d221bb0;backdrop-filter:none;-webkit-backdrop-filter:none}
  .panel-content{background:#f3eddf;border-radius:6px;border:1px solid #b6a88b;box-shadow:4px 4px 0 #151a1260;padding:18px 18px 22px;gap:8px}
  .panel-content h2{text-align:left;font-family:"Yu Mincho","Hiragino Mincho ProN",serif;font-weight:600;font-size:25px;padding:0 0 9px;border-bottom:1px solid #bfb19a;margin:0 0 5px}
  .panel-content .menu-button{justify-content:flex-start;padding:10px 15px;min-height:42px}
  #outfit-panel,.dialog-content{background:#f4efdf;border-radius:6px;box-shadow:none;color:#332e26}
  #notification,.game-message{font-weight:500;box-shadow:none;border-radius:4px}
  button:focus-visible{outline:2px solid #a16c30;outline-offset:2px}
  @media(max-height:560px){#title-screen .title-content{gap:18px;padding:10px 15px}#game-title{padding:8px 0 12px}.title-menu .menu-button{min-height:42px}.panel-content{max-height:94%}}
  `;
  style.textContent+=`
  :root{--color-text:#4e5744;--color-muted:#746e60;--color-panel:#fffaf0;--color-green:#87ad70;--color-green-dark:#668754;--color-border:#d7d5bd;--font-main:"Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI","Yu Gothic",Meiryo,sans-serif}
  body,#app,.screen,#bird-select-screen,#name-screen,#settings-screen,#continue-screen,#missions-screen,#encyclopedia-screen,#ending-screen{background:#f6f4e8;color:#4e5744;font-family:var(--font-main)}
  #title-screen{background:#e6eddb;background-image:radial-gradient(ellipse at 50% 18%,#fff9e4 0%,#eef2dd 55%,#dce8cf 100%)}
  #title-screen .title-content{width:min(86%,420px);gap:26px;align-items:center;padding:28px 21px 34px;background:transparent;border:0;box-shadow:none;transform:none}
  #game-title{font-family:var(--font-main);font-size:clamp(43px,11vw,64px);font-weight:700;letter-spacing:.04em;color:#63865c;text-shadow:0 2px 0 #fff9ed;line-height:1.25;border:0;padding:10px 0 22px;white-space:nowrap}
  #game-title::after{content:"";display:block;width:58px;height:4px;border-radius:99px;background:#d8ac60;margin:19px auto 0}
  .title-menu{max-width:295px;gap:13px}
  .title-menu .menu-button{justify-content:center;position:relative;min-height:54px;border-radius:18px;font-size:16px;background:#fffdf3;border:1px solid #c9d5b9;color:#52694d;box-shadow:0 3px 0 #d3ddc5}
  .title-menu .menu-button::after{content:"";display:none}
  #new-game-button,.primary-button,#resume-button{background:#83a970;color:#fffdf3;border-color:#759964}
  .menu-button,.primary-button,.action-button,.panel-content .menu-button{border-radius:12px;border-color:#d5d7bd;letter-spacing:.02em;font-weight:600}
  .save-slot,.bird-card,.mission-item,.setting-item,.ending-record,.preview-area,.outfit-item{border-radius:12px;border-color:#d9dac4;background:#fffdf4}
  .bird-card.selected{border-color:#8ba77a;background:#eaf2df}
  .back-button,#continue-back{border-radius:10px;border-color:#cbd4bb;color:#596d53;background:#fffdf4}
  .screen-header,#continue-screen .screen-header{border-color:#d8dcc6}
  .hud-bird-info,.hud-time-info,.icon-button{background:#fffbeded;color:#43523e;border:1px solid #c6d2b4;border-radius:10px}
  #hud-bird-name{font-weight:700}#hud-bird-age,#hud-life-days{color:#62705b}#hud-coins{color:#866128}
  #game-hud .status-panel{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;width:min(calc(100% - 20px),560px);left:10px;top:calc(max(10px,env(safe-area-inset-top)) + 76px);gap:9px;padding:8px 10px;background:#fffbedf5;border:1px solid #c6d2b4;border-radius:10px;color:#40503c}
  #game-hud .status-item{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 4px;font-weight:700;font-size:clamp(11px,2.9vw,13px);line-height:1.2}
  #game-hud .status-item progress{grid-column:1 / -1;width:100%;height:9px;min-width:0;border-radius:8px;background:#dfdfcf}
  #game-hud .status-item progress::-webkit-progress-bar{height:9px;border-radius:8px;background:#dfdfcf}
  #game-hud .status-item progress::-webkit-progress-value{border-radius:8px;background:#77a166}
  #game-hud .status-item progress::-moz-progress-bar{border-radius:8px;background:#77a166}
  #game-hud #water-bar::-webkit-progress-value{background:#5b9fbd}#game-hud #water-bar::-moz-progress-bar{background:#5b9fbd}
  #game-hud #stamina-bar::-webkit-progress-value{background:#dfa74f}#game-hud #stamina-bar::-moz-progress-bar{background:#dfa74f}
  #outfit-open-button{top:calc(max(10px,env(safe-area-inset-top)) + 137px);right:10px;border-radius:12px;background:#fffbed;color:#4f6548;border-color:#c6d2b4}
  .panel-content{background:#fffaf0;border-color:#c9d5b9;border-radius:18px;box-shadow:0 6px 24px #3a4d3426}
  .panel-content h2{font-family:var(--font-main);text-align:center;border-color:#d8dcc6;color:#648159}
  .panel-content .menu-button{justify-content:center}
  #confirm-dialog{position:fixed;inset:0;z-index:100000!important;background:#25352080;isolation:isolate}
  #confirm-dialog .dialog-content{border-radius:18px;background:#fffdf4;border:1px solid #cbd4bb}
  #outfit-panel{border-radius:17px;border:1px solid #cbd4bb;background:#fffdf4;box-shadow:0 6px 26px #3b4c3440}
  #outfit-panel .outfit-tabs{display:flex!important;gap:8px;margin:8px 0 12px}
  #outfit-list{grid-template-columns:repeat(2,minmax(0,1fr))}
  .owner-outfit-swatch{display:block;width:42px;height:46px;border-radius:6px 6px 9px 9px;border:1px solid #5554;clip-path:polygon(23% 0,77% 0,100% 12%,87% 40%,76% 30%,76% 100%,52% 100%,50% 67%,48% 100%,24% 100%,24% 30%,13% 40%,0 12%)}
  .outfit-item.selected{outline:2px solid #85ac73;background:#e9f2df}
  .outfit-item.outfit-locked:not(:disabled){background:#f9f3e0;border-color:#dcc999}
  #outfit-close{background:#e4ecd9;color:#536a48}
  @media(max-width:360px){#game-hud .status-panel{gap:5px;padding:7px}#outfit-open-button{top:calc(max(10px,env(safe-area-inset-top)) + 133px)}#game-title{font-size:40px}}
  `;
  style.textContent+=`
  /* 完全版12: 画面上端を1枚の小さなカードにまとめる */
  #game-hud .hud-top{
    position:absolute;top:max(8px,env(safe-area-inset-top));left:max(8px,env(safe-area-inset-left));right:auto;
    width:min(500px,calc(100% - max(8px,env(safe-area-inset-left)) - max(8px,env(safe-area-inset-right))));
    display:grid;grid-template-columns:minmax(0,1fr) 78px 58px 38px;
    grid-template-rows:52px auto;gap:5px 7px;align-items:center;padding:7px 9px 8px;
    background:rgba(255,252,239,.94);border:1px solid #d1d8be;border-radius:12px;box-shadow:none;
    font-variant-numeric:tabular-nums;pointer-events:none;overflow:hidden
  }
  #game-hud .hud-bird-info,#game-hud .hud-time-info{
    display:flex;flex-direction:column;justify-content:center;gap:1px;min-width:0;
    width:100%;height:52px;background:none;border:0;box-shadow:none;border-radius:0;
    padding:0;color:#43523e;overflow:hidden
  }
  #game-hud .hud-time-info{text-align:center;border-left:1px solid #dce0ca;padding-left:3px}
  #game-hud #hud-game-time{display:block;font-family:ui-monospace,"SFMono-Regular",Consolas,monospace;font-size:20px;font-weight:700;
    letter-spacing:0;line-height:25px;white-space:nowrap;width:100%;height:25px;text-align:center;font-variant-numeric:tabular-nums}
  #game-hud #hud-bird-name{display:block;font-size:14px;line-height:18px;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
  #game-hud #hud-bird-age,#game-hud #hud-life-days{font-size:11px;line-height:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #game-hud #hud-coins{display:block;width:100%;font-size:10px;line-height:14px;height:14px;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #game-hud #outfit-open-button,#game-hud #game-menu-button{position:static;align-self:center;justify-self:stretch;display:flex;align-items:center;justify-content:center;
    width:100%;height:39px;min-height:39px;padding:0 2px;margin:0;box-shadow:none;border-radius:8px;
    color:#52694b;border:1px solid #c6d2b4;background:#edf2e2;pointer-events:auto;touch-action:none}
  #game-hud #outfit-open-button{font-size:11px;font-weight:700;white-space:nowrap}
  #game-hud #game-menu-button{font-size:20px;line-height:1}
  #game-hud .status-panel{grid-column:1/-1;position:static;display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));
    align-items:start;gap:8px;width:100%;padding:6px 0 0;background:none;border:0;border-top:1px solid #dce0ca;border-radius:0;box-shadow:none}
  #game-hud .status-item{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:14px 7px;gap:3px 3px;min-width:0;
    font-size:11px;line-height:14px;font-weight:600;white-space:nowrap;align-items:center}
  #game-hud .status-item label{grid-column:1;grid-row:1}
  #game-hud .status-item span{grid-column:2;grid-row:1;font-variant-numeric:tabular-nums;min-width:3ch;text-align:right}
  #game-hud .status-item progress{grid-column:1/-1;grid-row:2;height:7px;min-width:0;margin:0}
  #game-hud .status-item progress::-webkit-progress-bar{height:7px}
  #game-world,#game-canvas,#mobile-controls,#mobile-controls *,#game-hud button{
    touch-action:none!important;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent
  }
  #mobile-controls{left:max(0px,env(safe-area-inset-left));right:max(0px,env(safe-area-inset-right));padding:0 clamp(12px,4vw,25px);
    bottom:max(19px,env(safe-area-inset-bottom));align-items:flex-end;gap:8px;pointer-events:none}
  #mobile-right-controls{display:grid;grid-template-columns:repeat(2,minmax(48px,60px));grid-template-rows:42px 60px;gap:8px;
    align-items:center;justify-items:center;pointer-events:none}
  #mobile-dash-button{grid-column:1/-1;width:100%;height:42px;pointer-events:auto;border-radius:12px;
    border:1px solid #c7d3b6;background:#fffbedee;color:#496144;font-size:13px;font-weight:700;box-shadow:0 2px 0 #64734b40}
  #mobile-dash-button.active{background:#729958;color:white;border-color:#587c44;box-shadow:0 2px 0 #456238}
  #mobile-right-controls #jump-button,#mobile-right-controls #generic-action-button{
    width:56px!important;height:56px!important;max-width:100%;margin:0;font-size:26px;
    border:1px solid #c9d4b2;box-shadow:0 3px 0 #8b966844
  }
  #mobile-right-controls #generic-action-button{background:#fffbedf0;color:#576d50}
  #mobile-right-controls #jump-button{background:#f4dc99;color:#745c32;border-color:#dac484}
  @media(max-width:360px){
    #game-hud .hud-top{grid-template-columns:minmax(0,1fr) 71px 53px 36px;gap:5px;padding:6px 7px 7px}
    #game-hud #hud-game-time{font-size:19px}
    #game-hud .status-panel{gap:6px}
    #game-hud .status-item{font-size:10px}
    #mobile-right-controls{grid-template-columns:repeat(2,51px);grid-template-rows:40px 52px;gap:7px}
    #mobile-right-controls #jump-button,#mobile-right-controls #generic-action-button{width:51px!important;height:51px!important}
  }
  @media(pointer:coarse){#mobile-controls{display:flex}#pc-controls-help{display:none}}
  `;
  document.head.appendChild(style);
  installCompactPlayHUD();
  $("game-title").textContent=CONFIG.gameTitle;document.title=CONFIG.gameTitle;
}
function initGame() {
  installHandmadeUI();
  loadCommonData();
  loadSettings();

  initThree();
  initPreviews();
  initEndingScene();

  initButtons();
  initOutfitSystem();
  initJoystick();
  installPlayTouchProtection();
  initCameraTouch();
  initSettings();
  initPreviewRotation();

  showScreen("title-screen");

  updateHUD();

  startBGM();

  requestAnimationFrame(gameLoop);

  console.log("いんこらいふ：初期化完了");
}





/* =========================================================
   47. ケージ扉とセッション復元
========================================================= */

function updateCageDoorCollision() {
  if (!cageDoorPivot) return;
  if (cageDoorObstacle) {
    const index=obstacles.indexOf(cageDoorObstacle);
    if (index>=0) obstacles.splice(index,1);
  }
  const w=cageDoorPivot.userData.doorWidth;
  const h=cageDoorPivot.userData.doorHeight;
  cageDoorObstacle=addLocalCollider(cageDoorPivot,w,h,.06,-w/2,h/2,0,true,"cage-door");
}

function setCageDoor(open) {
  state.cageDoorOpen=!!open;
  if (!cageDoorPivot) return;
  cageDoorPivot.userData.isOpen=state.cageDoorOpen;
  // 90度開き、正面中央の入口には衝突判定を残さない。扉自身は開いた位置で判定。
  cageDoorPivot.rotation.y=state.cageDoorOpen?-Math.PI/2:0;
  updateCageDoorCollision();
}

function toggleCageDoor() {
  if (!cageDoorPivot || !birdRoot) return;
  const prev=state.cageDoorOpen;
  setCageDoor(!prev);
  const p=birdRoot.position;
  if (intersectsBody(p.x,p.z,p.y,cageDoorObstacle)) {
    setCageDoor(prev);
    showMessage("扉の前から少し離れてね。");
    return;
  }
  saveGame();
  updateInteraction();
  playSound("click");
}

function resetSession() {
  clearConsumption();
  dismissConfirmDialog();if($("christmas-dialog"))$("christmas-dialog").hidden=true;
  endingTransition=null;if(whiteout)whiteout.style.display="none";
  state.hotSeconds=state.burnSeconds=state.wetSeconds=state.burnWaterCharge=0;state.burning=false;
  if(birdFire)birdFire.visible=false;
  petCooldown=0;
  stopBath();
  finishOwnerMotion();
  ownerRoute=[];
  ownerRouteGoal="";
  state.isSleeping=state.isBathing=state.isMoving=false;
  state.velocityY=0;
  state.grounded=true;
  state.lastFlapAt=0;
  state.cameraYaw=0;
  state.cameraPitch=.34;
  state.cameraDistance=10.4;
  state.interactionTarget=null;
  state.oldAgeCheckHours=0;
  autoSaveTimer=0;
  hudTimer=0;
  resetInputs();
  if(DOM.gameMenu)DOM.gameMenu.hidden=true;
  if($("outfit-panel"))$("outfit-panel").hidden=true;
  hideActionButtons();
}

function restoreOwnerPosition(){
  const owner=state.owner;
  ownerRoute=[];ownerRouteGoal="";
  if(owner.travelPhase==="leaving"||owner.travelPhase==="returning"){
    owner.x=ENTRY.x;owner.z=THREE.MathUtils.clamp(Number(owner.z)||ENTRY.insideZ,ENTRY.insideZ,ENTRY.outsideZ);
    setEntranceDoor(true);ownerRoot.visible=true;
  }else if(owner.outside){
    owner.x=ENTRY.x;owner.z=ENTRY.outsideZ;owner.travelPhase=null;ownerRoot.visible=false;
  }else{
    const point=nearestOwnerPoint(Number.isFinite(owner.x)?owner.x:2.5,Number.isFinite(owner.z)?owner.z:1.5);
    owner.x=point.x;owner.z=point.z;owner.travelPhase=null;ownerRoot.visible=true;
  }
  owner.targetX=owner.x;owner.targetZ=owner.z;owner.action="idle";owner.lastActionChange=0;
  clearOwnerSeatedPose();ownerRoot.position.set(owner.x,0,owner.z);
  refreshOwnerColliders(false);
}

function restoreBirdPosition(saved) {
  // 旧版の浮いた高度や、壁に埋まった位置を修復し、新しい物理モデルへ移行する。
  const x=THREE.MathUtils.clamp(Number.isFinite(saved.x)?saved.x:0,-28.9,28.9);
  const z=THREE.MathUtils.clamp(Number.isFinite(saved.z)?saved.z:0,-25.9,25.9);
  const y=THREE.MathUtils.clamp(Number.isFinite(saved.y)?saved.y:0,0,ceilingFootY());
  let best=null,bestCost=Infinity;
  const consider=(xx,zz)=>{
    const heights=[0,y,supportHeight(xx,zz,y,.22)];
    for(const o of obstacles)if(standsOn(xx,zz,o))heights.push(o.top);
    for(const yy of heights){
      if(yy>ceilingFootY()||!canMoveTo(xx,zz,yy))continue;
      const cost=(xx-x)**2+(zz-z)**2+(yy-y)**2;
      if(cost<bestCost){bestCost=cost;best={x:xx,y:yy,z:zz};}
    }
  };
  consider(x,z);
  if(!best || bestCost>.05) {
    for(let r=.25;r<=4;r+=.25) {
      if(r*r>bestCost)break;
      for(let i=0;i<24;i++){
        const angle=i*Math.PI*2/24;
        consider(x+Math.cos(angle)*r,z+Math.sin(angle)*r);
      }
    }
  }
  const pos=best||{x:0,y:supportHeight(0,0,0,.25),z:0};
  birdRoot.position.set(pos.x,pos.y,pos.z);
  state.velocityY=0;
  state.grounded=Math.abs(supportHeight(pos.x,pos.z,pos.y)-pos.y)<=COLLISION_EPS;
  if(state.grounded)birdRoot.position.y=supportHeight(pos.x,pos.z,pos.y);
  syncBirdPosition();
}

/* =========================================================
   48. 共通ミッション・コイン・着せ替え
========================================================= */

const OUTFIT_DEFINITIONS = [
  {id:"santa-hat",name:"サンタ帽",unlock:"christmas",limited:true,description:"12月限定プレゼント",icon:"🎅"},
  {id:"flower-crown",name:"お花の冠",unlock:25,description:"共通ミッション達成率25%以上",icon:"🌼"},
  {id:"red-ribbon",name:"赤いリボン",price:10,description:"10コイン",icon:"🎀",color:"#d93645"},
  {id:"blue-ribbon",name:"青いリボン",price:10,description:"10コイン",icon:"🎀",color:"#2358ca"},
  {id:"yellow-ribbon",name:"黄色いリボン",price:10,description:"10コイン",icon:"🎀",color:"#e4ad12"},
  {id:"golden-crown",name:"小さな王冠",unlock:100,description:"共通ミッション達成率100%",icon:"👑"},
  ...[
    ["beret","ベレー帽",15,"🧢",0x8c3e56],["top-hat","シルクハット",20,"🎩",0x262837],
    ["straw-hat","麦わら帽子",15,"👒",0xdabd72],["party-hat","パーティー帽",10,"🎉",0xa75acb],
    ["witch-hat","魔女の帽子",20,"🧙",0x382c57],["chef-hat","コック帽",15,"👨‍🍳",0xf3f0e8],
    ["frog-hat","カエル帽",15,"🐸",0x6ab960],["star-pin","お星さまピン",10,"⭐",0xf5c63e],
    ["bunny-hat","うさ耳",20,"🐰",0xf5e7e9],["apple-hat","りんご帽",15,"🍎",0xdf5445]
  ].map(([id,name,price,icon,tone])=>({id,name,price,icon,tone,description:price+"コイン"}))
];

let outfitCommon={
  completed:{}, progress:{}, unlocked:[], equipped:null,
  christmasLoginClaimed:false, christmasOwnerOutfitClaimed:false, coins:0, claimedRewards:{}, purchased:[], ownerPurchased:[]
};


function readOutfitCommon() {
  try {
    const saved=JSON.parse(localStorage.getItem(OUTFIT_STORAGE_KEY)||"null");
    if(saved&&typeof saved==="object")outfitCommon={...outfitCommon,...saved};
  } catch(error){console.warn("共通着せ替えデータを読み込めませんでした。",error);}
  for(const key of ["completed","progress","claimedRewards"]) {
    if(!outfitCommon[key]||typeof outfitCommon[key]!=="object"||Array.isArray(outfitCommon[key]))outfitCommon[key]={};
  }
  for(const key of ["unlocked","purchased"]) {
    if(!Array.isArray(outfitCommon[key]))outfitCommon[key]=[];
    outfitCommon[key]=[...new Set(outfitCommon[key].filter(id=>OUTFIT_DEFINITIONS.some(item=>item.id===id)))];
  }
  outfitCommon.ownerPurchased=Array.isArray(outfitCommon.ownerPurchased)?[...new Set(outfitCommon.ownerPurchased.filter(id=>OWNER_OUTFITS.some(o=>o.id===id&&o.price>0)))]:[];
  outfitCommon.coins=Number.isFinite(Number(outfitCommon.coins))?Math.max(0,Math.floor(Number(outfitCommon.coins))):0;
  for(const id of outfitCommon.purchased)if(!outfitCommon.unlocked.includes(id))outfitCommon.unlocked.push(id);
  if(outfitCommon.equipped&&!outfitCommon.unlocked.includes(outfitCommon.equipped))outfitCommon.equipped=null;
}

function isOwnerOutfitOwned(item) {
  if (item.unlock === "christmas") return outfitCommon.christmasOwnerOutfitClaimed === true;
  return item.price === 0 || outfitCommon.ownerPurchased.includes(item.id);
}

function limitedOutfitsFirst(items) {
  return [...items].sort((a, b) => Number(!!b.limited) - Number(!!a.limited));
}

function saveOutfitCommon() {
  localStorage.setItem(OUTFIT_STORAGE_KEY,JSON.stringify(outfitCommon));
}

function getAllMissionDefinitions() {
  return Object.values(MISSIONS).flat().filter(mission=>mission.id!=="secret");
}

function getCommonMissionCompletion() {
  const all=getAllMissionDefinitions();
  return all.length?Math.round(all.filter(m=>!!outfitCommon.completed[m.id]).length/all.length*100):0;
}

function missionReward(id) {
  return ({
    survive7:10,survive30:20,survive365:50,
    eat:5,drink:5,jump:5,"ending-old":20,"christmas-login":5,survive14:10,survive60:25,"eat-ten":10,"drink-ten":10,"jump-more":10,"bath-five":10,nap:5,"fridge-use":10,"faucet-use":10,"stove-use":10
  })[id]||0;
}

function grantMissionRewards(notify=true) {
  let coins=0;
  for(const mission of getAllMissionDefinitions()){
    const reward=missionReward(mission.id);
    if(!outfitCommon.completed[mission.id]||outfitCommon.claimedRewards[mission.id]||!reward)continue;
    outfitCommon.claimedRewards[mission.id]=true;
    outfitCommon.coins+=reward;
    coins+=reward;
  }
  if(coins&&notify)showNotification(`ミッション達成！ +${coins}コイン`);
  return coins;
}

function updateOutfitUnlocks() {
  const rate=getCommonMissionCompletion();
  for(const item of OUTFIT_DEFINITIONS) {
    const earned=item.unlock==="christmas"?outfitCommon.christmasLoginClaimed:
      typeof item.unlock==="number"&&rate>=item.unlock;
    if(earned&&!outfitCommon.unlocked.includes(item.id))outfitCommon.unlocked.push(item.id);
  }
}

function absorbMissionProgress(lifeDays, progress) {
  for(const id of ["survive7","survive14","survive30","survive60","survive365"]){
    const mission=getAllMissionDefinitions().find(m=>m.id===id);
    const value=progress?.[id]===true?Math.max(Number(lifeDays)||1,mission.target):Number(lifeDays)||1;
    // 達成に必要な値までに制限し、毎フレームのlocalStorage書き込みを防ぐ。
    outfitCommon.progress[id]=Math.max(Number(outfitCommon.progress[id])||0,Math.min(mission.target,Math.floor(value)));
  }
  if(progress?.ending?.["old-age"])outfitCommon.progress["ending-old"]=1;
  for(const id of ["eat","drink","jump"]){
    const target=getAllMissionDefinitions().find(m=>m.id===id).target;
    outfitCommon.progress[id]=Math.max(Number(outfitCommon.progress[id])||0,Math.min(target,Number(progress?.[id])||0));
  }
  if(outfitCommon.christmasLoginClaimed)outfitCommon.progress["christmas-login"]=1;
}

function finalizeMissionProgress(notify=true) {
  for(const mission of getAllMissionDefinitions()){
    if(outfitCommon.completed[mission.id]){
      outfitCommon.progress[mission.id]=Math.max(Number(outfitCommon.progress[mission.id])||0,mission.target);
    }else if(Number(outfitCommon.progress[mission.id]||0)>=mission.target)outfitCommon.completed[mission.id]=true;
  }
  grantMissionRewards(notify);
  updateOutfitUnlocks();
}

function migrateMissionHistory() {
  // 旧セーブ・旧共通ストレージ・死亡記録を読み、達成済み報酬も各1回だけ移行する。
  for(const slot of saveSlots)if(slot)absorbMissionProgress(slot.lifeDays,slot.missionProgress);
  for(const record of loadRecords()){
    absorbMissionProgress(record.lifeDays,{ending:{"old-age":record.cause==="old-age"}});
  }
  finalizeMissionProgress(false);
  saveOutfitCommon();
}

function markCommonMissionProgress() {
  const before=JSON.stringify(outfitCommon);
  if(state.gameStarted)absorbMissionProgress(state.lifeDays,state.missionProgress);
  finalizeMissionProgress();
  if(before!==JSON.stringify(outfitCommon)){
    saveOutfitCommon();
    updateHUD();
    if($("outfit-panel")&&!$("outfit-panel").hidden)updateOutfitList();
  }
}

function addCommonMissionProgress(missionId, amount=1) {
  const mission=getAllMissionDefinitions().find(m=>m.id===missionId);
  if(!mission)return;
  outfitCommon.progress[missionId]=Math.min(mission.target,(Number(outfitCommon.progress[missionId])||0)+amount);
  const extended={eat:"eat-ten",drink:"drink-ten",jump:"jump-more"}[missionId];
  if(extended){const target=getAllMissionDefinitions().find(m=>m.id===extended).target;outfitCommon.progress[extended]=Math.min(target,(Number(outfitCommon.progress[extended])||0)+amount);}
  markCommonMissionProgress();
  saveOutfitCommon();
  updateHUD();
}

function checkChristmasFirstLogin(now = new Date()) {
  if (now.getMonth() !== 11) return;

  const gifts = [];
  if (!outfitCommon.christmasLoginClaimed) {
    outfitCommon.christmasLoginClaimed = true;
    outfitCommon.progress["christmas-login"] = 1;
    outfitCommon.completed["christmas-login"] = true;
    gifts.push("サンタ帽");
  }
  if (!outfitCommon.christmasOwnerOutfitClaimed) {
    outfitCommon.christmasOwnerOutfitClaimed = true;
    gifts.push("サンタ服");
  }
  if (!gifts.length) return;

  finalizeMissionProgress(false);
  saveOutfitCommon();
  pendingChristmasPopup = gifts.join("と") + "をプレゼント！";
  updateHUD();
}

function showChristmasPopup() {
  $("christmas-title").textContent = pendingChristmasPopup;
  pendingChristmasPopup = "";
  state.gamePaused = true;
  resetInputs();
  $("christmas-dialog").hidden = false;
}

function debugPurchaseEnabled() {
  return DEVELOPMENT_BUILD && state.settings.debugMode === true;
}

function purchasePrice(item) {
  if (item.limited && typeof item.price !== "number") return null;
  if (debugPurchaseEnabled()) return 0;
  return typeof item.price === "number"?item.price:null;
}

function purchaseOutfit(id) {
  const item=OUTFIT_DEFINITIONS.find(entry=>entry.id===id);
  if(!item||outfitCommon.unlocked.includes(id))return;
  const price=purchasePrice(item);
  if(price===null){showNotification("このアイテムはミッションまたはイベントで入手できます。");return;}
  if(outfitCommon.coins<price){showNotification("コインが足りないよ。");return;}
  outfitCommon.coins-=price;
  outfitCommon.unlocked.push(id);
  if(!outfitCommon.purchased.includes(id))outfitCommon.purchased.push(id);
  saveOutfitCommon();
  updateHUD();
  updateOutfitList();
  showNotification(`${item.name}を手に入れたよ！`);
  playSound("click");
}

function applyEquippedOutfit(parts=birdParts,id=state.equippedOutfit,record=false) {
  if(!parts?.headPivot)return;
  const head=parts.headPivot;
  if(parts.crestGroup)parts.crestGroup.visible=true;
  const previous=head.getObjectByName("equipped-outfit");
  if(previous){
    head.remove(previous);
    previous.traverse(obj=>{if(obj.geometry)obj.geometry.dispose();if(obj.material)obj.material.dispose();});
  }
  if(!id||(!record&&!outfitCommon.unlocked.includes(id)))return;
  if(parts.crestGroup&&!id.endsWith("-ribbon")&&id!=="star-pin")parts.crestGroup.visible=false;
  const group=new THREE.Group();
  group.name="equipped-outfit";
  // 頭頂部はheadPivot内の y=.64。全品を頭の上に装着。
  if(id==="santa-hat"){
    const white=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.12,12),material(0xffffff));
    white.position.set(0,.68,0);group.add(white);
    const red=new THREE.Mesh(new THREE.ConeGeometry(.44,.78,9),material(0xd93636));
    red.position.set(-.04,1.08,0);red.rotation.z=.20;group.add(red);
    const pom=new THREE.Mesh(new THREE.SphereGeometry(.14,10,8),material(0xffffff));
    pom.position.set(-.12,1.46,0);group.add(pom);
  } else if(id==="flower-crown"){
    const band=new THREE.Mesh(new THREE.TorusGeometry(.40,.07,6,16),material(0x6e995b));
    band.rotation.x=Math.PI/2;band.position.y=.66;group.add(band);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const flower=new THREE.Mesh(new THREE.SphereGeometry(.14,8,6),material(i%2?0xf5a5b8:0xffdf73));
      flower.position.set(Math.cos(a)*.40,.74,Math.sin(a)*.34);group.add(flower);
      const center=new THREE.Mesh(new THREE.SphereGeometry(.055,6,5),material(0xffb747));
      center.position.set(Math.cos(a)*.40,.86,Math.sin(a)*.34);group.add(center);
    }
  } else if(id.endsWith("-ribbon")){
    const tone={"red-ribbon":0xd93645,"blue-ribbon":0x2358ca,"yellow-ribbon":0xf2c629}[id];
    const shade={"red-ribbon":0xa91f30,"blue-ribbon":0x173b92,"yellow-ribbon":0xc89112}[id];
    // 左右のループと中央の結び目、短い垂れを持つ立体リボン。
    group.position.set(.04,.79,-.25);
    for(const side of [-1,1]){
      const shape=new THREE.Shape();
      shape.moveTo(0,0);
      shape.quadraticCurveTo(side*.18,.21,side*.48,.21);
      shape.quadraticCurveTo(side*.61,.08,side*.49,-.17);
      shape.quadraticCurveTo(side*.25,-.16,0,0);
      const loop=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.13,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2,steps:1}),material(tone));
      loop.position.z=-.07;group.add(loop);
      const tail=makeBox(group,.18,.30,.10,tone,side*.15,-.18,.0);
      tail.rotation.z=side*.34;
    }
    const knot=makeBox(group,.22,.22,.21,shade,0,.015,0);
    knot.rotation.z=.05;
  } else if(id==="golden-crown"){
    const band=new THREE.Mesh(new THREE.CylinderGeometry(.40,.45,.18,10,1,true),material(0xe7bd45));
    band.position.y=.75;group.add(band);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      const spike=new THREE.Mesh(new THREE.ConeGeometry(.13,.30,4),material(0xffdc67));
      spike.position.set(Math.cos(a)*.35,.97,Math.sin(a)*.35);group.add(spike);
      const jewel=new THREE.Mesh(new THREE.SphereGeometry(.07,7,5),material(0xe94e69));
      jewel.position.set(Math.cos(a)*.35,1.12,Math.sin(a)*.35);group.add(jewel);
    }
  }
  else {
    const item=OUTFIT_DEFINITIONS.find(i=>i.id===id);if(!item)return;
    const tone=item.tone;
    const cylinder=(r1,r2,h,y,c=tone)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,16),material(c));m.position.y=y;group.add(m);return m;};
    const sphere=(rad,x,y,z,c=tone)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(rad,12,8),material(c));m.position.set(x,y,z);group.add(m);return m;};
    if(id==="beret"){sphere(.48,0,.75,0).scale.set(1,.38,.84);cylinder(.035,.045,.12,.98);}
    else if(id==="top-hat"||id==="straw-hat"||id==="witch-hat"){
      cylinder(.58,.58,.09,.70);cylinder(id==="witch-hat"?.015:.35,.39,id==="witch-hat"?.83:.43,id==="witch-hat"?1.13:.96);cylinder(.40,.40,.09,.79,0x93634b);
    }else if(id==="party-hat"){cylinder(.02,.41,.77,1.02);sphere(.09,0,1.44,0,0xffe578);}
    else if(id==="chef-hat"){cylinder(.32,.34,.24,.78);for(let i=0;i<5;i++){const a=i*2*Math.PI/5;sphere(.23,.19*Math.cos(a),1.03,.19*Math.sin(a));}}
    else if(id==="frog-hat"){sphere(.45,0,.75,0).scale.y=.55;for(const x of [-.26,.26]){sphere(.17,x,1.00,-.12);sphere(.10,x,1.035,-.24,0xffffff);sphere(.045,x,1.035,-.33,0x202020);}}
    else if(id==="star-pin"){const star=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,rad=i%2?.16:.36;const x=Math.cos(a)*rad,y=Math.sin(a)*rad;i?star.lineTo(x,y):star.moveTo(x,y);}star.closePath();const m=new THREE.Mesh(new THREE.ExtrudeGeometry(star,{depth:.08,bevelEnabled:false}),material(tone));m.position.set(.23,.84,-.39);group.add(m);}
    else if(id==="bunny-hat"){cylinder(.38,.4,.14,.72);for(const x of [-.22,.22]){sphere(.18,x,1.12,0).scale.set(.8,2.35,.6);sphere(.12,x,1.15,-.085,0xe6a2b8).scale.set(.75,2.6,.35);}}
    else if(id==="apple-hat"){sphere(.41,0,.96,0).scale.y=.84;cylinder(.05,.05,.22,1.34,0x785535);sphere(.17,.12,1.4,0,0x6aab4f).scale.set(1,.23,.6);}
  }
  // 冠羽の高さではなく頭の実際の天面に接地させ、頭幅にも合わせる。
  if(parts.hatHeight){
    const fit=parts.hatScale||1;
    group.scale.setScalar(fit);group.position.multiplyScalar(fit);
    group.position.y+=parts.hatHeight-.64*fit;
    group.position.z+=parts.hatCenterZ||0;
  }
  group.traverse(obj=>{if(obj.isMesh){obj.castShadow=true;obj.receiveShadow=true;}});
  head.add(group);
}

let outfitSubject="bird";
function initOutfitSystem(){
  const open=$("outfit-open-button");
  open.textContent="きせかえ";
  $("outfit-panel").setAttribute("aria-label","きせかえ");
  const heading=$("outfit-panel").querySelector(".outfit-header h3");if(heading)heading.textContent="きせかえ";
  // 既存HTMLとの互換性のためタブDOMは残して非表示にする。
  const tabs=$("outfit-panel").querySelector(".outfit-tabs");if(tabs)tabs.hidden=false;
  $("outfit-tab-owned").hidden=false;$("outfit-tab-shop").hidden=false;
  $("outfit-tab-owned").textContent="インコ";$("outfit-tab-shop").textContent="飼主";
  $("outfit-tab-owned").addEventListener("click",()=>{outfitSubject="bird";updateOutfitList();});
  $("outfit-tab-shop").addEventListener("click",()=>{outfitSubject="owner";updateOutfitList();});
  open.addEventListener("click",()=>{
    if(state.currentScreen!=="game-screen"||state.gamePaused||state.isDead)return;
    state.gamePaused=true;resetInputs();outfitSubject="bird";$("outfit-panel").hidden=false;updateOutfitList();
  });
  $("outfit-close").addEventListener("click",()=>{
    $("outfit-panel").hidden=true;
    state.gamePaused=state.isDead||!!endingTransition||state.isEating||state.isDrinking;
    resetInputs();
  });
  $("christmas-ok").addEventListener("click",()=>{
    $("christmas-dialog").hidden=true;
    if(state.currentScreen==="game-screen"&&!state.isDead&&!endingTransition)state.gamePaused=false;
    resetInputs();
  });
  applyEquippedOutfit();
}
function updateOutfitList(){
  const list=$("outfit-list");if(!list)return;
  $("outfit-rate").textContent="共通ミッション達成率："+getCommonMissionCompletion()+"%";
  $("outfit-coins").textContent=outfitCommon.coins+" コイン";
  $("outfit-tab-owned").classList.toggle("active",outfitSubject==="bird");$("outfit-tab-shop").classList.toggle("active",outfitSubject==="owner");
  $("outfit-tab-owned").setAttribute("aria-selected",String(outfitSubject==="bird"));$("outfit-tab-shop").setAttribute("aria-selected",String(outfitSubject==="owner"));
  list.replaceChildren();
  if(outfitSubject==="owner"){
    for(const item of limitedOutfitsFirst(OWNER_OUTFITS)){
      const owned = isOwnerOutfitOwned(item);
      const price = purchasePrice(item);
      const selected=(state.ownerOutfit||"casual-default")===item.id;
      const button=document.createElement("button");button.type="button";button.className="outfit-item"+(selected?" selected":"");
      const icon=document.createElement("span");icon.className="owner-outfit-swatch";icon.style.background="linear-gradient(to bottom,#"+item.top.toString(16).padStart(6,"0")+" 60%,#"+item.pants.toString(16).padStart(6,"0")+" 60%)";
      const name=document.createElement("strong");name.textContent=item.name;
      const label=document.createElement("span");label.className="outfit-description";label.textContent=selected?"着用中":owned?"着用する":price===null?item.description:price+" コインで購入";
      button.append(icon,name,label);button.disabled=!owned&&(price===null||outfitCommon.coins<price);
      button.addEventListener("click",()=>{
        if(!isOwnerOutfitOwned(item)){if(price===null||outfitCommon.coins<price)return;outfitCommon.coins-=price;outfitCommon.ownerPurchased.push(item.id);saveOutfitCommon();}
        state.ownerOutfit=item.price===0?null:item.id;applyOwnerOutfit();saveGame();updateHUD();updateOutfitList();playSound("click");
      });
      list.appendChild(button);
    }return;
  }
  const none=document.createElement("button");none.type="button";
  none.className="outfit-item"+(state.equippedOutfit===null?" selected":"");
  none.textContent="何もつけない";none.addEventListener("click",()=>equipOutfit(null));list.appendChild(none);
  for(const item of limitedOutfitsFirst(OUTFIT_DEFINITIONS)){
    const owned=outfitCommon.unlocked.includes(item.id),price=purchasePrice(item);
    const button=document.createElement("button");button.type="button";
    button.className="outfit-item"+(state.equippedOutfit===item.id?" selected":"")+(owned?"":" outfit-locked");
    const icon=document.createElement("span");icon.className="outfit-icon";
    if(item.color){
      icon.classList.add("ribbon-preview");icon.style.setProperty("--ribbon-color",item.color);icon.textContent="";icon.setAttribute("aria-hidden","true");
    }else icon.textContent=item.icon;
    const title=document.createElement("strong");title.textContent=item.name;
    const sub=document.createElement("span");sub.className="outfit-description";
    if(owned){
      sub.textContent=state.equippedOutfit===item.id?"装着中":"装着する";
      button.addEventListener("click",()=>equipOutfit(item.id));
    }else{
      sub.textContent=price===null?item.description:price+" コインで購入";
      button.disabled=price===null||outfitCommon.coins<price;
      if(price!==null)button.addEventListener("click",()=>purchaseOutfit(item.id));
    }
    button.append(icon,title,sub);
    if (item.limited) list.insertBefore(button, none);
    else list.appendChild(button);
  }
}

function equipOutfit(id){
  if(id!==null&&!outfitCommon.unlocked.includes(id))return;
  state.equippedOutfit=id;
  saveGame();
  applyEquippedOutfit();
  updateOutfitList();
  playSound("click");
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
