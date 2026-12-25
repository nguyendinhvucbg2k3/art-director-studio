import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, RoundedBox, ContactShadows } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type {
  AgentId,
  AgentPose,
  AgentProfile,
  CameraPreset,
  StageId,
  StageState,
} from '../types/studio';
import { AgentCharacter } from './AgentCharacter';

interface StudioSceneProps {
  agents: AgentProfile[];
  stages: StageState[];
  activeStageId: StageId;
  selectedAgentId: AgentId | null;
  agentTargets: Partial<
    Record<AgentId, { pos: [number, number, number]; lookAt: [number, number, number]; pose: AgentPose; speech?: string }>
  >;
  cameraPreset: CameraPreset;
  onSelectAgent: (agentId: AgentId) => void;
}

function Plant({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.5, 16]} />
        <meshStandardMaterial color="#c97d5d" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.49, 0]}>
        <cylinderGeometry args={[0.21, 0.21, 0.04, 16]} />
        <meshStandardMaterial color="#59402e" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.045, 0.52, 8]} />
        <meshStandardMaterial color="#7b583e" roughness={0.8} />
      </mesh>
      <mesh position={[-0.14, 0.92, 0.06]} scale={[1.1, 0.7, 0.9]} castShadow>
        <sphereGeometry args={[0.24, 14, 12]} />
        <meshStandardMaterial color="#5e8d62" roughness={0.72} />
      </mesh>
      <mesh position={[0.16, 1.06, -0.04]} scale={[1.0, 0.75, 0.9]} castShadow>
        <sphereGeometry args={[0.22, 14, 12]} />
        <meshStandardMaterial color="#73a374" roughness={0.72} />
      </mesh>
      <mesh position={[0.0, 1.24, 0.04]} scale={[0.95, 0.85, 0.95]} castShadow>
        <sphereGeometry args={[0.21, 14, 12]} />
        <meshStandardMaterial color="#4e7853" roughness={0.75} />
      </mesh>
    </group>
  );
}

function WorkstationDesk({
  position,
  rotationY = 0,
  accentColor = '#d97757',
  dualMonitor = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  accentColor?: string;
  dualMonitor?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Warm oak tabletop */}
      <RoundedBox args={[1.9, 0.1, 0.95]} radius={0.04} smoothness={4} position={[0, 0.78, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#d9b991" roughness={0.62} />
      </RoundedBox>
      {/* 4 tapered wooden legs */}
      {[
        [-0.8, -0.34],
        [0.8, -0.34],
        [-0.8, 0.34],
        [0.8, 0.34],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.38, lz]} castShadow>
          <cylinderGeometry args={[0.042, 0.032, 0.76, 10]} />
          <meshStandardMaterial color="#b58d63" roughness={0.65} />
        </mesh>
      ))}
      {/* Desk mat */}
      <RoundedBox args={[1.0, 0.015, 0.5]} radius={0.01} position={[0, 0.838, 0.05]}>
        <meshStandardMaterial color={accentColor} roughness={0.85} />
      </RoundedBox>
      {/* Monitor(s) */}
      {dualMonitor ? (
        <>
          <group position={[-0.36, 1.15, -0.22]} rotation={[0, 0.18, 0]}>
            <RoundedBox args={[0.64, 0.42, 0.04]} radius={0.02} castShadow>
              <meshStandardMaterial color="#36302b" roughness={0.4} />
            </RoundedBox>
            <mesh position={[0, 0, 0.024]}>
              <planeGeometry args={[0.56, 0.34]} />
              <meshStandardMaterial color="#dff4f7" emissive="#6abec7" emissiveIntensity={0.42} />
            </mesh>
          </group>
          <group position={[0.36, 1.15, -0.22]} rotation={[0, -0.18, 0]}>
            <RoundedBox args={[0.64, 0.42, 0.04]} radius={0.02} castShadow>
              <meshStandardMaterial color="#36302b" roughness={0.4} />
            </RoundedBox>
            <mesh position={[0, 0, 0.024]}>
              <planeGeometry args={[0.56, 0.34]} />
              <meshStandardMaterial color="#f6e7d4" emissive="#e09a68" emissiveIntensity={0.38} />
            </mesh>
          </group>
        </>
      ) : (
        <group position={[0, 1.12, -0.22]}>
          <mesh position={[0, -0.19, 0]}>
            <boxGeometry args={[0.16, 0.2, 0.06]} />
            <meshStandardMaterial color="#a6a19b" roughness={0.4} metalness={0.3} />
          </mesh>
          <RoundedBox args={[0.72, 0.45, 0.04]} radius={0.025} castShadow>
            <meshStandardMaterial color="#3a332e" roughness={0.4} />
          </RoundedBox>
          <mesh position={[0, 0, 0.024]}>
            <planeGeometry args={[0.64, 0.37]} />
            <meshStandardMaterial color="#f7f2e8" emissive={accentColor} emissiveIntensity={0.18} />
          </mesh>
        </group>
      )}
      {/* Tiny coffee mug */}
      <mesh position={[0.68, 0.89, 0.16]} castShadow>
        <cylinderGeometry args={[0.065, 0.055, 0.12, 14]} />
        <meshStandardMaterial color="#faf5ec" roughness={0.5} />
      </mesh>
      {/* Cute little round stool */}
      <group position={[0, 0, 0.65]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.26, 0.24, 0.09, 18]} />
          <meshStandardMaterial color="#f2e6d5" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.21, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.07, 0.4, 12]} />
          <meshStandardMaterial color="#b58d63" roughness={0.65} />
        </mesh>
      </group>
    </group>
  );
}

function MoodboardWall() {
  const swatches = [
    { pos: [-0.95, 2.35, -4.64], color: '#d97757', size: [0.68, 0.84] },
    { pos: [-0.15, 2.45, -4.64], color: '#5d8c68', size: [0.76, 0.64] },
    { pos: [0.68, 2.38, -4.64], color: '#e6b15c', size: [0.64, 0.78] },
    { pos: [-0.62, 1.56, -4.64], color: '#f3e7d5', size: [0.95, 0.54] },
    { pos: [0.46, 1.62, -4.64], color: '#458e98', size: [0.82, 0.58] },
    { pos: [1.35, 2.02, -4.64], color: '#d98a96', size: [0.56, 0.92] },
  ];

  return (
    <group>
      {/* Cork board frame */}
      <RoundedBox args={[3.5, 1.9, 0.1]} radius={0.04} position={[0.15, 2.05, -4.74]} castShadow receiveShadow>
        <meshStandardMaterial color="#b3875a" roughness={0.72} />
      </RoundedBox>
      <mesh position={[0.15, 2.05, -4.68]}>
        <planeGeometry args={[3.26, 1.68]} />
        <meshStandardMaterial color="#d8bc93" roughness={0.95} />
      </mesh>
      {/* Pinned swatches & poster cards */}
      {swatches.map((s, idx) => (
        <group key={idx} position={[s.pos[0], s.pos[1], s.pos[2]]}>
          <mesh castShadow>
            <boxGeometry args={[s.size[0], s.size[1], 0.02]} />
            <meshStandardMaterial color="#fffdf9" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.04, 0.013]}>
            <planeGeometry args={[s.size[0] - 0.12, s.size[1] - 0.18]} />
            <meshStandardMaterial color={s.color} roughness={0.68} />
          </mesh>
          {/* Little wooden pin */}
          <mesh position={[0, s.size[1] / 2 - 0.05, 0.03]}>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshStandardMaterial color="#c95b45" roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function PendantLamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 1.8, 8]} />
        <meshStandardMaterial color="#4a3f37" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0]} castShadow>
        <coneGeometry args={[0.42, 0.34, 24, 1, true]} />
        <meshStandardMaterial color="#e8dcc8" side={THREE.DoubleSide} roughness={0.65} />
      </mesh>
      <mesh position={[0, -0.08, 0]}>
        <sphereGeometry args={[0.1, 14, 12]} />
        <meshStandardMaterial color="#fff2c9" emissive="#ffd27d" emissiveIntensity={1.6} />
      </mesh>
    </group>
  );
}

function StudioBookshelf() {
  const bookColors = ['#d97757', '#5d8c68', '#e0a458', '#458e98', '#bf6476', '#e8dfd1', '#5c6b7a'];
  return (
    <group position={[-4.58, 0, -0.2]} rotation={[0, Math.PI / 2, 0]}>
      <RoundedBox args={[2.1, 2.55, 0.45]} radius={0.04} position={[0, 1.28, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#c69d71" roughness={0.7} />
      </RoundedBox>
      {[0.65, 1.28, 1.92].map((y, row) => (
        <group key={row} position={[0, y, 0.05]}>
          <mesh position={[0, -0.18, 0]}>
            <boxGeometry args={[1.9, 0.06, 0.42]} />
            <meshStandardMaterial color="#b08558" roughness={0.7} />
          </mesh>
          {bookColors.slice(0, 5 + (row % 2)).map((c, idx) => (
            <mesh
              key={idx}
              position={[-0.75 + idx * 0.23, 0.03 + (idx % 2) * 0.03, 0.04]}
              castShadow
            >
              <boxGeometry args={[0.14, 0.34 + (idx % 3) * 0.05, 0.24]} />
              <meshStandardMaterial color={c} roughness={0.62} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function CameraRig({
  preset,
  followTarget,
}: {
  preset: CameraPreset;
  followTarget: [number, number, number];
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const desiredCamPos = useRef(new THREE.Vector3(10.5, 9.2, 11.2));
  const desiredTarget = useRef(new THREE.Vector3(0, 0.85, 0));
  const isAnimating = useRef(false);

  useEffect(() => {
    if (preset === 'overview') {
      desiredCamPos.current.set(10.5, 9.2, 11.2);
      desiredTarget.current.set(0, 0.75, 0);
    } else if (preset === 'review') {
      desiredCamPos.current.set(4.6, 5.2, 6.2);
      desiredTarget.current.set(0, 0.9, 0.3);
    } else {
      desiredCamPos.current.set(followTarget[0] + 4.4, 4.9, followTarget[2] + 5.4);
      desiredTarget.current.set(followTarget[0], 0.95, followTarget[2]);
    }
    isAnimating.current = true;
  }, [preset, followTarget[0], followTarget[1], followTarget[2]]);

  useFrame(() => {
    if (!controlsRef.current || !isAnimating.current) return;
    camera.position.lerp(desiredCamPos.current, 0.075);
    controlsRef.current.target.lerp(desiredTarget.current, 0.075);
    controlsRef.current.update();
    if (camera.position.distanceTo(desiredCamPos.current) < 0.06) {
      isAnimating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={5.5}
      maxDistance={21}
      minPolarAngle={0.42}
      maxPolarAngle={Math.PI / 2.22}
      onStart={() => {
        isAnimating.current = false;
      }}
    />
  );
}

export function StudioScene({
  agents,
  stages,
  activeStageId,
  selectedAgentId,
  agentTargets,
  cameraPreset,
  onSelectAgent,
}: StudioSceneProps) {
  const activeStage = stages.find((s) => s.id === activeStageId);
  const followTarget: [number, number, number] =
    activeStage && agentTargets[activeStage.agentId]
      ? agentTargets[activeStage.agentId]!.pos
      : [0, 0, 0];

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [10.5, 9.2, 11.2], fov: 36 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.06 }}
    >
      <color attach="background" args={['#f4ede2']} />
      <fog attach="fog" args={['#f4ede2', 20, 42]} />

      {/* Warm cozy studio lighting */}
      <ambientLight intensity={0.78} color="#fff7eb" />
      <hemisphereLight args={['#fffaf0', '#d8c3a5', 0.55]} />
      <directionalLight
        position={[9, 14, 10]}
        intensity={1.35}
        color="#fff3dc"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0004}
      />
      <pointLight position={[0, 3.6, 0.2]} intensity={1.1} distance={9} color="#ffe0ad" />

      {/* Isometric Room Plinth & Cozy Hardwood Floor */}
      <group>
        <RoundedBox args={[10.4, 0.52, 9.8]} radius={0.14} smoothness={4} position={[0, -0.26, 0]} receiveShadow>
          <meshStandardMaterial color="#d2b48f" roughness={0.76} />
        </RoundedBox>
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10.0, 9.4]} />
          <meshStandardMaterial color="#ead5b7" roughness={0.78} />
        </mesh>

        {/* Subtle floor plank lines */}
        {Array.from({ length: 10 }).map((_, i) => (
          <mesh key={i} position={[0, 0.008, -4.1 + i * 0.92]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[9.9, 0.025]} />
            <meshBasicMaterial color="#c9ab84" transparent opacity={0.35} />
          </mesh>
        ))}

        {/* Cutaway Back Wall & Left Wall */}
        <RoundedBox args={[10.4, 3.9, 0.36]} radius={0.08} position={[0, 1.95, -4.92]} receiveShadow castShadow>
          <meshStandardMaterial color="#fbf6ee" roughness={0.92} />
        </RoundedBox>
        <RoundedBox args={[0.36, 3.9, 9.8]} radius={0.08} position={[-5.02, 1.95, 0]} receiveShadow castShadow>
          <meshStandardMaterial color="#f5ede1" roughness={0.92} />
        </RoundedBox>

        {/* Baseboards */}
        <mesh position={[0, 0.14, -4.72]}>
          <boxGeometry args={[9.9, 0.28, 0.08]} />
          <meshStandardMaterial color="#d8c0a0" roughness={0.75} />
        </mesh>
        <mesh position={[-4.82, 0.14, 0]}>
          <boxGeometry args={[0.08, 0.28, 9.3]} />
          <meshStandardMaterial color="#d8c0a0" roughness={0.75} />
        </mesh>

        {/* Sunlit Arched Studio Window on Left Wall */}
        <group position={[-4.81, 2.05, -2.55]} rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <boxGeometry args={[1.55, 1.85, 0.08]} />
            <meshStandardMaterial color="#d5b895" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.045]}>
            <planeGeometry args={[1.34, 1.64]} />
            <meshBasicMaterial color="#fff8e3" />
          </mesh>
          <mesh position={[0, 0, 0.055]}>
            <boxGeometry args={[1.34, 0.06, 0.02]} />
            <meshStandardMaterial color="#d5b895" />
          </mesh>
          <mesh position={[0, 0, 0.055]}>
            <boxGeometry args={[0.06, 1.64, 0.02]} />
            <meshStandardMaterial color="#d5b895" />
          </mesh>
        </group>

        {/* Moodboard Wall */}
        <MoodboardWall />

        {/* Bookshelf */}
        <StudioBookshelf />

        {/* Cozy Central Round Rug */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0.25]} receiveShadow>
          <circleGeometry args={[2.55, 48]} />
          <meshStandardMaterial color="#f2e6d5" roughness={0.95} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.017, 0.25]}>
          <ringGeometry args={[2.22, 2.34, 48]} />
          <meshStandardMaterial color="#d97757" roughness={0.9} transparent opacity={0.45} />
        </mesh>

        {/* Central Director Review Table */}
        <group position={[0, 0, 0.25]}>
          <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.18, 1.12, 0.1, 36]} />
            <meshStandardMaterial color="#e3c59e" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.35, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.38, 0.7, 20]} />
            <meshStandardMaterial color="#b3885c" roughness={0.65} />
          </mesh>
          {/* Glowing Creative Director review mat */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.775, 0]}>
            <circleGeometry args={[0.76, 32]} />
            <meshStandardMaterial
              color="#fffaf0"
              emissive="#f2b88b"
              emissiveIntensity={stages.some((s) => s.status === 'waiting_approval') ? 0.32 : 0.06}
              roughness={0.85}
            />
          </mesh>
          {/* Tiny Pantone fan deck & sketch pad on table */}
          <mesh position={[-0.22, 0.8, 0.12]} rotation={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[0.38, 0.03, 0.26]} />
            <meshStandardMaterial color="#5d8c68" roughness={0.7} />
          </mesh>
          <mesh position={[0.26, 0.8, -0.14]} rotation={[0, -0.45, 0]} castShadow>
            <boxGeometry args={[0.42, 0.025, 0.3]} />
            <meshStandardMaterial color="#ffffff" roughness={0.8} />
          </mesh>
        </group>

        {/* 6 Agent Workstations */}
        <WorkstationDesk position={[-3.4, 0, -3.55]} accentColor="#d97757" />
        <WorkstationDesk position={[3.3, 0, -3.45]} accentColor="#d89b48" />
        <WorkstationDesk position={[4.1, 0, 1.4]} rotationY={-Math.PI / 2} accentColor="#458e98" dualMonitor />
        <WorkstationDesk position={[-4.0, 0, 1.5]} rotationY={Math.PI / 2} accentColor="#5c6b7a" />
        <WorkstationDesk position={[-1.9, 0, 3.85]} rotationY={Math.PI} accentColor="#bf6476" />

        {/* Pendant Lamps */}
        <PendantLamp position={[0, 3.55, 0.25]} />
        <PendantLamp position={[-3.3, 3.55, -3.3]} />
        <PendantLamp position={[3.3, 3.55, -3.3]} />

        {/* Lush Potted Plants */}
        <Plant position={[-4.1, 0, 3.6]} scale={1.08} />
        <Plant position={[4.05, 0, -3.85]} scale={1.15} />
        <Plant position={[4.15, 0, 3.55]} scale={0.95} />

        {/* Soft Studio Contact Shadows */}
        <ContactShadows position={[0, 0.01, 0]} opacity={0.28} scale={14} blur={2.4} far={5} color="#5a432e" />

        {/* All 6 Cute 3D Cartoon Agents in Active Department */}
        {agents.map((agent) => {
          const stage = stages.find((s) => s.id === agent.stageId);
          const target = agentTargets[agent.id] ?? {
            pos: agent.deskPos,
            lookAt: agent.deskLookAt,
            pose: 'idle' as AgentPose,
          };
          const isAwaitingApproval = stage?.status === 'waiting_approval';
          return (
            <AgentCharacter
              key={agent.id}
              agent={agent}
              targetPos={target.pos}
              lookAtPos={target.lookAt}
              pose={target.pose}
              speech={target.speech}
              isAwaitingApproval={isAwaitingApproval}
              isSelected={selectedAgentId === agent.id}
              onSelect={() => onSelectAgent(agent.id)}
            />
          );
        })}
      </group>

      <CameraRig preset={cameraPreset} followTarget={followTarget} />
    </Canvas>
  );
}
