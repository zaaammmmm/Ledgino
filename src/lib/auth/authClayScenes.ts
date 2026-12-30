import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  addBoxStack,
  addPlinth,
  createOwnerConsoleTexture,
  createReceiptPaperTexture,
  drawMutationScreen,
  type AuthVisualMode,
  type ClayMatFn,
  type ClaySceneRefs,
  type TrackFn,
} from './clayTextures'
import { buildSlide1MutationScene, buildSlide2HoldScene } from './claySlideScenes'

export type { AuthVisualMode, ClaySceneRefs }

function buildSlide3OwnerScene(
  track: TrackFn,
  clayMat: ClayMatFn,
  consoleTex: THREE.CanvasTexture,
) {
  const s3 = new THREE.Group()
  addPlinth(s3, track, clayMat, '#eef7f1', '#dfece5', 'rgba(22,101,52,0.08)', 0xcfe2d7, 0x166534)

  const owner = new THREE.Group()
  owner.position.set(-0.1, 0, -0.56)

  const baseApron = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.68, 0.72, 0.44, 4, 0.14)),
    clayMat(0x1e293b, 0.85),
  )
  baseApron.position.y = 0.36
  baseApron.castShadow = true
  owner.add(baseApron)

  const torso = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.76, 0.64, 0.46, 5, 0.18)),
    clayMat(0x334155, 0.84),
  )
  torso.position.y = 0.94
  torso.castShadow = true
  owner.add(torso)

  const apronBib = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.46, 0.56, 0.1, 3, 0.04)),
    clayMat(0x0f172a, 0.82),
  )
  apronBib.position.set(0, 0.92, 0.22)
  owner.add(apronBib)

  const ownerHead = new THREE.Group()
  ownerHead.position.set(0, 1.54, 0.02)
  const head = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.32, 24, 24)),
    clayMat(0xecc29d, 0.78),
  )
  head.castShadow = true
  ownerHead.add(head)

  const hairCap = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.335, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    clayMat(0x1e293b, 0.88),
  )
  hairCap.position.set(0, 0.04, -0.03)
  hairCap.rotation.x = -0.25
  ownerHead.add(hairCap)

  const hairBun = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.14, 16, 16)),
    clayMat(0x1e293b, 0.88),
  )
  hairBun.position.set(0, 0.08, -0.32)
  ownerHead.add(hairBun)

  const eyeMat = clayMat(0x0f172a, 0.35)
  const eyeL = new THREE.Mesh(track(new THREE.SphereGeometry(0.03, 10, 10)), eyeMat)
  eyeL.position.set(-0.1, -0.02, 0.295)
  const eyeR = eyeL.clone()
  eyeR.position.x = 0.1
  ownerHead.add(eyeL, eyeR)
  owner.add(ownerHead)

  const ownerArm = new THREE.Group()
  ownerArm.position.set(0.42, 1.04, 0.14)
  const armMesh = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.18, 0.46, 0.18, 4, 0.08)),
    clayMat(0x334155, 0.84),
  )
  armMesh.position.set(0.02, -0.14, 0.18)
  armMesh.rotation.x = -0.92
  armMesh.castShadow = true
  ownerArm.add(armMesh)
  const handMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.09, 14, 14)),
    clayMat(0xecc29d, 0.78),
  )
  handMesh.position.set(0.02, -0.25, 0.38)
  ownerArm.add(handMesh)
  owner.add(ownerArm)
  s3.add(owner)

  const desk3 = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.2, 0.44, 1.18, 4, 0.08)),
    clayMat(0xf8fafc, 0.86),
  )
  desk3.position.set(0, 0.22, 0.48)
  desk3.castShadow = true
  desk3.receiveShadow = true
  s3.add(desk3)

  const desk3Top = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.32, 0.12, 1.28, 4, 0.05)),
    clayMat(0xdeb992, 0.78),
  )
  desk3Top.position.set(0, 0.48, 0.48)
  desk3Top.castShadow = true
  desk3Top.receiveShadow = true
  s3.add(desk3Top)

  const consoleBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.14, 0.74, 0.1, 4, 0.04)),
    clayMat(0x0f172a, 0.5, 0.12),
  )
  consoleBody.position.set(-0.68, 0.85, 0.26)
  consoleBody.rotation.x = -0.22
  consoleBody.castShadow = true
  s3.add(consoleBody)

  const consoleScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.02, 0.62)),
    track(new THREE.MeshBasicMaterial({ map: consoleTex })),
  )
  consoleScreen.position.set(-0.68, 0.85, 0.312)
  consoleScreen.rotation.x = -0.22
  s3.add(consoleScreen)

  const approveBtn = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.42, 0.15, 0.36, 4, 0.06)),
    clayMat(0x16a34a, 0.58),
  )
  approveBtn.position.set(0.34, 0.61, 0.42)
  approveBtn.castShadow = true
  s3.add(approveBtn)

  const holdBtn = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.34, 0.13, 0.32, 4, 0.05)),
    clayMat(0xd97706, 0.62),
  )
  holdBtn.position.set(0.8, 0.6, 0.46)
  holdBtn.castShadow = true
  s3.add(holdBtn)

  const mug = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.12, 0.105, 0.24, 18)),
    clayMat(0xfff7ed, 0.74),
  )
  mug.position.set(1.22, 0.66, 0.64)
  mug.castShadow = true
  s3.add(mug)

  const coffee = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 16)),
    clayMat(0x78350f, 0.45),
  )
  coffee.position.set(1.22, 0.775, 0.64)
  s3.add(coffee)

  addBoxStack(s3, track, clayMat, 1.06, 0.0, -0.56, [
    { body: 0x0369a1, lid: 0xe0f2fe, rot: 0.08 },
    { body: 0x166534, lid: 0xdcfce7, rot: -0.04 },
    { body: 0x15803d, lid: 0xf0fdf4, rot: 0.05 },
  ])

  return { group: s3, ownerHead, ownerArm, approveBtn }
}

export function buildAuthClayScenes(
  track: TrackFn,
  mode: AuthVisualMode,
  initialSlide: number,
): ClaySceneRefs {
  const clayMat: ClayMatFn = (hex, roughness = 0.84, metalness = 0.04) =>
    track(new THREE.MeshStandardMaterial({ color: hex, roughness, metalness }))

  const phoneCanvas = document.createElement('canvas')
  phoneCanvas.width = 256
  phoneCanvas.height = 340
  drawMutationScreen(phoneCanvas, mode, initialSlide)
  const phoneTexture = track(new THREE.CanvasTexture(phoneCanvas))
  phoneTexture.colorSpace = THREE.SRGBColorSpace

  const receiptOkTex = track(createReceiptPaperTexture(false))
  const receiptAlertTex = track(createReceiptPaperTexture(true))
  const consoleTex = track(createOwnerConsoleTexture())

  const s1 = buildSlide1MutationScene(track, clayMat, receiptOkTex, phoneTexture)
  const s2 = buildSlide2HoldScene(track, clayMat, receiptAlertTex)
  const s3 = buildSlide3OwnerScene(track, clayMat, consoleTex)

  s2.group.visible = false
  s3.group.visible = false

  return {
    groups: [s1.group, s2.group, s3.group],
    receiptPaper: s1.receiptPaper,
    matchPulseOrb: s1.matchPulseOrb,
    alertCard: s2.alertCard,
    lockShackle: s2.lockShackle,
    ownerHead: s3.ownerHead,
    ownerArm: s3.ownerArm,
    approveBtn: s3.approveBtn,
    phoneCanvas,
    phoneTexture,
    updateMode: (nextMode, slide) => {
      drawMutationScreen(phoneCanvas, nextMode, slide)
      phoneTexture.needsUpdate = true
    },
  }
}
