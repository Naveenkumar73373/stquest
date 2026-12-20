import * as THREE from 'three';
import { DisasterEventId, WeatherType } from '../core/types';
import { WATER_BASE_LEVEL } from '../world/terrain';

export interface WeatherStateOutput {
  weather: WeatherType;
  label: string;
  waterLevel: number;
  isNight: boolean;
  nightFactor: number;
  wetness: number;
  windStrength: number;
  disasterWarning: string | null;
  cameraShake: number;
  activeDisaster: DisasterEventId | null;
  hazardDamage: { amount: number; source: string } | null;
}

const WEATHER_LABELS: Record<WeatherType, string> = {
  golden: 'Golden Hour',
  clear: 'Clear Skies',
  storm: 'Electrical Storm',
  wildfire: 'Wildfire Alert',
  flood: 'Flood Warning',
  cold: 'Extreme Cold',
  earthquake: 'Seismic Tremor',
  tornado: 'Tornado Warning',
  tsunami: 'Tsunami Wave',
};

export class WeatherSystem {
  private particles: THREE.Points;
  private particleMat: THREE.PointsMaterial;
  private particlePos: Float32Array;
  private particleVel: Float32Array;

  private debrisPoints: THREE.Points;
  private debrisMat: THREE.PointsMaterial;
  private debrisPos: Float32Array;
  private debrisVel: Float32Array;

  private tornadoGroup: THREE.Group;
  private tornadoLayers: THREE.Mesh[] = [];
  private tornadoDebris: THREE.Points;
  private tornadoAngle = 0.6;

  // Mission-linked 3D Tsunami Wave Wall (real approaching crested ocean wave!)
  private tsunamiGroup: THREE.Group;
  private tsunamiFoam: THREE.Mesh;

  // Mission-linked 3D Wildfire Flame Cluster (real physical fire hazard near forest pump!)
  private wildfireGroup: THREE.Group;
  private flameMeshes: THREE.Mesh[] = [];
  private fireCenter = new THREE.Vector3(-48, 0, 62);

  // Mission-linked 3D Toxic Gas Cloud (Iron Depths)
  private gasGroup: THREE.Group;
  private gasPuffs: THREE.Mesh[] = [];

  private skyDome: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private sunOrb: THREE.Mesh;
  private lightningCooldown = 2.8;
  private lightningFlash = 0;

  constructor(
    scene: THREE.Scene,
    private sunLight: THREE.DirectionalLight,
    private hemiLight: THREE.HemisphereLight,
    private rimLight: THREE.DirectionalLight,
    private fog: THREE.FogExp2,
  ) {
    // Procedural gradient sky dome
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x4b74a8) },
        midColor: { value: new THREE.Color(0xa6bdd4) },
        horizonColor: { value: new THREE.Color(0xf6cf95) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, max(h, 0.0)));
          col = mix(col, topColor, smoothstep(0.22, 0.78, max(h, 0.0)));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(285, 24, 16), this.skyMat);
    scene.add(this.skyDome);

    this.sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(9, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff0c8, fog: false }),
    );
    scene.add(this.sunOrb);

    // Rain / snow / ember particles
    const count = 480;
    this.particlePos = new Float32Array(count * 3);
    this.particleVel = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      this.particlePos[i * 3] = (Math.random() - 0.5) * 62;
      this.particlePos[i * 3 + 1] = Math.random() * 24;
      this.particlePos[i * 3 + 2] = (Math.random() - 0.5) * 62;
      this.particleVel[i] = 7 + Math.random() * 8;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePos, 3));
    this.particleMat = new THREE.PointsMaterial({
      color: 0xd0e2ff,
      size: 0.24,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.particles = new THREE.Points(pGeo, this.particleMat);
    scene.add(this.particles);

    // Falling tremor debris particles
    const dCount = 110;
    this.debrisPos = new Float32Array(dCount * 3);
    this.debrisVel = new Float32Array(dCount);
    for (let i = 0; i < dCount; i += 1) {
      this.debrisPos[i * 3] = (Math.random() - 0.5) * 40;
      this.debrisPos[i * 3 + 1] = Math.random() * 14;
      this.debrisPos[i * 3 + 2] = (Math.random() - 0.5) * 40;
      this.debrisVel[i] = 3.5 + Math.random() * 4.5;
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(this.debrisPos, 3));
    this.debrisMat = new THREE.PointsMaterial({
      color: 0x9c8c78,
      size: 0.4,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.debrisPoints = new THREE.Points(dGeo, this.debrisMat);
    scene.add(this.debrisPoints);

    // 3D Tornado Funnel Vortex
    this.tornadoGroup = new THREE.Group();
    this.tornadoGroup.visible = false;
    const funnelMat = new THREE.MeshStandardMaterial({
      color: 0x5c6473,
      roughness: 0.9,
      metalness: 0.04,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let i = 0; i < 9; i += 1) {
      const t = i / 8;
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(2.0 + t * 7.2, 1.5 + t * 5.6, 5.6, 16, 1, true),
        funnelMat,
      );
      ring.position.y = i * 4.5 + 2.4;
      this.tornadoGroup.add(ring);
      this.tornadoLayers.push(ring);
    }
    const tdCount = 120;
    const tdArr = new Float32Array(tdCount * 3);
    for (let i = 0; i < tdCount; i += 1) {
      const h = Math.random() * 30;
      const rad = 2.4 + (h / 30) * 9.0 + Math.random() * 2.5;
      const ang = Math.random() * Math.PI * 2;
      tdArr[i * 3] = Math.cos(ang) * rad;
      tdArr[i * 3 + 1] = h;
      tdArr[i * 3 + 2] = Math.sin(ang) * rad;
    }
    const tdGeo = new THREE.BufferGeometry();
    tdGeo.setAttribute('position', new THREE.BufferAttribute(tdArr, 3));
    this.tornadoDebris = new THREE.Points(
      tdGeo,
      new THREE.PointsMaterial({ color: 0x3b3735, size: 0.7, transparent: true, opacity: 0.8 }),
    );
    this.tornadoGroup.add(this.tornadoDebris);
    scene.add(this.tornadoGroup);

    // 3D Approaching Tsunami Wave Wall (curved crested surge with white foam lip)
    this.tsunamiGroup = new THREE.Group();
    this.tsunamiGroup.visible = false;
    const waveMat = new THREE.MeshPhysicalMaterial({
      color: 0x166487,
      roughness: 0.16,
      metalness: 0.12,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    });
    const wallGeo = new THREE.CylinderGeometry(8, 12, 42, 18, 1, true, 0, Math.PI * 0.55);
    wallGeo.rotateZ(Math.PI / 2);
    const waveBody = new THREE.Mesh(wallGeo, waveMat);
    waveBody.position.set(0, -1.8, 0);
    this.tsunamiGroup.add(waveBody);

    const foamGeo = new THREE.CylinderGeometry(1.7, 2.2, 42, 12);
    foamGeo.rotateZ(Math.PI / 2);
    this.tsunamiFoam = new THREE.Mesh(
      foamGeo,
      new THREE.MeshBasicMaterial({ color: 0xe6f4fb, transparent: true, opacity: 0.82 }),
    );
    this.tsunamiFoam.position.set(0, 6.2, 2.1);
    this.tsunamiGroup.add(this.tsunamiFoam);
    scene.add(this.tsunamiGroup);

    // 3D Wildfire Flame Cluster
    this.wildfireGroup = new THREE.Group();
    this.wildfireGroup.visible = false;
    const flameColors = [0xff6b21, 0xff9b38, 0xffd261];
    for (let i = 0; i < 12; i += 1) {
      const fMat = new THREE.MeshBasicMaterial({
        color: flameColors[i % 3],
        transparent: true,
        opacity: 0.86,
      });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.0 + (i % 3) * 0.45, 3.6 + (i % 2) * 1.4, 7), fMat);
      const a = (i / 12) * Math.PI * 2;
      const rad = 2.0 + (i % 3) * 1.6;
      cone.position.set(Math.cos(a) * rad, 1.8, Math.sin(a) * rad);
      this.wildfireGroup.add(cone);
      this.flameMeshes.push(cone);
    }
    const fireLight = new THREE.PointLight(0xff7a29, 18, 28, 1.4);
    fireLight.position.set(0, 4.2, 0);
    this.wildfireGroup.add(fireLight);
    scene.add(this.wildfireGroup);

    // 3D Toxic Gas Cloud (Iron Depths)
    this.gasGroup = new THREE.Group();
    this.gasGroup.visible = false;
    const gasMat = new THREE.MeshBasicMaterial({
      color: 0xa6c949,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    for (let i = 0; i < 8; i += 1) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(2.6 + (i % 3) * 0.9, 10, 8), gasMat);
      const a = (i / 8) * Math.PI * 2;
      puff.position.set(Math.cos(a) * 4.5, 2.2 + (i % 2) * 1.2, Math.sin(a) * 4.5);
      this.gasGroup.add(puff);
      this.gasPuffs.push(puff);
    }
    scene.add(this.gasGroup);
  }

  update(params: {
    dt: number;
    time: number;
    timeOfDay: number;
    weatherOverride: WeatherType | 'auto';
    activeMissionDisaster: DisasterEventId | null;
    playerPos: THREE.Vector3;
  }): WeatherStateOutput {
    const { dt, time, timeOfDay, weatherOverride, activeMissionDisaster, playerPos } = params;

    // NO RANDOM DISASTER CYCLING!
    // Active weather strictly follows the player's current mission disaster (or explicit user setting).
    let weather: WeatherType = 'golden';
    if (weatherOverride !== 'auto') {
      weather = weatherOverride;
    } else if (activeMissionDisaster === 'tsunami') {
      weather = 'tsunami';
    } else if (activeMissionDisaster === 'wildfire') {
      weather = 'wildfire';
    } else if (activeMissionDisaster === 'tornado') {
      weather = 'tornado';
    } else if (activeMissionDisaster === 'storm') {
      weather = 'storm';
    } else if (activeMissionDisaster === 'mine_collapse') {
      weather = 'earthquake';
    } else {
      weather = 'golden';
    }

    // Day/night arc
    const sunAngle = ((timeOfDay - 6) / 12) * Math.PI;
    const sunSin = Math.sin(sunAngle);
    const nightFactor = Math.max(0, Math.min(1, (-sunSin + 0.12) * 1.9));
    const isNight = nightFactor > 0.55;
    const goldenFactor = Math.max(0, 1 - Math.abs(sunSin - 0.2) * 3.5);

    const sunX = Math.cos(sunAngle) * 135;
    const sunY = Math.max(-18, sunSin * 110);
    const sunZ = -85;
    this.sunLight.position.set(sunX, Math.max(12, sunY), sunZ);
    this.sunOrb.position.set(sunX * 1.6, Math.max(12, sunY * 1.35), sunZ * 1.6);
    this.sunOrb.visible = !isNight && weather !== 'storm' && weather !== 'tornado';

    // Lightning pulse only during storm
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 5.2);
    if (weather === 'storm') {
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningFlash = 1.0;
        this.lightningCooldown = 3.6 + Math.random() * 4.5;
      }
    }

    let wetness = 0;
    let windStrength = 0.35;

    if (weather === 'storm') {
      const f = this.lightningFlash;
      this.skyMat.uniforms.topColor.value.setHex(0x181730);
      this.skyMat.uniforms.midColor.value.setHex(f > 0.3 ? 0x7674a6 : 0x302b4d);
      this.skyMat.uniforms.horizonColor.value.setHex(f > 0.3 ? 0xa39ec9 : 0x4b4368);
      this.sunLight.color.setHex(f > 0.25 ? 0xe0e2ff : 0xa0a4cf);
      this.sunLight.intensity = 0.72 + f * 2.6;
      this.hemiLight.intensity = 0.65 + f * 1.1;
      this.rimLight.color.setHex(0xb496ef);
      this.fog.color.setHex(f > 0.3 ? 0x78749e : 0x423d5e);
      this.fog.density = 0.0078;
      wetness = 0.92;
      windStrength = 1.3;
    } else if (weather === 'tornado') {
      this.skyMat.uniforms.topColor.value.setHex(0x1c1e2e);
      this.skyMat.uniforms.midColor.value.setHex(0x3f4358);
      this.skyMat.uniforms.horizonColor.value.setHex(0x636173);
      this.sunLight.color.setHex(0xb0b0bf);
      this.sunLight.intensity = 0.95;
      this.hemiLight.intensity = 0.8;
      this.fog.color.setHex(0x524f63);
      this.fog.density = 0.007;
      wetness = 0.35;
      windStrength = 2.0;
    } else if (weather === 'tsunami') {
      this.skyMat.uniforms.topColor.value.setHex(0x1d2b47);
      this.skyMat.uniforms.midColor.value.setHex(0x45587c);
      this.skyMat.uniforms.horizonColor.value.setHex(0x8893b4);
      this.sunLight.color.setHex(0xd8dff2);
      this.sunLight.intensity = 1.3;
      this.hemiLight.intensity = 0.9;
      this.fog.color.setHex(0x6b7799);
      this.fog.density = 0.0056;
      wetness = 0.75;
      windStrength = 1.35;
    } else if (weather === 'wildfire') {
      this.skyMat.uniforms.topColor.value.setHex(0x38191e);
      this.skyMat.uniforms.midColor.value.setHex(0x6e3a28);
      this.skyMat.uniforms.horizonColor.value.setHex(0xc97b42);
      this.sunLight.color.setHex(0xffbe82);
      this.sunLight.intensity = 1.65;
      this.hemiLight.intensity = 0.78;
      this.fog.color.setHex(0x7e4c31);
      this.fog.density = 0.0056;
      windStrength = 0.85;
    } else if (weather === 'cold') {
      this.skyMat.uniforms.topColor.value.setHex(0x3a526e);
      this.skyMat.uniforms.midColor.value.setHex(0x7d96b0);
      this.skyMat.uniforms.horizonColor.value.setHex(0xc8d8e8);
      this.sunLight.color.setHex(0xdbe8f5);
      this.sunLight.intensity = 1.35;
      this.hemiLight.intensity = 0.95;
      this.fog.color.setHex(0xb8cadd);
      this.fog.density = 0.0068;
      wetness = 0.2;
      windStrength = 0.95;
    } else if (weather === 'flood') {
      this.skyMat.uniforms.topColor.value.setHex(0x28384a);
      this.skyMat.uniforms.midColor.value.setHex(0x4f6478);
      this.skyMat.uniforms.horizonColor.value.setHex(0x8aa0b2);
      this.sunLight.color.setHex(0xcbd8e6);
      this.sunLight.intensity = 1.15;
      this.hemiLight.intensity = 0.85;
      this.fog.color.setHex(0x6d8296);
      this.fog.density = 0.0058;
      wetness = 1.0;
      windStrength = 0.8;
    } else if (isNight) {
      this.skyMat.uniforms.topColor.value.setHex(0x080f20);
      this.skyMat.uniforms.midColor.value.setHex(0x1b1028);
      this.skyMat.uniforms.horizonColor.value.setHex(0x2b1d45);
      this.sunLight.color.setHex(0x8ca2d6);
      this.sunLight.intensity = 0.55;
      this.hemiLight.intensity = 0.55;
      this.rimLight.intensity = 0.65;
      this.fog.color.setHex(0x141528);
      this.fog.density = 0.0052;
      windStrength = 0.25;
    } else {
      // Natural golden-hour sky with a subtle, cinematic lavender/violet atmospheric influence (~15%)
      const topG = new THREE.Color(0x4a73a6)
        .lerp(new THREE.Color(0x476899), goldenFactor)
        .lerp(new THREE.Color(0x5b4a8c), 0.19);
      const midG = new THREE.Color(0x95b8d9)
        .lerp(new THREE.Color(0xbac4d4), goldenFactor)
        .lerp(new THREE.Color(0x9c8ac2), 0.18);
      const horG = new THREE.Color(0xd7e4ef)
        .lerp(new THREE.Color(0xf7cfa0), Math.max(goldenFactor, weather === 'golden' ? 0.82 : 0))
        .lerp(new THREE.Color(0xcfbde3), 0.22);
      const fogTint = horG.clone().lerp(new THREE.Color(0xbca9d9), 0.18);
      this.skyMat.uniforms.topColor.value.copy(topG);
      this.skyMat.uniforms.midColor.value.copy(midG);
      this.skyMat.uniforms.horizonColor.value.copy(horG);
      this.sunLight.color.setHex(
        weather === 'golden' || goldenFactor > 0.45 ? 0xffe2be : 0xfaf2ff,
      );
      this.sunLight.intensity = 1.98;
      this.hemiLight.intensity = 0.94;
      this.rimLight.color.setHex(0xb496eb);
      this.rimLight.intensity = 0.8;
      this.fog.color.copy(fogTint);
      this.fog.density = 0.0038;
    }

    // Weather particles
    this.particles.position.set(playerPos.x, 0, playerPos.z);
    if (
      weather === 'storm' ||
      weather === 'cold' ||
      weather === 'wildfire' ||
      weather === 'flood' ||
      weather === 'tornado' ||
      weather === 'tsunami'
    ) {
      this.particleMat.opacity = weather === 'tornado' ? 0.52 : 0.72;
      this.particleMat.color.setHex(
        weather === 'wildfire'
          ? 0xff8c38
          : weather === 'cold'
          ? 0xeef5ff
          : weather === 'tornado'
          ? 0xb8beb5
          : 0xb2cdf0,
      );
      this.particleMat.size =
        weather === 'cold' ? 0.34 : weather === 'wildfire' ? 0.28 : weather === 'tornado' ? 0.3 : 0.22;
      const arr = this.particlePos;
      for (let i = 0; i < this.particleVel.length; i += 1) {
        const xIdx = i * 3;
        const yIdx = i * 3 + 1;
        if (weather === 'wildfire') {
          arr[yIdx] += this.particleVel[i] * 0.28 * dt;
          arr[xIdx] += Math.sin(time * 0.8 + i) * 1.1 * dt;
          if (arr[yIdx] > 22) arr[yIdx] = 0.5;
        } else if (weather === 'cold') {
          arr[yIdx] -= this.particleVel[i] * 0.24 * dt;
          arr[xIdx] += Math.sin(time + i) * dt * 1.4;
          if (arr[yIdx] < 0) arr[yIdx] = 22;
        } else if (weather === 'tornado') {
          arr[xIdx] += this.particleVel[i] * 1.4 * dt;
          arr[yIdx] -= 1.2 * dt;
          if (arr[xIdx] > 31) arr[xIdx] = -31;
          if (arr[yIdx] < 0) arr[yIdx] = 22;
        } else {
          arr[yIdx] -= this.particleVel[i] * 1.65 * dt;
          arr[xIdx] -= dt * windStrength * 2.4;
          if (arr[yIdx] < 0) arr[yIdx] = 22;
          if (arr[xIdx] < -31) arr[xIdx] = 31;
        }
      }
      (this.particles.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    } else {
      this.particleMat.opacity = 0;
    }

    // Earthquake falling dust
    this.debrisPoints.position.set(playerPos.x, 0, playerPos.z);
    if (weather === 'earthquake') {
      this.debrisMat.opacity = 0.72;
      for (let i = 0; i < this.debrisVel.length; i += 1) {
        const yIdx = i * 3 + 1;
        this.debrisPos[yIdx] -= this.debrisVel[i] * dt * 1.5;
        if (this.debrisPos[yIdx] < 0) this.debrisPos[yIdx] = 14;
      }
      (this.debrisPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    } else {
      this.debrisMat.opacity = 0;
    }

    let disasterWarning: string | null = null;
    let cameraShake = 0;
    let waterLevel = WATER_BASE_LEVEL;
    let hazardDamage: { amount: number; source: string } | null = null;

    // 1. REAL 3D TSUNAMI WAVE WALL (Mission py-1 or explicit Tsunami override)
    if (weather === 'tsunami') {
      this.tsunamiGroup.visible = true;
      const surge = (Math.sin(time * 0.45) + 1) * 0.5; // 0..1 gentle cycle approaching shore
      const wx = -28 - surge * 9;
      const wz = 22 + surge * 7;
      this.tsunamiGroup.position.set(wx, -0.5 + surge * 1.6, wz);
      this.tsunamiGroup.rotation.y = -0.85;
      this.tsunamiFoam.scale.y = 1 + Math.sin(time * 4.5) * 0.14;
      waterLevel = WATER_BASE_LEVEL + 0.55 + surge * 0.45;
      disasterWarning = 'Tsunami wave approaching shore — open the flood gates!';
      // Real physical danger only if standing inside the breaking wave!
      if (Math.hypot(playerPos.x - wx, playerPos.z - wz) < 7.5 && playerPos.y < 3.2) {
        hazardDamage = { amount: 12, source: 'Tsunami Wave Surge' };
      }
    } else {
      this.tsunamiGroup.visible = false;
    }

    // 2. REAL 3D WILDFIRE FLAMES (Mission py-3 or explicit Wildfire override)
    if (weather === 'wildfire') {
      this.wildfireGroup.visible = true;
      this.fireCenter.set(-46, 0, 62);
      this.wildfireGroup.position.copy(this.fireCenter);
      this.flameMeshes.forEach((fm, idx) => {
        fm.scale.y = 0.8 + Math.sin(time * 8 + idx * 1.3) * 0.25;
      });
      disasterWarning = 'Forest fire active — turn on the water sprinklers!';
      // Real physical burn damage ONLY if player walks directly into the flames!
      if (Math.hypot(playerPos.x - this.fireCenter.x, playerPos.z - this.fireCenter.z) < 5.5) {
        hazardDamage = { amount: 10, source: 'Forest Fire Flames' };
      }
    } else {
      this.wildfireGroup.visible = false;
    }

    // 3. REAL 3D TORNADO FUNNEL (Mission py-5 or explicit Tornado override)
    if (weather === 'tornado') {
      this.tornadoGroup.visible = true;
      this.tornadoAngle += dt * 0.18;
      const tx = -68 + Math.cos(this.tornadoAngle) * 14;
      const tz = 62 + Math.sin(this.tornadoAngle) * 14;
      this.tornadoGroup.position.set(tx, -0.5, tz);
      this.tornadoLayers.forEach((layer, idx) => {
        layer.rotation.y += dt * (4.2 - idx * 0.25);
        layer.position.x = Math.sin(time * 2.2 + idx * 0.55) * (0.4 + idx * 0.32);
      });
      this.tornadoDebris.rotation.y += dt * 3.8;
      disasterWarning = 'Tornado funnel nearby — seal the emergency shelter!';
      cameraShake = 0.08;
      if (Math.hypot(playerPos.x - tx, playerPos.z - tz) < 7.0) {
        hazardDamage = { amount: 12, source: 'Tornado Funnel Debris' };
      }
    } else {
      this.tornadoGroup.visible = false;
    }

    // 4. REAL 3D TOXIC GAS CLOUD (Mission c-3)
    if (activeMissionDisaster === 'gas_leak') {
      this.gasGroup.visible = true;
      this.gasGroup.position.set(68, 0, 56);
      this.gasPuffs.forEach((p, idx) => {
        p.position.y = 1.9 + Math.sin(time * 1.4 + idx) * 0.7;
      });
      disasterWarning = 'Toxic gas leak — turn on the vent fans!';
      if (Math.hypot(playerPos.x - 68, playerPos.z - 56) < 6.5) {
        hazardDamage = { amount: 8, source: 'Toxic Gas Cloud' };
      }
    } else {
      this.gasGroup.visible = false;
    }

    if (weather === 'flood') {
      waterLevel = WATER_BASE_LEVEL + 1.1;
      disasterWarning = 'Flood warning — use the elevated bridges';
    } else if (weather === 'storm' && !disasterWarning) {
      disasterWarning = 'Electrical storm — stay clear of open water';
    } else if (weather === 'earthquake') {
      cameraShake = 0.16;
      disasterWarning = 'Mine tremor active — lock the support beams!';
    } else if (activeMissionDisaster === 'robot_outbreak' && !disasterWarning) {
      disasterWarning = 'Rogue security bots active — pull the override lever!';
    } else if (activeMissionDisaster === 'predator' && !disasterWarning) {
      disasterWarning = 'Predator nearby — press C to sneak or 1 to scan!';
    } else if (activeMissionDisaster === 'breach' && !disasterWarning) {
      disasterWarning = 'Security breach active — lock down the firewall!';
    }

    return {
      weather,
      label: WEATHER_LABELS[weather],
      waterLevel,
      isNight,
      nightFactor,
      wetness,
      windStrength,
      disasterWarning,
      cameraShake,
      activeDisaster: activeMissionDisaster,
      hazardDamage,
    };
  }
}
