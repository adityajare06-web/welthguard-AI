import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { BrandLogo } from '@components/common/BrandLogo'
import { LegalFooter } from '@components/common/LegalFooter'

const ASSET_BASE_URL =
  'https://api.getlayers.ai/storage/v1/object/public/public/assets/ascend-d9857ad1f2'
const PLANET_GLB = `${ASSET_BASE_URL}/planet.glb`
const PLANET_LIGHTS_GLB = `${ASSET_BASE_URL}/planet-lights.glb`
const PLANET_CLOUDS_PNG = `${ASSET_BASE_URL}/planet-clouds.png`

const CONFIG = {
  rimColor: '#c1faff',
  rimPower: 2.4,
  nightLights: 10,
  terrainDepth: 0.33,
  terrainShade: 1.3,
  oceanGlint: 0.45,
  oceanDeep: 0.12,
  oceanFlow: 3,
  oceanFlowSpeed: 0.8,
  oceanFlowScale: 2.1,
  glowColor: '#3a6cff',
  glowIntensity: 3.35,
  planetRadius: 1.95,
  spin: 0.03,
  initRotation: 2.07,
  tilt: 0.37,
  autoRotate: 0,
  cloud1Height: 1.005,
  cloud1Opacity: 0.6,
  cloud1Spin: 0.06,
  cloud2Height: 1.03,
  cloud2Opacity: 0.5,
  cloud2Spin: 0.14,
  cloud3Height: 1.075,
  cloud3Opacity: 0.5,
  cloud3Spin: 0.1,
  bgColor: '#040a1e',
  flameColor: '#3a6cff',
  flameColor2: '#c1faff',
  flameAmt: 0.15,
  atmoColor: '#9fc4ff',
  atmoCount: 320,
  atmoSize: 22,
  atmoSpeed: 0.8,
  starColor: '#cfe0ff',
  starCount: 1400,
  starSize: 1.6,
  starFlicker: 1,
  markerColor: '#ffd27a',
  markerCount: 60,
  markerSize: 16,
  markerSpeed: 0.5,
}

const LAYERS = { NONE: 0, TORUS_SCENE: 1, BLOOM_SCENE: 2, ENTIRE_SCENE: 3 }

const SNOISE = `
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + 1.0 * C.xxx; vec3 x2 = x0 - i2 + 2.0 * C.xxx; vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0; vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z *ns.z);
  vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ *ns.x + ns.yyyy; vec4 y = y_ *ns.x + ns.yyyy; vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0; vec4 s1 = floor(b1)*2.0 + 1.0; vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy,h.x); vec3 p1 = vec3(a0.zw,h.y); vec3 p2 = vec3(a1.xy,h.z); vec3 p3 = vec3(a1.zw,h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0); m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
`

const STOPS_X = [{ p: 0, v: 0 }, { p: 0.32, v: -3.1 }, { p: 0.64, v: 3.2 }, { p: 1, v: 0 }]
const STOPS_Y = [{ p: 0, v: -4.5 }, { p: 0.32, v: 0.55 }, { p: 0.64, v: 0.45 }, { p: 1, v: 0.15 }]
const STOPS_S = [{ p: 0, v: 2.15 }, { p: 0.32, v: 1.0 }, { p: 0.64, v: 0.92 }, { p: 1, v: 1.12 }]

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const sample = (stops: { p: number; v: number }[], p: number) => {
  if (p <= stops[0].p) return stops[0].v
  for (let i = 1; i < stops.length; i++) {
    if (p <= stops[i].p) {
      const a = stops[i - 1]
      const b = stops[i]
      const t = (p - a.p) / (b.p - a.p)
      const s = t * t * (3 - 2 * t)
      return a.v + (b.v - a.v) * s
    }
  }
  return stops[stops.length - 1].v
}

const FEATURES = [
  {
    icon: 'workflow',
    title: 'Angel One SmartAPI',
    desc: 'Pull live NSE equities, Demat holdings, and mutual funds directly via SmartAPI or Zerodha CSV.',
  },
  {
    icon: 'analytics',
    title: 'Live cashflow telemetry',
    desc: 'Real-time Sankey flows and sparklines turn raw inflows and outflows into clear savings velocity.',
  },
  {
    icon: 'leads',
    title: 'Bank PDF & UPI parser',
    desc: 'Upload Slice, HDFC, SBI, or ICICI PDF statements to extract incoming credits and outgoing UPI debits.',
  },
  {
    icon: 'bolt',
    title: 'AI Wealth Copilot',
    desc: 'Ask natural questions about your spending or drop a broker screenshot to import stocks automatically.',
  },
  {
    icon: 'shield',
    title: 'AES-256-GCM vault',
    desc: 'Zero-knowledge field encryption, 2FA, and granular privacy controls — security that scales quietly.',
  },
  {
    icon: 'globe',
    title: 'Global & on-chain',
    desc: 'Track Bitcoin, Ethereum, Polygon, and Solana public addresses alongside INR equities and real estate.',
  },
]

const BAR_HEIGHTS = [62, 88, 47, 95, 71, 80, 58]
const FUNNEL_ROWS = [
  { label: 'Equities & Demat', pct: '90%' },
  { label: 'Mutual Funds & SIP', pct: '72%' },
  { label: 'Salary & Savings', pct: '48%' },
  { label: 'Crypto On-Chain', pct: '34%' },
]

const STATS = [
  { value: '3.4×', label: 'Faster statement triage' },
  { value: '99.8%', label: 'PDF & UPI parse accuracy' },
  { value: '12+', label: 'Indian brokers & banks' },
  { value: '₹0', label: 'Free forever · zero hidden fees' },
]

function AscendIcon({ name }: { name: string }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: name === 'arrow' ? 2 : 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    width: 24,
    height: 24,
  }
  switch (name) {
    case 'workflow':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="6" height="6" rx="1.5" />
          <rect x="15" y="15" width="6" height="6" rx="1.5" />
          <path d="M6 9v3a3 3 0 0 0 3 3h3" />
        </svg>
      )
    case 'analytics':
      return (
        <svg {...props}>
          <path d="M4 19V5" />
          <path d="M4 19h16" />
          <path d="M8 16v-4" />
          <path d="M13 16V8" />
          <path d="M18 16v-7" />
        </svg>
      )
    case 'leads':
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      )
    case 'shield':
      return (
        <svg {...props}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      )
    case 'bolt':
      return (
        <svg {...props}>
          <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />
        </svg>
      )
    case 'globe':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20" />
          <path d="M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20Z" />
        </svg>
      )
    default:
      return (
        <svg {...props}>
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      )
  }
}

const dynamicImport = new Function('u', 'return import(u)') as (url: string) => Promise<any>

export function Landing() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Staggered intersection reveal + Lenis smooth scroll
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const reveals = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'))

    if (reduced) {
      reveals.forEach((el) => el.classList.add('in'))
      return
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
            io.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.18, rootMargin: '0px 0px -8% 0px' }
    )
    reveals.forEach((el) => io.observe(el))

    let lenisInstance: any = null
    let lenisRaf = 0
    let disposed = false

    dynamicImport('https://unpkg.com/lenis@1.3.23/dist/lenis.mjs')
      .then((mod) => {
        if (disposed) return
        const Lenis = mod.default || mod.Lenis
        if (!Lenis) return
        lenisInstance = new Lenis({ duration: 1.15, smoothWheel: true, touchMultiplier: 1.5 })
        const loop = (t: number) => {
          if (disposed) return
          lenisInstance.raf(t)
          lenisRaf = requestAnimationFrame(loop)
        }
        lenisRaf = requestAnimationFrame(loop)
      })
      .catch(() => {})

    return () => {
      disposed = true
      io.disconnect()
      if (lenisRaf) cancelAnimationFrame(lenisRaf)
      if (lenisInstance && typeof lenisInstance.destroy === 'function') {
        lenisInstance.destroy()
      }
    }
  }, [])

  // Three.js r0.143.0 Fixed WebGL Earth Scene
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let disposed = false
    let rafId = 0
    let renderer: any = null
    let onResize: (() => void) | null = null

    const initScene = async () => {
      try {
        const [
          THREE,
          { EffectComposer },
          { RenderPass },
          { UnrealBloomPass },
          { ShaderPass },
          { GammaCorrectionShader },
          { CopyShader },
          { GLTFLoader },
          { DRACOLoader },
          { OrbitControls },
        ] = await Promise.all([
          dynamicImport('https://unpkg.com/three@0.143.0/build/three.module.js'),
          dynamicImport('https://unpkg.com/three@0.143.0/examples/jsm/postprocessing/EffectComposer.js'),
          dynamicImport('https://unpkg.com/three@0.143.0/examples/jsm/postprocessing/RenderPass.js'),
          dynamicImport('https://unpkg.com/three@0.143.0/examples/jsm/postprocessing/UnrealBloomPass.js'),
          dynamicImport('https://unpkg.com/three@0.143.0/examples/jsm/postprocessing/ShaderPass.js'),
          dynamicImport('https://unpkg.com/three@0.143.0/examples/jsm/shaders/GammaCorrectionShader.js'),
          dynamicImport('https://unpkg.com/three@0.143.0/examples/jsm/shaders/CopyShader.js'),
          dynamicImport('https://unpkg.com/three@0.143.0/examples/jsm/loaders/GLTFLoader.js'),
          dynamicImport('https://unpkg.com/three@0.143.0/examples/jsm/loaders/DRACOLoader.js'),
          dynamicImport('https://unpkg.com/three@0.143.0/examples/jsm/controls/OrbitControls.js'),
        ])

        if (disposed) return

        const hexToVec3 = (hex: string) => {
          const c = new THREE.Color(hex)
          return new THREE.Vector3(c.r, c.g, c.b)
        }

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        let w = window.innerWidth
        let h = window.innerHeight

        renderer = new THREE.WebGL1Renderer({ canvas, antialias: true })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        renderer.setSize(w, h)
        renderer.outputEncoding = THREE.sRGBEncoding
        renderer.shadowMap.enabled = true
        renderer.shadowMap.type = THREE.VSMShadowMap

        const scene = new THREE.Scene()
        scene.background = new THREE.Color(0x000000)

        const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 200)
        camera.position.set(0, 0, 8)
        camera.layers.enable(LAYERS.TORUS_SCENE)
        camera.layers.enable(LAYERS.BLOOM_SCENE)
        camera.layers.enable(LAYERS.ENTIRE_SCENE)
        scene.add(camera)

        const amb = new THREE.AmbientLight(0xffffff, 1.8)
        amb.layers.set(LAYERS.ENTIRE_SCENE)
        scene.add(amb)

        const dir = new THREE.DirectionalLight(0xffffff, 0.8)
        dir.position.set(0, 10, 2)
        dir.layers.set(LAYERS.ENTIRE_SCENE)
        scene.add(dir)

        const torusComposer = new EffectComposer(renderer)
        torusComposer.renderToScreen = false
        torusComposer.addPass(new RenderPass(scene, camera))
        torusComposer.addPass(new ShaderPass(GammaCorrectionShader))
        torusComposer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.22, 0.2, 0))
        torusComposer.addPass(new ShaderPass(CopyShader))

        const bloomComposer = new EffectComposer(renderer)
        bloomComposer.renderToScreen = false
        bloomComposer.addPass(new RenderPass(scene, camera))
        bloomComposer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.5, 0.6, 0))
        bloomComposer.addPass(new ShaderPass(GammaCorrectionShader))

        const FinalPass = {
          uniforms: {
            iTime: { value: 0 },
            tDiffuse: { value: null },
            torusTexture: { value: torusComposer.renderTarget1.texture },
            bloomTexture: { value: bloomComposer.renderTarget1.texture },
            haloTexture: { value: null },
            uBg: { value: hexToVec3(CONFIG.bgColor) },
            uFlameA: { value: hexToVec3(CONFIG.flameColor) },
            uFlameB: { value: hexToVec3(CONFIG.flameColor2) },
            uFlameAmt: { value: CONFIG.flameAmt },
          },
          vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position, 1.0); }`,
          fragmentShader: `
            uniform float iTime; uniform sampler2D tDiffuse; uniform sampler2D bloomTexture; uniform sampler2D torusTexture; uniform sampler2D haloTexture;
            uniform vec3 uBg; uniform vec3 uFlameA; uniform vec3 uFlameB; uniform float uFlameAmt;
            varying vec2 vUv;
            vec3 warp3d(vec3 pos, float t){ float curv=.8,a=1.9,b=0.7; pos*=2.;
              pos.x+=curv*sin(t+a*pos.y)+t*b; pos.y+=curv*cos(t+a*pos.x);
              pos.y+=curv*sin(t+a*pos.z)+t*b; pos.z+=curv*cos(t+a*pos.y);
              pos.z+=curv*sin(t+a*pos.x)+t*b; pos.x+=curv*cos(t+a*pos.z);
              return 0.5+0.5*cos(pos.xyz+vec3(1,2,4)); }
            void main(){
              vec2 uv = 2.*vUv - 1.;
              vec3 w = pow(warp3d(vec3(uv.x, sin(uv.y), uv.y), iTime*1.5), vec3(1.5));
              vec3 flame = 1.5*uFlameA*w.x; flame*=w.y; flame += uFlameB*w.z;
              flame *= smoothstep(0.25, 1., abs(uv.y));
              float md = smoothstep(-0.7, 1., -uv.y*uv.x); flame *= md*md;
              vec3 bg = uBg * (1.0 - 0.4 * length(uv));
              vec3 halo = texture2D(haloTexture, vUv).xyz;
              gl_FragColor = vec4(bg + flame*uFlameAmt + texture2D(bloomTexture, vUv).xyz + texture2D(torusTexture, vUv).xyz + texture2D(tDiffuse, vUv).xyz + halo, 1.);
            }`,
        }

        const finalPass = new ShaderPass(FinalPass)
        const finalComposer = new EffectComposer(renderer)
        finalComposer.addPass(new RenderPass(scene, camera))
        finalComposer.addPass(finalPass)

        const controls = new OrbitControls(camera, renderer.domElement)
        controls.enableDamping = true
        controls.dampingFactor = 0.06
        controls.enablePan = false
        controls.enabled = false
        controls.autoRotate = true
        controls.autoRotateSpeed = CONFIG.autoRotate
        controls.minDistance = 3.5
        controls.maxDistance = 16
        controls.target.set(0, 0, 0)

        const worldGroup = new THREE.Group()
        worldGroup.position.set(STOPS_X[0].v, STOPS_Y[0].v, 0)
        worldGroup.scale.setScalar(STOPS_S[0].v)
        scene.add(worldGroup)

        const planetGroup = new THREE.Group()
        planetGroup.rotation.z = CONFIG.tilt
        worldGroup.add(planetGroup)

        const cloudGroup = new THREE.Group()
        cloudGroup.rotation.z = CONFIG.tilt
        cloudGroup.visible = false
        worldGroup.add(cloudGroup)

        // Atmosphere Halo Billboard
        const glowGeo = new THREE.PlaneGeometry(2, 2)
        const glowMat = new THREE.ShaderMaterial({
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uGlow: { value: hexToVec3(CONFIG.glowColor) },
            uIntensity: { value: CONFIG.glowIntensity },
          },
          vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
          fragmentShader: `
            uniform vec3 uGlow; uniform float uIntensity; varying vec2 vUv;
            void main(){
              float d = length(vUv - 0.5) * 2.0;
              float a = pow(clamp(1.0 - d, 0.0, 1.0), 2.2);
              gl_FragColor = vec4(uGlow * a * uIntensity, a);
            }`,
        })
        const glowMesh = new THREE.Mesh(glowGeo, glowMat)
        glowMesh.scale.setScalar(CONFIG.planetRadius * 2.3)
        glowMesh.layers.set(LAYERS.ENTIRE_SCENE)
        worldGroup.add(glowMesh)

        const resVec = new THREE.Vector2(w, h)
        const planetTime = { value: 0 }
        const cloudTime = { value: 0 }
        const starTime = { value: 0 }
        const markerTime = { value: 0 }

        // Ambient Atmosphere Motes
        const atmoGeo = new THREE.BufferGeometry()
        const atmoPos = new Float32Array(CONFIG.atmoCount * 3)
        const atmoSizes = new Float32Array(CONFIG.atmoCount)
        const atmoSeeds = new Float32Array(CONFIG.atmoCount)
        for (let i = 0; i < CONFIG.atmoCount; i++) {
          atmoPos[i * 3] = Math.random() * 2 - 1
          atmoPos[i * 3 + 1] = Math.random() * 2 - 1
          atmoPos[i * 3 + 2] = Math.random() * 2 - 1
          atmoSizes[i] = CONFIG.atmoSize * (0.4 + Math.random())
          atmoSeeds[i] = Math.random() * 100
        }
        atmoGeo.setAttribute('position', new THREE.BufferAttribute(atmoPos, 3))
        atmoGeo.setAttribute('size', new THREE.BufferAttribute(atmoSizes, 1))
        atmoGeo.setAttribute('seed', new THREE.BufferAttribute(atmoSeeds, 1))
        const atmoMat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uTime: { value: 0 },
            uRes: { value: resVec },
            uColor: { value: hexToVec3(CONFIG.atmoColor) },
          },
          vertexShader: `
            attribute float size; attribute float seed; uniform float uTime; uniform vec2 uRes;
            varying float vA;
            vec3 warp(vec3 p, float t){ float c=0.9,a=1.9,b=0.02,s=0.05; p*=2.;
              p.x+=c*sin(s*t+a*p.y)+t*b; p.y+=c*cos(s*t+a*p.x); p.y+=c*sin(s*t+a*p.z)+t*b;
              p.z+=c*cos(s*t+a*p.y); p.z+=c*sin(s*t+a*p.x)+t*b; p.x+=c*cos(s*t+a*p.z);
              return cos(p+vec3(1,2,4)); }
            void main(){
              vec3 v = position*4.0 + warp(position, uTime)*1.2;
              vec4 mv = modelViewMatrix * vec4(v, 1.0);
              float r = length(v); float farF = 1.0 - smoothstep(5.0, 6.5, r); float nearF = smoothstep(0.0, 0.5, -mv.z);
              vA = farF * nearF;
              gl_PointSize = size * uRes.y / 900.0 / -mv.z; gl_PointSize = max(gl_PointSize, 1.0);
              gl_Position = projectionMatrix * mv;
            }`,
          fragmentShader: `
            uniform vec3 uColor; varying float vA;
            void main(){ vec2 p = gl_PointCoord - 0.5; float l = length(p); if (l > 0.5) discard;
              float tex = smoothstep(0.5, 0.0, l); gl_FragColor = vec4(uColor * tex, tex * vA * 0.55); }`,
        })
        const atmoPoints = new THREE.Points(atmoGeo, atmoMat)
        atmoPoints.layers.set(LAYERS.ENTIRE_SCENE)
        atmoPoints.frustumCulled = false
        atmoPoints.onBeforeRender = () => {
          const t = performance.now() * 0.001
          atmoMat.uniforms.uTime.value = t * CONFIG.atmoSpeed * 8
          finalPass.uniforms.iTime.value = t
          atmoPoints.position.copy(camera.position)
        }
        scene.add(atmoPoints)

        // Starfield
        const starGeo = new THREE.BufferGeometry()
        const starPos = new Float32Array(CONFIG.starCount * 3)
        const starSeeds = new Float32Array(CONFIG.starCount)
        const starBright = new Float32Array(CONFIG.starCount)
        for (let i = 0; i < CONFIG.starCount; i++) {
          const u = Math.random()
          const v = Math.random()
          const theta = 2 * Math.PI * u
          const phi = Math.acos(2 * v - 1)
          const r = 90
          starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
          starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
          starPos[i * 3 + 2] = r * Math.cos(phi)
          starSeeds[i] = Math.random() * 100
          starBright[i] = 0.35 + Math.random() * 0.65
        }
        starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
        starGeo.setAttribute('seed', new THREE.BufferAttribute(starSeeds, 1))
        starGeo.setAttribute('bright', new THREE.BufferAttribute(starBright, 1))
        const starMat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          depthTest: true,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uTime: starTime,
            uSize: { value: CONFIG.starSize },
            uFlicker: { value: CONFIG.starFlicker },
            uColor: { value: hexToVec3(CONFIG.starColor) },
            uRes: { value: resVec },
          },
          vertexShader: `
            attribute float seed; attribute float bright;
            uniform float uTime; uniform float uSize; uniform float uFlicker; uniform vec2 uRes;
            varying float vTw;
            void main(){
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              float tw = 0.6 + 0.4 * sin(uTime * uFlicker + seed);
              vTw = bright * tw;
              gl_PointSize = max(uSize * uRes.y / 900.0 * (90.0 / max(-mv.z, 1.0)), 1.0);
              gl_Position = projectionMatrix * mv;
            }`,
          fragmentShader: `
            uniform vec3 uColor; varying float vTw;
            void main(){
              vec2 p = gl_PointCoord - 0.5; float l = length(p); if (l > 0.5) discard;
              float core = smoothstep(0.5, 0.0, l);
              gl_FragColor = vec4(uColor, core * vTw);
            }`,
        })
        const starPoints = new THREE.Points(starGeo, starMat)
        starPoints.layers.set(LAYERS.ENTIRE_SCENE)
        starPoints.frustumCulled = false
        scene.add(starPoints)

        // Cloud shells
        const texLoader = new THREE.TextureLoader()
        texLoader.setCrossOrigin('anonymous')
        const cloudTex = texLoader.load(PLANET_CLOUDS_PNG)
        cloudTex.wrapS = cloudTex.wrapT = THREE.RepeatWrapping
        cloudTex.repeat.set(5, 5)

        const cloudLayers = [
          { h: CONFIG.cloud1Height, o: CONFIG.cloud1Opacity, s: CONFIG.cloud1Spin, ry: 0.0, phase: 0.0 },
          { h: CONFIG.cloud2Height, o: CONFIG.cloud2Opacity, s: CONFIG.cloud2Spin, ry: 2.2, phase: 13.0 },
          { h: CONFIG.cloud3Height, o: CONFIG.cloud3Opacity, s: CONFIG.cloud3Spin, ry: 4.3, phase: 27.0 },
        ]
        const cloudMeshes: { mesh: any; spin: number }[] = []
        cloudLayers.forEach((layer) => {
          const geo = new THREE.SphereGeometry(CONFIG.planetRadius * layer.h, 64, 64)
          const mat = new THREE.MeshStandardMaterial({
            map: cloudTex,
            transparent: true,
            depthWrite: false,
          })
          mat.onBeforeCompile = (shader: any) => {
            shader.uniforms.uTime = cloudTime
            shader.uniforms.noiseScale = { value: 20 }
            shader.uniforms.uSpeedX = { value: 1 }
            shader.uniforms.uSpeedY = { value: 2 }
            shader.uniforms.uSpeedZ = { value: 2 }
            shader.uniforms.uOpacity = { value: layer.o }
            shader.uniforms.uPhase = { value: layer.phase }
            shader.vertexShader = 'varying vec2 vCloudUv;\n' + shader.vertexShader
            shader.vertexShader = shader.vertexShader.replace(
              'void main() {',
              'void main() {\nvCloudUv = uv;'
            )
            shader.fragmentShader =
              `uniform float uTime; uniform float noiseScale; uniform float uSpeedX; uniform float uSpeedY; uniform float uSpeedZ; uniform float uOpacity; uniform float uPhase; varying vec2 vCloudUv;\n${SNOISE}\n` +
              shader.fragmentShader
            shader.fragmentShader = shader.fragmentShader.replace(
              '#include <dithering_fragment>',
              `#include <dithering_fragment>
              gl_FragColor.rgb = vec3(1.0);
              float cloudNoise = snoise(vec3(vCloudUv.x * noiseScale + uTime * uSpeedX + uPhase, vCloudUv.y * noiseScale - uTime * uSpeedY + uPhase, uTime * uSpeedZ + uPhase));
              float cloudNdv = max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0);
              float cloudEdge = pow(1.0 - cloudNdv, 3.0);
              float cloudMod = mix(cloudNoise, 1.0, cloudEdge);
              float cloudNdl = dot(normalize(vNormal), normalize(vec3(-0.9, 0.18, 0.4)));
              float cloudDay = 1.0 - smoothstep(0.30, -0.30, cloudNdl) * 0.9;
              gl_FragColor.a *= cloudMod * uOpacity * cloudDay;`
            )
          }
          const mesh = new THREE.Mesh(geo, mat)
          mesh.rotation.y = layer.ry
          mesh.renderOrder = 2
          mesh.layers.set(LAYERS.ENTIRE_SCENE)
          cloudGroup.add(mesh)
          cloudMeshes.push({ mesh, spin: layer.s })
        })

        // GLTF + DRACO Planet Load
        const dracoLoader = new DRACOLoader()
        dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.5/')
        const gltfLoader = new GLTFLoader()
        gltfLoader.setDRACOLoader(dracoLoader)
        gltfLoader.setCrossOrigin('anonymous')

        let planetLoadedAt = 0
        const ENTRY_DUR = 1.9
        const ENTRY_START_Y = -6.5

        gltfLoader.load(PLANET_LIGHTS_GLB, (lightsGltf: any) => {
          if (disposed) return
          let nightTex: any = null
          lightsGltf.scene.traverse((obj: any) => {
            if (obj.isMesh && obj.material && obj.material.map && !nightTex) {
              nightTex = obj.material.map
            }
          })

          gltfLoader.load(PLANET_GLB, (planetGltf: any) => {
            if (disposed) return
            let planetMesh: any = null
            planetGltf.scene.traverse((obj: any) => {
              if (obj.isMesh && !planetMesh) planetMesh = obj
            })
            if (!planetMesh) return

            planetMesh.geometry.computeBoundingSphere()
            const r = planetMesh.geometry.boundingSphere?.radius || 1
            const scaleFactor = CONFIG.planetRadius / r
            planetMesh.scale.setScalar(scaleFactor)

            const mat = planetMesh.material.clone()
            mat.metalness = 0
            mat.roughness = 1
            mat.envMapIntensity = 0
            mat.onBeforeCompile = (shader: any) => {
              shader.uniforms.time = planetTime
              shader.uniforms.noiseScale = { value: 30 }
              shader.uniforms.speedX = { value: 1.5 }
              shader.uniforms.speedY = { value: 2.0 }
              shader.uniforms.speedZ = { value: 2.5 }
              shader.uniforms.rimColor = { value: hexToVec3(CONFIG.rimColor) }
              shader.uniforms.rimPower = { value: CONFIG.rimPower }
              shader.uniforms.nightBlendTexture = { value: nightTex }
              shader.uniforms.nightLights = { value: CONFIG.nightLights }
              shader.uniforms.terrainDepth = { value: CONFIG.terrainDepth }
              shader.uniforms.terrainShade = { value: CONFIG.terrainShade }
              shader.uniforms.oceanGlint = { value: CONFIG.oceanGlint }
              shader.uniforms.oceanDeep = { value: CONFIG.oceanDeep }
              shader.uniforms.oceanFlow = { value: CONFIG.oceanFlow }
              shader.uniforms.oceanFlowSpeed = { value: CONFIG.oceanFlowSpeed }
              shader.uniforms.oceanFlowScale = { value: CONFIG.oceanFlowScale }

              shader.vertexShader = 'varying vec2 vCustomUv;\n' + shader.vertexShader
              shader.vertexShader = shader.vertexShader.replace(
                'void main() {',
                'void main() {\nvCustomUv = uv;'
              )
              shader.fragmentShader =
                `uniform float time; uniform float noiseScale; uniform float speedX; uniform float speedY; uniform float speedZ; uniform vec3 rimColor; uniform float rimPower; uniform sampler2D nightBlendTexture; uniform float nightLights; uniform float terrainDepth; uniform float terrainShade; uniform float oceanGlint; uniform float oceanDeep; uniform float oceanFlow; uniform float oceanFlowSpeed; uniform float oceanFlowScale; varying vec2 vCustomUv;\n${SNOISE}\n` +
                shader.fragmentShader
              shader.fragmentShader = shader.fragmentShader.replace(
                '#include <dithering_fragment>',
                `#include <dithering_fragment>
                vec3 normalizedNormal = normalize(vNormal);
                vec3 viewDir = normalize(vViewPosition);
                float rim = 1.0 - max(dot(viewDir, normalizedNormal), 0.0);
                rim = pow(rim, rimPower); rim = pow(rim, 1.5); rim *= 0.7;
                vec3 currentColor = gl_FragColor.rgb;
                float blueDom = currentColor.b - max(currentColor.r, currentColor.g);
                float waterMask = clamp(smoothstep(-0.005, 0.03, blueDom), 0.0, 1.0);
                float shimmer = snoise(vec3(vCustomUv.x * noiseScale + time * speedX, vCustomUv.y * noiseScale - time * speedY, time * speedZ));
                gl_FragColor.rgb += waterMask * shimmer * 0.025;
                float fT = time * oceanFlowSpeed * 4.0;
                float fS = 4.0 * oceanFlowScale;
                float warp = snoise(vec3(vCustomUv.x * fS - fT * 0.5, vCustomUv.y * fS + fT * 0.4, fT * 0.5));
                float flow = snoise(vec3(vCustomUv.x * fS * 2.0 + fT * 0.6 + warp, vCustomUv.y * fS * 2.0 - fT * 0.5, fT * 0.7));
                flow = warp * 0.6 + flow * 0.4;
                gl_FragColor.rgb += waterMask * flow * 0.12 * oceanFlow;
                gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.01, 0.06, 0.16), waterMask * oceanDeep);
                vec3 finalColor = mix(gl_FragColor.rgb, rimColor, rim);
                gl_FragColor = vec4(finalColor, 1.0);
                vec3 surfPos = -vViewPosition;
                float terrH = dot(texture2D(map, vCustomUv).rgb, vec3(0.299, 0.587, 0.114));
                vec3 sigX = dFdx(surfPos), sigY = dFdy(surfPos);
                vec3 vR1 = cross(sigY, normalizedNormal), vR2 = cross(normalizedNormal, sigX);
                float fDet = dot(sigX, vR1);
                vec3 vGrad = sign(fDet) * (dFdx(terrH) * vR1 + dFdy(terrH) * vR2);
                vec3 bumpedNormal = normalize(abs(fDet) * normalizedNormal - terrainDepth * vGrad);
                vec3 shadeNormal = mix(bumpedNormal, normalizedNormal, waterMask);
                vec3 cityLights = texture2D(nightBlendTexture, vCustomUv).rgb * gl_FragColor.rgb * nightLights;
                vec3 viewSunDir = normalize(vec3(-0.9, 0.18, 0.4));
                float ndl = dot(normalizedNormal, viewSunDir);
                float dayAmt = smoothstep(-0.05, 0.35, ndl);
                float relief = dot(shadeNormal, viewSunDir) - ndl;
                gl_FragColor.rgb *= clamp(1.0 + relief * terrainShade * dayAmt, 0.55, 1.6);
                float nightFactor = smoothstep(0.18, -0.30, ndl);
                float lightsFactor = smoothstep(0.30, -0.35, ndl);
                gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.08, nightFactor);
                gl_FragColor.rgb += cityLights * lightsFactor;
                vec3 halfDir = normalize(viewSunDir + viewDir);
                float ripple = snoise(vec3(vCustomUv * 240.0, time * 4.0));
                float ndh = max(dot(normalizedNormal, halfDir) + ripple * 0.02, 0.0);
                float glint = pow(ndh, 140.0);
                gl_FragColor.rgb += glint * waterMask * dayAmt * oceanGlint * vec3(1.0, 0.97, 0.88);`
              )
            }
            planetMesh.material = mat
            planetMesh.layers.set(LAYERS.ENTIRE_SCENE)
            planetGroup.add(planetMesh)
            cloudGroup.visible = true
            planetLoadedAt = performance.now() * 0.001

            // Sample golden radar-ping land markers
            try {
              const baseImg = mat.map?.image
              if (baseImg && baseImg.width && baseImg.height) {
                const c2d = document.createElement('canvas')
                c2d.width = baseImg.width
                c2d.height = baseImg.height
                const ctx = c2d.getContext('2d')
                if (ctx) {
                  ctx.drawImage(baseImg, 0, 0)
                  const imgData = ctx.getImageData(0, 0, c2d.width, c2d.height).data
                  const geom = planetMesh.geometry
                  const posAttr = geom.attributes.position
                  const uvAttr = geom.attributes.uv
                  const idx = geom.index
                  const triCount = idx ? idx.count / 3 : posAttr.count / 3
                  const areas = new Float32Array(triCount)
                  let totalArea = 0
                  const va = new THREE.Vector3()
                  const vb = new THREE.Vector3()
                  const vc = new THREE.Vector3()
                  const ab = new THREE.Vector3()
                  const ac = new THREE.Vector3()

                  for (let t = 0; t < triCount; t++) {
                    const i0 = idx ? idx.getX(t * 3) : t * 3
                    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1
                    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2
                    va.fromBufferAttribute(posAttr, i0)
                    vb.fromBufferAttribute(posAttr, i1)
                    vc.fromBufferAttribute(posAttr, i2)
                    ab.subVectors(vb, va)
                    ac.subVectors(vc, va)
                    totalArea += ab.cross(ac).length() * 0.5
                    areas[t] = totalArea
                  }

                  const mPositions: number[] = []
                  const mSeeds: number[] = []
                  let attempts = 0
                  while (mSeeds.length < CONFIG.markerCount && attempts < 6000) {
                    attempts++
                    const target = Math.random() * totalArea
                    let lo = 0
                    let hi = triCount - 1
                    while (lo < hi) {
                      const mid = (lo + hi) >> 1
                      if (areas[mid] < target) lo = mid + 1
                      else hi = mid
                    }
                    const i0 = idx ? idx.getX(lo * 3) : lo * 3
                    const i1 = idx ? idx.getX(lo * 3 + 1) : lo * 3 + 1
                    const i2 = idx ? idx.getX(lo * 3 + 2) : lo * 3 + 2
                    let r1 = Math.random()
                    let r2 = Math.random()
                    if (r1 + r2 > 1) {
                      r1 = 1 - r1
                      r2 = 1 - r2
                    }
                    const r0 = 1 - r1 - r2
                    const u = uvAttr.getX(i0) * r0 + uvAttr.getX(i1) * r1 + uvAttr.getX(i2) * r2
                    const v = uvAttr.getY(i0) * r0 + uvAttr.getY(i1) * r1 + uvAttr.getY(i2) * r2
                    const px = clamp(Math.floor((u % 1 + 1) % 1 * c2d.width), 0, c2d.width - 1)
                    const py = clamp(Math.floor((1 - ((v % 1 + 1) % 1)) * c2d.height), 0, c2d.height - 1)
                    const off = (py * c2d.width + px) * 4
                    const cr = imgData[off]
                    const cg = imgData[off + 1]
                    const cb = imgData[off + 2]
                    if (cb > cr + 6 && cb > cg + 6) continue

                    va.fromBufferAttribute(posAttr, i0)
                    vb.fromBufferAttribute(posAttr, i1)
                    vc.fromBufferAttribute(posAttr, i2)
                    const p = new THREE.Vector3()
                      .addScaledVector(va, r0)
                      .addScaledVector(vb, r1)
                      .addScaledVector(vc, r2)
                      .multiplyScalar(1.012)
                    mPositions.push(p.x, p.y, p.z)
                    mSeeds.push(Math.random())
                  }

                  if (mSeeds.length > 0) {
                    const mGeo = new THREE.BufferGeometry()
                    mGeo.setAttribute('position', new THREE.Float32BufferAttribute(mPositions, 3))
                    mGeo.setAttribute('seed', new THREE.Float32BufferAttribute(mSeeds, 1))
                    const mMat = new THREE.ShaderMaterial({
                      transparent: true,
                      depthTest: true,
                      depthWrite: false,
                      blending: THREE.AdditiveBlending,
                      uniforms: {
                        uTime: markerTime,
                        uColor: { value: hexToVec3(CONFIG.markerColor) },
                        uSize: { value: CONFIG.markerSize },
                        uSpeed: { value: CONFIG.markerSpeed },
                        uRes: { value: resVec },
                      },
                      vertexShader: `
                        attribute float seed; uniform float uSize; uniform vec2 uRes;
                        varying float vSeed; varying float vFade;
                        void main(){
                          vSeed = seed;
                          vec4 mv = modelViewMatrix * vec4(position, 1.0);
                          vec3 vn = normalize(normalMatrix * normalize(position));
                          vec3 vd = normalize(-mv.xyz);
                          vFade = smoothstep(0.15, 0.5, dot(vn, vd));
                          gl_PointSize = max(uSize * uRes.y / 900.0 * (7.0 / max(-mv.z, 1.0)), 2.0);
                          gl_Position = projectionMatrix * mv;
                        }`,
                      fragmentShader: `
                        uniform vec3 uColor; uniform float uTime; uniform float uSpeed;
                        varying float vSeed; varying float vFade;
                        void main(){
                          if (vFade <= 0.001) discard;
                          vec2 p = gl_PointCoord - 0.5;
                          float d = length(p) * 2.0;
                          if (d > 1.0) discard;
                          float core = smoothstep(0.30, 0.0, d) * 1.2;
                          float ph = fract(uTime * uSpeed + vSeed);
                          float ring = smoothstep(0.07, 0.0, abs(d - ph)) * (1.0 - ph);
                          gl_FragColor = vec4(uColor, clamp(core + ring, 0.0, 1.0) * vFade);
                        }`,
                    })
                    const markers = new THREE.Points(mGeo, mMat)
                    markers.layers.set(LAYERS.ENTIRE_SCENE)
                    planetMesh.add(markers)
                  }
                }
              }
            } catch {
              // Ignore CORS canvas taint if texture origin restricts getImageData
            }
          })
        })

        onResize = () => {
          w = window.innerWidth
          h = window.innerHeight
          camera.aspect = w / h
          camera.updateProjectionMatrix()
          const dpr = Math.min(window.devicePixelRatio || 1, 2)
          renderer.setPixelRatio(dpr)
          renderer.setSize(w, h)
          torusComposer.setSize(w, h)
          bloomComposer.setSize(w, h)
          finalComposer.setSize(w, h)
          resVec.set(w, h)
        }
        window.addEventListener('resize', onResize, { passive: true })

        let prev = performance.now() * 0.001
        let curP = 0
        let curX = STOPS_X[0].v
        let curY = STOPS_Y[0].v
        let curS = STOPS_S[0].v
        let spinPhase = 0

        const animate = () => {
          if (disposed) return
          rafId = requestAnimationFrame(animate)
          const now = performance.now() * 0.001
          const dt = Math.min(0.05, Math.max(0.001, now - prev))
          prev = now

          planetTime.value += dt / 12
          cloudTime.value += dt / 20
          starTime.value += dt
          markerTime.value += dt
          spinPhase += dt * CONFIG.spin

          cloudMeshes.forEach((c) => {
            c.mesh.rotation.y += dt * c.spin
          })

          const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
          const pTarget = clamp(window.scrollY / maxScroll, 0, 1)
          curP += (pTarget - curP) * Math.min(1, dt * 4.5)

          const sideScale = clamp(window.innerWidth / 1200, 0.5, 1)
          const k = Math.min(1, dt * 3.2)
          curX += (sample(STOPS_X, curP) * sideScale - curX) * k
          curY += (sample(STOPS_Y, curP) - curY) * k
          curS += (sample(STOPS_S, curP) - curS) * k

          let entryY = 0
          if (!reduced && planetLoadedAt > 0) {
            const elapsed = clamp((now - planetLoadedAt) / ENTRY_DUR, 0, 1)
            const eased = 1 - Math.pow(1 - elapsed, 3)
            entryY = ENTRY_START_Y * (1 - eased)
          }

          worldGroup.position.set(curX, curY + entryY, 0)
          worldGroup.scale.setScalar(curS)
          planetGroup.rotation.y = CONFIG.initRotation + spinPhase + curP * Math.PI * 1.6
          glowMesh.quaternion.copy(camera.quaternion)

          controls.update()
          camera.layers.set(LAYERS.TORUS_SCENE)
          torusComposer.render()
          camera.layers.set(LAYERS.BLOOM_SCENE)
          bloomComposer.render()
          camera.layers.set(LAYERS.ENTIRE_SCENE)
          finalComposer.render()
        }
        animate()
      } catch {
        // Fallback silently to dark background if WebGL/CDN fails
      }
    }

    initScene()

    return () => {
      disposed = true
      if (rafId) cancelAnimationFrame(rafId)
      if (onResize) window.removeEventListener('resize', onResize)
      if (renderer) renderer.dispose()
    }
  }, [])

  const year = new Date().getFullYear()

  return (
    <div ref={rootRef} className="ascend-landing">
      {/* Fixed Full-Viewport 3D WebGL Earth */}
      <canvas ref={canvasRef} className="planet-canvas" aria-hidden="true" />

      <div className="page" id="top">
        {/* SECTION 1 · HERO */}
        <header className="hero">
          <nav className="nav" aria-label="Primary navigation">
            <Link to="/" aria-label="WealthGuard AI Home" className="inline-flex items-center">
              <BrandLogo size="sm" badge="Private" />
            </Link>

            <div className="nav-links">
              <a href="#features">Features</a>
              <a href="#solutions">Showcase</a>
              <a href="#ecosystem">Ecosystem</a>
              <Link to="/privacy">Security</Link>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                to="/login"
                className="hidden sm:inline-block text-sm font-medium text-[#9aa6c4] hover:text-[#f3f6ff] transition-colors"
              >
                Log In
              </Link>
              <Link to="/register" className="btn btn-ghost">
                Sign Up
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
                className="md:hidden w-9 h-9 rounded-full border border-white/15 bg-white/5 flex items-center justify-center text-white"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </nav>

          {mobileMenuOpen && (
            <div className="md:hidden mx-5 mb-2 rounded-2xl bg-[#0c1226]/90 backdrop-blur-xl border border-white/15 p-4 space-y-2">
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-sm text-[#9aa6c4] hover:text-white">
                Features
              </a>
              <a href="#solutions" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-sm text-[#9aa6c4] hover:text-white">
                Showcase
              </a>
              <a href="#ecosystem" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-sm text-[#9aa6c4] hover:text-white">
                Ecosystem
              </a>
              <Link to="/privacy" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-sm text-[#9aa6c4] hover:text-white">
                Security
              </Link>
              <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-sm font-semibold text-[#5df0a8]">
                Log In
              </Link>
            </div>
          )}

          <div className="hero-inner">
            <h1 className="hero-title" data-reveal style={{ '--rd': '60ms' } as CSSProperties}>
              Own Wealth,
              <br />
              Not <em>Spreadsheets</em>
            </h1>
            <p className="hero-sub" data-reveal style={{ '--rd': '180ms' } as CSSProperties}>
              Unify Indian Demat brokers, Slice &amp; HDFC bank PDFs, monthly SIPs, and crypto wallets — all in one AI-powered private wealth command center.
            </p>
            <div className="hero-actions" data-reveal style={{ '--rd': '300ms' } as CSSProperties}>
              <Link to="/register" className="btn btn-primary">
                <span>Start Free Right Now</span>
                <AscendIcon name="arrow" />
              </Link>
              <a href="#solutions" className="btn btn-outline">
                Explore Platform
              </a>
            </div>
          </div>

          <div id="ecosystem" className="logos" data-reveal style={{ '--rd': '420ms' } as CSSProperties}>
            <p className="logos-label">Connected to India&apos;s leading financial platforms</p>
            <div className="logos-row">
              {['Angel One', 'Zerodha', 'Groww', 'HDFC Bank', 'Slice', 'CoinDCX'].map((brand) => (
                <span key={brand} className="logo">
                  {brand}
                </span>
              ))}
            </div>
          </div>
        </header>

        {/* SECTION 2 · FEATURES */}
        <section className="section features" id="features">
          <div className="section-head">
            <span className="eyebrow" data-reveal>
              Everything in orbit
            </span>
            <h2 data-reveal style={{ '--rd': '80ms' } as CSSProperties}>
              One platform to run your entire net worth
            </h2>
            <p data-reveal style={{ '--rd': '160ms' } as CSSProperties}>
              Stop stitching spreadsheets together. WealthGuard unifies broker sync, bank PDF parsing, and AI intelligence into one glass surface.
            </p>
          </div>

          <div className="feature-grid">
            {FEATURES.map((f, idx) => (
              <div
                key={f.title}
                className="ascend-card"
                data-reveal
                style={{ '--rd': `${idx * 90}ms` } as CSSProperties}
              >
                <div className="card-icon">
                  <AscendIcon name={f.icon} />
                </div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 3 · SHOWCASE + STATS */}
        <section className="section showcase" id="solutions">
          <div className="showcase-grid">
            <div className="showcase-copy">
              <span className="eyebrow" data-reveal>
                Built for momentum
              </span>
              <h2 data-reveal style={{ '--rd': '90ms' } as CSSProperties}>
                See your entire net worth move in real time
              </h2>
              <p data-reveal style={{ '--rd': '180ms' } as CSSProperties}>
                Every rupee, every holding, every SIP — rendered live. WealthGuard gives you the altitude to spot overspending and the clarity to compound faster.
              </p>
              <div data-reveal style={{ '--rd': '270ms' } as CSSProperties}>
                <Link to="/register" className="btn btn-primary">
                  <span>Open Dashboard</span>
                  <AscendIcon name="arrow" />
                </Link>
              </div>
            </div>

            <div className="dashboard" data-reveal style={{ '--rd': '160ms' } as CSSProperties}>
              <div className="dash-top">
                <span>Net Worth · Dec 2026</span>
                <span className="dash-live">
                  <span className="dash-live-dot" />
                  <span>Live</span>
                </span>
              </div>

              <div className="dash-bars">
                {BAR_HEIGHTS.map((pct, i) => (
                  <div
                    key={i}
                    className="dash-bar"
                    style={{
                      height: `${pct}%`,
                      animationDelay: `${i * 90}ms`,
                    }}
                  />
                ))}
              </div>

              <div className="dash-rows">
                {FUNNEL_ROWS.map((row) => (
                  <div key={row.label} className="dash-row">
                    <span>{row.label}</span>
                    <div className="dash-track">
                      <div
                        className="dash-fill"
                        style={{ '--w': row.pct } as CSSProperties}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="stats">
            {STATS.map((s, idx) => (
              <div
                key={s.label}
                className="stat"
                data-reveal
                style={{ '--rd': `${idx * 80}ms` } as CSSProperties}
              >
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 4 · CTA + FOOTER */}
        <section className="section cta" id="cta">
          <div className="cta-card">
            <span className="eyebrow" data-reveal style={{ '--rd': '60ms' } as CSSProperties}>
              Ready when you are
            </span>
            <h2 data-reveal style={{ '--rd': '140ms' } as CSSProperties}>
              Put your wealth on a new trajectory
            </h2>
            <p data-reveal style={{ '--rd': '220ms' } as CSSProperties}>
              Launch in under a minute. Zero hidden fees. Connect your Indian banks, Demat brokers, and AI wealth copilot in one private vault.
            </p>
            <div className="hero-actions" data-reveal style={{ '--rd': '300ms', marginTop: 0 } as CSSProperties}>
              <Link to="/register" className="btn btn-primary">
                <span>Start Free Right Now</span>
                <AscendIcon name="arrow" />
              </Link>
              <Link to="/login" className="btn btn-outline">
                Sign In
              </Link>
            </div>
          </div>

          <footer className="footer">
            <div className="footer-brand space-y-3 max-w-xs">
              <BrandLogo size="sm" badge="Private" />
              <p className="text-sm text-[#9aa6c4]">
                The private wealth command center for ambitious Indian investors. © {year} WealthGuard AI.
              </p>
            </div>
            <div className="footer-cols">
              <div className="footer-col">
                <h4>Product</h4>
                <a href="#features">Features</a>
                <a href="#solutions">Showcase</a>
                <a href="#ecosystem">Ecosystem</a>
              </div>
              <div className="footer-col">
                <h4>Workspace</h4>
                <Link to="/register">Create Account</Link>
                <Link to="/login">Sign In</Link>
                <Link to="/dashboard">Dashboard</Link>
              </div>
              <div className="footer-col">
                <h4>Legal</h4>
                <Link to="/privacy">Privacy Policy</Link>
                <Link to="/terms">Terms</Link>
                <Link to="/cookies">Cookies</Link>
              </div>
            </div>
          </footer>
        </section>

        <LegalFooter />
      </div>
    </div>
  )
}

export default Landing
