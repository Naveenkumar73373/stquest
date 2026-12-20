import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  HudMinimapEntity,
  HudSnapshot,
  InteractionPrompt,
  RegionId,
  SaveState,
} from './types';
import { ProceduralAudio } from './audio';
import { createProceduralTextures, ProceduralTexturePack } from '../world/textures';
import { buildOpenWorld, BuiltWorld } from '../world/worldBuilder';
import { CollisionWorld } from '../physics/collisions';
import { buildPlayerCharacter, PlayerRig } from '../player/playerModel';
import { NpcSystem } from '../npcs/npcSystem';
import { CreatureSystem } from '../creatures/creatureSystem';
import { VehicleSystem } from '../vehicles/vehicleSystem';
import { WeatherSystem } from '../weather/weatherSystem';
import { getGroundHeight, getRegionAt } from '../world/terrain';
import { PLAYABLE_RADIUS, REGIONS, WORLD_LANDMARKS } from '../../data/regions';
import { getMissionById } from '../../data/missions';
import { getEquipmentById } from '../../data/equipment';
import {
  getMissionStage,
  getMissionSteps,
  getMissionTargetPoint,
  getStepProgress,
  resolveActiveMissionForState,
} from '../missions/missionState';

export interface GameEngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onInteractNpc: (npcId: string) => void;
  onOpenTerminal: (missionId: string) => void;
  onCompleteMissionAction: (missionId: string) => void;
  onMarkMissionStep: (missionId: string, stepId: string) => void;
  onOpenCrate: (crateId: string, scrap: number, medkit: boolean, chip: boolean) => void;
  onTryOpenGate: (gateId: string) => void;
  onRegionChanged: (regionId: RegionId) => void;
  onToast: (title: string, detail: string, tone: 'info' | 'success' | 'warning' | 'danger') => void;
  onRequestSavePosition: (pos: { x: number; y: number; z: number }, yaw: number, region: RegionId, health: number) => void;
  onDiscoverLandmark: (landmarkId: string, name: string) => void;
  onContextLost: () => void;
}

const _camDesired = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class BrokenWorldEngine {
  private container: HTMLElement;
  private callbacks: GameEngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private textures: ProceduralTexturePack;
  private collisions: CollisionWorld;
  private world: BuiltWorld;
  private playerRig: PlayerRig;
  private npcs: NpcSystem;
  private creatures: CreatureSystem;
  private vehicles: VehicleSystem;
  private weather: WeatherSystem;
  private audio: ProceduralAudio;
  private sunLight: THREE.DirectionalLight;

  // Effects meshes
  private scannerRing: THREE.Mesh;
  private scannerRingMat: THREE.MeshBasicMaterial;
  private flareRing: THREE.Mesh;
  private flareRingMat: THREE.MeshBasicMaterial;
  private droneMesh: THREE.Group;
  private droneRotorMeshes: THREE.Mesh[] = [];
  private waypointPillar: THREE.Mesh;
  private actionBeaconGroup: THREE.Group;

  // Simulation state
  private running = true;
  private paused = false;
  private frameId = 0;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private hudTimer = 0;
  private autosaveTimer = 0;
  private destroyed = false;

  // Player physics
  private playerPos = new THREE.Vector3();
  private playerVelY = 0;
  private knockVelX = 0;
  private knockVelZ = 0;
  private playerYaw = Math.PI;
  private isGrounded = true;
  private health = 100;
  private maxHealth = 100;
  private stamina = 100;
  private maxStamina = 100;
  private isCrouching = false;
  private isFlashlightOn = false;
  private isDriving = false;
  private isDroneActive = false;
  private invulnTimer = 0;
  private hitFlash = 0;
  private damageFlashId = 0;
  private damageSource: string | null = null;
  private coldExposure = 0;
  private lastRegion: RegionId = 'wilderness';

  // Equipment pulses
  private scannerTimer = 0;
  private scannerResults: Array<{ label: string; kind: string; distance: number }> = [];
  private flareTimer = 0;

  // Camera state
  private camYaw = Math.PI * 0.72;
  private camPitch = 0.34;
  private camDist = 9.2;
  private isDragging = false;
  private activeCamPointerId: number | null = null;
  private pointerLocked = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input state (merged keyboard + mobile/tablet touch controls)
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;
  private touchJumpQueued = false;
  private currentSave: SaveState;
  private currentInteraction: InteractionPrompt | null = null;
  private discoveredLocal = new Set<string>();

  constructor(container: HTMLElement, initialSave: SaveState, callbacks: GameEngineCallbacks) {
    this.container = container;
    this.currentSave = initialSave;
    this.callbacks = callbacks;
    this.audio = new ProceduralAudio();
    this.audio.setEnabled(initialSave.settings.soundEnabled);

    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && initialSave.settings.shadowsEnabled;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);

    // Scene & Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9a9fc2);
    const fog = new THREE.FogExp2(0xcfbde3, 0.0038);
    this.scene.fog = fog;

    // Studio environment reflection via RoomEnvironment on EVERY device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Camera
    const aspect = (container.clientWidth || 1280) / Math.max(1, container.clientHeight || 720);
    this.camera = new THREE.PerspectiveCamera(58, aspect, 0.25, 420);

    // Balanced warm/cool outdoor 3-point lighting rig
    this.sunLight = new THREE.DirectionalLight(0xffdfb0, 2.0);
    this.sunLight.position.set(110, 56, -85);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 260;
    const sd = 82;
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const hemiLight = new THREE.HemisphereLight(0x9cc0e6, 0x4b4232, 0.92);
    this.scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xb496eb, 0.8);
    rimLight.position.set(-70, 42, 90);
    this.scene.add(rimLight);

    // Procedural Textures, Collisions, World, Player, NPCs, Creatures, Vehicles, Weather
    this.textures = createProceduralTextures(this.renderer);
    this.collisions = new CollisionWorld();
    this.world = buildOpenWorld(this.scene, this.collisions, this.textures);
    this.playerRig = buildPlayerCharacter(this.textures);
    this.scene.add(this.playerRig.root);
    this.npcs = new NpcSystem(this.scene);
    this.creatures = new CreatureSystem(this.scene);
    this.vehicles = new VehicleSystem(this.scene);
    this.weather = new WeatherSystem(this.scene, this.sunLight, hemiLight, rimLight, fog);

    // Scanner Pulse Ring
    this.scannerRingMat = new THREE.MeshBasicMaterial({
      color: 0xa78adb,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.scannerRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 48), this.scannerRingMat);
    this.scannerRing.rotation.x = -Math.PI / 2;
    this.scene.add(this.scannerRing);

    // Defensive Flare Ring
    this.flareRingMat = new THREE.MeshBasicMaterial({
      color: 0xf7d07a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.flareRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 1.0, 40), this.flareRingMat);
    this.flareRing.rotation.x = -Math.PI / 2;
    this.scene.add(this.flareRing);

    // Airborne Reconnaissance Drone / Companion Bot mesh
    this.droneMesh = this.buildDroneMesh();
    this.droneMesh.visible = false;
    this.scene.add(this.droneMesh);

    // Active Waypoint Marker Pillar
    this.waypointPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.28, 18, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xf3d299,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.waypointPillar.visible = false;
    this.scene.add(this.waypointPillar);

    // Physical In-World Mission Action Lever / Switch (visible after Code Lab passes!)
    this.actionBeaconGroup = new THREE.Group();
    const actBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.15, 0.35, 16),
      new THREE.MeshStandardMaterial({ color: 0x20273b, roughness: 0.4, metalness: 0.7 }),
    );
    actBase.position.y = 0.17;
    const actPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.5, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x2a334e, roughness: 0.35, metalness: 0.75 }),
    );
    actPost.position.y = 0.9;
    const actOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshBasicMaterial({ color: 0x63e2a5 }),
    );
    actOrb.position.y = 2.15;
    const actBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.32, 16, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x63e2a5,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    actBeam.position.y = 8.5;
    this.actionBeaconGroup.add(actBase, actPost, actOrb, actBeam);
    this.actionBeaconGroup.visible = false;
    this.scene.add(this.actionBeaconGroup);

    // Restore player state from save
    this.applyInitialSave(initialSave);

    // Pre-warm shaders on real GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTimestamp = performance.now();
    this.scheduleNextTick();
  }

  private buildDroneMesh(): THREE.Group {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.22, 0.75),
      new THREE.MeshStandardMaterial({ color: 0x1e2438, roughness: 0.35, metalness: 0.75 }),
    );
    g.add(hull);
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xa78adb }),
    );
    eye.position.set(0, -0.05, 0.38);
    g.add(eye);
    const rotorMat = new THREE.MeshBasicMaterial({ color: 0xc8c0ee, transparent: true, opacity: 0.7 });
    for (const sx of [-0.55, 0.55]) {
      for (const sz of [-0.55, 0.55]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.08), hull.material as THREE.Material);
        arm.position.set(sx * 0.55, 0.04, sz * 0.55);
        g.add(arm);
        const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 10), rotorMat);
        rotor.position.set(sx, 0.14, sz);
        g.add(rotor);
        this.droneRotorMeshes.push(rotor);
      }
    }
    const spot = new THREE.PointLight(0xa78adb, 4.5, 16);
    spot.position.y = -0.3;
    g.add(spot);
    return g;
  }

  private applyInitialSave(save: SaveState) {
    const p = save.player.position;
    const gy = Math.max(p.y, getGroundHeight(p.x, p.z));
    this.playerPos.set(p.x, gy, p.z);
    this.playerYaw = save.player.yaw;
    this.camYaw = save.player.yaw;
    this.health = Math.max(20, save.player.health);
    this.maxHealth = save.player.maxHealth;
    this.stamina = save.player.stamina;
    this.maxStamina = save.player.maxStamina;
    this.isFlashlightOn = save.player.flashlightOn;
    this.isCrouching = save.player.crouching;
    this.lastRegion = save.player.currentRegion;
    this.playerRig.setFlashlight(this.isFlashlightOn);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;

    // Reflect persisted world state + strictly hide future locked terminals
    save.discoveredLandmarkIds.forEach((id) => this.discoveredLocal.add(id));
    save.completedMissionIds.forEach((id) => this.world.setMissionCompletedVisual(id));
    this.syncTerminalVisibility(save);
    save.unlockedRouteIds.forEach((id) => this.world.setGateOpenVisual(id));
    save.openedCrateIds.forEach((id) => this.world.setCrateOpenedVisual(id));
    this.syncProtectionTint();
  }

  private syncTerminalVisibility(save: SaveState) {
    const visibleIds = new Set<string>(save.completedMissionIds);
    for (const t of this.world.terminals) {
      const m = getMissionById(t.missionId);
      if (m && getMissionStage(m, save) !== 'locked') {
        visibleIds.add(m.id);
      }
    }
    this.world.syncMissionVisibility(visibleIds);
  }

  public syncSaveState(save: SaveState) {
    const prevSound = this.currentSave.settings.soundEnabled;
    this.currentSave = save;
    if (prevSound !== save.settings.soundEnabled) {
      this.audio.setEnabled(save.settings.soundEnabled);
    }
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && save.settings.shadowsEnabled;
    this.sunLight.castShadow = !this.isSoftwareGl && save.settings.shadowsEnabled;
    save.completedMissionIds.forEach((id) => this.world.setMissionCompletedVisual(id));
    this.syncTerminalVisibility(save);
    save.unlockedRouteIds.forEach((id) => this.world.setGateOpenVisual(id));
    save.openedCrateIds.forEach((id) => this.world.setCrateOpenedVisual(id));
    this.syncProtectionTint();
  }

  private getProtectionValue(): number {
    const eqId = this.currentSave.equippedByCategory.protection;
    if (!eqId) return 0;
    const item = getEquipmentById(eqId);
    return item?.protectionValue ?? 0;
  }

  private syncProtectionTint() {
    this.playerRig.setProtectiveTint(this.getProtectionValue() > 0);
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) {
      this.keys.clear();
      this.isDragging = false;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  public teleportToRegion(regionId: RegionId) {
    const reg = REGIONS[regionId];
    this.isDriving = false;
    this.isDroneActive = false;
    this.droneMesh.visible = false;
    const gy = Math.max(reg.spawn.y, getGroundHeight(reg.spawn.x, reg.spawn.z));
    this.playerPos.set(reg.spawn.x, gy, reg.spawn.z);
    this.playerYaw = reg.spawnYaw;
    this.camYaw = reg.spawnYaw;
    this.playerVelY = 0;
    this.knockVelX = 0;
    this.knockVelZ = 0;
    this.lastRegion = regionId;
    this.callbacks.onRegionChanged(regionId);
    this.callbacks.onRequestSavePosition(
      { x: this.playerPos.x, y: this.playerPos.y, z: this.playerPos.z },
      this.playerYaw,
      regionId,
      this.health,
    );
    this.callbacks.onToast(`Entered ${reg.name}`, `${reg.languageLabel} sector active`, 'info');
  }

  public healPlayer(amount: number) {
    this.health = Math.min(this.maxHealth, this.health + amount);
    this.audio.playPickup();
  }

  public respawnPlayer() {
    this.health = this.maxHealth;
    this.stamina = this.maxStamina;
    this.coldExposure = 0;
    this.teleportToRegion(this.lastRegion);
    this.callbacks.onToast('Recovered at Outpost', 'Health and stamina restored.', 'success');
  }

  // ----- EQUIPMENT ACTIONS -----
  public triggerScanner() {
    if (this.paused) return;
    const upgraded = this.currentSave.unlockedEquipmentIds.includes('eq-survival-scanner') ||
      this.currentSave.unlockedEquipmentIds.includes('eq-data-scanner');
    const range = upgraded ? 85 : 55;
    this.scannerTimer = 1.4;
    this.audio.playScannerPulse();

    const results: Array<{ label: string; kind: string; distance: number }> = [];
    for (const cr of this.creatures.creatures) {
      const d = Math.hypot(cr.position.x - this.playerPos.x, cr.position.z - this.playerPos.z);
      if (d <= range) results.push({ label: cr.name, kind: 'Creature', distance: Math.round(d) });
    }
    for (const c of this.world.crates) {
      if (c.opened) continue;
      const d = Math.hypot(c.position.x - this.playerPos.x, c.position.z - this.playerPos.z);
      if (d <= range) results.push({ label: 'Salvage Crate', kind: 'Resource', distance: Math.round(d) });
    }
    for (const t of this.world.terminals) {
      if (this.currentSave.completedMissionIds.includes(t.missionId)) continue;
      const m = getMissionById(t.missionId);
      if (!m || getMissionStage(m, this.currentSave) === 'locked') continue;
      const d = Math.hypot(t.position.x - this.playerPos.x, t.position.z - this.playerPos.z);
      if (d <= range) {
        results.push({ label: m.title, kind: 'Mission', distance: Math.round(d) });
      }
    }
    results.sort((a, b) => a.distance - b.distance);
    this.scannerResults = results.slice(0, 5);
    const activeM = resolveActiveMissionForState(this.currentSave);
    if (activeM) {
      const scanStep = getMissionSteps(activeM).find((s) => s.kind === 'scan');
      if (scanStep) {
        this.callbacks.onMarkMissionStep(activeM.id, scanStep.id);
      }
    }
    this.callbacks.onToast(
      `Scanner Sweep (${range}m)`,
      results.length > 0 ? `${results.length} signals detected nearby.` : 'No active anomalies nearby.',
      'info',
    );
  }

  public toggleDrone() {
    const hasDrone =
      this.currentSave.unlockedEquipmentIds.includes('eq-recon-drone') ||
      this.currentSave.unlockedEquipmentIds.includes('eq-companion-robot');
    if (!hasDrone) {
      this.callbacks.onToast(
        'Drone Locked',
        'Complete more regional missions to unlock aerial reconnaissance.',
        'warning',
      );
      return;
    }
    this.isDroneActive = !this.isDroneActive;
    this.droneMesh.visible = this.isDroneActive;
    this.audio.playClick();
    this.callbacks.onToast(
      this.isDroneActive ? 'Drone Deployed' : 'Drone Recalled',
      this.isDroneActive ? 'Elevated recon camera active.' : 'Returned to third-person view.',
      'info',
    );
  }

  public toggleVehicleOrSummon() {
    if (this.isDriving) {
      this.exitVehicle();
      return;
    }
    const dRover = Math.hypot(
      this.vehicles.playerRover.position.x - this.playerPos.x,
      this.vehicles.playerRover.position.z - this.playerPos.z,
    );
    if (dRover < 5.5) {
      this.enterVehicle();
      return;
    }
    const unlocked = this.currentSave.unlockedEquipmentIds.includes('eq-survival-rover');
    if (unlocked) {
      this.vehicles.summonRoverNear(this.playerPos.x, this.playerPos.z, this.playerYaw);
      this.callbacks.onToast('Rover Summoned', 'Press E beside the vehicle to drive.', 'success');
    } else {
      this.callbacks.onToast(
        'Rover Parked at Wilderness Bay',
        'Walk to the Ranger Bay or progress further in the Wilderness to unlock instant summon.',
        'info',
      );
    }
  }

  public triggerRepairTool() {
    const medCount = this.currentSave.inventory['res-medkit'] ?? 0;
    if (this.health < this.maxHealth && medCount > 0) {
      this.health = Math.min(this.maxHealth, this.health + 25);
      this.stamina = this.maxStamina;
      this.audio.playPickup();
      this.callbacks.onToast('Field Repair Pulse', 'Restored +25 Health and full Stamina.', 'success');
    } else {
      this.stamina = this.maxStamina;
      this.audio.playClick();
      this.callbacks.onToast('Stamina Recharged', 'Toolkit ready for nearby barriers.', 'info');
    }
  }

  public triggerDefensiveFlare() {
    const upgraded = this.currentSave.unlockedEquipmentIds.includes('eq-wrist-interface');
    const radius = upgraded ? 22 : 16;
    this.flareTimer = 1.1;
    this.audio.playFlare();
    const stunned = this.creatures.repelNear(this.playerPos, radius);
    this.callbacks.onToast(
      'Defense Pulse Fired',
      stunned > 0 ? `Repelled ${stunned} nearby threat(s)!` : 'Perimeter clear.',
      stunned > 0 ? 'success' : 'info',
    );
  }

  public toggleFlashlight() {
    this.isFlashlightOn = !this.isFlashlightOn;
    this.playerRig.setFlashlight(this.isFlashlightOn);
    this.audio.playClick();
  }

  public triggerInteract() {
    if (this.paused || !this.currentInteraction) return;
    const it = this.currentInteraction;
    if (it.kind === 'npc' && it.npcId) {
      this.callbacks.onInteractNpc(it.npcId);
    } else if (it.kind === 'terminal' && it.missionId) {
      this.callbacks.onOpenTerminal(it.missionId);
    } else if (it.kind === 'mission_action' && it.missionId) {
      this.audio.playPickup();
      this.callbacks.onCompleteMissionAction(it.missionId);
    } else if (it.kind === 'crate' && it.crateId) {
      const crate = this.world.crates.find((c) => c.id === it.crateId);
      if (crate && !crate.opened) {
        this.world.setCrateOpenedVisual(crate.id);
        this.audio.playPickup();
        this.callbacks.onOpenCrate(crate.id, crate.rewardScrap, crate.rewardMedkit, crate.rewardChip);
      }
    } else if (it.kind === 'gate' && it.gateId) {
      this.callbacks.onTryOpenGate(it.gateId);
    } else if (it.kind === 'vehicle') {
      this.enterVehicle();
    } else if (it.kind === 'exit_vehicle') {
      this.exitVehicle();
    }
  }

  private enterVehicle() {
    this.isDriving = true;
    this.isDroneActive = false;
    this.droneMesh.visible = false;
    this.audio.playClick();
    this.callbacks.onToast('Entered Survival Rover', 'WASD to drive · E to exit', 'info');
  }

  private exitVehicle() {
    this.isDriving = false;
    const v = this.vehicles.playerRover;
    const sideX = v.position.x + Math.cos(v.yaw) * 2.8;
    const sideZ = v.position.z - Math.sin(v.yaw) * 2.8;
    this.playerPos.set(sideX, getGroundHeight(sideX, sideZ), sideZ);
    this.playerYaw = v.yaw;
    this.audio.playClick();
  }

  private applyDamage(damage: number, knockX: number, knockZ: number, source: string) {
    if (this.invulnTimer > 0 || this.health <= 0) return;
    this.health = Math.max(0, this.health - damage);
    this.invulnTimer = 0.95;
    this.hitFlash = 1.0;
    this.damageFlashId += 1;
    this.damageSource = source;
    this.knockVelX = knockX;
    this.knockVelZ = knockZ;
    this.audio.playHit();
    this.callbacks.onToast(`Hit by ${source}`, `-${Math.round(damage)} Health`, 'danger');
  }

  // ----- EVENTS -----
  private onKeyDown = (e: KeyboardEvent) => {
    // Do not intercept keys while typing in inputs/code editor
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
      return;
    }
    const code = e.code;
    this.keys.add(code);

    if (this.paused) return;

    if (code === 'KeyE') {
      e.preventDefault();
      this.triggerInteract();
    } else if (code === 'KeyF') {
      this.toggleFlashlight();
    } else if (code === 'KeyC') {
      this.isCrouching = !this.isCrouching;
    } else if (code === 'Digit1') {
      this.triggerScanner();
    } else if (code === 'Digit2') {
      this.toggleDrone();
    } else if (code === 'Digit3') {
      this.toggleVehicleOrSummon();
    } else if (code === 'Digit4') {
      this.triggerRepairTool();
    } else if (code === 'Digit5') {
      this.triggerDefensiveFlare();
    }
  };

  public setTouchMove(rightX: number, fwdY: number) {
    this.touchMoveX = THREE.MathUtils.clamp(rightX, -1, 1);
    this.touchMoveY = THREE.MathUtils.clamp(fwdY, -1, 1);
  }

  public setTouchSprint(active: boolean) {
    this.touchSprint = active;
  }

  public triggerTouchJump() {
    this.touchJumpQueued = true;
  }

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.paused) return;
    if (this.activeCamPointerId !== null) return;
    this.activeCamPointerId = e.pointerId;
    this.isDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.activeCamPointerId === e.pointerId || e.pointerType === 'mouse') {
      this.activeCamPointerId = null;
      this.isDragging = false;
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.paused) return;
    const sens = this.currentSave.settings.mouseSensitivity * 0.0042;
    const inv = this.currentSave.settings.invertY ? -1 : 1;
    if (this.pointerLocked) {
      this.camYaw -= e.movementX * sens;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.movementY * sens * inv, 0.08, 1.08);
    } else if (this.isDragging && (this.activeCamPointerId === null || this.activeCamPointerId === e.pointerId)) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * sens * 1.4;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens * 1.2 * inv, 0.08, 1.08);
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.paused) return;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.006, 5.2, 16.5);
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.running = false;
    this.callbacks.onContextLost();
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: true });
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  private scheduleNextTick() {
    if (this.destroyed || !this.running) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const hasFence = typeof gl.fenceSync === 'function' && typeof gl.getSyncParameter === 'function';
      if (!hasFence) {
        this.frameId = window.setTimeout(this.tick, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush?.();
      const poll = () => {
        if (this.destroyed || !this.running) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(this.tick, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = () => {
    if (this.destroyed || !this.running) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;
    this.elapsedTime += dt;

    if (!this.paused) {
      this.updateSimulation(dt);
    }
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  };

  private updateSimulation(dt: number) {
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 3.2);

    // 1. Mission-driven Weather & Disasters (NO random popping / NO passive health drain!)
    const activeMissionNow = resolveActiveMissionForState(this.currentSave);
    const activeMissionDisaster =
      activeMissionNow && !this.currentSave.completedMissionIds.includes(activeMissionNow.id)
        ? activeMissionNow.disasterEvent ?? null
        : null;

    let timeOfDay = this.currentSave.settings.timeOfDay;
    if (this.currentSave.settings.autoTimeCycle) {
      timeOfDay = (timeOfDay + dt * 0.08) % 24;
      this.currentSave.settings.timeOfDay = timeOfDay;
    }
    const ws = this.weather.update({
      dt,
      time: this.elapsedTime,
      timeOfDay,
      weatherOverride: this.currentSave.settings.weatherOverride,
      activeMissionDisaster,
      playerPos: this.playerPos,
    });

    // Apply damage ONLY when player physically contacts an active hazard!
    const protFrac = Math.min(0.75, this.getProtectionValue() / 100);
    if (ws.hazardDamage) {
      const dmg = Math.max(2, ws.hazardDamage.amount * (1 - protFrac));
      this.applyDamage(dmg, 0, 0, ws.hazardDamage.source);
    }
    this.coldExposure = Math.max(0, this.coldExposure - dt * 10);

    // 2. Player Movement or Vehicle Driving (keyboard + virtual touch joystick)
    const kbFwd = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const kbRight = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const fwdIn = Math.abs(this.touchMoveY) > 0.08 ? this.touchMoveY : kbFwd;
    const rightIn = Math.abs(this.touchMoveX) > 0.08 ? this.touchMoveX : kbRight;
    const sprinting = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint) && !this.isCrouching && Math.hypot(fwdIn, rightIn) > 0.15;

    let speed = 0;

    if (this.health > 0) {
      if (this.isDriving) {
        this.vehicles.updatePlayerRover({
          dt,
          throttle: fwdIn,
          steer: -rightIn,
          driving: true,
          nightFactor: ws.nightFactor,
          collisions: this.collisions,
        });
        this.playerPos.copy(this.vehicles.playerRover.position);
        this.playerYaw = this.vehicles.playerRover.yaw;
        speed = Math.abs(this.vehicles.playerRover.speed);
      } else {
        this.vehicles.updatePlayerRover({
          dt,
          throttle: 0,
          steer: 0,
          driving: false,
          nightFactor: ws.nightFactor,
          collisions: this.collisions,
        });

        const moveLen = Math.hypot(fwdIn, rightIn);
        const canSprint = sprinting && this.stamina > 4;
        const targetSpeed = moveLen > 0
          ? canSprint
            ? 10.6
            : this.isCrouching
            ? 3.1
            : 6.4
          : 0;

        if (canSprint) {
          this.stamina = Math.max(0, this.stamina - dt * 18);
        } else {
          this.stamina = Math.min(this.maxStamina, this.stamina + dt * 14);
        }

        if (moveLen > 0) {
          // Move relative to camera yaw
          const camFwdX = Math.sin(this.camYaw);
          const camFwdZ = Math.cos(this.camYaw);
          const camRightX = -Math.cos(this.camYaw);
          const camRightZ = Math.sin(this.camYaw);
          const dirX = camFwdX * fwdIn + camRightX * rightIn;
          const dirZ = camFwdZ * fwdIn + camRightZ * rightIn;
          const n = Math.max(0.001, Math.hypot(dirX, dirZ));
          const mx = dirX / n;
          const mz = dirZ / n;

          // Flooded low-ground slows movement realistically
          const floodPenalty = ws.weather === 'flood' && this.playerPos.y < ws.waterLevel + 0.3 ? 0.55 : 1;
          this.playerPos.x += mx * targetSpeed * floodPenalty * dt;
          this.playerPos.z += mz * targetSpeed * floodPenalty * dt;
          speed = targetSpeed * floodPenalty;

          const desiredYaw = Math.atan2(mx, mz);
          let diff = desiredYaw - this.playerYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.playerYaw += diff * Math.min(1, dt * 11);

          if (this.isGrounded) {
            this.audio.playFootstep(canSprint);
          }
        }

        // Apply knockback decay from vehicle/creature collisions
        this.playerPos.x += this.knockVelX * dt;
        this.playerPos.z += this.knockVelZ * dt;
        this.knockVelX *= Math.exp(-6.5 * dt);
        this.knockVelZ *= Math.exp(-6.5 * dt);

        // World boundary & solid obstacle collision
        const rFromCenter = Math.hypot(this.playerPos.x, this.playerPos.z);
        if (rFromCenter > PLAYABLE_RADIUS) {
          const clampScale = PLAYABLE_RADIUS / rFromCenter;
          this.playerPos.x *= clampScale;
          this.playerPos.z *= clampScale;
        }
        this.collisions.resolveCircle(this.playerPos, 0.55, this.playerPos.y);
        this.vehicles.resolvePlayerVsVehicles(this.playerPos, false);

        // Jump & Gravity
        const groundY = getGroundHeight(this.playerPos.x, this.playerPos.z);
        if ((this.keys.has('Space') || this.touchJumpQueued) && this.isGrounded) {
          this.playerVelY = 7.4;
          this.isGrounded = false;
          this.audio.playJump();
        }
        this.touchJumpQueued = false;
        this.playerVelY -= 21 * dt;
        this.playerPos.y += this.playerVelY * dt;
        if (this.playerPos.y <= groundY) {
          this.playerPos.y = groundY;
          this.playerVelY = 0;
          this.isGrounded = true;
        } else {
          this.isGrounded = false;
        }
      }
    }

    // Update character rig transform & procedural animations
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.playerRig.animate({
      dt,
      time: this.elapsedTime,
      speed,
      isGrounded: this.isGrounded,
      isCrouching: this.isCrouching,
      isSprinting: sprinting && speed > 8,
      isDriving: this.isDriving,
      hitFlash: this.hitFlash,
    });

    // Keep shadow frustum anchored smoothly around player so shadows stay crisp across all regions!
    this.sunLight.target.position.copy(this.playerPos);

    // 3. Autonomous Traffic, NPCs, Creatures, Dynamic World Props
    this.vehicles.updateTraffic({
      dt,
      playerPos: this.playerPos,
      isDriving: this.isDriving,
      nightFactor: ws.nightFactor,
      collisions: this.collisions,
      onHorn: () => this.audio.playHorn(),
      onCollidePlayer: (dmg, kx, kz, src) => this.applyDamage(dmg, kx, kz, src),
    });

    this.npcs.update(this.elapsedTime, dt, this.playerPos, Boolean(ws.disasterWarning));
    this.creatures.update({
      dt,
      time: this.elapsedTime,
      playerPos: this.playerPos,
      isCrouching: this.isCrouching,
      isNight: ws.isNight,
      isDriving: this.isDriving,
      collisions: this.collisions,
      onHitPlayer: (dmg, kx, kz, src) => this.applyDamage(dmg, kx, kz, src),
    });

    const originRestored = this.currentSave.completedMissionIds.includes('origin-1');
    this.world.updateDynamic(
      this.elapsedTime,
      dt,
      ws.waterLevel,
      originRestored,
      ws.wetness,
      ws.windStrength,
    );

    // 4. Equipment pulse rings & Recon Drone
    if (this.scannerTimer > 0) {
      this.scannerTimer -= dt;
      const p = 1 - this.scannerTimer / 1.4;
      this.scannerRing.position.set(this.playerPos.x, this.playerPos.y + 0.25, this.playerPos.z);
      this.scannerRing.scale.setScalar(1 + p * 52);
      this.scannerRingMat.opacity = Math.max(0, (1 - p) * 0.72);
    } else {
      this.scannerRingMat.opacity = 0;
    }

    if (this.flareTimer > 0) {
      this.flareTimer -= dt;
      const p = 1 - this.flareTimer / 1.1;
      this.flareRing.position.set(this.playerPos.x, this.playerPos.y + 0.35, this.playerPos.z);
      this.flareRing.scale.setScalar(1 + p * 18);
      this.flareRingMat.opacity = Math.max(0, (1 - p) * 0.85);
    } else {
      this.flareRingMat.opacity = 0;
    }

    if (this.isDroneActive) {
      const da = this.elapsedTime * 0.8;
      this.droneMesh.position.set(
        this.playerPos.x + Math.cos(da) * 4.5,
        this.playerPos.y + 11.5 + Math.sin(this.elapsedTime * 2) * 0.35,
        this.playerPos.z + Math.sin(da) * 4.5,
      );
      this.droneMesh.lookAt(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z);
      this.droneRotorMeshes.forEach((rm) => {
        rm.rotation.y += dt * 32;
      });
    }

    // 5. Active mission GPS beacon, action switch lever, reach-step progress & region sync
    const activeMission = resolveActiveMissionForState(this.currentSave);
    if (activeMission && !this.currentSave.completedMissionIds.includes(activeMission.id)) {
      const stage = getMissionStage(activeMission, this.currentSave);
      const targetPt = getMissionTargetPoint(activeMission, this.currentSave);
      const my = Math.max(targetPt.y, getGroundHeight(targetPt.x, targetPt.z));
      this.waypointPillar.visible = stage !== 'code_passed';
      this.waypointPillar.position.set(targetPt.x, my + 9, targetPt.z);

      // Show glowing green in-world action lever/switch right after Code Lab passes!
      if (stage === 'code_passed' && activeMission.actionLocation) {
        const ax = activeMission.actionLocation.x;
        const az = activeMission.actionLocation.z;
        const ay = Math.max(activeMission.actionLocation.y, getGroundHeight(ax, az));
        this.actionBeaconGroup.visible = true;
        this.actionBeaconGroup.position.set(ax, ay, az);
        const orb = this.actionBeaconGroup.children[2];
        if (orb) orb.rotation.y = this.elapsedTime * 2.2;
      } else {
        this.actionBeaconGroup.visible = false;
      }

      // Auto-check the 'reach' step ONLY once player actually arrives near the terminal
      const distTerm = Math.hypot(
        activeMission.location.x - this.playerPos.x,
        activeMission.location.z - this.playerPos.z,
      );
      if (distTerm < 7.5) {
        const reachStep = getMissionSteps(activeMission).find((s) => s.kind === 'reach');
        const alreadyDone =
          reachStep && this.currentSave.missionStates?.[activeMission.id]?.completedStepIds?.includes(reachStep.id);
        if (reachStep && !alreadyDone) {
          this.callbacks.onMarkMissionStep(activeMission.id, reachStep.id);
        }
      }
    } else if (this.currentSave.customWaypoint) {
      const wp = this.currentSave.customWaypoint;
      const wy = getGroundHeight(wp.x, wp.z);
      this.waypointPillar.visible = true;
      this.waypointPillar.position.set(wp.x, wy + 9, wp.z);
      this.actionBeaconGroup.visible = false;
    } else {
      this.waypointPillar.visible = false;
      this.actionBeaconGroup.visible = false;
    }

    const regionNow = getRegionAt(this.playerPos.x, this.playerPos.z);
    if (regionNow !== this.lastRegion) {
      this.lastRegion = regionNow;
      this.callbacks.onRegionChanged(regionNow);
    }

    for (const lm of WORLD_LANDMARKS) {
      if (this.discoveredLocal.has(lm.id) || this.currentSave.discoveredLandmarkIds.includes(lm.id)) continue;
      if (Math.hypot(lm.position.x - this.playerPos.x, lm.position.z - this.playerPos.z) < 20) {
        this.discoveredLocal.add(lm.id);
        this.callbacks.onDiscoverLandmark(lm.id, lm.name);
      }
    }

    // 6. Camera follow with collision clamping (never clips inside walls/terrain)
    const shake = ws.cameraShake > 0 ? (Math.random() - 0.5) * ws.cameraShake : 0;
    if (this.isDroneActive) {
      _camDesired.set(
        this.playerPos.x - Math.sin(this.camYaw) * 18,
        this.playerPos.y + 22,
        this.playerPos.z - Math.cos(this.camYaw) * 18,
      );
      _camLookTarget.set(this.playerPos.x, this.playerPos.y + 1, this.playerPos.z);
    } else {
      const dist = this.isDriving ? 12.2 : this.camDist;
      const horiz = Math.cos(this.camPitch) * dist;
      const vert = Math.sin(this.camPitch) * dist + (this.isDriving ? 2.4 : 2.1);
      const rawX = this.playerPos.x - Math.sin(this.camYaw) * horiz;
      const rawZ = this.playerPos.z - Math.cos(this.camYaw) * horiz;
      const clamped = this.collisions.clampCameraLine(
        this.playerPos.x,
        this.playerPos.z,
        rawX,
        rawZ,
        this.playerPos.y + vert,
      );
      const minCamY = getGroundHeight(clamped.x, clamped.z) + 1.25;
      _camDesired.set(clamped.x + shake, Math.max(minCamY, this.playerPos.y + vert + shake), clamped.z);
      _camLookTarget.set(this.playerPos.x, this.playerPos.y + (this.isDriving ? 1.5 : 1.55), this.playerPos.z);
    }

    this.camera.position.lerp(_camDesired, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(_camLookTarget);

    // 7. Determine closest contextual interaction prompt [E]
    this.currentInteraction = this.computeInteraction();

    // 8. Emit throttled HUD snapshot (~10 Hz)
    this.hudTimer += dt;
    if (this.hudTimer >= 0.1) {
      this.hudTimer = 0;
      this.emitHud(speed, sprinting && speed > 8, ws);
    }

    // Periodic autosave of player position
    this.autosaveTimer += dt;
    if (this.autosaveTimer >= 8) {
      this.autosaveTimer = 0;
      this.callbacks.onRequestSavePosition(
        { x: this.playerPos.x, y: this.playerPos.y, z: this.playerPos.z },
        this.playerYaw,
        this.lastRegion,
        this.health,
      );
    }
  }

  private computeInteraction(): InteractionPrompt | null {
    if (this.isDriving) {
      return {
        id: 'exit-rover',
        kind: 'exit_vehicle',
        label: 'Exit Survival Rover',
        sublabel: 'Step onto ground',
        keyLabel: 'E',
      };
    }

    // Highest Priority: Glowing In-World Mission Action Switch (after code passes!)
    const activeM = resolveActiveMissionForState(this.currentSave);
    if (activeM && getMissionStage(activeM, this.currentSave) === 'code_passed' && activeM.actionLocation) {
      const da = Math.hypot(
        activeM.actionLocation.x - this.playerPos.x,
        activeM.actionLocation.z - this.playerPos.z,
      );
      if (da < 5.5) {
        return {
          id: `action-${activeM.id}`,
          kind: 'mission_action',
          label: activeM.actionLabel ?? 'Activate Control',
          sublabel: `Finish ${activeM.title}`,
          keyLabel: 'E',
          missionId: activeM.id,
        };
      }
    }

    // Priority: Terminal -> NPC -> Crate -> Route Gate -> Vehicle
    let bestDist = 4.6;
    let prompt: InteractionPrompt | null = null;

    for (const t of this.world.terminals) {
      const m = getMissionById(t.missionId);
      if (!m) continue;
      const stage = getMissionStage(m, this.currentSave);
      // STRICTLY hide locked future main mission terminals from interaction prompts!
      if (stage === 'locked') continue;
      const d = Math.hypot(t.position.x - this.playerPos.x, t.position.z - this.playerPos.z);
      if (d < bestDist) {
        bestDist = d;
        const done = stage === 'completed';
        prompt = {
          id: t.missionId,
          kind: 'terminal',
          label: m.title,
          sublabel: done
            ? 'Completed — review lesson & code'
            : stage === 'code_passed'
            ? 'Code saved — follow green beacon'
            : `${m.language.toUpperCase()} mission terminal`,
          keyLabel: 'E',
          missionId: t.missionId,
        };
      }
    }

    const nearNpc = this.npcs.findNearest(this.playerPos, 4.4);
    if (nearNpc) {
      const d = Math.hypot(nearNpc.position.x - this.playerPos.x, nearNpc.position.z - this.playerPos.z);
      if (d < bestDist) {
        bestDist = d;
        prompt = {
          id: nearNpc.def.id,
          kind: 'npc',
          label: nearNpc.def.name,
          sublabel: `${nearNpc.def.role}${nearNpc.def.isShop ? ' · Trade supplies' : ''}`,
          keyLabel: 'E',
          npcId: nearNpc.def.id,
        };
      }
    }

    for (const c of this.world.crates) {
      if (c.opened) continue;
      const d = Math.hypot(c.position.x - this.playerPos.x, c.position.z - this.playerPos.z);
      if (d < 3.4 && d < bestDist) {
        bestDist = d;
        prompt = {
          id: c.id,
          kind: 'crate',
          label: 'Salvage Crate',
          sublabel: `+${c.rewardScrap} Scrap`,
          keyLabel: 'E',
          crateId: c.id,
        };
      }
    }

    for (const g of this.world.gates) {
      if (g.open) continue;
      const d = Math.hypot(g.position.x - this.playerPos.x, g.position.z - this.playerPos.z);
      if (d < 5.6 && d < bestDist) {
        bestDist = d;
        prompt = {
          id: g.id,
          kind: 'gate',
          label: g.name,
          sublabel: `Repair (${g.requiredScrap} Scrap) or complete mission`,
          keyLabel: 'E',
          gateId: g.id,
        };
      }
    }

    const dRover = Math.hypot(
      this.vehicles.playerRover.position.x - this.playerPos.x,
      this.vehicles.playerRover.position.z - this.playerPos.z,
    );
    if (dRover < 4.5 && dRover < bestDist) {
      prompt = {
        id: 'enter-rover',
        kind: 'vehicle',
        label: 'Drive Survival Rover',
        sublabel: 'Fast highway travel',
        keyLabel: 'E',
      };
    }

    return prompt;
  }

  private emitHud(
    speed: number,
    isSprinting: boolean,
    ws: ReturnType<WeatherSystem['update']>,
  ) {
    const activeMission = resolveActiveMissionForState(this.currentSave);
    let activeMissionDistance: number | null = null;
    let activeMissionBearing: number | null = null;
    const targetPt = activeMission
      ? getMissionTargetPoint(activeMission, this.currentSave)
      : this.currentSave.customWaypoint;
    if (targetPt) {
      activeMissionDistance = Math.round(
        Math.hypot(targetPt.x - this.playerPos.x, targetPt.z - this.playerPos.z),
      );
      activeMissionBearing = Math.atan2(targetPt.x - this.playerPos.x, targetPt.z - this.playerPos.z);
    }

    const minimapEntities: HudMinimapEntity[] = [];
    for (const t of this.world.terminals) {
      const m = getMissionById(t.missionId);
      if (!m || getMissionStage(m, this.currentSave) === 'locked') continue;
      minimapEntities.push({
        x: t.position.x,
        z: t.position.z,
        kind: 'terminal',
        completed: this.currentSave.completedMissionIds.includes(t.missionId),
      });
    }
    if (
      activeMission &&
      getMissionStage(activeMission, this.currentSave) === 'code_passed' &&
      activeMission.actionLocation
    ) {
      minimapEntities.push({
        x: activeMission.actionLocation.x,
        z: activeMission.actionLocation.z,
        kind: 'action',
      });
    }
    for (const npc of this.npcs.npcs) {
      minimapEntities.push({ x: npc.position.x, z: npc.position.z, kind: 'npc' });
    }
    for (const cr of this.creatures.creatures) {
      minimapEntities.push({ x: cr.position.x, z: cr.position.z, kind: 'creature' });
    }
    for (const v of [this.vehicles.playerRover, ...this.vehicles.traffic]) {
      minimapEntities.push({ x: v.position.x, z: v.position.z, kind: 'vehicle' });
    }
    for (const c of this.world.crates) {
      if (!c.opened) minimapEntities.push({ x: c.position.x, z: c.position.z, kind: 'crate' });
    }

    const hrs = Math.floor(this.currentSave.settings.timeOfDay);
    const mins = Math.floor((this.currentSave.settings.timeOfDay - hrs) * 60);
    const timeLabel = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;

    this.callbacks.onHudUpdate({
      health: Math.round(this.health),
      maxHealth: this.maxHealth,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      protection: this.getProtectionValue(),
      currentRegion: this.lastRegion,
      regionName: REGIONS[this.lastRegion].name,
      playerX: this.playerPos.x,
      playerY: this.playerPos.y,
      playerZ: this.playerPos.z,
      playerYaw: this.playerYaw,
      speed,
      isGrounded: this.isGrounded,
      isSprinting,
      isCrouching: this.isCrouching,
      isDriving: this.isDriving,
      isDroneActive: this.isDroneActive,
      isFlashlightOn: this.isFlashlightOn,
      isScannerPulsing: this.scannerTimer > 0,
      scannerResults: this.scannerResults,
      weather: ws.weather,
      weatherLabel: ws.label,
      disasterWarning: ws.disasterWarning,
      activeDisaster: ws.activeDisaster,
      timeOfDay: this.currentSave.settings.timeOfDay,
      timeLabel,
      interaction: this.currentInteraction,
      activeMissionId: activeMission?.id ?? null,
      activeMissionDistance,
      activeMissionBearing,
      activeMissionStage: activeMission ? getMissionStage(activeMission, this.currentSave) : 'completed',
      activeMissionSteps: activeMission ? getStepProgress(activeMission, this.currentSave) : [],
      minimapEntities,
      invulnerable: this.invulnTimer > 0,
      isDead: this.health <= 0,
      damageFlashId: this.damageFlashId,
      damageSource: this.damageSource,
      coldExposure: Math.round(this.coldExposure),
      pointerLocked: this.pointerLocked,
    });
  }

  public dispose() {
    this.destroyed = true;
    this.running = false;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
  }
}
