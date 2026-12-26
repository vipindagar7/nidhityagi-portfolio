"use client"

import { useEffect, useMemo, useRef } from "react"
import { Environment, Lightformer } from "@react-three/drei"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"

export type PenState = {
  /** Tip position in pixels from the top left of the hero. */
  x: number
  y: number
  /** -1 to 1: which way it is being pushed. */
  lean: number
  ready: boolean
  invalidate: (() => void) | null
}

/* All sizes are in CSS pixels: the camera is orthographic and one unit is one pixel. */
const LENGTH = 330
const APOTHEM = 9.4
const TAPER = 0.2
const LEAD = 13

/** Distance from the axis to the flat side of a hexagon at a given angle. */
const hexRadius = (angle: number) => {
  const sixth = Math.PI / 3
  const a = ((angle % sixth) + sixth) % sixth
  return Math.min(APOTHEM / Math.cos(a - sixth / 2), APOTHEM * 1.1)
}

/** A hexagonal prism sharpened to a cone, which gives real pencils their scalloped edge. */
function pencilGeometry() {
  const around = 96
  const rows = [
    ...Array.from({ length: 70 }, (_, i) => (i / 69) * 62),
    ...Array.from({ length: 24 }, (_, i) => 62 + ((i + 1) / 24) * (LENGTH - 64)),
    LENGTH - 1,
    LENGTH,
  ]
  const position: number[] = []
  const index: number[] = []
  rows.forEach((z, j) => {
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2
      const cone = 1.1 + z * TAPER
      let r = Math.min(hexRadius(a), cone)
      if (z > LENGTH - 1.5) r -= (z - LENGTH + 1.5) * 1.2
      position.push(Math.cos(a) * r, Math.sin(a) * r, z)
      if (j && i < around) {
        const p = j * (around + 1) + i
        const q = p - around - 1
        index.push(q, q + 1, p, q + 1, p + 1, p)
      }
    }
  })
  const end = position.length / 3
  position.push(0, 0, LENGTH)
  const ring = (rows.length - 1) * (around + 1)
  for (let i = 0; i < around; i++) index.push(ring + i, ring + i + 1, end)
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function pencilMaterial() {
  const uniforms = { uLead: { value: new THREE.Color("#1d2a80") } }
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.25, envMapIntensity: 0.75 })
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = ("varying vec3 vP;\n" + shader.vertexShader).replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n vP = position;",
    )
    shader.fragmentShader = (
      /* glsl */ `
      varying vec3 vP;
      uniform vec3 uLead;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f);
        return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float sharpened() {
        float a = mod(atan(vP.y, vP.x), 1.0471976);
        float hexR = min(${APOTHEM.toFixed(2)} / cos(a - 0.5235988), ${(APOTHEM * 1.1).toFixed(3)});
        float cone = 1.1 + vP.z * ${TAPER.toFixed(3)};
        return 1.0 - smoothstep(-0.12, 0.12, cone - hexR);
      }
      ` + shader.fragmentShader
    )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `
        #include <color_fragment>
        float bare = sharpened();
        float ang = atan(vP.y, vP.x);
        vec3 paint = vec3(0.028, 0.075, 0.42);
        paint = mix(paint, vec3(0.83, 0.55, 0.14), step(${(LENGTH - 38).toFixed(1)}, vP.z));
        paint = mix(paint, vec3(0.78, 0.045, 0.18), step(${(LENGTH - 33).toFixed(1)}, vP.z));
        float grain = vn(vec2(ang * 9.0, vP.z * 0.12)) * 0.6 + vn(vec2(ang * 30.0, vP.z * 0.3)) * 0.4;
        vec3 wood = mix(vec3(0.62, 0.36, 0.17), vec3(0.88, 0.63, 0.37), grain);
        float lead = 1.0 - smoothstep(${LEAD.toFixed(1)}, ${(LEAD + 1.2).toFixed(1)}, vP.z + vn(vec2(ang * 3.0, 1.0)) * 1.5);
        diffuseColor.rgb = mix(paint, mix(wood, uLead, lead), bare);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.8, bare);",
      )
  }
  return m
}

const REST = new THREE.Vector3(0.56, 0.6, 0.57).normalize()
const Z = new THREE.Vector3(0, 0, 1)

function Pencil({ pen, dark }: { pen: React.RefObject<PenState>; dark: boolean }) {
  const group = useRef<THREE.Group>(null)
  const light = useRef<THREE.DirectionalLight>(null)
  const geometry = useMemo(pencilGeometry, [])
  const material = useMemo(pencilMaterial, [])
  const { size, invalidate } = useThree()
  const dir = useMemo(() => new THREE.Vector3(), [])
  const target = useMemo(() => new THREE.Object3D(), [])

  useEffect(() => {
    const p = pen.current
    p.invalidate = invalidate
    invalidate()
    return () => {
      p.invalidate = null
    }
  }, [pen, invalidate])

  useEffect(() => invalidate(), [size, dark, invalidate])

  useFrame(() => {
    const g = group.current
    const l = light.current
    if (!g || !l) return
    const p = pen.current
    g.visible = p.ready
    const x = p.x - size.width / 2
    const y = size.height / 2 - p.y
    g.position.set(x, y, 1.2)
    // the top of the pencil trails a little behind the tip
    dir.copy(REST)
    dir.x -= p.lean * 0.16
    dir.y += Math.abs(p.lean) * 0.03
    // on narrow screens hold it more upright so it covers less
    if (size.width < 1024) dir.z += 0.55
    dir.normalize()
    g.quaternion.setFromUnitVectors(Z, dir)
    g.scale.setScalar(size.width < 1024 ? 0.72 : 1)
    target.position.set(x + 110, y + 60, 0)
    target.updateMatrixWorld()
    l.position.set(x + 110 - 260, y + 60 + 330, 520)
  })

  return (
    <>
      <directionalLight
        ref={light}
        target={target}
        intensity={dark ? 2.6 : 3}
        color="#fff7ea"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={6}
        shadow-bias={-0.002}
        shadow-camera-left={-330}
        shadow-camera-right={330}
        shadow-camera-top={330}
        shadow-camera-bottom={-330}
        shadow-camera-near={50}
        shadow-camera-far={1300}
      />
      <group ref={group} visible={false}>
        <mesh geometry={geometry} material={material} castShadow receiveShadow />
      </group>
    </>
  )
}

export default function HeroPencil({
  pen,
  dark,
  visible,
}: {
  pen: React.RefObject<PenState>
  dark: boolean
  visible: boolean
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <Canvas
        orthographic
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 2]}
        frameloop={visible ? "demand" : "never"}
        camera={{ position: [0, 0, 1000], near: 1, far: 2000, zoom: 1 }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
        style={{ pointerEvents: "none" }}
        aria-hidden="true"
      >
        <hemisphereLight args={["#ffffff", "#cfdcf2", 0.9]} />
        <Environment resolution={128} frames={1}>
          <color attach="background" args={["#aab4cc"]} />
          <Lightformer form="rect" intensity={4} position={[-3, 4, 4]} scale={[4, 1.4, 1]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={2} position={[4, 0, 5]} scale={[1, 5, 1]} target={[0, 0, 0]} />
        </Environment>
        <Pencil pen={pen} dark={dark} />
        <mesh receiveShadow>
          <planeGeometry args={[6000, 4000]} />
          <shadowMaterial color={dark ? "#050a33" : "#1a2a66"} opacity={dark ? 0.55 : 0.34} transparent />
        </mesh>
      </Canvas>
    </div>
  )
}
