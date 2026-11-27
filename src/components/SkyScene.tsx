import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { PRAYERS } from '../lib/prayers'
import { prefersReducedMotion } from '../lib/env'
import type { Theme } from '../hooks/useTheme'

interface Props {
  theme: Theme
  /** Which of today's five prayers are done: each one lights an orb in orbit. */
  done: boolean[]
  /** Increment to play a celebration burst. */
  celebrate: number
}

/* ---------- procedural textures (no image downloads) ---------- */

function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.22, 'rgba(255,255,255,0.55)')
  grad.addColorStop(0.55, 'rgba(255,255,255,0.14)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function moonTexture() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#ece5d3'
  g.fillRect(0, 0, c.width, c.height)
  const blot = (x: number, y: number, r: number, color: string, alpha: number) => {
    const grad = g.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, color)
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    g.globalAlpha = alpha
    g.fillStyle = grad
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  // Maria (large dark plains)
  for (let i = 0; i < 14; i++) blot(Math.random() * 1024, 120 + Math.random() * 280, 60 + Math.random() * 120, '#a59c88', 0.5)
  // Craters
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * 1024
    const y = Math.random() * 512
    const r = 2 + Math.pow(Math.random(), 3) * 26
    blot(x, y, r, '#8f8775', 0.55)
    blot(x - r * 0.25, y - r * 0.25, r * 0.6, '#fbf7ec', 0.35)
  }
  g.globalAlpha = 1
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function sunTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(110, 104, 8, 128, 128, 124)
  grad.addColorStop(0, '#fff8de')
  grad.addColorStop(0.45, '#ffd36b')
  grad.addColorStop(0.9, '#ffad3b')
  grad.addColorStop(0.97, 'rgba(255,160,60,0.6)')
  grad.addColorStop(1, 'rgba(255,160,60,0)')
  g.fillStyle = grad
  g.beginPath()
  g.arc(128, 128, 128, 0, Math.PI * 2)
  g.fill()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/* ---------- shaders ---------- */

const STAR_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uDrift;
  varying float vTwinkle;
  void main() {
    vec3 p = position;
    // Optional upward drift (used for the daytime "light motes").
    p.y = mod(p.y + uTime * uDrift * (0.4 + aSeed) + 30.0, 60.0) - 30.0;
    p.x += sin(uTime * 0.2 + aSeed * 40.0) * uDrift * 6.0;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vTwinkle = 0.55 + 0.45 * sin(uTime * (0.7 + aSeed * 1.8) + aSeed * 31.0);
    gl_PointSize = aSize * uPixelRatio * (22.0 / -mv.z);
  }
`

const STAR_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vTwinkle;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = pow(smoothstep(0.5, 0.0, d), 1.7);
    gl_FragColor = vec4(uColor, a * vTwinkle * uOpacity);
  }
`

function makeParticles(count: number, spread: [number, number, number], zOffset: number, sizeMin: number, sizeRange: number) {
  const pos = new Float32Array(count * 3)
  const size = new Float32Array(count)
  const seed = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread[0]
    pos[i * 3 + 1] = (Math.random() - 0.5) * spread[1]
    pos[i * 3 + 2] = -Math.random() * spread[2] + zOffset
    size[i] = sizeMin + Math.pow(Math.random(), 3) * sizeRange
    seed[i] = Math.random()
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
  return geo
}

function particleMaterial(color: string, blending: THREE.Blending, drift: number, pixelRatio: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: 1 },
      uDrift: { value: drift },
    },
    vertexShader: STAR_VERT,
    fragmentShader: STAR_FRAG,
    transparent: true,
    depthWrite: false,
    blending,
  })
}

export default function SkyScene({ theme, done, celebrate }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const live = useRef({ theme, done, boost: 0 })
  const invalidate = useRef<() => void>(() => {})
  const lastCelebrate = useRef(celebrate)

  useEffect(() => {
    live.current.theme = theme
    live.current.done = done
    if (celebrate !== lastCelebrate.current) {
      lastCelebrate.current = celebrate
      live.current.boost = 1
    }
    invalidate.current()
  }, [theme, done, celebrate])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
    } catch {
      return // No WebGL: the CSS sky gradient still looks fine.
    }
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75)
    renderer.setPixelRatio(pixelRatio)
    renderer.setClearColor(0x000000, 0)

    const reduced = prefersReducedMotion()
    const small = window.innerWidth < 720

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 300)
    camera.position.set(0, 0, 14)

    const glowTex = glowTexture()

    // Night: twinkling stars
    const stars = new THREE.Points(
      makeParticles(small ? 900 : 1700, [100, 64, 70], -2, 0.6, 2.6),
      particleMaterial('#ffffff', THREE.AdditiveBlending, 0, pixelRatio),
    )
    scene.add(stars)

    // Day: warm floating motes of light
    const motes = new THREE.Points(
      makeParticles(small ? 120 : 220, [60, 60, 26], 4, 2.2, 4.5),
      particleMaterial('#f29d52', THREE.NormalBlending, 0.35, pixelRatio),
    )
    scene.add(motes)

    // Celestial group, placed top-right
    const sky = new THREE.Group()
    scene.add(sky)

    // Moon, lit from the side so it shows as a real crescent
    const moonTex = moonTexture()
    const moonMat = new THREE.MeshStandardMaterial({
      map: moonTex,
      bumpMap: moonTex,
      bumpScale: 1.2,
      roughness: 1,
      metalness: 0,
      transparent: true,
    })
    const moon = new THREE.Mesh(new THREE.SphereGeometry(1.5, 64, 48), moonMat)
    sky.add(moon)
    const moonLight = new THREE.DirectionalLight('#fff3dc', 3.4)
    moonLight.position.set(6, 1.6, -0.9)
    moonLight.target = moon
    sky.add(moonLight)
    const earthshine = new THREE.AmbientLight('#7d86c9', 0.07)
    scene.add(earthshine)
    const moonGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, color: '#aab4ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    )
    moonGlow.scale.setScalar(7.5)
    moonGlow.position.z = -0.5
    sky.add(moonGlow)

    // Sun for the light theme
    const sunTex = sunTexture()
    const sunMat = new THREE.SpriteMaterial({ map: sunTex, transparent: true })
    const sun = new THREE.Sprite(sunMat)
    sun.scale.setScalar(2.9)
    sky.add(sun)
    const sunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, color: '#ffae42', transparent: true, depthWrite: false }),
    )
    sunGlow.scale.setScalar(8)
    sunGlow.position.z = -0.4
    sky.add(sunGlow)
    const sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, color: '#ffd9a8', transparent: true, depthWrite: false }),
    )
    sunHalo.scale.setScalar(15)
    sunHalo.position.z = -0.6
    sky.add(sunHalo)

    // Orbit of the five prayers
    const orbit = new THREE.Group()
    orbit.rotation.set(1.16, 0.12, -0.42)
    sky.add(orbit)
    const R = 3.1
    const ringPts: THREE.Vector3[] = []
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * Math.PI * 2
      ringPts.push(new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, 0))
    }
    const ringMat = new THREE.LineBasicMaterial({ color: '#c9ccff', transparent: true, opacity: 0.3, depthWrite: false })
    orbit.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ringPts), ringMat))

    const orbGeo = new THREE.SphereGeometry(0.21, 24, 16)
    const orbs = PRAYERS.map((p) => {
      const mat = new THREE.MeshBasicMaterial({ color: p.hex, transparent: true })
      const mesh = new THREE.Mesh(orbGeo, mat)
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: glowTex, color: p.hex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      )
      mesh.add(glow)
      orbit.add(mesh)
      return { mesh, mat, glow, level: live.current.done[p.index] ? 1 : 0 }
    })

    const dayRing = new THREE.Color('#e8a35e')
    const nightRing = new THREE.Color('#c9ccff')

    /* ---------- layout ---------- */
    const layout = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z
      const visW = visH * camera.aspect
      const mobile = w < 720
      const scale = mobile ? 0.5 : w < 1100 ? 0.8 : 1
      sky.scale.setScalar(scale)
      // Desktop: top-right beside the day card. Phone: tucked into the top-right corner.
      sky.position.set(visW / 2 - (mobile ? 1.25 : 4.4 * scale + 0.6), visH / 2 - (mobile ? 1.7 : 3.4 * scale + 0.4), 0)
    }
    layout()

    /* ---------- interaction ---------- */
    const pointer = { x: 0, y: 0 }
    const cam = { x: 0, y: 0 }
    const onPointer = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onPointer, { passive: true })

    /* ---------- loop ---------- */
    let mix = live.current.theme === 'dark' ? 1 : 0
    let angle = 0
    let raf = 0
    let running = false
    let last = performance.now()
    const start = last

    const draw = (now: number) => {
      const t = (now - start) / 1000
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const s = live.current
      const k = reduced ? 1 : Math.min(1, dt * 4)

      mix += ((s.theme === 'dark' ? 1 : 0) - mix) * k
      const day = 1 - mix

      ;(stars.material as THREE.ShaderMaterial).uniforms.uTime.value = t
      ;(stars.material as THREE.ShaderMaterial).uniforms.uOpacity.value = mix
      stars.visible = mix > 0.01
      ;(motes.material as THREE.ShaderMaterial).uniforms.uTime.value = t
      ;(motes.material as THREE.ShaderMaterial).uniforms.uOpacity.value = day * 0.45
      motes.visible = day > 0.01

      moonMat.opacity = mix
      moon.visible = mix > 0.01
      moonLight.intensity = 3.4 * mix
      earthshine.intensity = 0.07 * mix
      moonGlow.material.opacity = 0.32 * mix
      moon.rotation.y = t * 0.03

      const pulse = 0.92 + 0.08 * Math.sin(t * 1.2)
      sunMat.opacity = day
      sun.visible = day > 0.01
      sunGlow.material.opacity = 0.8 * day * pulse
      sunHalo.material.opacity = 0.32 * day * (2 - pulse)

      ringMat.color.lerpColors(dayRing, nightRing, mix)
      ringMat.opacity = 0.22 + 0.12 * mix

      s.boost = Math.max(0, s.boost - dt * 0.45)
      angle += reduced ? 0 : dt * (0.12 + s.boost * 1.8)
      orbs.forEach((o, i) => {
        const target = s.done[i] ? 1 : 0
        o.level += (target - o.level) * (reduced ? 1 : Math.min(1, dt * 5))
        const a = angle + (i / PRAYERS.length) * Math.PI * 2
        o.mesh.position.set(Math.cos(a) * R, Math.sin(a) * R, 0)
        const wobble = s.boost * 0.35 * Math.sin(t * 9 + i)
        o.mesh.scale.setScalar(0.55 + 0.45 * o.level + wobble)
        o.mat.opacity = 0.28 + 0.72 * o.level
        o.glow.material.opacity = o.level * (0.6 + 0.15 * Math.sin(t * 2 + i)) * (0.55 + 0.45 * mix)
        o.glow.scale.setScalar(4 + o.level * 2 + s.boost * 4)
      })

      cam.x += (pointer.x * 0.7 - cam.x) * k * 0.5
      cam.y += (-pointer.y * 0.45 - cam.y) * k * 0.5
      const scrollShift = Math.min(window.scrollY, 1600) * 0.0022
      camera.position.x = cam.x
      camera.position.y = cam.y - scrollShift
      camera.lookAt(0, -scrollShift, 0)
      stars.rotation.z = t * 0.004

      renderer.render(scene, camera)
      if (running) raf = requestAnimationFrame(draw)
    }

    const startLoop = () => {
      if (running || reduced) return
      running = true
      last = performance.now()
      raf = requestAnimationFrame(draw)
    }
    const stopLoop = () => {
      running = false
      cancelAnimationFrame(raf)
    }
    invalidate.current = () => {
      if (!running) requestAnimationFrame(draw)
    }

    const onResize = () => {
      layout()
      if (!running) requestAnimationFrame(draw)
    }
    const onVisibility = () => (document.visibilityState === 'visible' ? startLoop() : stopLoop())
    const onScroll = () => {
      if (!running) requestAnimationFrame(draw)
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)

    if (reduced) requestAnimationFrame(draw)
    else startLoop()

    return () => {
      stopLoop()
      invalidate.current = () => {}
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVisibility)
      scene.traverse((obj) => {
        const o = obj as THREE.Mesh
        o.geometry?.dispose()
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
        mats.forEach((m) => m.dispose())
      })
      glowTex.dispose()
      moonTex.dispose()
      sunTex.dispose()
      renderer.dispose()
    }
  }, [])

  return <canvas ref={canvasRef} className="sky-canvas" aria-hidden="true" />
}
