import * as THREE from 'three';
import {
  REGIONS,
  ROUTE_GATES,
  WORLD_HALF_SIZE,
  WORLD_ROADS,
} from '../../data/regions';
import { MISSIONS } from '../../data/missions';
import { CollisionWorld } from '../physics/collisions';
import {
  getGroundHeight,
  getRegionColorRGB,
  getTerrainHeight,
  pointToSegmentDist,
  WATER_BASE_LEVEL,
} from './terrain';
import { ProceduralTexturePack } from './textures';
import { BuildingFootprint, validateWorldLayout } from './placementValidator';

export interface WorldTerminalObject {
  missionId: string;
  position: THREE.Vector3;
  screenMat: THREE.MeshStandardMaterial;
  beaconMesh: THREE.Mesh;
  beaconMat: THREE.MeshBasicMaterial;
  group: THREE.Group;
}

export interface WorldCrateObject {
  id: string;
  position: THREE.Vector3;
  group: THREE.Group;
  opened: boolean;
  rewardScrap: number;
  rewardMedkit: boolean;
  rewardChip: boolean;
}

export interface WorldGateObject {
  id: string;
  name: string;
  position: THREE.Vector3;
  group: THREE.Group;
  barrierMesh: THREE.Mesh;
  beaconMat: THREE.MeshBasicMaterial;
  open: boolean;
  requiredScrap: number;
  description: string;
}

export interface BuiltWorld {
  waterMesh: THREE.Mesh;
  terminals: WorldTerminalObject[];
  crates: WorldCrateObject[];
  gates: WorldGateObject[];
  aircraft: THREE.Group;
  balloon: THREE.Group;
  steamPlumes: Array<{ mesh: THREE.Mesh; basePos: THREE.Vector3; phase: number }>;
  originBeam: THREE.Mesh;
  clouds: THREE.Group[];
  radioBeaconMat: THREE.MeshBasicMaterial;
  updateDynamic: (
    time: number,
    dt: number,
    waterLevel: number,
    originRestored: boolean,
    wetness?: number,
    windStrength?: number,
  ) => void;
  setMissionCompletedVisual: (missionId: string) => void;
  syncMissionVisibility: (visibleMissionIds: Set<string>) => void;
  setGateOpenVisual: (gateId: string) => void;
  setCrateOpenedVisual: (crateId: string) => void;
}

function makeRegionSignTexture(title: string, subtitle: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#121526';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#f5f2fc';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 76);
  ctx.fillStyle = accent;
  ctx.font = 'bold 28px monospace';
  ctx.fillText(subtitle, 256, 122);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeGableRoofGeometry(width: number, length: number, peakH: number): THREE.BufferGeometry {
  const hw = width / 2;
  const hl = length / 2;
  const geom = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    // Left slope
    -hw, 0, -hl, -hw, 0, hl, 0, peakH, hl,
    -hw, 0, -hl, 0, peakH, hl, 0, peakH, -hl,
    // Right slope
    0, peakH, -hl, 0, peakH, hl, hw, 0, hl,
    0, peakH, -hl, hw, 0, hl, hw, 0, -hl,
    // Front gable
    -hw, 0, hl, hw, 0, hl, 0, peakH, hl,
    // Back gable
    hw, 0, -hl, -hw, 0, -hl, 0, peakH, -hl,
  ]);
  const uvs = new Float32Array([
    0, 0, 0, 2, 1, 2, 0, 0, 1, 2, 1, 0,
    0, 0, 0, 2, 1, 2, 0, 0, 1, 2, 1, 0,
    0, 0, 1, 0, 0.5, 1,
    0, 0, 1, 0, 0.5, 1,
  ]);
  geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

export function buildOpenWorld(
  scene: THREE.Scene,
  collisions: CollisionWorld,
  textures: ProceduralTexturePack,
): BuiltWorld {
  const terminals: WorldTerminalObject[] = [];
  const crates: WorldCrateObject[] = [];
  const gates: WorldGateObject[] = [];
  const steamPlumes: Array<{ mesh: THREE.Mesh; basePos: THREE.Vector3; phase: number }> = [];
  const clouds: THREE.Group[] = [];
  const orbitalRings: THREE.Mesh[] = [];
  const trackingDishes: THREE.Mesh[] = [];
  const portalShards: Array<{ mesh: THREE.Mesh; angle: number; radius: number; yOff: number }> = [];

  // ==========================================================
  // 1. TERRAIN MESH (Detailed vertex-colored PBR continent)
  // ==========================================================
  const terrainSize = WORLD_HALF_SIZE * 2.55;
  const segs = 128;
  const tGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  tGeo.rotateX(-Math.PI / 2);

  const posAttr = tGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  for (let i = 0; i < posAttr.count; i += 1) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getTerrainHeight(x, z);
    posAttr.setY(i, y);
    const [r, g, b] = getRegionColorRGB(x, z, y);
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  tGeo.computeVertexNormals();

  const tMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: textures.terrainDetail,
    normalMap: textures.terrainNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: textures.terrainRoughness,
    roughness: 0.94,
    metalness: 0.02,
  });
  const terrain = new THREE.Mesh(tGeo, tMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // ==========================================================
  // 2. ANIMATED RIPPLING LAKE / RIVER WATER PLANE
  // ==========================================================
  const waterGeo = new THREE.PlaneGeometry(terrainSize * 0.92, terrainSize * 0.92, 1, 1);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x22516b,
    roughness: 0.14,
    metalness: 0.28,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    normalMap: textures.waterNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    transparent: true,
    opacity: 0.87,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = WATER_BASE_LEVEL;
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  // ==========================================================
  // 3. ROADS, SIDEWALKS, STREETLAMPS & FOUR GRAND ARCHED BRIDGES
  // ==========================================================
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: textures.roadAsphalt,
    normalMap: textures.roadNormal,
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughnessMap: textures.roadRoughness,
    roughness: 0.88,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const grateMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e24,
    roughness: 0.5,
    metalness: 0.82,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    roughness: 0.86,
    metalness: 0.04,
  });
  const bridgeMat = new THREE.MeshStandardMaterial({
    map: textures.bridgeStone,
    normalMap: textures.bridgeNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.8,
    metalness: 0.08,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x7b7e86,
    roughness: 0.62,
    metalness: 0.28,
  });
  const lampPostMat = new THREE.MeshStandardMaterial({
    color: 0x232834,
    roughness: 0.45,
    metalness: 0.72,
  });
  const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4aa });

  for (const road of WORLD_ROADS) {
    const dx = road.to.x - road.from.x;
    const dz = road.to.z - road.from.z;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const midX = (road.from.x + road.to.x) / 2;
    const midZ = (road.from.z + road.to.z) / 2;

    if (road.kind === 'highway') {
      const rGeo = new THREE.PlaneGeometry(road.width, len);
      rGeo.rotateX(-Math.PI / 2);
      const rMesh = new THREE.Mesh(rGeo, asphaltMat);
      rMesh.position.set(midX, 0.1, midZ);
      rMesh.rotation.y = angle;
      rMesh.receiveShadow = true;
      scene.add(rMesh);

      // Highway gravel/asphalt shoulder apron + raised concrete curbs & storm drainage grates
      const swGroup = new THREE.Group();
      swGroup.position.set(midX, 0, midZ);
      swGroup.rotation.y = angle;
      const shoulderMat = new THREE.MeshStandardMaterial({
        color: 0x45433e,
        roughness: 0.95,
        metalness: 0.02,
      });
      for (const side of [-1, 1]) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, len), sidewalkMat);
        curb.position.set(side * (road.width / 2 + 0.58), 0.02, 0);
        curb.receiveShadow = true;
        swGroup.add(curb);

        const shoulder = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, len), shoulderMat);
        shoulder.position.set(side * (road.width / 2 + 1.55), -0.05, 0);
        shoulder.receiveShadow = true;
        swGroup.add(shoulder);
      }

      // Storm drainage grates along curb edges every 18m
      const grateCount = Math.floor(len / 18);
      for (let gi = 1; gi < grateCount; gi += 1) {
        const gz = -len / 2 + (gi / grateCount) * len;
        for (const side of [-1, 1]) {
          const grate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.72), grateMat);
          grate.position.set(side * (road.width / 2 - 0.34), 0.11, gz);
          swGroup.add(grate);
        }
      }

      // Highway streetlamps evenly spaced along outer shoulder
      const lampCount = Math.floor(len / 24);
      for (let i = 1; i < lampCount; i += 1) {
        const lz = -len / 2 + (i / lampCount) * len;
        const side = i % 2 === 0 ? 1 : -1;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.6, 6), lampPostMat);
        pole.position.set(side * (road.width / 2 + 0.85), 2.3, lz);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.12), lampPostMat);
        arm.position.set(side * (road.width / 2 + 0.2), 4.55, lz);
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.22), lampBulbMat);
        bulb.position.set(side * (road.width / 2 - 0.35), 4.46, lz);
        swGroup.add(pole, arm, bulb);
      }
      scene.add(swGroup);
    } else if (road.kind === 'bridge') {
      const bridgeSteps = 10;
      const segLen = len / bridgeSteps;
      for (let s = 0; s < bridgeSteps; s += 1) {
        const t0 = s / bridgeSteps;
        const t1 = (s + 1) / bridgeSteps;
        const tm = (t0 + t1) / 2;
        const sx = road.from.x + dx * tm;
        const sz = road.from.z + dz * tm;
        const y0 = getGroundHeight(road.from.x + dx * t0, road.from.z + dz * t0);
        const y1 = getGroundHeight(road.from.x + dx * t1, road.from.z + dz * t1);
        const ym = (y0 + y1) / 2;
        const pitch = Math.atan2(y1 - y0, segLen);

        const deck = new THREE.Mesh(
          new THREE.BoxGeometry(road.width, 0.62, segLen + 0.38),
          bridgeMat,
        );
        deck.position.set(sx, ym - 0.29, sz);
        deck.rotation.order = 'YXZ';
        deck.rotation.y = angle;
        deck.rotation.x = -pitch;
        deck.castShadow = true;
        deck.receiveShadow = true;
        scene.add(deck);

        // Stone parapet guardrails + occasional lantern posts
        for (const side of [-1, 1]) {
          const offsetX = Math.cos(angle) * side * (road.width / 2 - 0.22);
          const offsetZ = -Math.sin(angle) * side * (road.width / 2 - 0.22);
          const rail = new THREE.Mesh(
            new THREE.BoxGeometry(0.36, 0.9, segLen + 0.28),
            railMat,
          );
          rail.position.set(sx + offsetX, ym + 0.38, sz + offsetZ);
          rail.rotation.order = 'YXZ';
          rail.rotation.y = angle;
          rail.rotation.x = -pitch;
          rail.castShadow = true;
          scene.add(rail);

          if (s === 2 || s === 5 || s === 8) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.85, 0.42), bridgeMat);
            post.position.set(sx + offsetX, ym + 1.15, sz + offsetZ);
            scene.add(post);
            const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), lampBulbMat);
            lantern.position.set(sx + offsetX, ym + 2.25, sz + offsetZ);
            scene.add(lantern);
          }
        }

        // Stone support piers reaching deep below water surface
        if (s % 2 === 1 && ym > WATER_BASE_LEVEL) {
          const pierH = ym + 5.8;
          const pier = new THREE.Mesh(
            new THREE.BoxGeometry(road.width * 0.82, pierH, 1.65),
            bridgeMat,
          );
          pier.position.set(sx, ym - pierH / 2 - 0.2, sz);
          pier.rotation.y = angle;
          pier.castShadow = true;
          scene.add(pier);
        }
      }
    }
  }

  // Four seamless square asphalt intersection pads at outer highway corners
  const highwayCorners = [
    { x: -64, z: 54 },
    { x: -64, z: -58 },
    { x: 64, z: -58 },
    { x: 64, z: 54 },
  ];
  for (const hc of highwayCorners) {
    const padGeo = new THREE.PlaneGeometry(6.8 + 0.08, 6.8 + 0.08);
    padGeo.rotateX(-Math.PI / 2);
    const pad = new THREE.Mesh(padGeo, asphaltMat);
    pad.position.set(hc.x, 0.105, hc.z);
    pad.receiveShadow = true;
    scene.add(pad);
    // Outer sidewalk corner aprons
    const apron = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.22, 9.2), sidewalkMat);
    apron.position.set(hc.x, -0.02, hc.z);
    apron.receiveShadow = true;
    scene.add(apron);
  }

  // Track placed building footprints for validation & vegetation exclusion
  const placedBuildings: BuildingFootprint[] = [];

  // Regional Welcome Gantry Signposts near bridge approaches
  const regionSigns = [
    { x: -42, z: 33, rot: -0.95, title: 'THE WILDERNESS', sub: 'PYTHON SECTOR', color: '#8BE2B0' },
    { x: -40, z: -34, rot: 0.72, title: 'NEON DISTRICT', sub: 'JAVA SECTOR', color: '#A78ADB' },
    { x: 42, z: 31, rot: -2.25, title: 'THE IRON DEPTHS', sub: 'C SECTOR', color: '#F3B273' },
    { x: 40, z: -34, rot: 2.38, title: 'DIGITAL FRONTIER', sub: 'JS SECTOR', color: '#78C7F5' },
  ];
  regionSigns.forEach((rs) => {
    const gy = getGroundHeight(rs.x, rs.z);
    const sg = new THREE.Group();
    sg.position.set(rs.x, gy, rs.z);
    sg.rotation.y = rs.rot;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 0.28), lampPostMat);
    postL.position.set(-2.2, 1.7, 0);
    const postR = postL.clone();
    postR.position.set(2.2, 1.7, 0);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 1.5, 0.22),
      new THREE.MeshStandardMaterial({
        map: makeRegionSignTexture(rs.title, rs.sub, rs.color),
        roughness: 0.5,
        metalness: 0.2,
      }),
    );
    board.position.set(0, 3.1, 0);
    sg.add(postL, postR, board);
    scene.add(sg);
  });

  // ==========================================================
  // 4. REGION 05 — ORIGIN CITADEL & PHYSICAL DIMENSIONAL PORTAL
  // ==========================================================
  const originGroup = new THREE.Group();
  const citadelY = 4.5;
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.bridgeStone,
    normalMap: textures.bridgeNormal,
    color: 0x8d919a,
    roughness: 0.72,
    metalness: 0.14,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x242838,
    roughness: 0.34,
    metalness: 0.78,
  });
  const originGlowMat = new THREE.MeshBasicMaterial({
    color: 0xa78adb,
    transparent: true,
    opacity: 0.82,
  });

  // Sunken circular courtyard foundation
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 19.2, 2.4, 24), stoneMat);
  plaza.position.set(0, citadelY - 1.15, 0);
  plaza.receiveShadow = true;
  originGroup.add(plaza);

  const keepBase = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 8.4, 9.2, 12), stoneMat);
  keepBase.position.set(0, citadelY + 4.1, 0);
  keepBase.castShadow = true;
  keepBase.receiveShadow = true;
  originGroup.add(keepBase);
  collisions.addCircle('origin-keep', 0, 0, 7.6, citadelY + 12);

  const upperRing = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.2, 4.2, 16),
    new THREE.MeshStandardMaterial({
      map: textures.digitalFacade,
      roughness: 0.25,
      metalness: 0.72,
      emissive: 0x2e174b,
      emissiveIntensity: 0.45,
    }),
  );
  upperRing.position.set(0, citadelY + 10.2, 0);
  upperRing.castShadow = true;
  originGroup.add(upperRing);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 2.2, 22, 8), darkMetalMat);
  spire.position.set(0, citadelY + 21, 0);
  spire.castShadow = true;
  originGroup.add(spire);

  const spireHalo = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.24, 10, 36), originGlowMat);
  spireHalo.rotation.x = Math.PI / 2;
  spireHalo.position.set(0, citadelY + 12.6, 0);
  originGroup.add(spireHalo);

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xa78adb,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const originBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 2.1, 95, 16, 1, true),
    beamMat,
  );
  originBeam.position.set(0, citadelY + 62, 0);
  originGroup.add(originBeam);

  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    const tx = Math.cos(a) * 9.5;
    const tz = Math.sin(a) * 9.5;
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.4, 11.2, 8), stoneMat);
    turret.position.set(tx, citadelY + 4.8, tz);
    turret.castShadow = true;
    originGroup.add(turret);
    collisions.addCircle(`origin-turret-${i}`, tx, tz, 2.2, citadelY + 11);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.35, 3.2, 8), darkMetalMat);
    cap.position.set(tx, citadelY + 11.6, tz);
    originGroup.add(cap);
  }

  // PHYSICAL DIMENSIONAL PORTAL GATE LANDMARK (mirrors the Landing Portal inside the 3D world!)
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, citadelY + 5.1, -13.1);

  const portalPlinth = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.4, 3.2), stoneMat);
  portalPlinth.position.set(0, -4.6, 0);
  portalPlinth.receiveShadow = true;
  portalGroup.add(portalPlinth);

  const portalOuterRing = new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.56, 14, 48), darkMetalMat);
  portalOuterRing.castShadow = true;
  portalGroup.add(portalOuterRing);

  const portalRuneRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.15, 0.14, 10, 40),
    new THREE.MeshBasicMaterial({ color: 0x8b6af2 }),
  );
  portalGroup.add(portalRuneRing);

  const portalShaderMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float r = length(vUv);
        if (r > 1.0) discard;
        float angle = atan(vUv.y, vUv.x);
        float swirl = sin(angle * 5.0 + r * 9.0 - uTime * 2.2) * 0.5 + 0.5;
        vec3 deep = vec3(0.08, 0.18, 0.45);
        vec3 violet = vec3(0.55, 0.31, 0.88);
        vec3 cyan = vec3(0.45, 0.82, 1.0);
        vec3 col = mix(deep, violet, swirl * 0.72 + r * 0.25);
        col = mix(col, cyan, smoothstep(0.65, 0.98, r));
        float alpha = smoothstep(1.0, 0.82, r) * (0.45 + 0.28 * r);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const portalDisc = new THREE.Mesh(new THREE.CircleGeometry(4.0, 40), portalShaderMat);
  portalGroup.add(portalDisc);

  const shardGeo = new THREE.OctahedronGeometry(0.42, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0x3b3556,
    emissive: 0x5c38b0,
    emissiveIntensity: 0.4,
    roughness: 0.4,
    metalness: 0.65,
  });
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    const rad = 5.65 + (i % 2) * 0.4;
    const shard = new THREE.Mesh(shardGeo, shardMat);
    portalGroup.add(shard);
    portalShards.push({ mesh: shard, angle: a, radius: rad, yOff: (i % 3) * 0.18 });
  }

  const portalLight = new THREE.PointLight(0x8860f5, 14, 24, 1.4);
  portalLight.position.set(0, 0, 2.2);
  portalGroup.add(portalLight);
  originGroup.add(portalGroup);
  collisions.addBox('origin-portal-pillar-l', -4.8, -13.1, 1.3, 1.6, citadelY + 9);
  collisions.addBox('origin-portal-pillar-r', 4.8, -13.1, 1.3, 1.6, citadelY + 9);

  scene.add(originGroup);

  // ==========================================================
  // 5. REGION 01 — THE WILDERNESS (Detailed Cabins, Porch, Gable Roofs)
  // ==========================================================
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodCabin,
    roughness: 0.88,
    metalness: 0.04,
  });
  const shingleMat = new THREE.MeshStandardMaterial({
    map: textures.roofShingle,
    roughness: 0.82,
    metalness: 0.1,
  });
  const foundationMat = new THREE.MeshStandardMaterial({
    map: textures.bridgeStone,
    color: 0x62666e,
    roughness: 0.9,
  });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf7cf82,
    emissive: 0xd99b43,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  const trimWoodMat = new THREE.MeshStandardMaterial({
    color: 0x452d1a,
    roughness: 0.88,
  });

  // All cabins placed strictly clear of roads & bridges with gravel driveways & realistic setbacks
  const cabins = [
    { x: -75, z: 43, w: 6.5, h: 4.1, d: 5.5, rot: 0.08 }, // Timberline West Cabin
    { x: -75, z: 58, w: 7.2, h: 4.4, d: 5.8, rot: 0 }, // Supply outpost shop
    { x: -50, z: 66, w: 8.2, h: 4.2, d: 5.4, rot: 0 }, // South Valley Lodge
    { x: -36, z: 44, w: 7.4, h: 4.0, d: 5.8, rot: 0 }, // Ranger Vehicle Bay (inside perimeter)
  ];
  const gravelMat = new THREE.MeshStandardMaterial({
    color: 0x5c574e,
    roughness: 0.96,
    metalness: 0.02,
  });
  // Rover parking apron beside the Vehicle Bay (connects smoothly toward perimeter road)
  const bayPad = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.14, 7.6), gravelMat);
  bayPad.position.set(-43.2, getGroundHeight(-43.2, 46.5) + 0.01, 46.5);
  bayPad.receiveShadow = true;
  scene.add(bayPad);

  cabins.forEach((c, idx) => {
    placedBuildings.push({
      id: `cabin-${idx}`,
      x: c.x,
      z: c.z,
      width: c.w + 0.6,
      depth: c.d + 0.6,
      rot: c.rot,
      kind: 'box',
      roadSetback: 2.2,
    });
    const g = new THREE.Group();
    const gy = getGroundHeight(c.x, c.z);
    g.position.set(c.x, gy, c.z);
    g.rotation.y = c.rot;

    // Deep concrete foundation skirt so zero floating on sloped ground
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(c.w + 0.5, 1.8, c.d + 0.5),
      foundationMat,
    );
    skirt.position.y = -0.5;
    skirt.receiveShadow = true;
    g.add(skirt);

    const base = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), woodMat);
    base.position.y = c.h / 2 + 0.3;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    // Pitched shingled gable roof with eaves overhang
    const roof = new THREE.Mesh(
      makeGableRoofGeometry(c.w + 1.15, c.d + 1.35, 2.35),
      shingleMat,
    );
    roof.position.y = c.h + 0.28;
    roof.castShadow = true;
    g.add(roof);

    // Stone chimney stack
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.4, 0.85), foundationMat);
    chimney.position.set(-c.w * 0.28, c.h + 1.8, -c.d * 0.15);
    chimney.castShadow = true;
    g.add(chimney);

    // Front covered timber porch + posts
    const deck = new THREE.Mesh(new THREE.BoxGeometry(c.w * 0.86, 0.32, 1.9), trimWoodMat);
    deck.position.set(0, 0.32, c.d / 2 + 0.95);
    deck.receiveShadow = true;
    g.add(deck);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(c.w * 0.9, 0.18, 2.1), shingleMat);
    awning.position.set(0, 3.05, c.d / 2 + 0.98);
    awning.rotation.x = 0.12;
    g.add(awning);
    for (const sx of [-c.w * 0.38, c.w * 0.38]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.7, 0.22), trimWoodMat);
      post.position.set(sx, 1.68, c.d / 2 + 1.75);
      g.add(post);
    }

    // Framed doorway & mullioned warm lit windows
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 0.16), trimWoodMat);
    door.position.set(0, 1.45, c.d / 2 + 0.04);
    g.add(door);

    for (const wx of [-c.w * 0.27, c.w * 0.27]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.18, 0.16), trimWoodMat);
      frame.position.set(wx, 2.25, c.d / 2 + 0.04);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.18), winGlowMat);
      pane.position.set(wx, 2.25, c.d / 2 + 0.05);
      g.add(frame, pane);
    }

    scene.add(g);
    collisions.addBox(`cabin-${idx}`, c.x, c.z, c.w * 0.98, c.d * 0.98, gy + c.h + 2.5);

    // Subtle timber ranch fence segment flanking the front setback of residential cabins
    if (idx === 0 || idx === 2) {
      const fz = idx === 0 ? c.z : c.z - c.d / 2 - 2.0;
      const fx = idx === 0 ? c.x + c.w / 2 + 2.0 : c.x;
      const fy = getGroundHeight(fx, fz);
      const fg = new THREE.Group();
      fg.position.set(fx, fy, fz);
      if (idx === 0) fg.rotation.y = Math.PI / 2;
      for (const px of [-2.4, 0, 2.4]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), trimWoodMat);
        post.position.set(px, 0.52, 0);
        fg.add(post);
      }
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.1, 0.08), trimWoodMat);
      railTop.position.set(0, 0.84, 0);
      const railBot = railTop.clone();
      railBot.position.set(0, 0.44, 0);
      fg.add(railTop, railBot);
      scene.add(fg);
    }
  });

  // Valley Radio Tower (Python Mission 1 Landmark)
  const radioTower = new THREE.Group();
  const rtx = -55;
  const rtz = 37;
  radioTower.position.set(rtx, getGroundHeight(rtx, rtz), rtz);
  const rtPad = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.2, 4.2), foundationMat);
  rtPad.position.y = -0.35;
  radioTower.add(rtPad);
  for (let side = 0; side < 4; side += 1) {
    const a = (side * Math.PI) / 2 + Math.PI / 4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 18.8, 6), darkMetalMat);
    leg.position.set(Math.cos(a) * 1.1, 9.0, Math.sin(a) * 1.1);
    leg.rotation.z = Math.cos(a) * 0.08;
    leg.rotation.x = -Math.sin(a) * 0.08;
    leg.castShadow = true;
    radioTower.add(leg);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 22, 6), railMat);
  mast.position.y = 11;
  radioTower.add(mast);
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.2, 0.65, 12), railMat);
  dish.position.set(0, 14.5, 0.9);
  dish.rotation.x = Math.PI / 2.2;
  radioTower.add(dish);
  const radioBeaconMat = new THREE.MeshBasicMaterial({ color: 0xff5a5a });
  const beaconBulb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), radioBeaconMat);
  beaconBulb.position.y = 22.1;
  radioTower.add(beaconBulb);
  scene.add(radioTower);
  collisions.addCircle('radio-tower', rtx, rtz, 1.9, 24);

  // Survivor Campfire ringed with stones
  const fireGroup = new THREE.Group();
  fireGroup.position.set(-55, getGroundHeight(-55, 50), 50);
  for (let i = 0; i < 8; i += 1) {
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), foundationMat);
    const a = (i / 8) * Math.PI * 2;
    st.position.set(Math.cos(a) * 0.72, 0.12, Math.sin(a) * 0.72);
    fireGroup.add(st);
  }
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.15, 7),
    new THREE.MeshBasicMaterial({ color: 0xff9b38 }),
  );
  flame.position.y = 0.55;
  fireGroup.add(flame);
  const fireLight = new THREE.PointLight(0xff9b40, 8, 16, 1.5);
  fireLight.position.y = 1.6;
  fireGroup.add(fireLight);
  scene.add(fireGroup);

  // ==========================================================
  // 6. REGION 02 — NEON DISTRICT (Setback Skyscrapers & Lighting)
  // ==========================================================
  const glassMat = new THREE.MeshStandardMaterial({
    map: textures.skyscraperGlass,
    roughness: 0.25,
    metalness: 0.74,
    emissive: 0x261547,
    emissiveIntensity: 0.45,
  });
  const neonTrimMat = new THREE.MeshBasicMaterial({ color: 0xa47af8 });
  const neonCyanMat = new THREE.MeshBasicMaterial({ color: 0x62d2f5 });

  const skyscrapers = [
    { x: -74, z: -70, w: 9, h: 28, d: 9 },
    { x: -56, z: -74, w: 10, h: 36, d: 9 },
    { x: -78, z: -52, w: 9, h: 22, d: 11 },
    { x: -42, z: -72, w: 8.5, h: 26, d: 8.5 },
    { x: -76, z: -36, w: 8, h: 17, d: 8 },
  ];
  skyscrapers.forEach((b, idx) => {
    placedBuildings.push({
      id: `neon-tower-${idx}`,
      x: b.x,
      z: b.z,
      width: b.w + 1.2,
      depth: b.d + 1.2,
      kind: 'box',
      roadSetback: 2.2,
    });
    const gy = getGroundHeight(b.x, b.z);
    const grp = new THREE.Group();
    grp.position.set(b.x, gy, b.z);

    // Concrete lobby plinth sunk into ground
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(b.w + 1.2, 4.2, b.d + 1.2),
      foundationMat,
    );
    plinth.position.y = 1.1;
    plinth.receiveShadow = true;
    grp.add(plinth);

    const tower = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h * 0.74, b.d), glassMat);
    tower.position.y = b.h * 0.37 + 2.0;
    tower.castShadow = true;
    tower.receiveShadow = true;
    grp.add(tower);

    // Upper architectural setback tier
    const upperW = b.w * 0.74;
    const upperH = b.h * 0.28;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(upperW, upperH, b.d * 0.74), glassMat);
    upper.position.y = b.h * 0.74 + upperH / 2 + 1.9;
    upper.castShadow = true;
    grp.add(upper);

    // Glowing horizontal crown & vertical accent strip
    const accentMat = idx % 2 === 0 ? neonTrimMat : neonCyanMat;
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(upperW + 0.35, 0.48, b.d * 0.74 + 0.35),
      accentMat,
    );
    crown.position.y = b.h * 0.74 + upperH + 1.3;
    grp.add(crown);
    const vStrip = new THREE.Mesh(new THREE.BoxGeometry(0.28, b.h * 0.72, 0.28), accentMat);
    vStrip.position.set(b.w / 2 + 0.06, b.h * 0.37 + 2.0, b.d / 2 + 0.06);
    grp.add(vStrip);

    // Rooftop HVAC + mast
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 1.8), darkMetalMat);
    hvac.position.set(0.9, b.h + 2.4, -0.8);
    grp.add(hvac);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 6.2, 6), railMat);
    antenna.position.set(-1.1, b.h + 4.8, 0.5);
    grp.add(antenna);

    scene.add(grp);
    collisions.addBox(`neon-tower-${idx}`, b.x, b.z, b.w + 0.8, b.d + 0.8, gy + b.h);
  });

  // Transit Monorail Arch
  const archGroup = new THREE.Group();
  archGroup.position.set(-54, 0, -40);
  const archL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.6, 1.8), darkMetalMat);
  archL.position.set(-5, 4.3, 0);
  const archR = archL.clone();
  archR.position.set(5, 4.3, 0);
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(12.6, 1.55, 2.3), darkMetalMat);
  archTop.position.set(0, 9.2, 0);
  const archStrip = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.32, 2.42), neonCyanMat);
  archStrip.position.set(0, 8.6, 0);
  archGroup.add(archL, archR, archTop, archStrip);
  scene.add(archGroup);
  collisions.addBox('neon-arch-l', -59, -40, 1.6, 2.0, 9);
  collisions.addBox('neon-arch-r', -49, -40, 1.6, 2.0, 9);

  // ==========================================================
  // 7. REGION 03 — THE IRON DEPTHS (Foundations, Piping & Turbine)
  // ==========================================================
  const steelMat = new THREE.MeshStandardMaterial({
    map: textures.industrialSteel,
    roughness: 0.58,
    metalness: 0.56,
  });
  const coolingConcreteMat = new THREE.MeshStandardMaterial({
    color: 0x76716e,
    roughness: 0.86,
    metalness: 0.1,
  });

  const coolingTowers = [
    { x: 77, z: 64 },
    { x: 89, z: 48 },
  ];
  coolingTowers.forEach((ct, idx) => {
    placedBuildings.push({
      id: `cooling-${idx}`,
      x: ct.x,
      z: ct.z,
      width: 12,
      depth: 12,
      kind: 'circle',
      radius: 6.1,
      roadSetback: 2.2,
    });
    const gy = getGroundHeight(ct.x, ct.z);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 6.7, 1.8, 18), foundationMat);
    pad.position.set(ct.x, gy - 0.5, ct.z);
    scene.add(pad);

    const pts = [
      new THREE.Vector2(5.8, 0),
      new THREE.Vector2(4.4, 8),
      new THREE.Vector2(3.6, 15),
      new THREE.Vector2(4.3, 21),
    ];
    const geo = new THREE.LatheGeometry(pts, 20);
    const mesh = new THREE.Mesh(geo, coolingConcreteMat);
    mesh.position.set(ct.x, gy, ct.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    collisions.addCircle(`cooling-${idx}`, ct.x, ct.z, 5.5, gy + 21);

    const steamMat = new THREE.MeshBasicMaterial({
      color: 0xe6e4de,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    for (let p = 0; p < 3; p += 1) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(2.6 + p * 0.7, 10, 8), steamMat);
      puff.position.set(ct.x, gy + 22 + p * 4, ct.z);
      scene.add(puff);
      steamPlumes.push({
        mesh: puff,
        basePos: new THREE.Vector3(ct.x, gy + 21.5, ct.z),
        phase: p * 0.33 + idx * 0.5,
      });
    }
  });

  // Turbine Generator Hall with concrete foundation, vents & spinning turbine fan (set well back from road)
  const hallX = 61;
  const hallZ = 69;
  placedBuildings.push({
    id: 'iron-hall',
    x: hallX,
    z: hallZ,
    width: 16.2,
    depth: 12.2,
    kind: 'box',
    roadSetback: 2.2,
  });
  const hallY = getGroundHeight(hallX, hallZ);
  const hallPad = new THREE.Mesh(new THREE.BoxGeometry(16.2, 1.8, 12.2), foundationMat);
  hallPad.position.set(hallX, hallY - 0.5, hallZ);
  scene.add(hallPad);
  const hall = new THREE.Mesh(new THREE.BoxGeometry(15, 7.6, 11), steelMat);
  hall.position.set(hallX, hallY + 3.8, hallZ);
  hall.castShadow = true;
  hall.receiveShadow = true;
  scene.add(hall);
  const hallRoofCap = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.55, 11.6), darkMetalMat);
  hallRoofCap.position.set(hallX, hallY + 7.85, hallZ);
  scene.add(hallRoofCap);
  collisions.addBox('iron-hall', hallX, hallZ, 15.2, 11.2, hallY + 9);

  // Spinning industrial exhaust turbine fan on front face of hall
  const turbineFan = new THREE.Group();
  turbineFan.position.set(hallX, hallY + 4.4, hallZ - 5.65);
  const fanShroud = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.22, 8, 20), darkMetalMat);
  turbineFan.add(fanShroud);
  const fanBlades = new THREE.Group();
  for (let i = 0; i < 6; i += 1) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.1, 0.14), railMat);
    blade.rotation.z = (i * Math.PI) / 3;
    fanBlades.add(blade);
  }
  turbineFan.add(fanBlades);
  scene.add(turbineFan);

  // Storage Silo Tanks + Overhead Connecting Pipes
  for (let i = 0; i < 3; i += 1) {
    const sx = 34 + i * 6.0;
    const sz = 69;
    placedBuildings.push({
      id: `iron-tank-${i}`,
      x: sx,
      z: sz,
      width: 4.4,
      depth: 4.4,
      kind: 'circle',
      radius: 2.25,
      roadSetback: 2.2,
    });
    const sy = getGroundHeight(sx, sz);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 8.2, 14), steelMat);
    tank.position.set(sx, sy + 3.7, sz);
    tank.castShadow = true;
    scene.add(tank);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), darkMetalMat);
    dome.position.set(sx, sy + 7.8, sz);
    scene.add(dome);
    collisions.addCircle(`iron-tank-${i}`, sx, sz, 2.2, sy + 8.5);
  }
  const overheadPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 22.0, 10), railMat);
  overheadPipe.rotation.z = Math.PI / 2;
  overheadPipe.position.set(45, hallY + 5.6, 69);
  scene.add(overheadPipe);

  // ==========================================================
  // 8. REGION 04 — DIGITAL FRONTIER (Orbital Rings & Tracking Dishes)
  // ==========================================================
  const digiMat = new THREE.MeshStandardMaterial({
    map: textures.digitalFacade,
    roughness: 0.25,
    metalness: 0.68,
    emissive: 0x1b2444,
    emissiveIntensity: 0.42,
  });

  const atriumX = 58;
  const atriumZ = -74;
  placedBuildings.push({
    id: 'digital-atrium',
    x: atriumX,
    z: atriumZ,
    width: 15,
    depth: 15,
    kind: 'circle',
    radius: 8.6,
    roadSetback: 2.2,
  });
  const atriumY = getGroundHeight(atriumX, atriumZ);
  const atriumPad = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.2, 1.8, 12), foundationMat);
  atriumPad.position.set(atriumX, atriumY - 0.4, atriumZ);
  scene.add(atriumPad);

  const atrium = new THREE.Mesh(
    new THREE.IcosahedronGeometry(7.2, 1),
    new THREE.MeshPhysicalMaterial({
      color: 0x2a395c,
      roughness: 0.16,
      metalness: 0.74,
      emissive: 0x422078,
      emissiveIntensity: 0.36,
    }),
  );
  atrium.position.set(atriumX, atriumY + 4.1, atriumZ);
  atrium.castShadow = true;
  scene.add(atrium);
  collisions.addCircle('digital-atrium', atriumX, atriumZ, 7.2, atriumY + 12);

  // Rotating orbital energy ring around the geodesic atrium
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(9.1, 0.18, 8, 42), neonCyanMat);
  orbitRing.position.set(atriumX, atriumY + 4.8, atriumZ);
  orbitRing.rotation.x = Math.PI / 2.6;
  scene.add(orbitRing);
  orbitalRings.push(orbitRing);

  const dataTowers = [
    { x: 76, z: -66, h: 20 },
    { x: 40, z: -70, h: 16 },
    { x: 76, z: -40, h: 14 },
  ];
  dataTowers.forEach((dt, idx) => {
    placedBuildings.push({
      id: `digi-tower-${idx}`,
      x: dt.x,
      z: dt.z,
      width: 9,
      depth: 9,
      kind: 'circle',
      radius: 4.5,
      roadSetback: 2.2,
    });
    const gy = getGroundHeight(dt.x, dt.z);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.4, dt.h, 6), digiMat);
    m.position.set(dt.x, gy + dt.h / 2 - 0.3, dt.z);
    m.castShadow = true;
    scene.add(m);
    collisions.addCircle(`digi-tower-${idx}`, dt.x, dt.z, 4.3, gy + dt.h);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.2, 8, 24), neonTrimMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(dt.x, gy + dt.h * 0.72, dt.z);
    scene.add(ring);
    orbitalRings.push(ring);
  });

  // High-Gain Tracking Satellite Dish Array
  for (let i = 0; i < 2; i += 1) {
    const dx = 76 + i * 8;
    const dz = -78;
    const gy = getGroundHeight(dx, dz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.35, 5.2, 8), darkMetalMat);
    base.position.set(dx, gy + 2.1, dz);
    scene.add(base);
    const dishMesh = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 0.5, 1.15, 14), railMat);
    dishMesh.position.set(dx, gy + 5.2, dz);
    dishMesh.rotation.x = Math.PI / 3;
    dishMesh.castShadow = true;
    scene.add(dishMesh);
    trackingDishes.push(dishMesh);
    collisions.addCircle(`dish-${i}`, dx, dz, 1.8, gy + 6);
  }

  // Validate world layout integrity (roads vs buildings, building vs building)
  const layoutIssues = validateWorldLayout(placedBuildings, WORLD_ROADS);
  if (layoutIssues.length > 0) {
    console.warn('[WorldPlacementValidator] Layout notices:', layoutIssues);
  }

  // ==========================================================
  // 9. MULTI-TIER PINES, DECIDUOUS TREES, BOULDERS & SWAYING GRASS
  // ==========================================================
  const pinePositions: Array<{ x: number; y: number; z: number; s: number; rot: number }> = [];
  const broadleafPositions: Array<{ x: number; y: number; z: number; s: number; rot: number }> = [];
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let attempt = 0; attempt < 1100 && pinePositions.length + broadleafPositions.length < 250; attempt += 1) {
    const x = (rand() - 0.5) * 204;
    const z = (rand() - 0.5) * 204;
    const r = Math.hypot(x, z);
    if (r < 32 || r > 99) continue;

    let nearRoad = false;
    for (const road of WORLD_ROADS) {
      if (pointToSegmentDist(x, z, road.from.x, road.from.z, road.to.x, road.to.z) < road.width + 4.8) {
        nearRoad = true;
        break;
      }
    }
    if (nearRoad) continue;

    const centers = [
      REGIONS.wilderness.center,
      REGIONS.neon.center,
      REGIONS.iron.center,
      REGIONS.digital.center,
    ];
    if (centers.some((c) => Math.hypot(x - c.x, z - c.z) < 23)) continue;

    const y = getTerrainHeight(x, z);
    if (y < WATER_BASE_LEVEL + 0.55 || y > 10.5) continue;

    const s = 0.8 + rand() * 0.58;
    const rot = rand() * Math.PI * 2;
    if (rand() < 0.24 && x < 20) {
      broadleafPositions.push({ x, y, z, s, rot });
    } else {
      pinePositions.push({ x, y, z, s, rot });
    }
    if ((pinePositions.length + broadleafPositions.length) % 2 === 0) {
      collisions.addCircle(`tree-${attempt}`, x, z, 0.7 * s, y + 6 * s);
    }
  }

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3626, roughness: 0.94 });
  const pineCanopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 });

  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.36, 3.2, 6);
  const cone1Geo = new THREE.ConeGeometry(2.35, 3.1, 7);
  const cone2Geo = new THREE.ConeGeometry(1.82, 2.75, 7);
  const cone3Geo = new THREE.ConeGeometry(1.22, 2.25, 7);

  const pTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, pinePositions.length);
  const pTier1 = new THREE.InstancedMesh(cone1Geo, pineCanopyMat, pinePositions.length);
  const pTier2 = new THREE.InstancedMesh(cone2Geo, pineCanopyMat, pinePositions.length);
  const pTier3 = new THREE.InstancedMesh(cone3Geo, pineCanopyMat, pinePositions.length);

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  pinePositions.forEach((tp, idx) => {
    dummy.position.set(tp.x, tp.y + 1.45 * tp.s, tp.z);
    dummy.scale.set(tp.s, tp.s, tp.s);
    dummy.rotation.set(0, tp.rot, 0);
    dummy.updateMatrix();
    pTrunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.x, tp.y + 3.4 * tp.s, tp.z);
    dummy.updateMatrix();
    pTier1.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.x, tp.y + 5.1 * tp.s, tp.z);
    dummy.rotation.y = tp.rot + 0.5;
    dummy.updateMatrix();
    pTier2.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.x, tp.y + 6.55 * tp.s, tp.z);
    dummy.rotation.y = tp.rot + 1.1;
    dummy.updateMatrix();
    pTier3.setMatrixAt(idx, dummy.matrix);

    tint.setHSL(0.28 + (rand() - 0.5) * 0.045, 0.44, 0.24 + rand() * 0.09);
    pTier1.setColorAt(idx, tint);
    tint.offsetHSL(0, 0.02, 0.04);
    pTier2.setColorAt(idx, tint);
    tint.offsetHSL(0, 0.02, 0.04);
    pTier3.setColorAt(idx, tint);
  });

  [pTrunks, pTier1, pTier2, pTier3].forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
    scene.add(m);
  });

  // Broadleaf deciduous clusters
  const blTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, broadleafPositions.length);
  const blCrowns = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(2.1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
    broadleafPositions.length,
  );
  broadleafPositions.forEach((bp, idx) => {
    dummy.position.set(bp.x, bp.y + 1.45 * bp.s, bp.z);
    dummy.scale.set(bp.s * 1.1, bp.s, bp.s * 1.1);
    dummy.rotation.set(0, bp.rot, 0);
    dummy.updateMatrix();
    blTrunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(bp.x, bp.y + 3.9 * bp.s, bp.z);
    dummy.scale.set(bp.s * 1.25, bp.s * 0.92, bp.s * 1.25);
    dummy.updateMatrix();
    blCrowns.setMatrixAt(idx, dummy.matrix);

    tint.setHSL(0.22 + (rand() - 0.5) * 0.08, 0.45, 0.31 + rand() * 0.08);
    blCrowns.setColorAt(idx, tint);
  });
  blTrunks.castShadow = true;
  blCrowns.castShadow = true;
  blTrunks.instanceMatrix.needsUpdate = true;
  blCrowns.instanceMatrix.needsUpdate = true;
  if (blCrowns.instanceColor) blCrowns.instanceColor.needsUpdate = true;
  scene.add(blTrunks, blCrowns);

  // Instanced Multi-Blade Wind-Swaying Grass Clusters (natural heights, color variation, zero road clipping)
  const grassCount = 1350;
  const grassUniforms = {
    uTime: { value: 0 },
    uWind: { value: 0.4 },
  };
  // Build a realistic 3-crossed-blade tuft geometry (6 triangles total per cluster)
  const gPositions: number[] = [];
  const gHeights: number[] = [];
  for (let b = 0; b < 3; b += 1) {
    const ang = (b * Math.PI) / 3;
    const hw = 0.24;
    const h = 0.72 + (b % 2) * 0.16;
    const cx = Math.cos(ang) * hw;
    const cz = Math.sin(ang) * hw;
    const tipLean = (b - 1) * 0.08;
    gPositions.push(
      -cx, 0, -cz,
      cx, 0, cz,
      tipLean, h, -tipLean,
    );
    gHeights.push(0, 0, 1);
  }
  const grassGeo = new THREE.BufferGeometry();
  grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPositions, 3));
  grassGeo.setAttribute('aHeight', new THREE.Float32BufferAttribute(gHeights, 1));
  grassGeo.computeVertexNormals();

  const grassMat = new THREE.ShaderMaterial({
    uniforms: grassUniforms,
    side: THREE.DoubleSide,
    vertexShader: `
      attribute float aHeight;
      uniform float uTime;
      uniform float uWind;
      varying float vH;
      varying vec3 vTint;
      void main() {
        vH = aHeight;
        #ifdef USE_INSTANCING_COLOR
          vTint = instanceColor;
        #else
          vTint = vec3(0.45, 0.56, 0.24);
        #endif
        vec3 p = position;
        float phase = instanceMatrix[3].x * 0.23 + instanceMatrix[3].z * 0.19;
        float gust = sin(uTime * (1.7 + uWind * 1.4) + phase) + 0.35 * sin(uTime * 3.1 + phase * 1.9);
        float sway = gust * 0.16 * uWind * (vH * vH);
        p.x += sway;
        p.z += sway * 0.55;
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vH;
      varying vec3 vTint;
      void main() {
        vec3 baseCol = vTint * 0.5;
        vec3 tipCol = vTint * 1.24;
        gl_FragColor = vec4(mix(baseCol, tipCol, vH), 1.0);
      }
    `,
  });
  const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  const gTint = new THREE.Color();
  let gIdx = 0;
  for (let i = 0; i < 4200 && gIdx < grassCount; i += 1) {
    const gx = (rand() - 0.5) * 185;
    const gz = (rand() - 0.5) * 185;
    const r = Math.hypot(gx, gz);
    if (r < 34 || r > 96) continue;
    const gy = getTerrainHeight(gx, gz);
    if (gy < WATER_BASE_LEVEL + 0.42 || gy > 6.5) continue;
    // Keep strictly clear of roads, shoulders & cabin footprints
    if (
      WORLD_ROADS.some(
        (rd) => pointToSegmentDist(gx, gz, rd.from.x, rd.from.z, rd.to.x, rd.to.z) < rd.width + 3.2,
      )
    ) {
      continue;
    }
    if (
      placedBuildings.some(
        (b) => Math.hypot(gx - b.x, gz - b.z) < Math.max(b.width, b.depth) * 0.7 + 2.2,
      )
    ) {
      continue;
    }
    if (Math.hypot(gx + 43.2, gz - 46.5) < 5.2) continue;
    const gs = 0.58 + rand() * 0.92;
    dummy.position.set(gx, gy - 0.04, gz);
    dummy.scale.set(gs * (0.9 + rand() * 0.35), gs * (0.75 + rand() * 0.55), gs * (0.9 + rand() * 0.35));
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(gIdx, dummy.matrix);
    // Natural color variation (lush wilderness olive, golden dry tips, cooler shade in north)
    const dryBias = gx > 20 ? 0.05 : 0;
    const hue = 0.21 + (rand() - 0.5) * 0.06 - dryBias;
    const sat = 0.36 + rand() * 0.22;
    const lit = 0.28 + rand() * 0.14;
    gTint.setHSL(hue, sat, lit);
    grassMesh.setColorAt(gIdx, gTint);
    gIdx += 1;
  }
  grassMesh.count = gIdx;
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  grassMesh.computeBoundingSphere();
  scene.add(grassMesh);

  // Instanced Boulders
  const rockCount = 80;
  const rockGeo = new THREE.DodecahedronGeometry(1.4, 1);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x676b6d,
    normalMap: textures.terrainNormal,
    roughness: 0.94,
    metalness: 0.05,
  });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  let rockIdx = 0;
  for (let i = 0; i < 420 && rockIdx < rockCount; i += 1) {
    const x = (rand() - 0.5) * 195;
    const z = (rand() - 0.5) * 195;
    const r = Math.hypot(x, z);
    if (r < 31 || r > 96) continue;
    const y = getTerrainHeight(x, z);
    if (y < WATER_BASE_LEVEL + 0.1) continue;
    if (
      WORLD_ROADS.some(
        (rd) => pointToSegmentDist(x, z, rd.from.x, rd.from.z, rd.to.x, rd.to.z) < rd.width + 4,
      )
    ) {
      continue;
    }
    if (
      placedBuildings.some(
        (b) => Math.hypot(x - b.x, z - b.z) < Math.max(b.width, b.depth) * 0.75 + 2.5,
      )
    ) {
      continue;
    }
    const s = 0.7 + rand() * 1.1;
    dummy.position.set(x, y + 0.35 * s, z);
    dummy.scale.set(s * 1.2, s * 0.76, s);
    dummy.rotation.set(rand(), rand(), rand());
    dummy.updateMatrix();
    rocks.setMatrixAt(rockIdx, dummy.matrix);
    collisions.addCircle(`rock-${rockIdx}`, x, z, 1.1 * s, y + 1.8 * s);
    rockIdx += 1;
  }
  rocks.count = rockIdx;
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  rocks.instanceMatrix.needsUpdate = true;
  rocks.computeBoundingSphere();
  scene.add(rocks);

  // ==========================================================
  // 10. INTERACTIVE MISSION TERMINALS
  // ==========================================================
  const terminalBaseMat = new THREE.MeshStandardMaterial({
    color: 0x1e2436,
    roughness: 0.42,
    metalness: 0.75,
  });

  for (const m of MISSIONS) {
    if (m.order > 5 && m.regionId !== 'origin') continue;
    const grp = new THREE.Group();
    const gy = Math.max(m.location.y, getGroundHeight(m.location.x, m.location.z));
    grp.position.set(m.location.x, gy, m.location.z);

    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.75), terminalBaseMat);
    pedestal.position.y = 0.6;
    pedestal.castShadow = true;
    grp.add(pedestal);

    const screenMat = new THREE.MeshStandardMaterial({
      color: 0x7842b5,
      emissive: 0x7842b5,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    const screen = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.72, 0.14), screenMat);
    screen.position.set(0, 1.48, 0.08);
    screen.rotation.x = -0.25;
    grp.add(screen);

    const beaconMat = new THREE.MeshBasicMaterial({
      color: m.order === 1 ? 0xf3d299 : 0xa78adb,
      transparent: true,
      opacity: m.order === 1 ? 0.42 : 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beaconMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.26, 9.5, 8, 1, true),
      beaconMat,
    );
    beaconMesh.position.y = 5.4;
    grp.add(beaconMesh);

    // Strictly hide future locked terminals until previous mission completes
    const startsVisible = m.order === 1;
    grp.visible = startsVisible;
    scene.add(grp);
    collisions.addCircle(`term-col-${m.id}`, m.location.x, m.location.z, 0.75, gy + 2.2, startsVisible);

    terminals.push({
      missionId: m.id,
      position: new THREE.Vector3(m.location.x, gy, m.location.z),
      screenMat,
      beaconMesh,
      beaconMat,
      group: grp,
    });
  }

  // ==========================================================
  // 11. COLLECTIBLE OLIVE SUPPLY CRATES
  // ==========================================================
  const crateMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d37,
    roughness: 0.72,
    metalness: 0.25,
  });
  const crateTrimMat = new THREE.MeshStandardMaterial({
    color: 0x20251e,
    roughness: 0.55,
    metalness: 0.5,
  });

  const crateCoords = [
    { id: 'crate-1', x: -45, z: 42, scrap: 2, med: true, chip: false },
    { id: 'crate-2', x: -62, z: 36, scrap: 3, med: false, chip: true },
    { id: 'crate-3', x: -34, z: 58, scrap: 2, med: true, chip: false },
    { id: 'crate-4', x: -48, z: -42, scrap: 2, med: false, chip: true },
    { id: 'crate-5', x: -68, z: -34, scrap: 3, med: true, chip: false },
    { id: 'crate-6', x: 52, z: 44, scrap: 3, med: false, chip: true },
    { id: 'crate-7', x: 70, z: 38, scrap: 2, med: true, chip: false },
    { id: 'crate-8', x: 48, z: -40, scrap: 2, med: false, chip: true },
    { id: 'crate-9', x: 68, z: -42, scrap: 3, med: true, chip: false },
    { id: 'crate-10', x: 4, z: 12, scrap: 4, med: true, chip: true },
  ];

  crateCoords.forEach((cc) => {
    const g = new THREE.Group();
    const gy = getGroundHeight(cc.x, cc.z);
    g.position.set(cc.x, gy, cc.z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.72, 0.85), crateMat);
    body.position.y = 0.36;
    body.castShadow = true;
    g.add(body);
    const latch = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 0.92), crateTrimMat);
    latch.position.y = 0.68;
    g.add(latch);
    scene.add(g);
    collisions.addBox(`crate-col-${cc.id}`, cc.x, cc.z, 1.35, 0.85, gy + 0.9);
    crates.push({
      id: cc.id,
      position: new THREE.Vector3(cc.x, gy, cc.z),
      group: g,
      opened: false,
      rewardScrap: cc.scrap,
      rewardMedkit: cc.med,
      rewardChip: cc.chip,
    });
  });

  // ==========================================================
  // 12. REPAIRABLE ROUTE GATES
  // ==========================================================
  ROUTE_GATES.forEach((rg) => {
    const grp = new THREE.Group();
    const gy = getGroundHeight(rg.position.x, rg.position.z);
    grp.position.set(rg.position.x, gy, rg.position.z);
    grp.rotation.y = rg.rotationY;

    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.8, 0.95), darkMetalMat);
    postL.position.set(-rg.width / 2, 1.7, 0);
    const postR = postL.clone();
    postR.position.set(rg.width / 2, 1.7, 0);
    const barrierMesh = new THREE.Mesh(new THREE.BoxGeometry(rg.width - 0.6, 1.5, 0.6), steelMat);
    barrierMesh.position.set(0, 1.1, 0);
    barrierMesh.castShadow = true;
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf08c42 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), beaconMat);
    bulb.position.set(0, 3.8, 0);
    grp.add(postL, postR, barrierMesh, bulb);
    scene.add(grp);

    collisions.addBox(`gate-${rg.id}`, rg.position.x, rg.position.z, rg.width, 1.4, gy + 3.2, true);
    gates.push({
      id: rg.id,
      name: rg.name,
      position: new THREE.Vector3(rg.position.x, gy, rg.position.z),
      group: grp,
      barrierMesh,
      beaconMat,
      open: false,
      requiredScrap: rg.requiredScrap,
      description: rg.description,
    });
  });

  // ==========================================================
  // 13. DISTANT AIRCRAFT, SUPPLY BALLOON & CLOUDS
  // ==========================================================
  const aircraft = new THREE.Group();
  const planeMat = new THREE.MeshStandardMaterial({
    color: 0xd0d4dc,
    roughness: 0.45,
    metalness: 0.4,
  });
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.35, 9, 8), planeMat);
  fuselage.rotation.x = Math.PI / 2;
  const wings = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.18, 1.7), planeMat);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(4, 0.16, 1.0), planeMat);
  tail.position.set(0, 0.25, -4.1);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 1.2), planeMat);
  fin.position.set(0, 1.1, -4.1);
  aircraft.add(fuselage, wings, tail, fin);
  aircraft.position.set(20, 48, -20);
  scene.add(aircraft);

  const balloon = new THREE.Group();
  const bEnv = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b63a3, roughness: 0.72 }),
  );
  bEnv.scale.set(0.95, 1.2, 0.95);
  const crateDrop = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 1.6, 2.1),
    new THREE.MeshStandardMaterial({ color: 0x45699e, roughness: 0.6 }),
  );
  crateDrop.position.y = -6.2;
  balloon.add(bEnv, crateDrop);
  balloon.position.set(34, 34, -36);
  scene.add(balloon);

  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xfff5e4,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  for (let i = 0; i < 12; i += 1) {
    const cg = new THREE.Group();
    const angle = (i / 12) * Math.PI * 2;
    const rad = 75 + (i % 3) * 28;
    cg.position.set(Math.cos(angle) * rad, 42 + (i % 4) * 5, Math.sin(angle) * rad);
    for (let p = 0; p < 3; p += 1) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(5 + p * 1.8, 8, 6), cloudMat);
      puff.scale.set(1.8, 0.48, 1.2);
      puff.position.set((p - 1) * 6.5, (p % 2) * 1.2, 0);
      cg.add(puff);
    }
    scene.add(cg);
    clouds.push(cg);
  }

  return {
    waterMesh,
    terminals,
    crates,
    gates,
    aircraft,
    balloon,
    steamPlumes,
    originBeam,
    clouds,
    radioBeaconMat,
    updateDynamic(time, dt, waterLevel, originRestored, wetness = 0, windStrength = 0.4) {
      // Smooth water elevation surge during floods/tsunamis + scrolling shimmering ripples
      waterMesh.position.y = THREE.MathUtils.damp(waterMesh.position.y, waterLevel, 2.5, dt);
      textures.waterNormal.offset.x += dt * (0.04 + windStrength * 0.03);
      textures.waterNormal.offset.y += dt * (0.025 + windStrength * 0.02);

      // Wet-road darkening & specular sheen during rain/flood/tsunami
      asphaltMat.roughness = THREE.MathUtils.lerp(0.85, 0.19, wetness);
      asphaltMat.metalness = THREE.MathUtils.lerp(0.06, 0.28, wetness);

      // Wind-swaying grass uniforms
      grassUniforms.uTime.value = time;
      grassUniforms.uWind.value = windStrength;

      // Origin physical Dimensional Portal vortex & orbiting monolith shards
      portalShaderMat.uniforms.uTime.value = time;
      portalRuneRing.rotation.z = time * 0.55;
      portalShards.forEach((ps, i) => {
        const a = ps.angle + time * 0.35;
        ps.mesh.position.set(
          Math.cos(a) * ps.radius,
          Math.sin(a) * ps.radius + Math.sin(time * 1.7 + i) * ps.yOff,
          Math.sin(time * 1.2 + i) * 0.22,
        );
        ps.mesh.rotation.x += dt * 0.7;
        ps.mesh.rotation.y += dt * 0.5;
      });

      // Iron Depths exhaust turbine fan spin + Digital orbital rings + tracking dishes
      fanBlades.rotation.z -= dt * (2.4 + windStrength * 0.4);
      orbitalRings.forEach((ring, idx) => {
        ring.rotation.z = time * (idx === 0 ? 0.45 : -0.35);
      });
      trackingDishes.forEach((dish, idx) => {
        dish.rotation.y = Math.sin(time * 0.3 + idx * 1.2) * 0.55;
      });

      // Orbiting distant aircraft & floating balloon
      const a = time * 0.065;
      aircraft.position.set(Math.cos(a) * 86, 48 + Math.sin(time * 0.4) * 1.5, Math.sin(a) * 86);
      aircraft.rotation.y = -a;
      balloon.position.y = 33 + Math.sin(time * 0.5) * 2.2;

      // Drifting clouds modulated by wind
      clouds.forEach((c, idx) => {
        c.position.x += dt * (0.35 + windStrength * 0.8 + (idx % 3) * 0.15);
        if (c.position.x > 165) c.position.x = -165;
      });

      // Rising steam from Iron Depths cooling towers
      steamPlumes.forEach((sp) => {
        const cycle = (time * 0.18 + sp.phase) % 1;
        sp.mesh.position.set(
          sp.basePos.x + cycle * (3.5 + windStrength * 4.5),
          sp.basePos.y + cycle * 15,
          sp.basePos.z + cycle * 2.2,
        );
        sp.mesh.scale.setScalar(0.8 + cycle * 1.45);
      });

      // Beacon rotation & Origin spire pulse
      spireHalo.rotation.z = time * 0.35;
      beamMat.opacity = originRestored ? 0.38 : 0.1 + Math.sin(time * 1.4) * 0.03;
      radioBeaconMat.color.setHex(Math.sin(time * 3.5) > 0 ? 0xff5a5a : 0x5c1818);
    },
    setMissionCompletedVisual(missionId) {
      const term = terminals.find((t) => t.missionId === missionId);
      if (term) {
        term.screenMat.color.setHex(0x63e2a5);
        term.screenMat.emissive.setHex(0x28b878);
        term.beaconMat.color.setHex(0x63e2a5);
        term.beaconMat.opacity = 0.25;
      }
      if (missionId === 'py-1') {
        radioBeaconMat.color.setHex(0x63e2a5);
      }
    },
    syncMissionVisibility(visibleMissionIds) {
      for (const term of terminals) {
        const show = visibleMissionIds.has(term.missionId);
        term.group.visible = show;
        collisions.setEnabled(`term-col-${term.missionId}`, show);
      }
    },
    setGateOpenVisual(gateId) {
      const g = gates.find((it) => it.id === gateId);
      if (!g) return;
      g.open = true;
      g.barrierMesh.visible = false;
      g.beaconMat.color.setHex(0x63e2a5);
      collisions.setEnabled(`gate-${gateId}`, false);
    },
    setCrateOpenedVisual(crateId) {
      const c = crates.find((it) => it.id === crateId);
      if (!c) return;
      c.opened = true;
      c.group.scale.y = 0.55;
      c.group.visible = false;
      collisions.setEnabled(`crate-col-${crateId}`, false);
    },
  };
}
