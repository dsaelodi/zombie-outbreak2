import * as THREE from 'three';
import type { CrowdDensityLevel } from '../../data/gameConfig';
import { BinusCelebrationScene } from './BinusCelebrationScene';
import { ZombieCrowdManager, type CrowdBehaviorState } from './ZombieCrowdManager';

/**
 * Stage 4: THE ARENA OF THE DEAD
 * Circular subterranean colosseum centered at (0, 0, -22) featuring:
 *  - Multi-tier stone stands + GPU-instanced ZombieCrowdManager (600–1,800 spectators)
 *  - Fire braziers, hanging chains & 8 outer stone pillars (safe destabilization outside combat radius r=18)
 *  - Chaos layer: ~40 torches/braziers, tattered banners, swinging skull cages, bone & skull piles,
 *    rubble, stakes, stuck swords, toppled columns, blood/scorch/crack floor decal, rising embers
 *  - Entrance Elevator Gate at z = +7.2
 *  - Giant Arena Exit Gate at z = -41.0 opening to sunlit Dawn BINUS Celebration Plaza
 */
export class ArenaChunk {
  public readonly root = new THREE.Group();
  public readonly crowdManager: ZombieCrowdManager;
  public readonly binusScene: BinusCelebrationScene;

  private readonly geos: THREE.BufferGeometry[] = [];
  private readonly mats: THREE.Material[] = [];
  private readonly texs: THREE.Texture[] = [];

  private readonly hemiLight: THREE.HemisphereLight;
  private readonly spotLight: THREE.PointLight;
  private readonly exitLight: THREE.PointLight;
  private readonly outroHemiLight: THREE.HemisphereLight;
  private readonly outroSunLight: THREE.DirectionalLight;
  private readonly fireLights: THREE.PointLight[] = [];
  private readonly outerPillars: Array<{ group: THREE.Group; baseAngle: number; tiltDir: number }> = [];

  private elevatorGateLeft: THREE.Mesh;
  private elevatorGateRight: THREE.Mesh;
  private exitGateLeft: THREE.Group;
  private exitGateRight: THREE.Group;
  private exitLockBarLeft: THREE.Mesh;
  private exitLockBarRight: THREE.Mesh;
  private exitLockCore: THREE.Mesh;
  private exitLockCoreMat: THREE.MeshStandardMaterial;
  private exitChainLeft: THREE.Mesh;
  private exitChainRight: THREE.Mesh;
  private exitDustPoints: THREE.Points;
  private exitDustMat: THREE.PointsMaterial;
  private exitDustBaseY: Float32Array;
  private exitDawnBackdrop: THREE.Mesh;
  private exitDawnTrees: THREE.Group;
  private exteriorGroup: THREE.Group;

  private destabilizeActive = false;
  private destabilizeProgress = 0;
  private exitDustProgress = 0;
  private outroDawnFactor = 0;

  // ---- Chaos decor (torches, embers, banners, cages, debris) ----
  private readonly torchFlames: Array<{
    outer: THREE.Mesh;
    core: THREE.Mesh;
    phase: number;
    base: number;
  }> = [];
  private readonly torchLights: Array<{ light: THREE.PointLight; base: number; phase: number }> = [];
  private readonly banners: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  private readonly cages: Array<{ group: THREE.Group; phase: number }> = [];
  private readonly instanced: THREE.InstancedMesh[] = [];
  private torchOuterMat!: THREE.MeshBasicMaterial;
  private torchCoreMat!: THREE.MeshBasicMaterial;
  private glowMat!: THREE.MeshBasicMaterial;
  private ringMat!: THREE.MeshStandardMaterial;
  private emberPoints!: THREE.Points;
  private emberSpeed!: Float32Array;
  private emberSeed!: Float32Array;

  constructor(maxAniso: number, crowdDensity: CrowdDensityLevel, isSoftwareGl: boolean) {
    this.hemiLight = new THREE.HemisphereLight(0x662c35, 0x160b0e, 0.62);
    this.hemiLight.position.set(0, 32, -22);
    this.root.add(this.hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffbfa0, 1.25);
    keyLight.position.set(-14, 26, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 75;
      keyLight.shadow.camera.left = -24;
      keyLight.shadow.camera.right = 24;
      keyLight.shadow.camera.top = 24;
      keyLight.shadow.camera.bottom = -24;
    }
    this.root.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdc2626, 0.65);
    rimLight.position.set(12, 16, -45);
    this.root.add(rimLight);

    // Arena Tile Floor
    const floorTex = this.createArenaFloorTex(maxAniso);
    const floor = new THREE.Mesh(
      this.tGeo(new THREE.PlaneGeometry(140, 140)),
      this.tMat(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78, metalness: 0.22 }))
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -22);
    floor.receiveShadow = true;
    this.root.add(floor);

    // Combat Boundary Ring (r = 16.5m centered at 0, -22)
    const ringMat = this.tMat(
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.3 })
    );
    const ring = new THREE.Mesh(this.tGeo(new THREE.RingGeometry(16.2, 17.0, 40)), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.03, -22);
    this.root.add(ring);
    this.ringMat = ringMat;

    // Multi-tier Colosseum Spectator Stands (radius 21.4 .. 33.8m, leaving south/north gate gaps)
    const standMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0x241e21, roughness: 0.92 }));
    const wallMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0x1c1719, roughness: 0.94 }));
    const segCount = 28;
    for (let s = 0; s < segCount; s++) {
      const ang = (s / segCount) * Math.PI * 2;
      const cx = Math.cos(ang);
      const cz = Math.sin(ang);
      const testZ = -22 + cz * 22;
      const testX = cx * 22;
      if (testZ > -2 && Math.abs(testX) < 5.5) continue; // South Elevator Entrance gap
      if (testZ < -39 && Math.abs(testX) < 6.8) continue; // North Giant Exit Gate gap

      for (let t = 0; t < 7; t++) {
        const r = 21.4 + t * 1.78;
        const blockX = cx * r;
        const blockZ = -22 + cz * r;
        // Prevent outer-tier northern stand blocks from clipping through the Exit Gate wall (z = -41.0)
        if (blockZ < -39.2 && Math.abs(blockX) < 16.5) continue;
        const h = 2.6 + t * 1.24;
        const block = new THREE.Mesh(
          this.tGeo(new THREE.BoxGeometry(5.6, h, 2.0)),
          t % 2 === 0 ? standMat : wallMat
        );
        block.position.set(blockX, h * 0.5, blockZ);
        block.rotation.y = -ang + Math.PI / 2;
        this.root.add(block);
      }
    }

    // 8 Outer Stone Pillars + Fire Braziers + Hanging Chains (placed safely at r = 19.6m outside combat floor)
    const pylonMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0x2a272a, roughness: 0.65, metalness: 0.35 }));
    const chainMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.85, roughness: 0.35 }));
    const flameMat = this.tMat(
      new THREE.MeshStandardMaterial({ color: 0xff6b1a, emissive: 0xff4500, emissiveIntensity: 2.2 })
    );

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.38;
      const px = Math.cos(ang) * 19.6;
      const pz = -22 + Math.sin(ang) * 19.6;

      const pg = new THREE.Group();
      pg.position.set(px, 0, pz);
      const col = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(2.1, 14.5, 2.1)), pylonMat);
      col.position.y = 7.25;
      col.castShadow = true;
      const brazierBowl = new THREE.Mesh(this.tGeo(new THREE.CylinderGeometry(0.85, 0.5, 0.7, 8)), pylonMat);
      brazierBowl.position.set(0, 3.2, 0);
      const brazierFire = new THREE.Mesh(this.tGeo(new THREE.DodecahedronGeometry(0.58, 0)), flameMat);
      brazierFire.position.set(0, 3.75, 0);
      const chain = new THREE.Mesh(this.tGeo(new THREE.CylinderGeometry(0.07, 0.07, 4.6, 6)), chainMat);
      chain.position.set(-Math.cos(ang) * 1.1, 4.6, -Math.sin(ang) * 1.1);
      chain.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.25;
      pg.add(col, brazierBowl, brazierFire, chain);
      this.root.add(pg);
      this.outerPillars.push({ group: pg, baseAngle: ang, tiltDir: i % 2 === 0 ? 1 : -1 });

      if (i % 2 === 0) {
        const fLight = new THREE.PointLight(0xff6b1a, 18, 28, 1.5);
        fLight.position.set(px * 0.88, 4.2, -22 + Math.sin(ang) * 17.5);
        this.root.add(fLight);
        this.fireLights.push(fLight);
      }
    }

    // Center Arena Spot Light
    this.spotLight = new THREE.PointLight(0xff4d4d, 26, 46, 1.4);
    this.spotLight.position.set(0, 10, -22);
    this.root.add(this.spotLight);

    // Entrance Elevator Gate at z = +7.2
    const gateFrameMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.75, roughness: 0.4 }));
    const frameL = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(2.2, 5.2, 1.2)), gateFrameMat);
    frameL.position.set(-3.8, 2.6, 7.2);
    const frameR = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(2.2, 5.2, 1.2)), gateFrameMat);
    frameR.position.set(3.8, 2.6, 7.2);
    this.root.add(frameL, frameR);

    this.elevatorGateLeft = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(2.8, 4.4, 0.4)), gateFrameMat);
    this.elevatorGateLeft.position.set(-1.4, 2.2, 7.2);
    this.elevatorGateRight = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(2.8, 4.4, 0.4)), gateFrameMat);
    this.elevatorGateRight.position.set(1.4, 2.2, 7.2);
    this.root.add(this.elevatorGateLeft, this.elevatorGateRight);

    // GIANT ARENA EXIT GATE AT z = -41.0
    const archPillarL = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(2.4, 9.5, 2.4)), pylonMat);
    archPillarL.position.set(-5.2, 4.75, -41.0);
    const archPillarR = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(2.4, 9.5, 2.4)), pylonMat);
    archPillarR.position.set(5.2, 4.75, -41.0);
    const archLint = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(12.8, 2.2, 2.6)), pylonMat);
    archLint.position.set(0, 9.2, -41.0);
    this.root.add(archPillarL, archPillarR, archLint);

    const doorBarMat = this.tMat(
      new THREE.MeshStandardMaterial({ color: 0x5b6068, metalness: 0.82, roughness: 0.32 })
    );
    const makeExitWing = (hingeX: number, sign: number): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(hingeX, 0, -41.0);
      const addBar = (width: number, height: number, depth: number, x: number, y: number): void => {
        const bar = new THREE.Mesh(
          this.tGeo(new THREE.BoxGeometry(width, height, depth)),
          doorBarMat
        );
        bar.position.set(x, y, 0);
        bar.castShadow = true;
        g.add(bar);
      };

      for (let i = 0; i <= 8; i++) {
        addBar(0.14, 8.0, 0.18, sign * (0.12 + i * 0.47), 4.0);
      }
      addBar(3.9, 0.2, 0.24, sign * 2.0, 0.12);
      addBar(3.9, 0.2, 0.24, sign * 2.0, 7.88);
      addBar(3.9, 0.16, 0.22, sign * 2.0, 4.0);

      const brace = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(3.8, 0.42, 0.72)), gateFrameMat);
      brace.position.set(sign * 2.0, 2.8, 0);
      const topBrace = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(3.8, 0.36, 0.68)), gateFrameMat);
      topBrace.position.set(sign * 2.0, 6.2, 0);
      g.add(brace, topBrace);
      this.root.add(g);
      return g;
    };
    this.exitGateLeft = makeExitWing(-4.0, 1);
    this.exitGateRight = makeExitWing(4.0, -1);

    // Retractable Locking Bolt Bar, Lock Indicator & Tension Chains on Exit Gate
    const boltMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.3 }));
    this.exitLockBarLeft = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(3.4, 0.34, 0.28)), boltMat);
    this.exitLockBarLeft.position.set(-1.7, 3.25, -40.58);
    this.exitLockBarRight = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(3.4, 0.34, 0.28)), boltMat);
    this.exitLockBarRight.position.set(1.7, 3.25, -40.58);
    this.exitLockCoreMat = this.tMat(
      new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xdc2626, emissiveIntensity: 1.8 })
    );
    this.exitLockCore = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(0.46, 0.56, 0.34)), this.exitLockCoreMat);
    this.exitLockCore.position.set(0, 3.25, -40.5);

    this.exitChainLeft = new THREE.Mesh(this.tGeo(new THREE.CylinderGeometry(0.06, 0.06, 4.6, 6)), chainMat);
    this.exitChainLeft.position.set(-2.3, 4.4, -40.48);
    this.exitChainLeft.rotation.z = -0.82;
    this.exitChainRight = new THREE.Mesh(this.tGeo(new THREE.CylinderGeometry(0.06, 0.06, 4.6, 6)), chainMat);
    this.exitChainRight.position.set(2.3, 4.4, -40.48);
    this.exitChainRight.rotation.z = 0.82;
    this.root.add(
      this.exitLockBarLeft,
      this.exitLockBarRight,
      this.exitLockCore,
      this.exitChainLeft,
      this.exitChainRight
    );

    // Falling Stone Dust Particles at Giant Exit Gate Threshold
    const dustCount = 48;
    const dustPositions = new Float32Array(dustCount * 3);
    this.exitDustBaseY = new Float32Array(dustCount);
    for (let d = 0; d < dustCount; d++) {
      const y = 0.6 + Math.random() * 7.6;
      this.exitDustBaseY[d] = y;
      dustPositions[d * 3] = (Math.random() - 0.5) * 8.4;
      dustPositions[d * 3 + 1] = y;
      dustPositions[d * 3 + 2] = -40.3 + (Math.random() - 0.5) * 1.4;
    }
    const dustGeo = this.tGeo(new THREE.BufferGeometry());
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    this.exitDustMat = this.tMat(
      new THREE.PointsMaterial({ color: 0xd6d3d1, size: 0.16, transparent: true, opacity: 0.0 })
    );
    this.exitDustPoints = new THREE.Points(dustGeo, this.exitDustMat);
    this.root.add(this.exitDustPoints);

    // Warm Dawn Sanctuary Light & Exterior Tree Silhouettes behind Giant Exit Gate
    const dawnMat = this.tMat(
      new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.0 })
    );
    this.exitDawnBackdrop = new THREE.Mesh(this.tGeo(new THREE.PlaneGeometry(18, 12)), dawnMat);
    this.exitDawnBackdrop.position.set(0, 5.2, -48.5);
    this.root.add(this.exitDawnBackdrop);

    this.exitDawnTrees = new THREE.Group();
    const extPineMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0x1c2b22, roughness: 0.9 }));
    for (const [tx, tz, sc] of [
      [-4.2, -46.8, 1.1],
      [3.9, -47.2, 1.25],
    ]) {
      const pine = new THREE.Mesh(this.tGeo(new THREE.ConeGeometry(1.4 * sc, 5.2 * sc, 6)), extPineMat);
      pine.position.set(tx, 2.6 * sc, tz);
      this.exitDawnTrees.add(pine);
    }
    this.exitDawnTrees.visible = false;
    this.root.add(this.exitDawnTrees);

    this.exitLight = new THREE.PointLight(0xfde68a, 0, 36, 1.2);
    this.exitLight.position.set(0, 4.4, -44);
    this.root.add(this.exitLight);

    // Exterior BINUS Celebration Plaza & Dawn Sun Lighting (north of Exit Gate z = -41 .. -122)
    this.exteriorGroup = new THREE.Group();
    const plazaFloor = new THREE.Mesh(
      this.tGeo(new THREE.PlaneGeometry(96, 86)),
      this.tMat(new THREE.MeshStandardMaterial({ color: 0x8b8578, roughness: 0.86, metalness: 0.05 }))
    );
    plazaFloor.rotation.x = -Math.PI / 2;
    plazaFloor.position.set(0, 0.02, -84);
    plazaFloor.receiveShadow = true;
    this.exteriorGroup.add(plazaFloor);

    // Warm sanctuary center carpet / stone promenade extending from Exit Gate
    const walkway = new THREE.Mesh(
      this.tGeo(new THREE.PlaneGeometry(11.5, 58)),
      this.tMat(new THREE.MeshStandardMaterial({ color: 0xb6a992, roughness: 0.78 }))
    );
    walkway.rotation.x = -Math.PI / 2;
    walkway.position.set(0, 0.035, -70);
    walkway.receiveShadow = true;
    this.exteriorGroup.add(walkway);

    // Flanking sunlit grass terraces
    const grassMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.92 }));
    const lawnL = new THREE.Mesh(this.tGeo(new THREE.PlaneGeometry(42, 86)), grassMat);
    lawnL.rotation.x = -Math.PI / 2;
    lawnL.position.set(-34, 0.03, -84);
    const lawnR = new THREE.Mesh(this.tGeo(new THREE.PlaneGeometry(42, 86)), grassMat);
    lawnR.rotation.x = -Math.PI / 2;
    lawnR.position.set(34, 0.03, -84);
    this.exteriorGroup.add(lawnL, lawnR);

    // Monumental exterior Colosseum fortress walls flanking Exit Gate for wide Shot 5 pull-back
    const outerWallMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0x2d282b, roughness: 0.9 }));
    const wallLeft = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(22, 12.5, 3.2)), outerWallMat);
    wallLeft.position.set(-16.5, 6.25, -41.4);
    const wallRight = new THREE.Mesh(this.tGeo(new THREE.BoxGeometry(22, 12.5, 3.2)), outerWallMat);
    wallRight.position.set(16.5, 6.25, -41.4);
    this.exteriorGroup.add(wallLeft, wallRight);

    // Sunlit pine & cypress horizon perimeter framing the celebration courtyard
    const treeTrunkMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.9 }));
    const treeLeafMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0x2d5a34, roughness: 0.85 }));
    for (const [tx, tz, sc] of [
      [-15.5, -51, 1.2],
      [15.5, -52, 1.25],
      [-17.2, -63, 1.4],
      [17.4, -64, 1.35],
      [-15.0, -76, 1.45],
      [15.2, -77, 1.4],
      [-8.5, -83, 1.5],
      [8.5, -84, 1.55],
      [0, -88, 1.6],
    ]) {
      const trunk = new THREE.Mesh(this.tGeo(new THREE.CylinderGeometry(0.28 * sc, 0.36 * sc, 1.8 * sc, 6)), treeTrunkMat);
      trunk.position.set(tx, 0.9 * sc, tz);
      const canopy = new THREE.Mesh(this.tGeo(new THREE.ConeGeometry(1.7 * sc, 4.8 * sc, 7)), treeLeafMat);
      canopy.position.set(tx, 3.6 * sc, tz);
      this.exteriorGroup.add(trunk, canopy);
    }

    this.binusScene = new BinusCelebrationScene(maxAniso);
    this.exteriorGroup.add(this.binusScene.root);
    this.exteriorGroup.visible = false;
    this.root.add(this.exteriorGroup);

    this.outroHemiLight = new THREE.HemisphereLight(0xfef9c3, 0x4b5e43, 0);
    this.outroHemiLight.position.set(0, 36, -64);
    this.outroSunLight = new THREE.DirectionalLight(0xfff1c9, 0);
    this.outroSunLight.position.set(18, 28, -95);
    this.root.add(this.outroHemiLight, this.outroSunLight);

    // Chaos pass: lots of torches, braziers, banners, cages, bones, rubble, embers
    this.buildChaosDecor(isSoftwareGl, maxAniso);

    // Instanced Spectator Horde
    this.crowdManager = new ZombieCrowdManager(crowdDensity, isSoftwareGl);
    this.root.add(this.crowdManager.root);
  }

  /**
   * Adds the "chaos" layer to the arena. Everything here sits OUTSIDE the combat radius
   * (r > 17) or is flat / tiny floor clutter, and the elevator (south) and exit (north)
   * approach lanes are kept clear.
   */
  private buildChaosDecor(isSoftwareGl: boolean, maxAniso: number): void {
    // Deterministic RNG so the arena looks identical on every load
    let seed = 0x2f6e2b1;
    const rng = (): number => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const TAU = Math.PI * 2;
    const Q = Math.PI / 4;
    const CZ = -22;
    const inGate = (x: number, z: number): boolean =>
      (z > -7 && Math.abs(x) < 8) || (z < -37.5 && Math.abs(x) < 10.5);
    const pillarPhase = (ang: number): number => (((ang - 0.38) % Q) + Q) % Q;
    const nearPillar = (ang: number, tol: number): boolean => {
      const m = pillarPhase(ang);
      return m < tol || m > Q - tol;
    };
    const nearBrazier = (ang: number, tol: number): boolean => Math.abs(pillarPhase(ang) - Q / 2) < tol;

    // ---------- Shared materials ----------
    const ironMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0x2b2d33, roughness: 0.45, metalness: 0.8 }));
    const boneMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0xcfc6b0, roughness: 0.9 }));
    const stoneMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0x3a3436, roughness: 0.95 }));
    const steelMat = this.tMat(new THREE.MeshStandardMaterial({ color: 0x8b95a1, roughness: 0.35, metalness: 0.85 }));
    this.torchOuterMat = this.tMat(
      new THREE.MeshBasicMaterial({ color: 0xff5a10, transparent: true, opacity: 0.9, depthWrite: false })
    );
    this.torchCoreMat = this.tMat(
      new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.95, depthWrite: false })
    );

    // Soft orange floor glow under every fire (cheap fake lighting)
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const gctx = glowCanvas.getContext('2d')!;
    const gg = gctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    gg.addColorStop(0, 'rgba(255,150,50,0.95)');
    gg.addColorStop(0.45, 'rgba(255,100,20,0.4)');
    gg.addColorStop(1, 'rgba(255,60,0,0)');
    gctx.fillStyle = gg;
    gctx.fillRect(0, 0, 128, 128);
    const glowTex = new THREE.CanvasTexture(glowCanvas);
    glowTex.colorSpace = THREE.SRGBColorSpace;
    this.texs.push(glowTex);
    this.glowMat = this.tMat(
      new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const glowGeo = this.tGeo(new THREE.PlaneGeometry(1, 1));

    // ---------- Torches & braziers ----------
    const poleGeo = this.tGeo(new THREE.CylinderGeometry(0.08, 0.11, 3.1, 6));
    const bowlGeo = this.tGeo(new THREE.CylinderGeometry(0.4, 0.2, 0.46, 8));
    const legGeo = this.tGeo(new THREE.CylinderGeometry(0.05, 0.07, 1.6, 5));
    const bigBowlGeo = this.tGeo(new THREE.CylinderGeometry(0.95, 0.55, 0.6, 10));
    const flameOuterGeo = this.tGeo(new THREE.ConeGeometry(0.32, 1.25, 7).translate(0, 0.62, 0));
    const flameCoreGeo = this.tGeo(new THREE.ConeGeometry(0.17, 0.8, 6).translate(0, 0.4, 0));

    let lightBudget = isSoftwareGl ? 0 : 8;
    const addFire = (
      x: number,
      z: number,
      big: boolean,
      tiltX: number,
      tiltZ: number,
      withLight: boolean,
      yaw = 0
    ): void => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      let flameY: number;
      if (big) {
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * TAU + 0.5;
          const leg = new THREE.Mesh(legGeo, ironMat);
          leg.position.set(Math.cos(a) * 0.42, 0.75, Math.sin(a) * 0.42);
          leg.rotation.set(-Math.sin(a) * 0.28, 0, Math.cos(a) * 0.28);
          g.add(leg);
        }
        const bowl = new THREE.Mesh(bigBowlGeo, ironMat);
        bowl.position.y = 1.6;
        g.add(bowl);
        flameY = 1.85;
      } else {
        const pole = new THREE.Mesh(poleGeo, ironMat);
        pole.position.y = 1.55;
        const bowl = new THREE.Mesh(bowlGeo, ironMat);
        bowl.position.y = 3.2;
        g.add(pole, bowl);
        flameY = 3.4;
      }
      const base = big ? 2.1 : 1;
      const outer = new THREE.Mesh(flameOuterGeo, this.torchOuterMat);
      outer.position.y = flameY;
      outer.scale.setScalar(base);
      const core = new THREE.Mesh(flameCoreGeo, this.torchCoreMat);
      core.position.y = flameY;
      core.scale.setScalar(base);
      g.add(outer, core);
      g.rotation.set(tiltX, yaw, tiltZ);
      this.root.add(g);
      this.torchFlames.push({ outer, core, phase: rng() * TAU, base });

      const glow = new THREE.Mesh(glowGeo, this.glowMat);
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(x, 0.05, z);
      glow.scale.setScalar(big ? 8 : 5.2);
      this.root.add(glow);

      if (withLight && lightBudget > 0) {
        lightBudget--;
        const base2 = big ? 20 : 12;
        const light = new THREE.PointLight(0xff7a1f, base2, big ? 30 : 20, 1.6);
        light.position.set(x, flameY + 0.6, z);
        this.root.add(light);
        this.torchLights.push({ light, base: base2, phase: rng() * TAU });
      }
    };

    // 8 big iron braziers halfway between the stone pillars
    for (let k = 0; k < 8; k++) {
      const ang = 0.38 + k * Q + Q / 2;
      const x = Math.cos(ang) * 17.9;
      const z = CZ + Math.sin(ang) * 17.9;
      if (inGate(x, z)) continue;
      addFire(x, z, true, 0, 0, k % 2 === 0);
    }

    // 30 standing torches around the combat ring (some crooked, some half-toppled)
    let torchIdx = 0;
    for (let i = 0; i < 30; i++) {
      const ang = (i / 30) * TAU + 0.07;
      const x = Math.cos(ang) * 18.5;
      const z = CZ + Math.sin(ang) * 18.5;
      if (inGate(x, z) || nearPillar(ang, 0.1) || nearBrazier(ang, 0.12)) continue;
      const crooked = rng() < 0.28;
      const tx = crooked ? (rng() - 0.5) * 0.6 : 0;
      const tz = crooked ? (rng() - 0.5) * 0.6 : 0;
      addFire(x, z, false, tx, tz, torchIdx % 9 === 0);
      torchIdx++;
    }

    // Fallen, still-burning torches scattered on the arena floor
    for (let i = 0; i < 6; i++) {
      const ang = rng() * TAU;
      const r = 7 + rng() * 8;
      const x = Math.cos(ang) * r;
      const z = CZ + Math.sin(ang) * r;
      if (inGate(x, z)) continue;
      addFire(x, z, false, 0, (rng() < 0.5 ? -1 : 1) * (1.38 + rng() * 0.12), false, rng() * TAU);
    }

    // ---------- Tattered banners hanging over the stands ----------
    const bannerCanvas = document.createElement('canvas');
    bannerCanvas.width = 128;
    bannerCanvas.height = 256;
    const bctx = bannerCanvas.getContext('2d')!;
    bctx.fillStyle = '#4a0d12';
    bctx.fillRect(0, 0, 128, 256);
    bctx.strokeStyle = '#b8892f';
    bctx.lineWidth = 6;
    bctx.strokeRect(7, 7, 114, 242);
    bctx.lineWidth = 7;
    bctx.beginPath();
    bctx.arc(64, 100, 30, 0, TAU);
    bctx.moveTo(40, 76);
    bctx.lineTo(88, 124);
    bctx.moveTo(88, 76);
    bctx.lineTo(40, 124);
    bctx.stroke();
    bctx.fillStyle = 'rgba(20,0,0,0.35)';
    for (let i = 0; i < 40; i++) {
      bctx.fillRect(rng() * 128, rng() * 256, 3 + rng() * 14, 2 + rng() * 6);
    }
    bctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 5; i++) {
      bctx.beginPath();
      bctx.moveTo(i * 26, 256);
      bctx.lineTo(i * 26 + 13, 256 - (22 + rng() * 40));
      bctx.lineTo(i * 26 + 26, 256);
      bctx.fill();
    }
    for (let i = 0; i < 4; i++) {
      bctx.beginPath();
      bctx.arc(rng() * 128, 140 + rng() * 90, 5 + rng() * 9, 0, TAU);
      bctx.fill();
    }
    bctx.globalCompositeOperation = 'source-over';
    const bannerTex = new THREE.CanvasTexture(bannerCanvas);
    bannerTex.colorSpace = THREE.SRGBColorSpace;
    bannerTex.anisotropy = maxAniso;
    this.texs.push(bannerTex);
    const bannerMat = this.tMat(
      new THREE.MeshStandardMaterial({
        map: bannerTex,
        roughness: 0.92,
        side: THREE.DoubleSide,
        alphaTest: 0.4,
        emissive: 0x2a0508,
        emissiveIntensity: 0.6,
      })
    );
    const bannerGeo = this.tGeo(new THREE.PlaneGeometry(2.3, 5.2).translate(0, -2.6, 0));
    const beamGeo = this.tGeo(new THREE.BoxGeometry(2.7, 0.16, 0.16));
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * TAU + 0.17;
      const cx = Math.cos(ang);
      const cz = Math.sin(ang);
      const x = cx * 20.1;
      const z = CZ + cz * 20.1;
      if (inGate(x, z) || nearPillar(ang, 0.085)) continue;
      const yaw = Math.atan2(-cx, -cz);
      const top = 10.6 + rng() * 1.6;
      const banner = new THREE.Mesh(bannerGeo, bannerMat);
      banner.position.set(x, top, z);
      banner.rotation.y = yaw;
      const beam = new THREE.Mesh(beamGeo, ironMat);
      beam.position.set(x, top + 0.05, z);
      beam.rotation.y = yaw;
      this.root.add(banner, beam);
      this.banners.push({ mesh: banner, phase: rng() * TAU });
    }

    // ---------- Swinging gibbet cages with skulls ----------
    const cageGeo = this.tGeo(new THREE.CylinderGeometry(0.5, 0.42, 1.3, 8, 3, true));
    const cageMat = this.tMat(
      new THREE.MeshStandardMaterial({ color: 0x1f2227, metalness: 0.8, roughness: 0.4, wireframe: true })
    );
    const hangChainGeo = this.tGeo(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 5));
    const skullGeo = this.tGeo(new THREE.SphereGeometry(0.2, 8, 6));
    for (let k = 0; k < 7; k++) {
      const ang = (k / 7) * TAU + 0.5;
      const x = Math.cos(ang) * 17.6;
      const z = CZ + Math.sin(ang) * 17.6;
      if (inGate(x, z)) continue;
      const g = new THREE.Group();
      g.position.set(x, 11.2, z);
      const chain = new THREE.Mesh(hangChainGeo, ironMat);
      chain.position.y = -1.7;
      const cage = new THREE.Mesh(cageGeo, cageMat);
      cage.position.y = -4.05;
      const skull = new THREE.Mesh(skullGeo, boneMat);
      skull.position.y = -4.05;
      skull.scale.set(1.1, 1.2, 1.2);
      g.add(chain, cage, skull);
      this.root.add(g);
      this.cages.push({ group: g, phase: rng() * TAU });
    }

    // ---------- Instanced debris ----------
    const dummy = new THREE.Object3D();
    const mkInst = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      count: number,
      fn: (i: number, d: THREE.Object3D) => void
    ): void => {
      const im = new THREE.InstancedMesh(geo, mat, count);
      for (let i = 0; i < count; i++) {
        dummy.position.set(0, 0, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        fn(i, dummy);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      this.root.add(im);
      this.instanced.push(im);
    };
    const hide = (d: THREE.Object3D): void => {
      d.scale.setScalar(0.0001);
    };

    // Rubble: heavy ring near the walls + small chunks across the floor
    const rockGeo = this.tGeo(new THREE.DodecahedronGeometry(0.5, 0));
    mkInst(rockGeo, stoneMat, 120, (i, d) => {
      const ring = i < 90;
      const ang = rng() * TAU;
      const r = ring ? 17.4 + rng() * 2.8 : 4 + rng() * 12;
      const x = Math.cos(ang) * r;
      const z = CZ + Math.sin(ang) * r;
      const s = ring ? 0.3 + rng() * 0.9 : 0.14 + rng() * 0.26;
      d.position.set(x, s * 0.35, z);
      d.rotation.set(rng() * TAU, rng() * TAU, rng() * TAU);
      d.scale.set(s, s * (0.6 + rng() * 0.5), s);
      if (inGate(x, z)) hide(d);
    });

    // Skull piles
    const pileCenters: Array<{ x: number; z: number }> = [];
    for (let c = 0; c < 9; c++) {
      let ang = rng() * TAU;
      let tries = 0;
      while (tries < 12 && (inGate(Math.cos(ang) * 18.6, CZ + Math.sin(ang) * 18.6) || nearBrazier(ang, 0.1))) {
        ang = rng() * TAU;
        tries++;
      }
      pileCenters.push({ x: Math.cos(ang) * 18.8, z: CZ + Math.sin(ang) * 18.8 });
    }
    mkInst(skullGeo, boneMat, 9 * 9, (i, d) => {
      const c = pileCenters[Math.floor(i / 9)];
      const local = i % 9;
      const layer = local < 5 ? 0 : local < 8 ? 1 : 2;
      const x = c.x + (rng() - 0.5) * 1.5;
      const z = c.z + (rng() - 0.5) * 1.5;
      d.position.set(x, 0.18 + layer * 0.26, z);
      d.rotation.set(rng() * 0.8, rng() * TAU, rng() * 0.8);
      d.scale.set(1, 1.05, 1.12);
      if (inGate(x, z)) hide(d);
    });

    // Scattered bones everywhere
    const boneGeo = this.tGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 5));
    mkInst(boneGeo, boneMat, 110, (_i, d) => {
      const ang = rng() * TAU;
      const r = 5 + rng() * 15.5;
      const x = Math.cos(ang) * r;
      const z = CZ + Math.sin(ang) * r;
      d.position.set(x, 0.06, z);
      d.rotation.set(Math.PI / 2 + (rng() - 0.5) * 0.3, rng() * TAU, (rng() - 0.5) * 0.3);
      d.scale.set(1, 0.5 + rng() * 0.9, 1);
      if (inGate(x, z)) hide(d);
    });

    // Sharpened stakes ringing the arena, tilted at random angles
    const spikeGeo = this.tGeo(new THREE.ConeGeometry(0.16, 2.2, 5));
    mkInst(spikeGeo, ironMat, 56, (i, d) => {
      const ang = (i / 56) * TAU + rng() * 0.05;
      const r = 17.55 + rng() * 0.3;
      const x = Math.cos(ang) * r;
      const z = CZ + Math.sin(ang) * r;
      d.position.set(x, 1.0, z);
      d.rotation.set((rng() - 0.5) * 0.7, rng() * TAU, (rng() - 0.5) * 0.7);
      d.scale.set(1, 0.7 + rng() * 0.7, 1);
      if (inGate(x, z) || nearBrazier(ang, 0.1)) hide(d);
    });

    // Swords & broken weapons stuck in the floor
    const swordGeo = this.tGeo(new THREE.BoxGeometry(0.1, 1.6, 0.03));
    mkInst(swordGeo, steelMat, 30, (_i, d) => {
      const ang = rng() * TAU;
      const r = 6 + rng() * 11.5;
      const x = Math.cos(ang) * r;
      const z = CZ + Math.sin(ang) * r;
      d.position.set(x, 0.62, z);
      d.rotation.set((rng() - 0.5) * 0.9, rng() * TAU, (rng() - 0.5) * 0.9);
      if (inGate(x, z)) hide(d);
    });

    // Toppled stone columns
    const columnGeo = this.tGeo(new THREE.CylinderGeometry(0.7, 0.82, 5, 8));
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU + 0.62;
      const x = Math.cos(ang) * 18.9;
      const z = CZ + Math.sin(ang) * 18.9;
      if (inGate(x, z) || nearPillar(ang, 0.12)) continue;
      const col = new THREE.Mesh(columnGeo, stoneMat);
      col.position.set(x, 0.78, z);
      col.rotation.set(0, ang + (rng() - 0.5) * 1.2, Math.PI / 2);
      this.root.add(col);
    }

    // ---------- Floor decal: scorch marks, blood pools, drag trails, cracks ----------
    const dc = document.createElement('canvas');
    dc.width = 1024;
    dc.height = 1024;
    const dctx = dc.getContext('2d')!;
    dctx.clearRect(0, 0, 1024, 1024);
    // Canvas maps onto a 21 m radius disc (1024 px = 42 m)
    const inDisc = (): { x: number; y: number } => {
      const a = rng() * TAU;
      const r = Math.sqrt(rng()) * 490;
      return { x: 512 + Math.cos(a) * r, y: 512 + Math.sin(a) * r };
    };
    for (let i = 0; i < 16; i++) {
      const p = inDisc();
      const rad = 30 + rng() * 70;
      const gr = dctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, rad);
      gr.addColorStop(0, 'rgba(0,0,0,0.6)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = gr;
      dctx.beginPath();
      dctx.arc(p.x, p.y, rad, 0, TAU);
      dctx.fill();
    }
    for (let i = 0; i < 26; i++) {
      const p = inDisc();
      const rad = 18 + rng() * 55;
      const gr = dctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, rad);
      gr.addColorStop(0, 'rgba(125,14,14,0.78)');
      gr.addColorStop(0.7, 'rgba(90,8,8,0.5)');
      gr.addColorStop(1, 'rgba(70,5,5,0)');
      dctx.fillStyle = gr;
      dctx.beginPath();
      dctx.arc(p.x, p.y, rad, 0, TAU);
      dctx.fill();
    }
    for (let i = 0; i < 70; i++) {
      const p = inDisc();
      dctx.fillStyle = `rgba(105,10,10,${0.4 + rng() * 0.4})`;
      dctx.beginPath();
      dctx.arc(p.x, p.y, 2 + rng() * 7, 0, TAU);
      dctx.fill();
    }
    dctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a = inDisc();
      const b = inDisc();
      dctx.strokeStyle = 'rgba(95,10,10,0.55)';
      dctx.lineWidth = 9 + rng() * 10;
      dctx.beginPath();
      dctx.moveTo(a.x, a.y);
      dctx.quadraticCurveTo((a.x + b.x) / 2 + (rng() - 0.5) * 120, (a.y + b.y) / 2 + (rng() - 0.5) * 120, b.x, b.y);
      dctx.stroke();
    }
    const crack = (x: number, y: number, a: number, len: number, w: number, depth: number): void => {
      dctx.strokeStyle = 'rgba(0,0,0,0.85)';
      dctx.lineWidth = w;
      dctx.beginPath();
      dctx.moveTo(x, y);
      let cx = x;
      let cy = y;
      let ca = a;
      const steps = Math.floor(len / 22);
      for (let s = 0; s < steps; s++) {
        ca += (rng() - 0.5) * 0.9;
        cx += Math.cos(ca) * 22;
        cy += Math.sin(ca) * 22;
        dctx.lineTo(cx, cy);
        if (depth > 0 && rng() < 0.16) crack(cx, cy, ca + (rng() < 0.5 ? -1 : 1) * (0.6 + rng() * 0.5), len * 0.45, w * 0.6, depth - 1);
      }
      dctx.stroke();
    };
    for (let i = 0; i < 14; i++) {
      const p = inDisc();
      crack(p.x, p.y, rng() * TAU, 140 + rng() * 220, 2.5 + rng() * 2.5, 2);
    }
    const decalTex = new THREE.CanvasTexture(dc);
    decalTex.colorSpace = THREE.SRGBColorSpace;
    decalTex.anisotropy = maxAniso;
    this.texs.push(decalTex);
    const decal = new THREE.Mesh(
      this.tGeo(new THREE.CircleGeometry(21, 48)),
      this.tMat(
        new THREE.MeshBasicMaterial({
          map: decalTex,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        })
      )
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(0, 0.022, CZ);
    this.root.add(decal);

    // ---------- Rising embers ----------
    const emberCount = isSoftwareGl ? 120 : 260;
    const ePos = new Float32Array(emberCount * 3);
    this.emberSpeed = new Float32Array(emberCount);
    this.emberSeed = new Float32Array(emberCount);
    for (let i = 0; i < emberCount; i++) {
      const a = rng() * TAU;
      const r = Math.sqrt(rng()) * 26;
      ePos[i * 3] = Math.cos(a) * r;
      ePos[i * 3 + 1] = rng() * 14;
      ePos[i * 3 + 2] = CZ + Math.sin(a) * r;
      this.emberSpeed[i] = 0.6 + rng() * 1.8;
      this.emberSeed[i] = rng() * TAU;
    }
    const eGeo = this.tGeo(new THREE.BufferGeometry());
    eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    const eMat = this.tMat(
      new THREE.PointsMaterial({
        color: 0xffa040,
        size: 0.17,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.emberPoints = new THREE.Points(eGeo, eMat);
    this.emberPoints.frustumCulled = false;
    this.root.add(this.emberPoints);
  }

  private tGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geos.push(g);
    return g;
  }
  private tMat<T extends THREE.Material>(m: T): T {
    this.mats.push(m);
    return m;
  }

  private createArenaFloorTex(aniso: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#1d1719';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3200; i++) {
      const v = 20 + (i % 18);
      ctx.fillStyle = `rgba(${v + 6},${v},${v + 2},0.45)`;
      ctx.fillRect((i * 73) % 512, (i * 139) % 512, 3, 3);
    }
    ctx.strokeStyle = '#0e0a0c';
    ctx.lineWidth = 5;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(153, 27, 27, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 256, 180, 0, Math.PI * 2);
    ctx.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(8, 8);
    t.anisotropy = aniso;
    this.texs.push(t);
    return t;
  }

  public setElevatorGateOpen(p: number): void {
    const u = Math.max(0, Math.min(1, p));
    this.elevatorGateLeft.position.x = -1.4 - u * 2.5;
    this.elevatorGateRight.position.x = 1.4 + u * 2.5;
  }

  public setExitGateState(state: {
    lockRetract: number;
    openProgress: number;
    dustProgress?: number;
  }): void {
    const lockU = Math.max(0, Math.min(1, state.lockRetract));
    const openU = Math.max(0, Math.min(1, state.openProgress));
    this.exitDustProgress = Math.max(0, Math.min(1, state.dustProgress ?? (openU > 0 && openU < 0.99 ? 0.7 : 0)));

    // Retract locking bars completely into stone pillars & hide before gate wings swing open
    this.exitLockBarLeft.position.x = -1.7 - lockU * 3.6;
    this.exitLockBarRight.position.x = 1.7 + lockU * 3.6;
    this.exitLockBarLeft.visible = openU <= 0.02 && lockU < 0.98;
    this.exitLockBarRight.visible = openU <= 0.02 && lockU < 0.98;

    this.exitLockCoreMat.color.setHex(lockU >= 0.85 ? 0x22c55e : 0xdc2626);
    this.exitLockCoreMat.emissive.setHex(lockU >= 0.85 ? 0x22c55e : 0xdc2626);
    this.exitLockCore.position.y = 3.25 + lockU * 0.45;
    this.exitLockCore.visible = openU <= 0.02;

    // Retract tension chains vertically toward side pillars (never poking horizontally across doorway) & hide on open
    this.exitChainLeft.position.y = 4.4 - lockU * 1.6;
    this.exitChainLeft.position.x = -2.3 - lockU * 2.5;
    this.exitChainLeft.rotation.z = -0.82 * (1 - lockU * 0.85);
    this.exitChainLeft.visible = openU <= 0.02 && lockU < 0.98;

    this.exitChainRight.position.y = 4.4 - lockU * 1.6;
    this.exitChainRight.position.x = 2.3 + lockU * 2.5;
    this.exitChainRight.rotation.z = 0.82 * (1 - lockU * 0.85);
    this.exitChainRight.visible = openU <= 0.02 && lockU < 0.98;

    // Double hinged doors swing outward toward the plaza (zero collision with pillars or bars)
    const ang = openU * 1.42;
    this.exitGateLeft.rotation.y = ang;
    this.exitGateRight.rotation.y = -ang;
    this.exitLight.intensity = openU * 44;
    // Fade flat dawn mist plane out smoothly once the full 3D exterior plaza fades into view
    (this.exitDawnBackdrop.material as THREE.MeshBasicMaterial).opacity =
      openU * 0.72 * Math.max(0, 1 - this.outroDawnFactor * 1.4);
    this.exitDawnTrees.visible = openU > 0.05 && this.outroDawnFactor < 0.25;
    this.exteriorGroup.visible = openU > 0.05 || this.outroDawnFactor > 0.01;
    this.exitDustMat.opacity = this.exitDustProgress * 0.65;
  }

  public setExitGateOpen(p: number): void {
    const u = Math.max(0, Math.min(1, p));
    this.setExitGateState({
      lockRetract: u > 0 ? 1 : 0,
      openProgress: u,
      dustProgress: u > 0 && u < 0.99 ? 0.65 : 0,
    });
  }

  public setOutroDawnAtmosphere(t01: number): void {
    const u = Math.max(0, Math.min(1, t01));
    this.outroDawnFactor = u;
    this.exteriorGroup.visible = u > 0.01 || this.exteriorGroup.visible;
    this.outroHemiLight.intensity = u * 1.65;
    this.outroSunLight.intensity = u * 2.15;
    (this.exitDawnBackdrop.material as THREE.MeshBasicMaterial).opacity *= Math.max(0, 1 - u * 1.4);
    if (u > 0.25) {
      this.exitDawnTrees.visible = false;
    }
  }

  public setDestabilized(active: boolean): void {
    this.destabilizeActive = active;
  }

  public setCrowdState(
    state: CrowdBehaviorState,
    collapseProgress?: number,
    showcaseExcitement?: number
  ): void {
    this.crowdManager.setState(state, collapseProgress);
    if (showcaseExcitement !== undefined) {
      this.crowdManager.setShowcaseExcitement(showcaseExcitement);
    }
  }

  public setAtmospherePhase(phase: 1 | 2): void {
    if (phase === 1) {
      this.hemiLight.color.setHex(0x662c35);
      this.hemiLight.intensity = 0.62;
      this.spotLight.color.setHex(0xff4d4d);
      this.spotLight.intensity = 26;
      this.torchOuterMat.color.setHex(0xff5a10);
    } else {
      this.hemiLight.color.setHex(0x991b1b);
      this.hemiLight.intensity = 0.78;
      this.spotLight.color.setHex(0xff2a2a);
      this.spotLight.intensity = 34;
      // Phase 2: flames turn blood-red and angrier
      this.torchOuterMat.color.setHex(0xff2a10);
    }
  }

  public update(dtSec: number, elapsedSec: number): void {
    this.crowdManager.update(dtSec, elapsedSec);
    if (this.exteriorGroup.visible) {
      this.binusScene.update(elapsedSec);
    }

    if (this.exitDustProgress > 0.02) {
      const posAttr = this.exitDustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - dtSec * 1.9;
        if (y < 0.2) y = this.exitDustBaseY[i];
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }

    if (this.destabilizeActive) {
      this.destabilizeProgress = Math.min(1, this.destabilizeProgress + dtSec * 0.35);
      for (let i = 0; i < this.outerPillars.length; i++) {
        const p = this.outerPillars[i];
        const tremor = Math.sin(elapsedSec * 14 + i * 1.7) * 0.025;
        // Tilt pillars slightly OUTWARD away from arena floor so combat space stays clean
        p.group.rotation.z = Math.cos(p.baseAngle) * -0.14 * this.destabilizeProgress + tremor;
        p.group.rotation.x = Math.sin(p.baseAngle) * 0.14 * this.destabilizeProgress;
      }
    } else {
      this.destabilizeProgress = 0;
      for (const p of this.outerPillars) {
        p.group.rotation.set(0, 0, 0);
      }
    }

    for (let i = 0; i < this.fireLights.length; i++) {
      const fl = this.fireLights[i];
      const flicker = 0.72 + 0.28 * Math.sin(elapsedSec * (9 + i * 2.1));
      fl.intensity = (this.destabilizeActive ? 26 : 17) * flicker;
    }

    this.updateChaosDecor(dtSec, elapsedSec);
  }

  private updateChaosDecor(dtSec: number, elapsedSec: number): void {
    const chaos = this.destabilizeActive ? 1 : 0;

    for (const t of this.torchFlames) {
      const f =
        0.82 +
        0.2 * Math.sin(elapsedSec * (9 + t.phase) + t.phase * 5) +
        0.1 * Math.sin(elapsedSec * 23 + t.phase * 11);
      const sy = f * (1 + chaos * 0.45) * t.base;
      const sxz = (1.05 - (f - 0.82) * 0.5) * t.base;
      t.outer.scale.set(sxz, sy, sxz);
      t.core.scale.set(sxz * 0.9, sy * 0.92, sxz * 0.9);
      t.outer.rotation.z = Math.sin(elapsedSec * 5 + t.phase) * 0.08;
      t.core.rotation.z = Math.sin(elapsedSec * 6.5 + t.phase) * 0.06;
    }

    for (const tl of this.torchLights) {
      const n =
        0.7 +
        0.3 * Math.sin(elapsedSec * (10 + tl.phase) + tl.phase * 4) +
        0.1 * Math.sin(elapsedSec * 31 + tl.phase);
      tl.light.intensity = tl.base * n * (1 + chaos * 0.4);
    }

    this.glowMat.opacity = 0.42 + 0.1 * Math.sin(elapsedSec * 7.3) + chaos * 0.12;
    this.ringMat.emissiveIntensity = 1.1 + 0.45 * (0.5 + 0.5 * Math.sin(elapsedSec * 3.2)) + chaos * 0.5;

    const sway = 1 + chaos * 1.2;
    for (const b of this.banners) {
      b.mesh.rotation.z = Math.sin(elapsedSec * 0.9 + b.phase) * 0.05 * sway;
      b.mesh.rotation.x = Math.sin(elapsedSec * 0.6 + b.phase * 1.7) * 0.03 * sway;
    }
    for (const c of this.cages) {
      c.group.rotation.z = Math.sin(elapsedSec * 0.8 + c.phase) * 0.1 * sway;
      c.group.rotation.x = Math.cos(elapsedSec * 0.65 + c.phase) * 0.06 * sway;
    }

    const attr = this.emberPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const rise = 1 + chaos * 0.9;
    for (let i = 0; i < this.emberSpeed.length; i++) {
      let y = arr[i * 3 + 1] + this.emberSpeed[i] * rise * dtSec;
      if (y > 14) y = 0.3;
      arr[i * 3 + 1] = y;
      arr[i * 3] += Math.sin(elapsedSec * 0.8 + this.emberSeed[i]) * 0.35 * dtSec;
      arr[i * 3 + 2] += Math.cos(elapsedSec * 0.7 + this.emberSeed[i]) * 0.3 * dtSec;
    }
    attr.needsUpdate = true;
  }

  public dispose(): void {
    this.crowdManager.dispose();
    this.binusScene.dispose();
    for (const im of this.instanced) im.dispose();
    this.instanced.length = 0;
    this.torchFlames.length = 0;
    this.torchLights.length = 0;
    this.banners.length = 0;
    this.cages.length = 0;
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
    for (const t of this.texs) t.dispose();
    this.geos.length = 0;
    this.mats.length = 0;
    this.texs.length = 0;
  }
}
