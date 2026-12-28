"use client";
import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { small } from "@/lib/motion";

/** A cold softbox studio, rendered once into a reflection map. No image download. */
export function Studio({ turn = 0.35 }: { turn?: number }) {
  const scene = useThree((s) => s.scene);
  useFrame(({ pointer, clock }, dt) => {
    const e = scene.environmentRotation;
    const k = 1 - Math.exp(-dt * 3);
    e.y += (pointer.x * turn + Math.sin(clock.elapsedTime * 0.25) * 0.18 - e.y) * k;
    e.x += (-pointer.y * turn * 0.5 - e.x) * k;
  });
  return (
    <Environment resolution={small ? 256 : 512} frames={1}>
      <color attach="background" args={["#05090b"]} />
      <mesh scale={60}>
        <sphereGeometry args={[1, 32, 16]} />
        <meshBasicMaterial color="#0b161b" side={1} />
      </mesh>
      <Lightformer form="rect" intensity={7} color="#f2fbff" position={[-6, 3, 4]} scale={[1.6, 11, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={3.2} color="#a9dcec" position={[7, 1, 2]} scale={[2.4, 9, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={5} color="#ffffff" position={[0, 9, 1]} scale={[9, 2.4, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.1} color="#4d8496" position={[0, -8, 3]} scale={[12, 4, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={4} color="#dff4fb" position={[3, 2, -8]} scale={[1, 9, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={3} color="#dff4fb" position={[-4, 0, -8]} scale={[1.4, 7, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={2.6} color="#eefaff" position={[0, 3.4, 9]} scale={[26, 1.7, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.5} color="#9ccfde" position={[0, -2.2, 9]} scale={[26, 1.1, 1]} target={[0, 0, 0]} />
      <Lightformer form="ring" intensity={2.4} color="#ffffff" position={[2.5, 1.5, 9]} scale={2.2} target={[0, 0, 0]} />
    </Environment>
  );
}
