import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { AgentPose, AgentProfile } from '../types/studio';

interface AgentCharacterProps {
  agent: AgentProfile;
  targetPos: [number, number, number];
  lookAtPos?: [number, number, number];
  pose: AgentPose;
  speech?: string;
  isAwaitingApproval?: boolean;
  isSelected?: boolean;
  onSelect: () => void;
}

const SKIN_COLOR = '#fde2cb';
const DARK_INK = '#2c221d';
const BLUSH_COLOR = '#f2a49c';

function lerpAngle(current: number, target: number, alpha: number) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

export function AgentCharacter({
  agent,
  targetPos,
  lookAtPos,
  pose,
  speech,
  isAwaitingApproval = false,
  isSelected = false,
  onSelect,
}: AgentCharacterProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);

  const [hovered, setHovered] = useState(false);

  // Use deterministic offset per agent so blinking and breathing feel natural & organic
  const seed = useRef(
    agent.id.charCodeAt(0) * 1.37 + agent.id.charCodeAt(1) * 0.91
  ).current;

  const currentPos = useRef(new THREE.Vector3(...agent.deskPos));
  const targetVec = useRef(new THREE.Vector3(...targetPos));
  targetVec.current.set(targetPos[0], targetPos[1], targetPos[2]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime + seed;

    if (!rootRef.current || !bodyRef.current || !headRef.current) return;

    // 1. Smooth walking movement to target position
    const toTarget = targetVec.current.clone().sub(currentPos.current);
    toTarget.y = 0;
    const dist = toTarget.length();
    const isMoving = dist > 0.06;

    if (isMoving) {
      const speed = 1.95;
      const step = Math.min(dist, speed * dt);
      toTarget.normalize();
      currentPos.current.addScaledVector(toTarget, step);
      const walkAngle = Math.atan2(toTarget.x, toTarget.z);
      rootRef.current.rotation.y = lerpAngle(rootRef.current.rotation.y, walkAngle, 0.14);
    } else if (lookAtPos) {
      const lookDx = lookAtPos[0] - currentPos.current.x;
      const lookDz = lookAtPos[2] - currentPos.current.z;
      if (Math.hypot(lookDx, lookDz) > 0.05) {
        const desired = Math.atan2(lookDx, lookDz);
        rootRef.current.rotation.y = lerpAngle(rootRef.current.rotation.y, desired, 0.1);
      }
    }

    rootRef.current.position.copy(currentPos.current);

    // 2. Cute bouncy walk / idle / working / presenting animations
    let bodyY = 0;
    let bodyTiltX = 0;
    let bodyScaleY = 1;
    let headTiltZ = 0;
    let headYaw = 0;
    let lArmX = 0;
    let rArmX = 0;
    let lArmZ = 0.28;
    let rArmZ = -0.28;
    let lLegX = 0;
    let rLegX = 0;

    if (isMoving) {
      const walkPhase = t * 11;
      bodyY = Math.abs(Math.sin(walkPhase)) * 0.11;
      bodyScaleY = 1 + Math.sin(walkPhase * 2) * 0.04;
      bodyTiltX = 0.08;
      lArmX = Math.sin(walkPhase) * 0.65;
      rArmX = -Math.sin(walkPhase) * 0.65;
      lLegX = -Math.sin(walkPhase) * 0.62;
      rLegX = Math.sin(walkPhase) * 0.62;
      headTiltZ = Math.sin(walkPhase) * 0.07;
    } else if (pose === 'presenting' || isAwaitingApproval) {
      const hopPhase = t * 4.4;
      bodyY = Math.max(0, Math.sin(hopPhase)) * 0.09;
      bodyScaleY = 1 + Math.sin(hopPhase) * 0.03;
      rArmZ = -2.45 + Math.sin(t * 7.5) * 0.25; // Friendly wave!
      rArmX = -0.25;
      lArmZ = 0.35;
      headTiltZ = Math.sin(t * 2.5) * 0.09;
      headYaw = Math.sin(t * 1.6) * 0.12;
    } else if (pose === 'celebrating') {
      bodyY = Math.abs(Math.sin(t * 8.2)) * 0.18;
      lArmZ = 2.4;
      rArmZ = -2.4;
      headTiltZ = Math.sin(t * 6) * 0.1;
    } else if (pose === 'working') {
      bodyY = Math.sin(t * 2.8) * 0.02;
      bodyTiltX = 0.1;
      lArmX = -0.85 + Math.sin(t * 9.5) * 0.14;
      rArmX = -0.85 + Math.cos(t * 9.5) * 0.14;
      headTiltZ = Math.sin(t * 1.9) * 0.08;
      headYaw = Math.sin(t * 1.1) * 0.15;
    } else if (pose === 'talking') {
      bodyY = Math.sin(t * 3.5) * 0.025;
      lArmX = -0.4 + Math.sin(t * 5.2) * 0.25;
      rArmX = -0.35 + Math.cos(t * 4.4) * 0.28;
      headTiltZ = Math.sin(t * 2.6) * 0.09;
    } else {
      // Natural calm idle breathing & occasional glance
      bodyY = Math.sin(t * 2.2) * 0.02;
      headYaw = Math.sin(t * 0.65) * 0.24;
      headTiltZ = Math.sin(t * 0.9) * 0.04;
    }

    bodyRef.current.position.y = bodyY;
    bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, bodyTiltX, 0.15);
    bodyRef.current.scale.set(1 / Math.sqrt(bodyScaleY), bodyScaleY, 1 / Math.sqrt(bodyScaleY));

    headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, headTiltZ, 0.12);
    headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, headYaw, 0.09);

    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, lArmX, 0.16);
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, rArmX, 0.16);
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, lArmZ, 0.16);
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, rArmZ, 0.16);
    }

    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, lLegX, 0.2);
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, rLegX, 0.2);
    }

    // 3. Natural eye blink every ~3.4 seconds
    const blinkCycle = (t * 0.85) % 3.2;
    const isBlinking = blinkCycle > 3.06;
    const eyeScaleY = isBlinking ? 0.12 : 1;
    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.scale.y = THREE.MathUtils.lerp(leftEyeRef.current.scale.y, eyeScaleY, 0.45);
      rightEyeRef.current.scale.y = THREE.MathUtils.lerp(rightEyeRef.current.scale.y, eyeScaleY, 0.45);
    }
  });

  return (
    <group
      ref={rootRef}
      position={agent.deskPos}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Subtle selection / hover floor ring */}
      {(isSelected || hovered || isAwaitingApproval) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.38, 0.49, 32]} />
          <meshBasicMaterial
            color={isAwaitingApproval ? '#d97757' : agent.color}
            transparent
            opacity={isAwaitingApproval ? 0.82 : isSelected ? 0.65 : 0.4}
          />
        </mesh>
      )}

      {/* Ground contact shadow disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[0.34, 24]} />
        <meshBasicMaterial color="#4a3928" transparent opacity={0.16} />
      </mesh>

      <group ref={bodyRef}>
        {/* Legs */}
        <group ref={leftLegRef} position={[-0.13, 0.24, 0]}>
          <mesh position={[0, -0.1, 0]} castShadow>
            <capsuleGeometry args={[0.085, 0.11, 8, 12]} />
            <meshStandardMaterial color="#4b423b" roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.18, 0.05]} castShadow>
            <sphereGeometry args={[0.095, 12, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>
        </group>
        <group ref={rightLegRef} position={[0.13, 0.24, 0]}>
          <mesh position={[0, -0.1, 0]} castShadow>
            <capsuleGeometry args={[0.085, 0.11, 8, 12]} />
            <meshStandardMaterial color="#4b423b" roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.18, 0.05]} castShadow>
            <sphereGeometry args={[0.095, 12, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>
        </group>

        {/* Cute rounded sweater torso */}
        <mesh position={[0, 0.47, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.25, 0.22, 12, 20]} />
          <meshStandardMaterial color={agent.color} roughness={0.62} />
        </mesh>

        {/* Cream collar / scarf detail */}
        <mesh position={[0, 0.67, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.19, 0.055, 10, 22]} />
          <meshStandardMaterial color="#faf3e8" roughness={0.7} />
        </mesh>

        {/* Arms */}
        <group ref={leftArmRef} position={[-0.27, 0.59, 0]}>
          <mesh position={[0, -0.13, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.14, 8, 12]} />
            <meshStandardMaterial color={agent.color} roughness={0.62} />
          </mesh>
          <mesh position={[0, -0.25, 0.01]} castShadow>
            <sphereGeometry args={[0.072, 12, 10]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.55} />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[0.27, 0.59, 0]}>
          <mesh position={[0, -0.13, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.14, 8, 12]} />
            <meshStandardMaterial color={agent.color} roughness={0.62} />
          </mesh>
          <mesh position={[0, -0.25, 0.01]} castShadow>
            <sphereGeometry args={[0.072, 12, 10]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.55} />
          </mesh>

          {/* Signature tiny hand prop */}
          {agent.propKind === 'brush' && (
            <group position={[0.02, -0.26, 0.12]} rotation={[0.7, 0, 0.2]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.018, 0.022, 0.34, 8]} />
                <meshStandardMaterial color="#b4845a" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.19, 0]}>
                <coneGeometry args={[0.04, 0.09, 10]} />
                <meshStandardMaterial color="#73d2de" emissive="#458e98" emissiveIntensity={0.4} />
              </mesh>
            </group>
          )}
          {agent.propKind === 'clipboard' && (
            <mesh position={[0, -0.24, 0.12]} rotation={[-0.35, 0.1, 0]} castShadow>
              <boxGeometry args={[0.18, 0.22, 0.025]} />
              <meshStandardMaterial color="#c9a57e" roughness={0.65} />
            </mesh>
          )}
          {agent.propKind === 'pencil' && (
            <mesh position={[0, -0.24, 0.1]} rotation={[0.8, 0, 0]} castShadow>
              <cylinderGeometry args={[0.018, 0.018, 0.28, 8]} />
              <meshStandardMaterial color="#f0b64d" roughness={0.5} />
            </mesh>
          )}
          {agent.propKind === 'palette' && (
            <mesh position={[0.02, -0.24, 0.11]} rotation={[0.2, 0.2, 0]} castShadow>
              <cylinderGeometry args={[0.11, 0.11, 0.02, 16]} />
              <meshStandardMaterial color="#efe3cc" roughness={0.7} />
            </mesh>
          )}
          {agent.propKind === 'tube' && (
            <mesh position={[0.02, -0.24, 0.1]} rotation={[0, 0, 0.45]} castShadow>
              <cylinderGeometry args={[0.042, 0.042, 0.28, 12]} />
              <meshStandardMaterial color="#f7e6ea" roughness={0.6} />
            </mesh>
          )}
          {agent.propKind === 'loupe' && (
            <group position={[0, -0.22, 0.14]} rotation={[0.2, 0, 0]}>
              <mesh>
                <torusGeometry args={[0.075, 0.015, 8, 16]} />
                <meshStandardMaterial color="#4c5763" roughness={0.4} metalness={0.4} />
              </mesh>
              <mesh position={[0, -0.1, 0]}>
                <cylinderGeometry args={[0.014, 0.014, 0.12, 8]} />
                <meshStandardMaterial color="#856242" roughness={0.6} />
              </mesh>
            </group>
          )}
        </group>

        {/* Oversized adorable chibi head */}
        <group ref={headRef} position={[0, 0.99, 0]}>
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[0.33, 28, 24]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.52} />
          </mesh>

          {/* Cute round ears */}
          <mesh position={[-0.31, -0.02, -0.02]} castShadow>
            <sphereGeometry args={[0.075, 14, 12]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.55} />
          </mesh>
          <mesh position={[0.31, -0.02, -0.02]} castShadow>
            <sphereGeometry args={[0.075, 14, 12]} />
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.55} />
          </mesh>

          {/* Soft rounded hair cap */}
          <mesh position={[0, 0.06, -0.04]} scale={[1.05, 1.0, 1.04]} castShadow>
            <sphereGeometry args={[0.318, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color={DARK_INK} roughness={0.68} />
          </mesh>

          {/* Glossy expressive eyes with catchlights */}
          <mesh ref={leftEyeRef} position={[-0.115, -0.01, 0.295]}>
            <sphereGeometry args={[0.042, 14, 12]} />
            <meshStandardMaterial color="#1f1916" roughness={0.18} />
          </mesh>
          <mesh ref={rightEyeRef} position={[0.115, -0.01, 0.295]}>
            <sphereGeometry args={[0.042, 14, 12]} />
            <meshStandardMaterial color="#1f1916" roughness={0.18} />
          </mesh>
          <mesh position={[-0.102, 0.008, 0.332]}>
            <sphereGeometry args={[0.013, 8, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0.128, 0.008, 0.332]}>
            <sphereGeometry args={[0.013, 8, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>

          {/* Warm cheek blush */}
          <mesh position={[-0.185, -0.075, 0.26]} rotation={[0, -0.45, 0]}>
            <circleGeometry args={[0.048, 16]} />
            <meshBasicMaterial color={BLUSH_COLOR} transparent opacity={0.58} />
          </mesh>
          <mesh position={[0.185, -0.075, 0.26]} rotation={[0, 0.45, 0]}>
            <circleGeometry args={[0.048, 16]} />
            <meshBasicMaterial color={BLUSH_COLOR} transparent opacity={0.58} />
          </mesh>

          {/* Tiny happy smile */}
          <mesh position={[0, -0.095, 0.305]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.042, 0.01, 8, 14, Math.PI]} />
            <meshStandardMaterial color="#7d4a3a" roughness={0.5} />
          </mesh>

          {/* Signature Head Accessories */}
          {agent.accessory === 'glasses' && (
            <group position={[0, -0.01, 0.315]}>
              <mesh position={[-0.115, 0, 0]}>
                <torusGeometry args={[0.068, 0.011, 8, 20]} />
                <meshStandardMaterial color="#8f5b3c" metalness={0.35} roughness={0.4} />
              </mesh>
              <mesh position={[0.115, 0, 0]}>
                <torusGeometry args={[0.068, 0.011, 8, 20]} />
                <meshStandardMaterial color="#8f5b3c" metalness={0.35} roughness={0.4} />
              </mesh>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.095, 0.016, 0.016]} />
                <meshStandardMaterial color="#8f5b3c" metalness={0.35} roughness={0.4} />
              </mesh>
            </group>
          )}

          {agent.accessory === 'beret' && (
            <group position={[0.04, 0.29, -0.02]} rotation={[0.12, 0, -0.18]}>
              <mesh scale={[1.15, 0.38, 1.1]} castShadow>
                <sphereGeometry args={[0.29, 20, 14]} />
                <meshStandardMaterial color="#5d8c68" roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[0.02, 0.02, 0.06, 8]} />
                <meshStandardMaterial color="#466b4f" roughness={0.7} />
              </mesh>
            </group>
          )}

          {agent.accessory === 'beanie' && (
            <group position={[0, 0.22, -0.02]}>
              <mesh castShadow>
                <sphereGeometry args={[0.31, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
                <meshStandardMaterial color="#d89b48" roughness={0.82} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
                <torusGeometry args={[0.29, 0.048, 10, 24]} />
                <meshStandardMaterial color="#f6e7c9" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.33, 0]} castShadow>
                <sphereGeometry args={[0.075, 12, 10]} />
                <meshStandardMaterial color="#f6e7c9" roughness={0.85} />
              </mesh>
            </group>
          )}

          {agent.accessory === 'goggles' && (
            <group position={[0, 0.18, 0.24]} rotation={[-0.45, 0, 0]}>
              <mesh position={[-0.12, 0, 0]}>
                <torusGeometry args={[0.078, 0.02, 10, 18]} />
                <meshStandardMaterial color="#2f5f66" roughness={0.35} />
              </mesh>
              <mesh position={[0.12, 0, 0]}>
                <torusGeometry args={[0.078, 0.02, 10, 18]} />
                <meshStandardMaterial color="#2f5f66" roughness={0.35} />
              </mesh>
              <mesh position={[-0.12, 0, 0.01]}>
                <circleGeometry args={[0.068, 16]} />
                <meshStandardMaterial color="#8ae1eb" emissive="#458e98" emissiveIntensity={0.45} />
              </mesh>
              <mesh position={[0.12, 0, 0.01]}>
                <circleGeometry args={[0.068, 16]} />
                <meshStandardMaterial color="#8ae1eb" emissive="#458e98" emissiveIntensity={0.45} />
              </mesh>
            </group>
          )}

          {agent.accessory === 'monocle' && (
            <group position={[0.115, -0.01, 0.315]}>
              <mesh>
                <torusGeometry args={[0.075, 0.012, 8, 20]} />
                <meshStandardMaterial color="#d4b16a" metalness={0.6} roughness={0.3} />
              </mesh>
            </group>
          )}

          {agent.accessory === 'headphones' && (
            <group>
              <mesh position={[0, 0.08, 0]} rotation={[0, 0, 0]}>
                <torusGeometry args={[0.34, 0.028, 10, 24, Math.PI]} />
                <meshStandardMaterial color="#bf6476" roughness={0.45} />
              </mesh>
              <mesh position={[-0.34, 0.0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.095, 0.095, 0.075, 16]} />
                <meshStandardMaterial color="#bf6476" roughness={0.45} />
              </mesh>
              <mesh position={[0.34, 0.0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.095, 0.095, 0.075, 16]} />
                <meshStandardMaterial color="#bf6476" roughness={0.45} />
              </mesh>
            </group>
          )}
        </group>
      </group>

      {/* Floating name tag / Speech bubble / HITL Approval Badge */}
      <Html position={[0, 1.56, 0]} zIndexRange={[10, 0]}>
        <div
          className="agent-tag-wrap"
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
        >
          {speech && <div className="agent-speech">{speech}</div>}
          <button
            type="button"
            className={`agent-badge ${isAwaitingApproval ? 'approval' : ''}`}
          >
            <span
              className="agent-badge-dot"
              style={{ background: isAwaitingApproval ? '#ffffff' : agent.color }}
            />
            {isAwaitingApproval ? `${agent.name} · Chờ duyệt!` : `${agent.name} · ${agent.shortRole}`}
          </button>
        </div>
      </Html>
    </group>
  );
}
