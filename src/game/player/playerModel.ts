import * as THREE from 'three';
import { ProceduralTexturePack } from '../world/textures';

export interface PlayerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  backpack: THREE.Group;
  flashlight: THREE.SpotLight;
  flashlightTarget: THREE.Object3D;
  contactShadow: THREE.Mesh;
  hitMaterials: THREE.MeshStandardMaterial[];
  animate: (params: {
    dt: number;
    time: number;
    speed: number;
    isGrounded: boolean;
    isCrouching: boolean;
    isSprinting: boolean;
    isDriving: boolean;
    hitFlash: number;
  }) => void;
  setFlashlight: (on: boolean) => void;
  setProtectiveTint: (active: boolean) => void;
}

/**
 * High-detail procedural sculpted 3D character modeled faithfully from
 * /assets/aistudio/Game-Ready_Character_Showcase_Sheet_d2c5e0c1.png:
 * - Sculpted South Asian face, warm tan skin, dark wavy swept-back layered hair,
 *   full trimmed beard & mustache, eyebrows, sculpted nose, eyes with sclera & iris
 * - Oatmeal/beige ribbed half-zip knit pullover sweater with rolled mid-forearm cuffs
 *   and dark charcoal inner crewneck shirt + silver zipper pull
 * - Dark slate-blue tactical cargo trousers with thigh pockets & molded knee armor
 * - Matte black tactical backpack with dual padded straps, cinch straps & Δ emblem
 * - Black fingerless gloves + left wrist smartwatch
 * - Light-grey/white athletic high-top sneakers with dark side stripes
 *
 * Articulated shoulder, elbow, hip, and knee pivots drive smooth blended animations.
 */
export function buildPlayerCharacter(textures: ProceduralTexturePack): PlayerRig {
  const root = new THREE.Group();
  root.name = 'player_hero_sculpted';

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc88d65,
    roughness: 0.56,
    metalness: 0.04,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x171413,
    roughness: 0.78,
    metalness: 0.08,
  });
  const sweaterMat = new THREE.MeshStandardMaterial({
    map: textures.sweaterKnit,
    color: 0xd9cbb4,
    roughness: 0.88,
    metalness: 0.02,
  });
  const undershirtMat = new THREE.MeshStandardMaterial({
    color: 0x1d2027,
    roughness: 0.84,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    map: textures.cargoFabric,
    color: 0x334054,
    roughness: 0.76,
    metalness: 0.06,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x1b2029,
    roughness: 0.46,
    metalness: 0.18,
  });
  const packMat = new THREE.MeshStandardMaterial({
    color: 0x1b1f26,
    roughness: 0.65,
    metalness: 0.16,
  });
  const emblemMat = new THREE.MeshStandardMaterial({
    map: textures.backpackEmblem,
    roughness: 0.48,
    metalness: 0.2,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x17191f,
    roughness: 0.55,
    metalness: 0.2,
  });
  const shoeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xdce0e5,
    roughness: 0.48,
    metalness: 0.08,
  });
  const shoeGreyMat = new THREE.MeshStandardMaterial({
    color: 0x8f96a2,
    roughness: 0.62,
  });
  const zipperMat = new THREE.MeshStandardMaterial({
    color: 0xc2c8d1,
    roughness: 0.22,
    metalness: 0.92,
  });

  // Ground contact shadow
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 1.22),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  // ----- CONTOURED TORSO (Lathed athletic chest/waist profile) -----
  const chestPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.185, 0.02),
    new THREE.Vector2(0.19, 0.12),
    new THREE.Vector2(0.225, 0.34),
    new THREE.Vector2(0.24, 0.48),
    new THREE.Vector2(0.19, 0.56),
    new THREE.Vector2(0.11, 0.58),
  ];
  const torsoGeo = new THREE.LatheGeometry(chestPts, 20);
  torsoGeo.scale(1.06, 1.0, 0.62);
  const torso = new THREE.Mesh(torsoGeo, sweaterMat);
  torso.position.y = 0.87;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Ribbed hem cuff around hips
  const hem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.192, 0.188, 0.075, 18),
    sweaterMat,
  );
  hem.scale.set(1.08, 1, 0.64);
  hem.position.y = 0.895;
  hem.castShadow = true;
  bodyGroup.add(hem);

  // Half-zip standing collar + dark inner shirt + metallic zipper & pull tab
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.122, 0.095, 16, 1, true, Math.PI * 0.22, Math.PI * 1.56),
    sweaterMat,
  );
  collar.material = sweaterMat.clone();
  collar.material.side = THREE.DoubleSide;
  collar.position.set(0, 1.445, -0.01);
  collar.rotation.y = Math.PI;
  bodyGroup.add(collar);

  const innerShirt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.12, 14), undershirtMat);
  innerShirt.scale.set(1.0, 1.0, 0.8);
  innerShirt.position.set(0, 1.41, 0.03);
  bodyGroup.add(innerShirt);

  const zipperTrack = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.17, 0.018), zipperMat);
  zipperTrack.position.set(0, 1.31, 0.145);
  bodyGroup.add(zipperTrack);

  const zipperPull = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.038, 0.022), zipperMat);
  zipperPull.position.set(0, 1.36, 0.155);
  bodyGroup.add(zipperPull);

  // Pelvis / waistband + belt
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.175, 0.14, 18), pantsMat);
  pelvis.scale.set(1.08, 1.0, 0.66);
  pelvis.position.y = 0.82;
  pelvis.castShadow = true;
  bodyGroup.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.042, 18), padMat);
  belt.scale.set(1.09, 1.0, 0.67);
  belt.position.y = 0.86;
  bodyGroup.add(belt);

  // ----- SCULPTED HEAD (Matches face close-up on showcase sheet) -----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.54, 0);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.13, 14), skinMat);
  neck.position.set(0, -0.06, -0.005);
  headGroup.add(neck);

  // Rounded anatomical cranium & jaw
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.128, 20, 18), skinMat);
  cranium.scale.set(0.92, 1.12, 0.96);
  cranium.position.y = 0.095;
  cranium.castShadow = true;
  headGroup.add(cranium);

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.096, 16, 12), skinMat);
  jaw.scale.set(0.96, 0.85, 0.92);
  jaw.position.set(0, 0.015, 0.025);
  headGroup.add(jaw);

  // Trimmed full beard wrapping jawline & chin
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.102, 16, 12), hairMat);
  beard.scale.set(0.97, 0.72, 0.88);
  beard.position.set(0, 0.01, 0.04);
  headGroup.add(beard);

  // Sculpted mustache
  const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.068, 4, 8), hairMat);
  mustache.rotation.z = Math.PI / 2;
  mustache.position.set(0, 0.045, 0.122);
  headGroup.add(mustache);

  // Natural smile line
  const smile = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.007, 0.044, 4, 6),
    new THREE.MeshBasicMaterial({ color: 0xf4eee6 }),
  );
  smile.rotation.z = Math.PI / 2;
  smile.position.set(0, 0.028, 0.126);
  headGroup.add(smile);

  // Sculpted nose bridge & tip
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.036, 4, 8), skinMat);
  nose.position.set(0, 0.088, 0.125);
  nose.rotation.x = -0.22;
  headGroup.add(nose);

  // Eyes (white sclera + dark iris) + arched eyebrows
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xf7f5f2 });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0x1a1310 });
  for (const side of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), scleraMat);
    sclera.scale.set(1.2, 0.78, 0.6);
    sclera.position.set(side * 0.044, 0.118, 0.112);
    headGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), irisMat);
    iris.position.set(side * 0.044, 0.118, 0.12);
    headGroup.add(iris);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.038, 4, 6), hairMat);
    brow.rotation.z = Math.PI / 2 + side * -0.14;
    brow.position.set(side * 0.046, 0.145, 0.114);
    headGroup.add(brow);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), skinMat);
    ear.scale.set(0.45, 1.15, 0.75);
    ear.position.set(side * 0.118, 0.095, -0.005);
    headGroup.add(ear);
  }

  // Layered dark wavy swept-back hairstyle (matches showcase sheet silhouette!)
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.136, 18, 14), hairMat);
  hairCap.scale.set(0.98, 0.92, 1.04);
  hairCap.position.set(0, 0.145, -0.015);
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  const waveSpecs = [
    { x: 0, y: 0.23, z: 0.03, rx: 0.3, rz: 0.08, sx: 1.1, sy: 0.55, sz: 1.2 },
    { x: -0.08, y: 0.205, z: 0.055, rx: 0.2, rz: 0.42, sx: 0.7, sy: 0.5, sz: 1.1 },
    { x: 0.085, y: 0.21, z: 0.045, rx: 0.25, rz: -0.38, sx: 0.72, sy: 0.5, sz: 1.1 },
    { x: -0.105, y: 0.145, z: -0.02, rx: -0.1, rz: 0.2, sx: 0.48, sy: 0.9, sz: 0.9 },
    { x: 0.105, y: 0.145, z: -0.02, rx: -0.1, rz: -0.2, sx: 0.48, sy: 0.9, sz: 0.9 },
    { x: 0, y: 0.105, z: -0.11, rx: -0.25, rz: 0, sx: 1.0, sy: 0.85, sz: 0.58 },
  ];
  waveSpecs.forEach((ws) => {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), hairMat);
    tuft.scale.set(ws.sx, ws.sy, ws.sz);
    tuft.position.set(ws.x, ws.y, ws.z);
    tuft.rotation.set(ws.rx, 0, ws.rz);
    headGroup.add(tuft);
  });

  // ----- TACTICAL BACKPACK WITH Δ EMBLEM -----
  const backpack = new THREE.Group();
  backpack.position.set(0, 1.17, -0.19);
  bodyGroup.add(backpack);

  const packMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.2, 6, 12), packMat);
  packMain.scale.set(1.12, 1.0, 0.58);
  packMain.castShadow = true;
  backpack.add(packMain);

  const packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.065), emblemMat);
  packPocket.position.set(0, 0.02, -0.085);
  backpack.add(packPocket);

  const strapBelt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.042, 0.18), padMat);
  strapBelt.position.set(0, -0.11, -0.01);
  backpack.add(strapBelt);

  for (const side of [-1, 1]) {
    const topStrap = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.22, 4, 8), packMat);
    topStrap.rotation.x = Math.PI / 2;
    topStrap.position.set(side * 0.14, 0.23, 0.12);
    backpack.add(topStrap);

    const frontStrap = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.28, 4, 8), packMat);
    frontStrap.position.set(side * 0.145, 0.06, 0.28);
    frontStrap.rotation.x = -0.1;
    backpack.add(frontStrap);
  }

  // ----- ARTICULATED ARMS (Shoulder + Elbow Pivots, pushed-up sleeves, watch, gloves) -----
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(0.275, 1.37, 0);
  bodyGroup.add(leftArmPivot);
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(-0.275, 1.37, 0);
  bodyGroup.add(rightArmPivot);

  const buildArm = (shoulderPivot: THREE.Group, isLeft: boolean): THREE.Group => {
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.18, 6, 12), sweaterMat);
    upper.position.y = -0.13;
    upper.castShadow = true;
    shoulderPivot.add(upper);

    // Rolled ribbed sweater cuff mid-arm
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.02, 8, 16), sweaterMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.255;
    shoulderPivot.add(cuff);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = -0.265;
    shoulderPivot.add(elbowPivot);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.049, 0.17, 6, 10), skinMat);
    forearm.position.y = -0.115;
    forearm.castShadow = true;
    elbowPivot.add(forearm);

    if (isLeft) {
      // Tactical smartwatch on left wrist
      const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.036, 12), padMat);
      watch.position.y = -0.2;
      elbowPivot.add(watch);
    }

    // Black fingerless tactical glove + tan knuckles/fingers
    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.075, 0.082), gloveMat);
    glove.position.y = -0.265;
    elbowPivot.add(glove);

    const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.028, 4, 8), skinMat);
    fingers.position.set(0, -0.31, 0.008);
    elbowPivot.add(fingers);

    return elbowPivot;
  };
  const leftElbowPivot = buildArm(leftArmPivot, true);
  const rightElbowPivot = buildArm(rightArmPivot, false);

  // ----- ARTICULATED LEGS (Hip + Knee Pivots, Cargo Pockets, Knee Pads, Sneakers) -----
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(0.115, 0.80, 0);
  bodyGroup.add(leftLegPivot);
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(-0.115, 0.80, 0);
  bodyGroup.add(rightLegPivot);

  const buildLeg = (hipPivot: THREE.Group, side: number): THREE.Group => {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.094, 0.25, 6, 12), pantsMat);
    thigh.position.y = -0.19;
    thigh.castShadow = true;
    hipPivot.add(thigh);

    // Side cargo pocket + flap
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.16, 0.125), pantsMat);
    pocket.position.set(side * 0.095, -0.19, 0.01);
    hipPivot.add(pocket);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.38;
    hipPivot.add(kneePivot);

    // Molded dark knee armor pad
    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), padMat);
    kneePad.scale.set(0.95, 1.15, 0.55);
    kneePad.position.set(0, 0.0, 0.075);
    kneePivot.add(kneePad);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.24, 6, 12), pantsMat);
    shin.position.y = -0.185;
    shin.castShadow = true;
    kneePivot.add(shin);

    // Contoured athletic sneaker matching showcase sheet (grey upper, white sculpted sole, black accent)
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.16, 6, 12), shoeWhiteMat);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.1, 0.58, 1.0);
    sole.position.set(0, -0.382, 0.055);
    sole.castShadow = true;
    kneePivot.add(sole);

    const upperShoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.11, 6, 12), shoeGreyMat);
    upperShoe.rotation.x = Math.PI / 2;
    upperShoe.scale.set(1.0, 0.72, 1.0);
    upperShoe.position.set(0, -0.335, 0.042);
    kneePivot.add(upperShoe);

    const collarShoe = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.07, 0.065, 12), padMat);
    collarShoe.position.set(0, -0.305, -0.01);
    kneePivot.add(collarShoe);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.032, 0.058), padMat);
    stripe.position.set(0, -0.338, 0.035);
    kneePivot.add(stripe);

    return kneePivot;
  };
  const leftKneePivot = buildLeg(leftLegPivot, 1);
  const rightKneePivot = buildLeg(rightLegPivot, -1);

  // Flashlight mounted cleanly at chest strap
  const flashlight = new THREE.SpotLight(0xfff1d6, 0, 36, Math.PI / 5.2, 0.52, 1.35);
  flashlight.position.set(0.18, 1.36, 0.24);
  const flashlightTarget = new THREE.Object3D();
  flashlightTarget.position.set(0.18, 1.05, 16);
  bodyGroup.add(flashlight, flashlightTarget);
  flashlight.target = flashlightTarget;

  const hitMaterials = [sweaterMat, pantsMat, skinMat];
  let walkPhase = 0;
  let wasGrounded = true;
  let landSquash = 0;

  return {
    root,
    bodyGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftElbowPivot,
    rightElbowPivot,
    leftLegPivot,
    rightLegPivot,
    leftKneePivot,
    rightKneePivot,
    backpack,
    flashlight,
    flashlightTarget,
    contactShadow,
    hitMaterials,
    setFlashlight(on: boolean) {
      flashlight.intensity = on ? 7.5 : 0;
    },
    setProtectiveTint(active: boolean) {
      sweaterMat.emissive.setHex(active ? 0x1e1334 : 0x000000);
      sweaterMat.emissiveIntensity = active ? 0.3 : 0;
    },
    animate({ dt, time, speed, isGrounded, isCrouching, isSprinting, isDriving, hitFlash }) {
      if (hitFlash > 0) {
        sweaterMat.emissive.setRGB(hitFlash * 0.7, 0.06 * hitFlash, 0.06 * hitFlash);
        sweaterMat.emissiveIntensity = 1;
      } else if (sweaterMat.emissiveIntensity > 0.31) {
        sweaterMat.emissiveIntensity = Math.max(0, sweaterMat.emissiveIntensity - dt * 4);
      }

      if (isDriving) {
        bodyGroup.visible = false;
        contactShadow.visible = false;
        return;
      }
      bodyGroup.visible = true;
      contactShadow.visible = true;

      // Landing squash detection
      if (!wasGrounded && isGrounded) landSquash = 0.14;
      wasGrounded = isGrounded;
      landSquash = THREE.MathUtils.damp(landSquash, 0, 10, dt);

      const crouchOffset = isCrouching ? -0.30 : 0;

      if (!isGrounded) {
        leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, -0.52, 10, dt);
        rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, 0.38, 10, dt);
        leftKneePivot.rotation.x = THREE.MathUtils.damp(leftKneePivot.rotation.x, 0.65, 10, dt);
        rightKneePivot.rotation.x = THREE.MathUtils.damp(rightKneePivot.rotation.x, 0.25, 10, dt);
        leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, -0.65, 10, dt);
        rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, 0.35, 10, dt);
        leftElbowPivot.rotation.x = THREE.MathUtils.damp(leftElbowPivot.rotation.x, -0.45, 10, dt);
        rightElbowPivot.rotation.x = THREE.MathUtils.damp(rightElbowPivot.rotation.x, -0.3, 10, dt);
        bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, 0.04, 8, dt);
        return;
      }

      if (speed > 0.3) {
        const freq = isSprinting ? 12.2 : isCrouching ? 5.6 : 8.2;
        walkPhase += dt * freq * Math.min(1.35, speed / 5.5);
        const swing = isSprinting ? 0.72 : isCrouching ? 0.36 : 0.48;
        const lS = Math.sin(walkPhase);
        const rS = -lS;

        leftLegPivot.rotation.x = lS * swing;
        rightLegPivot.rotation.x = rS * swing;
        // Natural knee flexion during leg recovery
        leftKneePivot.rotation.x = Math.max(isCrouching ? 0.35 : 0.04, -lS * swing * 0.85);
        rightKneePivot.rotation.x = Math.max(isCrouching ? 0.35 : 0.04, -rS * swing * 0.85);

        leftArmPivot.rotation.x = rS * swing * 0.72;
        rightArmPivot.rotation.x = lS * swing * 0.72;
        leftElbowPivot.rotation.x = isSprinting ? -0.95 : -0.38;
        rightElbowPivot.rotation.x = isSprinting ? -0.95 : -0.38;

        const bob = Math.abs(Math.cos(walkPhase)) * (isSprinting ? 0.068 : 0.032);
        bodyGroup.position.y = THREE.MathUtils.damp(
          bodyGroup.position.y,
          crouchOffset + bob - landSquash,
          14,
          dt,
        );
        bodyGroup.rotation.x = THREE.MathUtils.damp(
          bodyGroup.rotation.x,
          isCrouching ? 0.24 : isSprinting ? 0.16 : 0.05,
          10,
          dt,
        );
        headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, isCrouching ? -0.18 : -0.05, 8, dt);
      } else {
        leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, isCrouching ? -0.45 : 0, 10, dt);
        rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, isCrouching ? -0.45 : 0, 10, dt);
        leftKneePivot.rotation.x = THREE.MathUtils.damp(leftKneePivot.rotation.x, isCrouching ? 0.85 : 0, 10, dt);
        rightKneePivot.rotation.x = THREE.MathUtils.damp(rightKneePivot.rotation.x, isCrouching ? 0.85 : 0, 10, dt);

        const breath = Math.sin(time * 2.0);
        leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, breath * 0.025, 8, dt);
        rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -breath * 0.025, 8, dt);
        leftElbowPivot.rotation.x = THREE.MathUtils.damp(leftElbowPivot.rotation.x, -0.16, 8, dt);
        rightElbowPivot.rotation.x = THREE.MathUtils.damp(rightElbowPivot.rotation.x, -0.16, 8, dt);

        bodyGroup.position.y = THREE.MathUtils.damp(
          bodyGroup.position.y,
          crouchOffset - landSquash + breath * 0.009,
          12,
          dt,
        );
        bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, isCrouching ? 0.22 : 0, 10, dt);
        headGroup.rotation.y = Math.sin(time * 0.6) * 0.06;
        headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, isCrouching ? -0.16 : 0, 8, dt);
      }
    },
  };
}
