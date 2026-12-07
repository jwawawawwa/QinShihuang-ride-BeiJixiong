import * as THREE from 'three';
import { SceneTexturePack } from './textures';
import { SceneTheme } from '../types/mv';

export interface QinBearRig {
  root: THREE.Group;
  motionGroup: THREE.Group;

  // Polar Bear assembly (used in ride_bear AND carry_bear!)
  bearGroup: THREE.Group;
  bearBody: THREE.Group;
  bearHead: THREE.Group;
  legs: {
    fl: THREE.Group;
    fr: THREE.Group;
    bl: THREE.Group;
    br: THREE.Group;
  };
  thrusters: THREE.Group;
  thrusterFlames: THREE.Mesh[];

  // T-Rex riding a classic 二八大杠 Bicycle assembly (used in dino_bike!)
  dinoBikeGroup: THREE.Group;
  bikeGroup: THREE.Group;
  bikeWheelFront: THREE.Group;
  bikeWheelRear: THREE.Group;
  bikeCrank: THREE.Group;
  bikeHandlebar: THREE.Group;
  dinoGroup: THREE.Group;
  dinoBody: THREE.Group;
  dinoHead: THREE.Group;
  dinoJaw: THREE.Group;
  dinoTail: THREE.Group;
  dinoLegL: THREE.Group;
  dinoLegR: THREE.Group;
  dinoArmL: THREE.Group;
  dinoArmR: THREE.Group;
  dinoThrusters: THREE.Group;
  dinoThrusterFlames: THREE.Mesh[];

  // Qin Shi Huang (repositioned cleanly across all 3 forms!)
  emperorGroup: THREE.Group;
  emperorTorso: THREE.Group;
  emperorHead: THREE.Group;
  empLegL: THREE.Group;
  empLegR: THREE.Group;
  saddleMesh: THREE.Mesh;
  crownGroup: THREE.Group;
  tasselsFront: THREE.Group;
  tasselsBack: THREE.Group;
  capeSegments: THREE.Mesh[];
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  swordGroup: THREE.Group;
  laserGroup: THREE.Group;
  laserBeams: THREE.Mesh[];
  laserGlows: THREE.Mesh[];
}

export interface GreatWallEnv {
  root: THREE.Group;
  segments: THREE.Group[];
  segmentLength: number;
  floorMaterial: THREE.MeshLambertMaterial;
  brickMaterial: THREE.MeshLambertMaterial;
  hillMaterial: THREE.MeshLambertMaterial;
  mountainMaterial: THREE.MeshLambertMaterial;
  neonStrips: THREE.Mesh[];
  auroraMesh: THREE.Mesh;
  applyTheme: (theme: SceneTheme, scene: THREE.Scene) => void;
}

function createThrusterPair(): { group: THREE.Group; flames: THREE.Mesh[] } {
  const group = new THREE.Group();
  group.visible = false;
  const flames: THREE.Mesh[] = [];

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x3a404d,
    metalness: 0.75,
    roughness: 0.3,
  });
  const flameMatOuter = new THREE.MeshBasicMaterial({
    color: 0xff6b1a,
    transparent: true,
    opacity: 0.9,
  });
  const flameMatCore = new THREE.MeshBasicMaterial({
    color: 0x38e8ff,
    transparent: true,
    opacity: 0.95,
  });

  for (const side of [-0.62, 0.62]) {
    const pod = new THREE.Group();
    pod.position.set(side, 0.05, -1.25);

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.75, 10), metalMat);
    nozzle.rotation.x = Math.PI * 0.5;
    pod.add(nozzle);

    const goldRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.27, 0.04, 6, 12),
      new THREE.MeshBasicMaterial({ color: 0xf5c451 })
    );
    goldRing.position.z = -0.35;
    pod.add(goldRing);

    const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 2.3, 10), flameMatOuter);
    outerFlame.rotation.x = -Math.PI * 0.5;
    outerFlame.position.z = -1.48;
    pod.add(outerFlame);

    const coreFlame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.55, 8), flameMatCore);
    coreFlame.rotation.x = -Math.PI * 0.5;
    coreFlame.position.z = -1.12;
    pod.add(coreFlame);

    flames.push(outerFlame, coreFlame);
    group.add(pod);
  }

  return { group, flames };
}

function createSpokedWheel(radius: number): THREE.Group {
  const wheel = new THREE.Group();
  const tireMat = new THREE.MeshLambertMaterial({ color: 0x1b1c20 });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2ec,
    metalness: 0.8,
    roughness: 0.2,
  });

  // Tire aligned to YZ plane (rolls along +Z, rotates around X!)
  const tire = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.08, 10, 24), tireMat);
  tire.rotation.y = Math.PI * 0.5;
  wheel.add(tire);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.07, 0.032, 8, 24), chromeMat);
  rim.rotation.y = Math.PI * 0.5;
  wheel.add(rim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 10), chromeMat);
  hub.rotation.z = Math.PI * 0.5;
  wheel.add(hub);

  // 8 crisp radial spokes
  const spokeGeo = new THREE.CylinderGeometry(0.012, 0.012, (radius - 0.08) * 2, 4);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(spokeGeo, chromeMat);
    spoke.rotation.x = (i * Math.PI) / 4;
    wheel.add(spoke);
  }

  return wheel;
}

export function createQinBearRider(
  textures: SceneTexturePack,
  isClone = false
): QinBearRig {
  const root = new THREE.Group();
  const motionGroup = new THREE.Group();
  root.add(motionGroup);

  const bearMat = new THREE.MeshLambertMaterial({ map: textures.bearFur, color: 0xffffff });
  const dinoMat = new THREE.MeshLambertMaterial({ map: textures.dinoSkin, color: 0xffffff });
  const dinoBellyMat = new THREE.MeshLambertMaterial({ color: 0xd8e08e });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x151417 });
  const padMat = new THREE.MeshLambertMaterial({ color: 0x3b3840 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c44e,
    metalness: 0.6,
    roughness: 0.35,
  });

  // =========================================================================
  // 1. POLAR BEAR RIG (Used in ride_bear AND carried overhead in carry_bear!)
  // =========================================================================
  const bearGroup = new THREE.Group();
  motionGroup.add(bearGroup);

  const bearBody = new THREE.Group();
  bearBody.position.set(0, 1.32, 0);
  bearGroup.add(bearBody);

  const mainTorso = new THREE.Mesh(new THREE.SphereGeometry(1.06, 18, 14), bearMat);
  mainTorso.scale.set(0.95, 0.86, 1.48);
  mainTorso.castShadow = !isClone;
  mainTorso.receiveShadow = !isClone;
  bearBody.add(mainTorso);

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.86, 16, 12), bearMat);
  shoulders.position.set(0, 0.14, 0.62);
  shoulders.scale.set(1.02, 0.92, 1.0);
  bearBody.add(shoulders);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), bearMat);
  rump.position.set(0, 0.06, -0.88);
  rump.scale.set(0.98, 0.92, 0.95);
  bearBody.add(rump);

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), bearMat);
  tail.position.set(0, 0.18, -1.68);
  bearBody.add(tail);

  // Polar Bear Head
  const bearHead = new THREE.Group();
  bearHead.position.set(0, 0.02, 1.35);
  bearBody.add(bearHead);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.7, 12), bearMat);
  neck.rotation.x = Math.PI * 0.42;
  neck.position.set(0, -0.02, 0.05);
  bearHead.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 12), bearMat);
  cranium.position.set(0, -0.04, 0.44);
  cranium.scale.set(0.96, 0.88, 1.15);
  bearHead.add(cranium);

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 0.68, 12), bearMat);
  snout.rotation.x = Math.PI * 0.52;
  snout.position.set(0, -0.14, 0.95);
  bearHead.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), darkMat);
  nose.scale.set(1.15, 0.85, 0.9);
  nose.position.set(0, -0.11, 1.3);
  bearHead.add(nose);

  // Cute prominent glossy black polar bear eyes (sitting cleanly ON the outside of the head!)
  const eyeGeo = new THREE.SphereGeometry(0.115, 10, 8);
  const eyeHighlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const highlightGeo = new THREE.SphereGeometry(0.032, 6, 6);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, darkMat);
    eye.scale.set(0.85, 0.95, 1.15);
    eye.position.set(side * 0.42, 0.08, 0.86);
    bearHead.add(eye);

    const glint = new THREE.Mesh(highlightGeo, eyeHighlightMat);
    glint.position.set(side * 0.45, 0.12, 0.96);
    bearHead.add(glint);
  }

  const earGeo = new THREE.SphereGeometry(0.16, 8, 8);
  const earL = new THREE.Mesh(earGeo, bearMat);
  earL.position.set(0.42, 0.36, 0.25);
  earL.scale.set(0.9, 0.9, 0.55);
  const earR = new THREE.Mesh(earGeo, bearMat);
  earR.position.set(-0.42, 0.36, 0.25);
  earR.scale.set(0.9, 0.9, 0.55);
  bearHead.add(earL, earR);

  function createBearLeg(x: number, z: number): THREE.Group {
    const hip = new THREE.Group();
    hip.position.set(x, -0.35, z);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.29, 0.78, 12), bearMat);
    upper.position.set(0, -0.35, 0);
    upper.castShadow = !isClone;
    hip.add(upper);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.31, 10, 8), bearMat);
    paw.scale.set(1.05, 0.62, 1.32);
    paw.position.set(0, -0.78, 0.12);
    hip.add(paw);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.45), padMat);
    sole.position.set(0, -0.94, 0.14);
    hip.add(sole);

    bearBody.add(hip);
    return hip;
  }

  const legs = {
    fl: createBearLeg(0.56, 0.82),
    fr: createBearLeg(-0.56, 0.82),
    bl: createBearLeg(0.58, -0.88),
    br: createBearLeg(-0.58, -0.88),
  };

  const bearThrust = createThrusterPair();
  bearBody.add(bearThrust.group);

  // =========================================================================
  // 2. T-REX RIDING CLASSIC 二八大杠 BICYCLE (Used in dino_bike!)
  // =========================================================================
  const dinoBikeGroup = new THREE.Group();
  dinoBikeGroup.visible = false;
  motionGroup.add(dinoBikeGroup);

  const bikeGroup = new THREE.Group();
  dinoBikeGroup.add(bikeGroup);

  const bikePaintMat = new THREE.MeshStandardMaterial({
    color: 0xc91e32, // Classic Vintage Imperial Crimson 二八大杠 frame!
    metalness: 0.45,
    roughness: 0.35,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.82,
    roughness: 0.2,
  });
  const leatherMat = new THREE.MeshLambertMaterial({ color: 0x5c341d });

  // Wheels (radius 0.78, resting right on Y=0 Great Wall bricks!)
  const bikeWheelFront = createSpokedWheel(0.78);
  bikeWheelFront.position.set(0, 0.78, 1.55);
  bikeGroup.add(bikeWheelFront);

  const bikeWheelRear = createSpokedWheel(0.78);
  bikeWheelRear.position.set(0, 0.78, -1.48);
  bikeGroup.add(bikeWheelRear);

  // Helper to connect two 3D points with a bicycle steel tube
  function addBikeTube(a: THREE.Vector3, b: THREE.Vector3, radius = 0.055, mat: THREE.Material = bikePaintMat) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    bikeGroup.add(mesh);
  }

  const pRearHub = new THREE.Vector3(0, 0.78, -1.48);
  const pFrontHub = new THREE.Vector3(0, 0.78, 1.55);
  const pBB = new THREE.Vector3(0, 0.74, -0.05); // Bottom bracket / crank hub
  const pSeatTop = new THREE.Vector3(0, 1.88, -0.58);
  const pHeadTop = new THREE.Vector3(0, 1.98, 1.15);
  const pHeadBot = new THREE.Vector3(0, 1.55, 1.28);

  // Classic double-bar 二八大杠 diamond frame!
  addBikeTube(pSeatTop, pHeadTop, 0.055);
  addBikeTube(new THREE.Vector3(0, 1.66, -0.48), pHeadBot, 0.048); // Iconic double top tube!
  addBikeTube(pBB, pSeatTop, 0.06);
  addBikeTube(pBB, pHeadBot, 0.06);
  addBikeTube(pRearHub, pBB, 0.045);
  addBikeTube(pRearHub, pSeatTop, 0.045);
  addBikeTube(pHeadBot, pFrontHub, 0.05, chromeMat);
  addBikeTube(pHeadTop, pHeadBot, 0.065);

  // Rear luggage rack (后座大铁架)
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.96), chromeMat);
  rack.position.set(0, 1.68, -1.46);
  bikeGroup.add(rack);
  addBikeTube(new THREE.Vector3(-0.24, 1.68, -1.78), new THREE.Vector3(-0.14, 0.78, -1.48), 0.025, chromeMat);
  addBikeTube(new THREE.Vector3(0.24, 1.68, -1.78), new THREE.Vector3(0.14, 0.78, -1.48), 0.025, chromeMat);

  // Wide vintage leather bicycle saddle
  const bikeSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 0.72), leatherMat);
  bikeSaddle.position.set(0, 2.0, -0.62);
  bikeGroup.add(bikeSaddle);

  // Handlebars + Vintage Headlamp + Golden Bell!
  const bikeHandlebar = new THREE.Group();
  bikeHandlebar.position.set(0, 2.12, 1.12);
  bikeGroup.add(bikeHandlebar);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 8), chromeMat);
  stem.position.y = -0.1;
  bikeHandlebar.add(stem);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.48, 8), chromeMat);
  bar.rotation.z = Math.PI * 0.5;
  bikeHandlebar.add(bar);

  for (const sx of [-0.66, 0.66]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.32, 8), darkMat);
    grip.rotation.z = Math.PI * 0.5;
    grip.position.set(sx, 0, -0.06);
    bikeHandlebar.add(grip);
  }

  // Brass Bell on right handlebar
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), goldMat);
  bell.position.set(-0.34, 0.1, 0);
  bikeHandlebar.add(bell);

  // Vintage glowing round headlamp
  const lampBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.24, 10), chromeMat);
  lampBody.rotation.x = Math.PI * 0.5;
  lampBody.position.set(0, -0.18, 0.24);
  bikeHandlebar.add(lampBody);
  const lampLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.13, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff5b0 })
  );
  lampLens.position.set(0, -0.18, 0.37);
  bikeHandlebar.add(lampLens);

  // Spinning Crank + Chainring + Pedals
  const bikeCrank = new THREE.Group();
  bikeCrank.position.copy(pBB);
  bikeGroup.add(bikeCrank);

  const chainring = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 14), chromeMat);
  chainring.rotation.z = Math.PI * 0.5;
  chainring.position.x = 0.16;
  bikeCrank.add(chainring);

  for (const [side, dir] of [
    [1, 1],
    [-1, -1],
  ]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.07), chromeMat);
    arm.position.set(side * 0.22, dir * 0.2, 0);
    bikeCrank.add(arm);
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.2), darkMat);
    pedal.position.set(side * 0.36, dir * 0.4, 0);
    bikeCrank.add(pedal);
  }

  const dinoThrust = createThrusterPair();
  dinoThrust.group.position.set(0, 1.55, -0.55);
  bikeGroup.add(dinoThrust.group);

  // === CHARISMATIC RETRO LOW-POLY T-REX SITTING ON THE BICYCLE ===
  const dinoGroup = new THREE.Group();
  dinoGroup.position.set(0, 2.02, -0.55);
  dinoBikeGroup.add(dinoGroup);

  const dinoBody = new THREE.Group();
  dinoGroup.add(dinoBody);

  // Muscular inclined T-Rex torso
  const dinoTorso = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.25, 1.65), dinoMat);
  dinoTorso.position.set(0, 0.72, 0.25);
  dinoTorso.rotation.x = -0.35;
  dinoTorso.castShadow = !isClone;
  dinoBody.add(dinoTorso);

  // Cream underbelly plates
  const dinoBelly = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.95, 1.4), dinoBellyMat);
  dinoBelly.position.set(0, 0.56, 0.42);
  dinoBelly.rotation.x = -0.35;
  dinoBody.add(dinoBelly);

  // Row of dorsal spines along back
  for (let i = 0; i < 4; i++) {
    const spine = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 4), goldMat);
    spine.position.set(0, 1.48 - i * 0.14, 0.65 - i * 0.42);
    spine.rotation.x = -0.45;
    dinoBody.add(spine);
  }

  // Long counterbalancing articulated T-Rex Tail!
  const dinoTail = new THREE.Group();
  dinoTail.position.set(0, 0.55, -0.52);
  dinoBody.add(dinoTail);
  const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 1.35), dinoMat);
  tail1.position.set(0, -0.05, -0.62);
  tail1.rotation.x = 0.12;
  dinoTail.add(tail1);
  const tail2 = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.55, 6), dinoMat);
  tail2.rotation.x = -Math.PI * 0.52;
  tail2.position.set(0, -0.14, -1.9);
  dinoTail.add(tail2);

  // Iconic Huge T-Rex Head + Chomping Jaw + Pointy White Teeth!
  const dinoHead = new THREE.Group();
  dinoHead.position.set(0, 1.42, 0.92);
  dinoBody.add(dinoHead);

  const dinoNeck = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.85, 0.78), dinoMat);
  dinoNeck.position.set(0, 0.08, 0.08);
  dinoNeck.rotation.x = 0.25;
  dinoHead.add(dinoNeck);

  const upperSkull = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.62, 1.38), dinoMat);
  upperSkull.position.set(0, 0.56, 0.58);
  dinoHead.add(upperSkull);

  // Fierce glowing yellow T-Rex eyes!
  const dinoEyeMat = new THREE.MeshBasicMaterial({ color: 0xffdf38 });
  for (const sx of [-0.47, 0.47]) {
    const de = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.24), dinoEyeMat);
    de.position.set(sx, 0.68, 0.45);
    dinoHead.add(de);
    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.08), darkMat);
    pupil.position.set(sx * 1.02, 0.68, 0.49);
    dinoHead.add(pupil);
  }

  // Upper teeth
  const toothMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const toothGeo = new THREE.ConeGeometry(0.055, 0.18, 4);
  for (let t = 0; t < 5; t++) {
    const tz = 0.45 + t * 0.18;
    for (const sx of [-0.36, 0.36]) {
      const tooth = new THREE.Mesh(toothGeo, toothMat);
      tooth.rotation.x = Math.PI;
      tooth.position.set(sx, 0.2, tz);
      dinoHead.add(tooth);
    }
  }

  // Articulated lower jaw (chomps on every kick!)
  const dinoJaw = new THREE.Group();
  dinoJaw.position.set(0, 0.22, 0.18);
  dinoHead.add(dinoJaw);
  const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.26, 1.15), dinoMat);
  jawMesh.position.set(0, -0.1, 0.46);
  dinoJaw.add(jawMesh);
  for (let t = 0; t < 4; t++) {
    const tz = 0.32 + t * 0.19;
    for (const sx of [-0.31, 0.31]) {
      const tooth = new THREE.Mesh(toothGeo, toothMat);
      tooth.position.set(sx, 0.08, tz);
      dinoJaw.add(tooth);
    }
  }

  // Hilarious stubby T-Rex arms reaching forward onto the bicycle handlebars!
  function createDinoArm(side: number): THREE.Group {
    const arm = new THREE.Group();
    arm.position.set(side * 0.56, 0.85, 0.88);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.86), dinoMat);
    seg.position.set(side * 0.04, -0.35, 0.42);
    seg.rotation.x = 0.72;
    arm.add(seg);
    const claw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.26), dinoBellyMat);
    claw.position.set(side * 0.06, -0.68, 0.74);
    arm.add(claw);
    dinoBody.add(arm);
    return arm;
  }
  const dinoArmL = createDinoArm(1);
  const dinoArmR = createDinoArm(-1);

  // Muscular T-Rex Legs reaching down to pedal the bicycle crank!
  function createDinoLeg(side: number): THREE.Group {
    const hip = new THREE.Group();
    hip.position.set(side * 0.52, 0.16, 0.02);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.78, 0.56), dinoMat);
    thigh.position.set(0, -0.36, 0.22);
    thigh.rotation.x = -0.45;
    hip.add(thigh);
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.76, 0.32), dinoMat);
    shin.position.set(0, -0.96, 0.42);
    shin.rotation.x = 0.22;
    hip.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.54), dinoMat);
    foot.position.set(0, -1.32, 0.52);
    hip.add(foot);
    dinoGroup.add(hip);
    return hip;
  }
  const dinoLegL = createDinoLeg(1);
  const dinoLegR = createDinoLeg(-1);

  // =========================================================================
  // 3. QIN SHI HUANG (Precision-refined model with articulated legs!)
  // =========================================================================
  const emperorGroup = new THREE.Group();
  motionGroup.add(emperorGroup);

  const robeMat = new THREE.MeshLambertMaterial({ map: textures.emperorRobe });
  const darkRobeMat = new THREE.MeshLambertMaterial({ color: 0x1a0e12 });
  const crimsonMat = new THREE.MeshLambertMaterial({ color: 0x8d1522 });
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xe6be98 });

  const saddleMesh = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.2, 1.15), crimsonMat);
  saddleMesh.position.set(0, 0.02, -0.05);
  emperorGroup.add(saddleMesh);

  // Articulated Emperor Legs (straddle bear/dino OR sprint wildly in carry_bear!)
  function createEmperorLeg(side: number): THREE.Group {
    const leg = new THREE.Group();
    leg.position.set(side * 0.36, 0.04, 0);

    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.88, 0.48), robeMat);
    thigh.position.set(0, -0.42, 0.02);
    leg.add(thigh);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.54), darkMat);
    boot.position.set(0, -0.92, 0.14);
    leg.add(boot);

    emperorGroup.add(leg);
    return leg;
  }
  const empLegL = createEmperorLeg(1);
  const empLegR = createEmperorLeg(-1);

  const emperorTorso = new THREE.Group();
  emperorTorso.position.set(0, 0.14, 0);
  emperorGroup.add(emperorTorso);

  const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.64, 1.24, 14), robeMat);
  torsoMesh.position.set(0, 0.62, 0);
  torsoMesh.castShadow = !isClone;
  emperorTorso.add(torsoMesh);

  const shoulderArmor = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.26, 0.68), darkRobeMat);
  shoulderArmor.position.set(0, 1.12, 0);
  emperorTorso.add(shoulderArmor);

  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.065, 8, 16), goldMat);
  collarTrim.rotation.x = Math.PI * 0.5;
  collarTrim.position.set(0, 1.25, 0.04);
  emperorTorso.add(collarTrim);

  // Articulated Multi-Segment Billowing Imperial Cape
  const capeMat = new THREE.MeshLambertMaterial({
    map: textures.capeFabric,
    side: THREE.DoubleSide,
  });
  const capeSegments: THREE.Mesh[] = [];
  let prevCapeAnchor: THREE.Object3D = emperorTorso;
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Mesh(new THREE.PlaneGeometry(1.22 + i * 0.16, 0.72), capeMat);
    if (i === 0) {
      seg.position.set(0, 1.12, -0.36);
      seg.rotation.x = 0.55;
    } else {
      seg.position.set(0, -0.68, 0);
      seg.rotation.x = 0.16;
    }
    seg.geometry.translate(0, -0.36, 0);
    prevCapeAnchor.add(seg);
    capeSegments.push(seg);
    prevCapeAnchor = seg;
  }

  // Left & Right Arms + Imperial Taia Sword
  const leftArm = new THREE.Group();
  leftArm.position.set(0.62, 1.08, 0.06);
  emperorTorso.add(leftArm);

  const sleeveL = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.92, 10), darkRobeMat);
  sleeveL.position.set(0.08, -0.32, 0.36);
  sleeveL.rotation.x = -Math.PI * 0.36;
  leftArm.add(sleeveL);
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skinMat);
  handL.position.set(0.04, -0.52, 0.78);
  leftArm.add(handL);

  const rightArm = new THREE.Group();
  rightArm.position.set(-0.62, 1.08, 0.06);
  emperorTorso.add(rightArm);

  const sleeveR = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.92, 10), darkRobeMat);
  sleeveR.position.set(-0.08, -0.32, 0.36);
  sleeveR.rotation.x = -Math.PI * 0.36;
  rightArm.add(sleeveR);
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skinMat);
  handR.position.set(-0.04, -0.52, 0.78);
  rightArm.add(handR);

  const swordGroup = new THREE.Group();
  swordGroup.position.set(-0.04, -0.52, 0.8);
  swordGroup.rotation.x = -0.35;
  rightArm.add(swordGroup);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.32, 8), goldMat);
  swordGroup.add(hilt);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.09), goldMat);
  guard.position.y = 0.16;
  swordGroup.add(guard);
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 1.48, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xe6f0ff, metalness: 0.85, roughness: 0.2 })
  );
  blade.position.y = 0.92;
  swordGroup.add(blade);

  // Emperor Head + High-Res Painted Face + 十二旒冕冠
  const emperorHead = new THREE.Group();
  emperorHead.position.set(0, 1.38, 0.04);
  emperorTorso.add(emperorHead);

  const headMaterials = [
    skinMat,
    skinMat,
    darkMat,
    skinMat,
    new THREE.MeshLambertMaterial({ map: textures.emperorFace }),
    darkMat,
  ];
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.56), headMaterials);
  headMesh.position.set(0, 0.27, 0);
  emperorHead.add(headMesh);

  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 0.58, 0);
  emperorHead.add(crownGroup);

  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.22, 12), goldMat);
  crownBase.position.y = 0.08;
  crownGroup.add(crownBase);

  const board = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.07, 1.34), darkRobeMat);
  board.position.set(0, 0.24, 0.06);
  crownGroup.add(board);

  const boardGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.03, 1.38), goldMat);
  boardGoldTrim.position.set(0, 0.275, 0.06);
  crownGroup.add(boardGoldTrim);

  const tasselsFront = new THREE.Group();
  tasselsFront.position.set(0, 0.21, 0.69);
  crownGroup.add(tasselsFront);

  const tasselsBack = new THREE.Group();
  tasselsBack.position.set(0, 0.21, -0.57);
  crownGroup.add(tasselsBack);

  const pearlMat = new THREE.MeshBasicMaterial({ color: 0xffe9a6 });
  const beadGeo = new THREE.SphereGeometry(0.028, 6, 6);
  const stringMat = new THREE.MeshBasicMaterial({ color: 0xe2b857 });
  const stringGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.42, 4);

  const strandCount = isClone ? 5 : 9;
  for (let i = 0; i < strandCount; i++) {
    const x = -0.33 + (i / (strandCount - 1)) * 0.66;
    const frontStrand = new THREE.Group();
    frontStrand.position.set(x, 0, 0);
    const s1 = new THREE.Mesh(stringGeo, stringMat);
    s1.position.y = -0.21;
    frontStrand.add(s1);
    for (let b = 0; b < 3; b++) {
      const bead = new THREE.Mesh(beadGeo, pearlMat);
      bead.position.y = -0.12 - b * 0.14;
      frontStrand.add(bead);
    }
    tasselsFront.add(frontStrand);

    const backStrand = frontStrand.clone();
    backStrand.position.set(x, 0, 0);
    tasselsBack.add(backStrand);
  }

  // Sleek Additive Laser Eye Beams
  const laserGroup = new THREE.Group();
  laserGroup.position.set(0, 0.28, 0.29);
  laserGroup.visible = false;
  emperorHead.add(laserGroup);

  const laserBeams: THREE.Mesh[] = [];
  const laserGlows: THREE.Mesh[] = [];
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xff2244,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfff5b8,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xff4466,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (const eyeX of [-0.11, 0.11]) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.085, 28, 8), beamMat);
    beam.rotation.x = Math.PI * 0.5;
    beam.position.set(eyeX, 0, 14);
    laserGroup.add(beam);

    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.032, 28, 6), coreBeamMat);
    core.rotation.x = Math.PI * 0.5;
    core.position.set(eyeX, 0, 14);
    laserGroup.add(core);

    const eyeGlow = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), glowMat);
    eyeGlow.position.set(eyeX, 0, 0.04);
    laserGroup.add(eyeGlow);

    laserBeams.push(beam, core);
    laserGlows.push(eyeGlow);
  }

  return {
    root,
    motionGroup,
    bearGroup,
    bearBody,
    bearHead,
    legs,
    thrusters: bearThrust.group,
    thrusterFlames: bearThrust.flames,
    dinoBikeGroup,
    bikeGroup,
    bikeWheelFront,
    bikeWheelRear,
    bikeCrank,
    bikeHandlebar,
    dinoGroup,
    dinoBody,
    dinoHead,
    dinoJaw,
    dinoTail,
    dinoLegL,
    dinoLegR,
    dinoArmL,
    dinoArmR,
    dinoThrusters: dinoThrust.group,
    dinoThrusterFlames: dinoThrust.flames,
    emperorGroup,
    emperorTorso,
    emperorHead,
    empLegL,
    empLegR,
    saddleMesh,
    crownGroup,
    tasselsFront,
    tasselsBack,
    capeSegments,
    leftArm,
    rightArm,
    swordGroup,
    laserGroup,
    laserBeams,
    laserGlows,
  };
}

export function createGreatWallEnvironment(textures: SceneTexturePack): GreatWallEnv {
  const root = new THREE.Group();
  const segmentLength = 24;
  const numSegments = 8;

  const floorMaterial = new THREE.MeshLambertMaterial({ map: textures.wallFloor });
  const brickMaterial = new THREE.MeshLambertMaterial({ map: textures.wallBrick });
  const hillMaterial = new THREE.MeshLambertMaterial({ map: textures.hillGrass });
  const mountainMaterial = new THREE.MeshLambertMaterial({ color: 0x6f7a72 });
  const roofMaterial = new THREE.MeshLambertMaterial({ color: 0x3b3532 });
  const neonMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

  const segments: THREE.Group[] = [];
  const neonStrips: THREE.Mesh[] = [];

  for (let s = 0; s < numSegments; s++) {
    const seg = new THREE.Group();
    seg.position.z = (s - 2) * segmentLength;

    const road = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.4, segmentLength), floorMaterial);
    road.position.set(0, -0.7, 0);
    road.receiveShadow = true;
    seg.add(road);

    const foundation = new THREE.Mesh(new THREE.BoxGeometry(9.2, 18, segmentLength), brickMaterial);
    foundation.position.set(0, -10.4, 0);
    seg.add(foundation);

    for (const side of [-1, 1]) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, segmentLength), brickMaterial);
      parapet.position.set(side * 4.55, 0.55, 0);
      parapet.castShadow = true;
      parapet.receiveShadow = true;
      seg.add(parapet);

      for (let m = 0; m < 8; m++) {
        const mz = -segmentLength * 0.5 + 1.5 + m * 3.0;
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 1.65), brickMaterial);
        merlon.position.set(side * 4.55, 1.5, mz);
        merlon.castShadow = true;
        seg.add(merlon);
      }

      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, segmentLength), neonMat);
      strip.position.set(side * 4.12, 0.95, 0);
      strip.visible = false;
      seg.add(strip);
      neonStrips.push(strip);
    }

    const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(28, 1.5, segmentLength), hillMaterial);
    leftSlope.position.set(-16.2, -7.2, 0);
    leftSlope.rotation.z = 0.62;
    seg.add(leftSlope);

    const rightSlope = new THREE.Mesh(new THREE.BoxGeometry(26, 1.5, segmentLength), hillMaterial);
    rightSlope.position.set(15.8, -8.5, 0);
    rightSlope.rotation.z = -0.56;
    seg.add(rightSlope);

    const peakL = new THREE.Mesh(
      new THREE.ConeGeometry(16 + (s % 3) * 4, 24 + (s % 2) * 8, 5),
      mountainMaterial
    );
    peakL.position.set(-34 - (s % 2) * 6, 4, s % 2 === 0 ? -4 : 4);
    seg.add(peakL);

    const peakR = new THREE.Mesh(
      new THREE.ConeGeometry(18 + ((s + 1) % 3) * 4, 20 + (s % 3) * 6, 5),
      mountainMaterial
    );
    peakR.position.set(36 + (s % 2) * 8, 2, s % 2 === 0 ? 5 : -5);
    seg.add(peakR);

    if (s % 3 === 1) {
      const tower = new THREE.Group();
      tower.position.set(-6.4, 0.4, 0);

      const towerBase = new THREE.Mesh(new THREE.BoxGeometry(6.4, 6.2, 7.2), brickMaterial);
      towerBase.position.y = 2.6;
      tower.add(towerBase);

      const towerTop = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.2, 5.8), brickMaterial);
      towerTop.position.y = 6.5;
      tower.add(towerTop);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.4, 4), roofMaterial);
      roof.rotation.y = Math.PI * 0.25;
      roof.position.y = 8.6;
      tower.add(roof);

      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff5a36 })
      );
      lantern.position.set(2.8, 5.2, 0);
      tower.add(lantern);

      seg.add(tower);
    }

    root.add(seg);
    segments.push(seg);
  }

  const auroraGeo = new THREE.PlaneGeometry(160, 26, 20, 4);
  const auroraMat = new THREE.MeshBasicMaterial({
    color: 0x34f5c5,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
  });
  const auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
  auroraMesh.position.set(0, 32, -85);
  auroraMesh.rotation.x = 0.18;
  auroraMesh.visible = false;
  root.add(auroraMesh);

  function applyTheme(theme: SceneTheme, scene: THREE.Scene) {
    if (theme === 'classic') {
      scene.background = new THREE.Color(0x9ca098);
      scene.fog = new THREE.FogExp2(0x9ea299, 0.0155);
      floorMaterial.map = textures.wallFloor;
      floorMaterial.color.setHex(0xffffff);
      brickMaterial.color.setHex(0xffffff);
      hillMaterial.color.setHex(0xffffff);
      mountainMaterial.color.setHex(0x6e7870);
      neonStrips.forEach((m) => (m.visible = false));
      auroraMesh.visible = false;
    } else if (theme === 'cyber') {
      scene.background = new THREE.Color(0x090518);
      scene.fog = new THREE.FogExp2(0x16082c, 0.014);
      floorMaterial.map = textures.cyberGrid;
      floorMaterial.color.setHex(0xffffff);
      brickMaterial.color.setHex(0x4b3b75);
      hillMaterial.color.setHex(0x1b1138);
      mountainMaterial.color.setHex(0x28134a);
      neonStrips.forEach((m, i) => {
        m.visible = true;
        (m.material as THREE.MeshBasicMaterial).color.setHex(i % 2 === 0 ? 0x22d3ee : 0xff2a5f);
      });
      auroraMesh.visible = false;
    } else {
      scene.background = new THREE.Color(0x050a18);
      scene.fog = new THREE.FogExp2(0x0a1730, 0.013);
      floorMaterial.map = textures.wallFloor;
      floorMaterial.color.setHex(0x9eb8de);
      brickMaterial.color.setHex(0x7c93b8);
      hillMaterial.color.setHex(0x1d3b4d);
      mountainMaterial.color.setHex(0x162b40);
      neonStrips.forEach((m) => (m.visible = false));
      auroraMesh.visible = true;
    }
    floorMaterial.needsUpdate = true;
  }

  return {
    root,
    segments,
    segmentLength,
    floorMaterial,
    brickMaterial,
    hillMaterial,
    mountainMaterial,
    neonStrips,
    auroraMesh,
    applyTheme,
  };
}
