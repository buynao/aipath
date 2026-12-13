import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

// 所有 3D 场景共用的舞台:渲染器 + 环境光照 + 轨道控制 + 离屏暂停 + 统一销毁。
// 场景单位 = 毫米。返回的 stage 是框架无关的命令式控制器,React 侧只管 create / dispose。
export function createStage(container, opts = {}) {
  const {
    fov = 32,
    pos = [0, 90, 110],
    target = [0, 0, 0],
    minDist = 20,
    maxDist = 400,
    orbit = true,
    autoRotate = false,
    shadows = true,
    floor = true,
    floorY = -0.82,
    maxPolar = Math.PI * 0.495,
    exposure = 1.0,
  } = opts

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = exposure
  renderer.shadowMap.enabled = shadows
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.localClippingEnabled = true
  renderer.domElement.className = 'stage-canvas'
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envScene = new RoomEnvironment()
  const envRT = pmrem.fromScene(envScene, 0.03)
  scene.environment = envRT.texture
  scene.environmentIntensity = 0.7

  const camera = new THREE.PerspectiveCamera(fov, 1, 1, 3000)
  camera.position.set(...pos)

  const key = new THREE.DirectionalLight(0xfff4e6, 1.9)
  key.position.set(60, 140, 80)
  key.castShadow = shadows
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.camera.left = -90
  key.shadow.camera.right = 90
  key.shadow.camera.top = 90
  key.shadow.camera.bottom = -90
  key.shadow.camera.near = 10
  key.shadow.camera.far = 400
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.25
  key.shadow.radius = 5
  scene.add(key)
  const rim = new THREE.DirectionalLight(0xbfd6ff, 0.7)
  rim.position.set(-80, 60, -90)
  scene.add(rim)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 0.35))

  let floorMesh = null
  if (floor) {
    floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1200, 1200),
      new THREE.ShadowMaterial({ opacity: 0.28 }),
    )
    floorMesh.rotation.x = -Math.PI / 2
    floorMesh.position.y = floorY
    floorMesh.receiveShadow = true
    scene.add(floorMesh)
  }

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.target.set(...target)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.enableZoom = false // 滚轮留给页面滚动,缩放走舞台右上角按钮
  controls.enablePan = false
  controls.minDistance = minDist
  controls.maxDistance = maxDist
  controls.maxPolarAngle = maxPolar
  controls.autoRotate = autoRotate
  controls.autoRotateSpeed = 0.9
  controls.enabled = orbit
  controls.update()

  const home = { pos: camera.position.clone(), target: controls.target.clone() }
  const frameFns = new Set()
  const cleanups = []
  let fly = null
  let running = false
  let visible = true
  let disposed = false
  let raf = 0
  let last = performance.now()
  let elapsed = 0

  // 用户一上手就停掉自动旋转,免得跟手势打架
  const stopAuto = () => { controls.autoRotate = false }
  renderer.domElement.addEventListener('pointerdown', stopAuto)

  function resize() {
    const w = container.clientWidth || 1
    const h = container.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // 窄屏(手机竖屏)时加大垂直视角,保证横向看到的范围不缩水
    const BASE = 1.5
    camera.fov = camera.aspect >= BASE ? fov : THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov) / 2) * BASE / camera.aspect))
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(container)
  resize()

  function tick(now) {
    raf = 0
    if (disposed) return
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    elapsed += dt
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / fly.dur)
      const k = fly.t < 0.5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2
      camera.position.lerpVectors(fly.p0, fly.p1, k)
      controls.target.lerpVectors(fly.t0, fly.t1, k)
      if (fly.t >= 1) fly = null
    }
    frameFns.forEach((fn) => fn(dt, elapsed))
    if (controls.enabled || fly) controls.update()
    else camera.lookAt(controls.target)
    renderer.render(scene, camera)
    loop()
  }
  function loop() {
    if (!raf && running && visible && !disposed) raf = requestAnimationFrame(tick)
  }
  const io = new IntersectionObserver(([e]) => {
    running = e.isIntersecting
    last = performance.now()
    loop()
  }, { rootMargin: '120px' })
  io.observe(container)
  const onVis = () => {
    visible = !document.hidden
    last = performance.now()
    loop()
  }
  document.addEventListener('visibilitychange', onVis)

  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  function setRay(ev) {
    const r = renderer.domElement.getBoundingClientRect()
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1)
    raycaster.setFromCamera(ndc, camera)
    return raycaster
  }

  const stage = {
    renderer, scene, camera, controls, key, floor: floorMesh, container,
    onFrame(fn) { frameFns.add(fn); return () => frameFns.delete(fn) },
    addCleanup(fn) { cleanups.push(fn) },
    // 射线拾取:返回命中的第一个交点
    pick(ev, objects, recursive = true) {
      return setRay(ev).intersectObjects(objects, recursive)[0] || null
    },
    // 指针落在水平面 y 上的位置
    pointOnPlane(ev, y = 0, out = new THREE.Vector3()) {
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y)
      return setRay(ev).ray.intersectPlane(plane, out)
    },
    // 世界坐标 → 容器内像素坐标
    project(v, out = {}) {
      const p = v.clone().project(camera)
      out.x = (p.x * 0.5 + 0.5) * container.clientWidth
      out.y = (-p.y * 0.5 + 0.5) * container.clientHeight
      out.behind = p.z > 1
      return out
    },
    flyTo(p, t, dur = 0.9) {
      fly = {
        t: 0, dur,
        p0: camera.position.clone(), p1: new THREE.Vector3(...p),
        t0: controls.target.clone(), t1: new THREE.Vector3(...t),
      }
    },
    zoom(factor) {
      const dir = camera.position.clone().sub(controls.target)
      const len = THREE.MathUtils.clamp(dir.length() * factor, minDist, maxDist)
      const p = controls.target.clone().add(dir.setLength(len))
      stage.flyTo(p.toArray(), controls.target.toArray(), 0.35)
    },
    reset() { stage.flyTo(home.pos.toArray(), home.target.toArray(), 0.7) },
    setHome(p, t) { home.pos.set(...p); home.target.set(...t) },
    dispose() {
      if (disposed) return
      disposed = true
      cancelAnimationFrame(raf)
      cleanups.forEach((fn) => fn())
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      renderer.domElement.removeEventListener('pointerdown', stopAuto)
      controls.dispose()
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose()
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
        mats.forEach((m) => {
          for (const k of Object.keys(m)) if (m[k] && m[k].isTexture) m[k].dispose()
          m.dispose()
        })
      })
      envRT.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
  return stage
}

// 小工具:缓动
export const ease = {
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  out: (t) => 1 - (1 - t) ** 3,
}

export function damp(cur, target, lambda, dt) {
  return cur + (target - cur) * (1 - Math.exp(-lambda * dt))
}
