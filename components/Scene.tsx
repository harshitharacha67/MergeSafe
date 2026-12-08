"use client";
import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { vertex, fragment } from "./shader";
import { state } from "@/lib/state";

function Mercury({ steps }: { steps: number }) {
  const gl = useThree((s) => s.gl);
  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, defines: { STEPS: steps }, depthWrite: false, depthTest: false,
    uniforms: { uRes: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2() }, uOff: { value: new THREE.Vector2() },
      uTime: { value: 0 }, uP: { value: 0 }, uSpin: { value: 0 }, uBurst: { value: 9 } },
  }), [steps]);
  const calm = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  useFrame((_, dt) => {
    const u = material.uniforms, k = 1 - Math.exp(-dt * 6); // frame-rate independent damping
    gl.getDrawingBufferSize(u.uRes.value);
    const z = 2.6; // approx. world units per screen unit at the droplet plane
    u.uMouse.value.lerp({ x: state.x * z, y: state.y * z } as THREE.Vector2, k);
    u.uSpin.value += (state.spin - u.uSpin.value) * k;
    u.uTime.value += calm ? 0 : dt;
    u.uP.value = state.progress;
    const wide = u.uRes.value.x > u.uRes.value.y;
    u.uOff.value.lerp({ x: wide ? state.side * 2.1 : 0, y: wide ? state.lift : 1.1 } as THREE.Vector2, k * 0.5);
    u.uBurst.value = state.burst += dt;
  });
  return <mesh frustumCulled={false} material={material}><planeGeometry args={[2, 2]} /></mesh>;
}

// Orbiting "records": one draw call for the whole cloud.
function Records({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => Float32Array.from({ length: count * 3 }, () => (Math.random() - 0.5) * 9), [count]);
  useFrame((_, dt) => {
    const p = ref.current!;
    p.rotation.y += dt * 0.05 + state.x * dt * 0.1;
    p.rotation.x = state.progress * 2;
    p.scale.setScalar(1.3 - Math.sin(state.progress * Math.PI) * 0.6);
  });
  return (
    <points ref={ref}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
      <pointsMaterial size={0.025} color="#c8ff2e" transparent opacity={0.6} depthWrite={false} />
    </points>
  );
}

// Record cards streaming past the camera: 90 instances, one draw call.
function Cards({ count }: { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4, r = 3.2 + (i % 7) * 0.45;
      const z = ((i * 0.37 + t * 0.35 + state.progress * 30) % 16) - 13;
      dummy.position.set(Math.cos(a) * r * 1.5, Math.sin(a) * r * 0.8, z);
      dummy.rotation.set(t * 0.2 + i, a + t * 0.3, state.progress * 6);
      dummy.updateMatrix();
      ref.current!.setMatrixAt(i, dummy.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry args={[0.55, 0.34, 0.02]} />
      <meshBasicMaterial color="#aeb8c4" wireframe transparent opacity={0.35} depthWrite={false} />
    </instancedMesh>
  );
}

// Gyroscope rings that travel with the mercury.
function Rings() {
  const ref = useRef<THREE.Group>(null);
  useFrame((s, dt) => {
    const g = ref.current!, wide = s.size.width > s.size.height, k = 1 - Math.exp(-dt * 3);
    g.position.x += ((wide ? state.side * 2.1 : 0) - g.position.x) * k;
    g.position.y += ((wide ? state.lift : 1.1) - g.position.y) * k;
    g.scale.setScalar(wide ? 1 : 0.55);
    g.children.forEach((c, i) => {
      c.rotation.x += dt * (0.2 + i * 0.12);
      c.rotation.y = state.progress * (6 + i * 3);
    });
  });
  return (
    <group ref={ref}>
      {[2, 2.35, 2.7].map((r, i) => (
        <mesh key={r} rotation={[i, i * 0.7, 0]}>
          <torusGeometry args={[r, 0.008, 6, 128]} />
          <meshBasicMaterial color={i === 1 ? "#c8ff2e" : "#8d97a5"} transparent opacity={0.6} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

export default function Scene() {
  const mobile = useMemo(() => matchMedia("(pointer: coarse)").matches, []);
  const [dpr, setDpr] = useState(mobile ? 0.7 : 1);
  return (
    <Canvas className="!fixed inset-0 -z-10" style={{ position: "fixed", height: "100lvh" }} dpr={dpr}>
      {/* Resolution is the main cost of ray marching, so it is what we scale. */}
      <PerformanceMonitor onDecline={() => setDpr(0.55)} onIncline={() => setDpr(mobile ? 0.8 : 1.25)} />
      <Mercury steps={mobile ? 40 : 64} />
      <Rings />
      <Cards count={mobile ? 40 : 90} />
      <Records count={mobile ? 250 : 700} />
    </Canvas>
  );
}
