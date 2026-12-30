import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { addBoxStack, addPlinth, type ClayMatFn, type TrackFn } from './clayTextures'

export function buildSlide1MutationScene(
  track: TrackFn,
  clayMat: ClayMatFn,
  receiptOkTex: THREE.CanvasTexture,
  phoneTexture: THREE.CanvasTexture,
) {
  const s1 = new THREE.Group()
  addPlinth(s1, track, clayMat, '#f2f8fd', '#e2eef8', 'rgba(3,105,161,0.08)', 0xd4e4f2, 0x0369a1)

  const desk1Base = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.2, 0.42, 1.85, 4, 0.08)),
    clayMat(0xf8fafc, 0.86),
  )
  desk1Base.position.set(0, 0.21, -0.04)
  desk1Base.castShadow = true
  desk1Base.receiveShadow = true
  s1.add(desk1Base)

  const desk1Top = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.32, 0.12, 1.96, 4, 0.05)),
    clayMat(0xdeb992, 0.8),
  )
  desk1Top.position.set(0, 0.46, -0.04)
  desk1Top.castShadow = true
  desk1Top.receiveShadow = true
  s1.add(desk1Top)

  const printer1 = new THREE.Group()
  printer1.position.set(-1.16, 0.52, 0.02)
  const pBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.76, 0.44, 0.72, 4, 0.09)),
    clayMat(0x1e293b, 0.65, 0.08),
  )
  pBody.position.y = 0.22
  pBody.castShadow = true
  printer1.add(pBody)
  const pLed = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.038, 14, 14)),
    clayMat(0x38bdf8, 0.28),
  )
  pLed.position.set(0.24, 0.3, 0.36)
  printer1.add(pLed)
  const receiptPaper = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.46, 0.58, 0.03, 2, 0.01)),
    track(new THREE.MeshStandardMaterial({ map: receiptOkTex, roughness: 0.9 })),
  )
  receiptPaper.position.set(0, 0.72, -0.04)
  receiptPaper.rotation.x = -0.16
  receiptPaper.castShadow = true
  printer1.add(receiptPaper)
  s1.add(printer1)

  const bridge = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.46, 0.05, 0.14, 3, 0.02)),
    clayMat(0xbae6fd, 0.55),
  )
  bridge.position.set(-0.53, 0.545, 0.05)
  s1.add(bridge)

  const matchPulseOrb = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.062, 18, 18)),
    clayMat(0x0284c7, 0.25),
  )
  matchPulseOrb.position.set(-0.53, 0.65, 0.05)
  matchPulseOrb.castShadow = true
  s1.add(matchPulseOrb)

  const phone1 = new THREE.Group()
  phone1.position.set(0.14, 0.52, 0.08)
  const standBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.74, 0.08, 0.56, 3, 0.03)),
    clayMat(0xcbd5e1, 0.72),
  )
  standBase.position.y = 0.04
  standBase.castShadow = true
  phone1.add(standBase)
  const chassis = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.84, 1.12, 0.09, 4, 0.05)),
    clayMat(0x0f172a, 0.48, 0.12),
  )
  chassis.position.set(0, 0.64, 0.02)
  chassis.rotation.x = -0.3
  chassis.castShadow = true
  phone1.add(chassis)
  const screen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.74, 1.0)),
    track(new THREE.MeshBasicMaterial({ map: phoneTexture })),
  )
  screen.position.set(0, 0.64, 0.068)
  screen.rotation.x = -0.3
  phone1.add(screen)
  s1.add(phone1)

  addBoxStack(s1, track, clayMat, 1.14, 0.52, -0.02, [
    { body: 0x0369a1, lid: 0xe0f2fe, rot: 0.05 },
    { body: 0x166534, lid: 0xdcfce7, rot: -0.06 },
  ])

  return { group: s1, receiptPaper, matchPulseOrb }
}

export function buildSlide2HoldScene(
  track: TrackFn,
  clayMat: ClayMatFn,
  receiptAlertTex: THREE.CanvasTexture,
) {
  const s2 = new THREE.Group()
  addPlinth(s2, track, clayMat, '#faf5ec', '#efe6d6', 'rgba(180,83,9,0.08)', 0xe6dac6, 0xd97706)

  const holdTray = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.18, 0.14, 1.38, 4, 0.05)),
    clayMat(0xfee2e2, 0.85),
  )
  holdTray.position.set(-1.08, 0.07, 0.06)
  holdTray.castShadow = true
  holdTray.receiveShadow = true
  s2.add(holdTray)

  const holdRim = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.06, 0.05, 0.08, 2, 0.02)),
    clayMat(0xdc2626, 0.6),
  )
  holdRim.position.set(-1.08, 0.15, 0.68)
  s2.add(holdRim)

  const alertCard = new THREE.Group()
  alertCard.position.set(-1.08, 0.64, 0.04)
  alertCard.rotation.z = -0.06
  alertCard.rotation.x = -0.18
  const cardBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.76, 0.96, 0.06, 3, 0.03)),
    track(new THREE.MeshStandardMaterial({ map: receiptAlertTex, roughness: 0.88 })),
  )
  cardBody.castShadow = true
  alertCard.add(cardBody)
  const warnCone = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.16, 0.28, 3)),
    clayMat(0xf59e0b, 0.58),
  )
  warnCone.position.set(0.32, 0.44, 0.06)
  warnCone.rotation.y = Math.PI / 6
  warnCone.castShadow = true
  alertCard.add(warnCone)
  s2.add(alertCard)

  const barrierBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.34, 0.72, 2.25, 4, 0.07)),
    clayMat(0x1e293b, 0.72, 0.1),
  )
  barrierBase.position.set(0, 0.36, 0)
  barrierBase.castShadow = true
  barrierBase.receiveShadow = true
  s2.add(barrierBase)

  const barrierCap = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.4, 0.1, 2.32, 3, 0.04)),
    clayMat(0xfbbf24, 0.65),
  )
  barrierCap.position.set(0, 0.74, 0)
  barrierCap.castShadow = true
  s2.add(barrierCap)

  const lockGroup = new THREE.Group()
  lockGroup.position.set(0, 0.88, 0.25)
  const lockBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.54, 0.48, 0.26, 4, 0.06)),
    clayMat(0xb91c1c, 0.62),
  )
  lockBody.position.y = 0.2
  lockBody.castShadow = true
  lockGroup.add(lockBody)
  const keyhole = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16)),
    clayMat(0xffffff, 0.4),
  )
  keyhole.rotation.x = Math.PI / 2
  keyhole.position.set(0, 0.22, 0.13)
  lockGroup.add(keyhole)
  const lockShackle = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.16, 0.045, 12, 24, Math.PI)),
    clayMat(0xe2e8f0, 0.45, 0.25),
  )
  lockShackle.position.set(0, 0.42, 0)
  lockShackle.castShadow = true
  lockGroup.add(lockShackle)
  s2.add(lockGroup)

  const safeTray = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.22, 0.14, 1.48, 4, 0.05)),
    clayMat(0xdcfce7, 0.85),
  )
  safeTray.position.set(1.06, 0.07, -0.02)
  safeTray.castShadow = true
  safeTray.receiveShadow = true
  s2.add(safeTray)

  addBoxStack(s2, track, clayMat, 1.06, 0.14, -0.02, [
    { body: 0x0369a1, lid: 0xe0f2fe, rot: 0.03 },
    { body: 0x15803d, lid: 0xf0fdf4, rot: -0.05 },
    { body: 0x166534, lid: 0xdcfce7, rot: 0.04 },
  ])

  return { group: s2, alertCard, lockShackle }
}
