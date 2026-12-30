import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  createKitchenMaterials,
  type TrackDisposable,
} from './kitchenDioramaMaterials'

export interface KitchenDioramaHandles {
  diorama: THREE.Group
  potLid: THREE.Mesh
  lidKnob: THREE.Mesh
  puffs: THREE.Mesh[]
}

export function buildKitchenDiorama(
  track: TrackDisposable,
): KitchenDioramaHandles {
  const m = createKitchenMaterials(track)
  const diorama = new THREE.Group()

  const addBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    pos: [number, number, number],
    radius = 0.045,
    parent: THREE.Object3D = diorama,
  ) => {
    const geo = track(new RoundedBoxGeometry(w, h, d, 3, radius))
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(...pos)
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  // 1. Isometric Cutaway Slate Platform + Checkered Alabaster Kitchen Floor
  addBox(3.86, 0.26, 3.86, m.slateBaseMat, [0, -0.13, 0], 0.14)
  addBox(3.52, 0.09, 3.52, m.floorMat, [0, 0.045, 0], 0.08)

  // 2. Cutaway Kitchen Walls with Subway-Tile Backsplash
  addBox(3.36, 1.82, 0.16, m.wallTileMat, [0, 0.96, -1.6], 0.05)
  addBox(0.16, 1.82, 3.36, m.wallCreamMat, [-1.6, 0.96, 0], 0.05)

  // Top crown molding trim on walls
  addBox(3.4, 0.07, 0.2, m.slateBaseMat, [0, 1.88, -1.6], 0.025)
  addBox(0.2, 0.07, 3.4, m.slateBaseMat, [-1.6, 1.88, 0], 0.025)

  // 3. Back Kitchen Run: Cabinets + Built-in Oven + Stove + Stainless Sink
  addBox(3.04, 0.72, 0.78, m.cabinetMat, [-0.04, 0.44, -1.1], 0.05)
  addBox(3.1, 0.08, 0.84, m.oakMat, [-0.04, 0.82, -1.1], 0.03)

  // Built-in Oven under Stove (Left-Center of Back Counter)
  addBox(0.84, 0.6, 0.06, m.darkMetalMat, [-0.62, 0.43, -0.7], 0.03)
  addBox(0.64, 0.34, 0.04, m.ovenGlowMat, [-0.62, 0.38, -0.68], 0.02)
  addBox(0.56, 0.035, 0.05, m.steelMat, [-0.62, 0.62, -0.66], 0.015)
  for (let k = 0; k < 3; k++) {
    const knobGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 14))
    const knob = new THREE.Mesh(knobGeo, m.brassMat)
    knob.rotation.x = Math.PI / 2
    knob.position.set(-0.82 + k * 0.2, 0.7, -0.67)
    diorama.add(knob)
  }

  // Cabinet Doors & Brass Handles (Right side of back counter)
  addBox(0.54, 0.54, 0.04, m.cabinetDoorMat, [0.24, 0.43, -0.7], 0.025)
  addBox(0.54, 0.54, 0.04, m.cabinetDoorMat, [0.84, 0.43, -0.7], 0.025)
  addBox(0.03, 0.16, 0.04, m.brassMat, [0.42, 0.48, -0.67], 0.01)
  addBox(0.03, 0.16, 0.04, m.brassMat, [0.66, 0.48, -0.67], 0.01)

  // 2-Burner Induction Cooktop + Enamel Pot + Skillet
  addBox(0.92, 0.04, 0.58, m.darkMetalMat, [-0.62, 0.87, -1.1], 0.02)

  const potGeo = track(new THREE.CylinderGeometry(0.22, 0.2, 0.22, 24))
  const potMesh = new THREE.Mesh(potGeo, m.potBlueMat)
  potMesh.position.set(-0.8, 0.99, -1.12)
  potMesh.castShadow = true
  diorama.add(potMesh)

  const lidGeo = track(new THREE.CylinderGeometry(0.23, 0.23, 0.045, 24))
  const potLid = new THREE.Mesh(lidGeo, m.wallCreamMat)
  potLid.position.set(-0.8, 1.12, -1.12)
  potLid.castShadow = true
  diorama.add(potLid)

  const lidKnobGeo = track(new THREE.SphereGeometry(0.045, 14, 14))
  const lidKnob = new THREE.Mesh(lidKnobGeo, m.brassMat)
  lidKnob.position.set(-0.8, 1.16, -1.12)
  diorama.add(lidKnob)

  // Companion Clay Pan on Second Burner
  const panGeo = track(new THREE.CylinderGeometry(0.18, 0.15, 0.07, 22))
  const panMesh = new THREE.Mesh(panGeo, m.terracottaMat)
  panMesh.position.set(-0.36, 0.92, -1.04)
  panMesh.castShadow = true
  diorama.add(panMesh)
  addBox(0.26, 0.035, 0.045, m.darkMetalMat, [-0.12, 0.94, -1.04], 0.015)

  // Rising Matte-Clay Steam Puffs
  const puffGeo = track(new THREE.SphereGeometry(0.075, 14, 14))
  const puffs: THREE.Mesh[] = []
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(puffGeo, m.steamMat)
    p.position.set(-0.8, 1.24 + i * 0.16, -1.12)
    p.userData.phase = i / 4
    diorama.add(p)
    puffs.push(p)
  }

  // Stainless Range Hood with Chimney Flue
  addBox(0.92, 0.14, 0.56, m.steelMat, [-0.62, 1.54, -1.2], 0.04)
  addBox(0.36, 0.34, 0.28, m.steelMat, [-0.62, 1.74, -1.34], 0.03)

  // Stainless Kitchen Sink & Curved Gooseneck Faucet (Right of Back Counter)
  addBox(0.66, 0.05, 0.5, m.steelMat, [0.72, 0.86, -1.08], 0.02)
  addBox(0.56, 0.04, 0.4, m.slateBaseMat, [0.72, 0.875, -1.08], 0.015)
  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.72, 0.88, -1.36),
    new THREE.Vector3(0.72, 1.2, -1.36),
    new THREE.Vector3(0.72, 1.24, -1.2),
    new THREE.Vector3(0.72, 1.12, -1.14),
  ])
  const faucetGeo = track(
    new THREE.TubeGeometry(faucetCurve, 18, 0.024, 10, false),
  )
  const faucet = new THREE.Mesh(faucetGeo, m.steelMat)
  faucet.castShadow = true
  diorama.add(faucet)

  // Wooden Upper Wall Shelf with Ceramic Plates & Spice Jars
  addBox(1.18, 0.065, 0.26, m.oakMat, [0.68, 1.44, -1.38], 0.02)
  const plateGeo = track(new THREE.CylinderGeometry(0.13, 0.11, 0.03, 20))
  for (let s = 0; s < 3; s++) {
    const plate = new THREE.Mesh(plateGeo, m.wallCreamMat)
    plate.position.set(0.34, 1.49 + s * 0.035, -1.36)
    plate.castShadow = true
    diorama.add(plate)
  }
  const jarGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 16))
  const jarMats = [m.potBlueMat, m.terracottaMat, m.herbGreenMat]
  jarMats.forEach((mat, i) => {
    const jar = new THREE.Mesh(jarGeo, mat)
    jar.position.set(0.72 + i * 0.18, 1.54, -1.36)
    jar.castShadow = true
    diorama.add(jar)
  })

  // 4. Left Prep Counter: Wooden Cutting Board + Stacked Catering PO Boxes
  addBox(0.74, 0.72, 1.92, m.cabinetMat, [-1.14, 0.44, 0.26], 0.05)
  addBox(0.8, 0.08, 1.98, m.oakMat, [-1.14, 0.82, 0.26], 0.03)
  addBox(0.04, 0.54, 0.56, m.cabinetDoorMat, [-0.75, 0.43, -0.2], 0.02)
  addBox(0.04, 0.54, 0.56, m.cabinetDoorMat, [-0.75, 0.43, 0.48], 0.02)

  // Wooden Cutting Board + Miniature Veggies/Ingredients
  addBox(0.42, 0.035, 0.54, m.cuttingBoardMat, [-1.1, 0.88, -0.34], 0.02)
  const sliceGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 14))
  const slice1 = new THREE.Mesh(sliceGeo, m.terracottaMat)
  slice1.position.set(-1.14, 0.91, -0.4)
  const slice2 = new THREE.Mesh(sliceGeo, m.herbGreenMat)
  slice2.position.set(-1.04, 0.91, -0.26)
  diorama.add(slice1, slice2)

  // Stacked Kraft Catering PO Meal Boxes (with Trust Blue Seal Bands)
  const boxStacks: Array<[number, number, number]> = [
    [-1.14, 0.93, 0.24],
    [-1.14, 1.07, 0.24],
    [-1.14, 1.21, 0.24],
    [-1.14, 0.93, 0.72],
    [-1.14, 1.07, 0.72],
  ]
  boxStacks.forEach(([bx, by, bz]) => {
    addBox(0.36, 0.12, 0.3, m.kraftMat, [bx, by, bz], 0.03)
    addBox(0.375, 0.03, 0.12, m.potBlueMat, [bx, by + 0.062, bz], 0.015)
  })

  // Miniature Round Wall Clock on Left Wall
  const clockGeo = track(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 24))
  const wallClock = new THREE.Mesh(clockGeo, m.wallCreamMat)
  wallClock.rotation.z = Math.PI / 2
  wallClock.position.set(-1.5, 1.46, 0.28)
  wallClock.castShadow = true
  diorama.add(wallClock)
  const clockRimGeo = track(new THREE.TorusGeometry(0.18, 0.02, 12, 28))
  const clockRim = new THREE.Mesh(clockRimGeo, m.slateBaseMat)
  clockRim.rotation.y = Math.PI / 2
  clockRim.position.set(-1.48, 1.46, 0.28)
  diorama.add(clockRim)

  // 5. Center Kitchen Island: Serving Counter + POS Tablet + Ready Meal Boxes
  addBox(1.32, 0.68, 0.92, m.wallCreamMat, [0.36, 0.42, 0.44], 0.06)
  addBox(1.4, 0.08, 1.0, m.oakMat, [0.36, 0.79, 0.44], 0.03)

  // Sleek POS Order Tablet on Island
  addBox(0.34, 0.24, 0.05, m.darkMetalMat, [0.74, 0.96, 0.26], 0.02)
  addBox(0.28, 0.18, 0.02, m.potBlueMat, [0.74, 0.96, 0.285], 0.01)
  addBox(0.18, 0.04, 0.2, m.darkMetalMat, [0.74, 0.84, 0.3], 0.015)

  // Ready Meal Boxes + Ceramic Bowl on Island
  addBox(0.4, 0.13, 0.34, m.kraftMat, [0.06, 0.9, 0.48], 0.03)
  addBox(0.415, 0.03, 0.13, m.potBlueMat, [0.06, 0.97, 0.48], 0.015)
  const bowlGeo = track(new THREE.CylinderGeometry(0.15, 0.09, 0.12, 20))
  const bowl = new THREE.Mesh(bowlGeo, m.wallCreamMat)
  bowl.position.set(0.42, 0.89, 0.66)
  bowl.castShadow = true
  diorama.add(bowl)

  // 6. Potted Herb Plant in Front-Right Corner
  const planterGeo = track(new THREE.CylinderGeometry(0.17, 0.13, 0.26, 18))
  const planter = new THREE.Mesh(planterGeo, m.terracottaMat)
  planter.position.set(1.36, 0.22, 1.24)
  planter.castShadow = true
  diorama.add(planter)

  const trunkGeo = track(new THREE.CylinderGeometry(0.03, 0.04, 0.24, 12))
  const trunk = new THREE.Mesh(trunkGeo, m.stemMat)
  trunk.position.set(1.36, 0.42, 1.24)
  diorama.add(trunk)

  const leaf1Geo = track(new THREE.SphereGeometry(0.22, 18, 16))
  const leaf1 = new THREE.Mesh(leaf1Geo, m.herbGreenMat)
  leaf1.position.set(1.36, 0.62, 1.24)
  leaf1.castShadow = true
  diorama.add(leaf1)

  const leaf2Geo = track(new THREE.SphereGeometry(0.15, 16, 14))
  const leaf2 = new THREE.Mesh(leaf2Geo, m.herbGreenMat)
  leaf2.position.set(1.48, 0.52, 1.12)
  leaf2.castShadow = true
  diorama.add(leaf2)

  return { diorama, potLid, lidKnob, puffs }
}
