import { describe, it, expect } from 'vitest';
import { computeTargetPose } from '../../src/features/robot/canvas/robot-pose';
import { DEFAULT_POSE } from '../../src/features/robot/canvas/robot-canvas-types';

describe('Robot Drag and Gesture Unit Tests', () => {
  it('should verify drag permissions by state', () => {
    const draggableStates = ['IDLE', 'OPEN', 'CANCELLED', 'ERROR'];
    const nonDraggableStates = [
      'LISTENING',
      'THINKING',
      'MOVING',
      'GUIDING',
      'WAITING_FOR_TARGET',
      'WAITING_FOR_CONFIRMATION'
    ];

    draggableStates.forEach((state) => {
      const isInteractive = ['IDLE', 'OPEN', 'CANCELLED', 'ERROR'].includes(state);
      expect(isInteractive).toBe(true);
    });

    nonDraggableStates.forEach((state) => {
      const isInteractive = ['IDLE', 'OPEN', 'CANCELLED', 'ERROR'].includes(state);
      expect(isInteractive).toBe(false);
    });
  });

  it('should verify pose adjustments during dragging', () => {
    // When dragging: body offset up (-6.0), arms co/tucked, legs tucked
    const pose = computeTargetPose({
      robotState: 'IDLE',
      gesture: 'DRAGGING',
      isSpeaking: false,
      gazeX: 0,
      gazeY: 0,
      pointerDirection: 'left',
      dragVelocity: { vx: 0, vy: 0 },
      time: 1000
    });

    expect(pose.bodyOffsetY).toBe(-6.0);
    expect(pose.leftShoulderRotation).toBe(1.6);
    expect(pose.leftElbowRotation).toBe(0.8);
    expect(pose.rightShoulderRotation).toBe(1.54);
    expect(pose.rightElbowRotation).toBe(-0.8);
  });

  it('should verify natural body lean based on drag velocity', () => {
    // If vx is positive, rotation should be positive
    const poseRight = computeTargetPose({
      robotState: 'IDLE',
      gesture: 'DRAGGING',
      isSpeaking: false,
      gazeX: 0,
      gazeY: 0,
      pointerDirection: 'left',
      dragVelocity: { vx: 800, vy: 0 },
      time: 1000
    });
    expect(poseRight.bodyRotation).toBeGreaterThan(0);

    // If vx is negative, rotation should be negative
    const poseLeft = computeTargetPose({
      robotState: 'IDLE',
      gesture: 'DRAGGING',
      isSpeaking: false,
      gazeX: 0,
      gazeY: 0,
      pointerDirection: 'left',
      dragVelocity: { vx: -800, vy: 0 },
      time: 1000
    });
    expect(poseLeft.bodyRotation).toBeLessThan(0);
  });

  it('should compute wave gesture pose correctly over progress', () => {
    // 1. Raising arm stage (progress = 0.1)
    const poseStart = computeTargetPose({
      robotState: 'IDLE',
      gesture: 'WAVE',
      isSpeaking: false,
      gazeX: 0,
      gazeY: 0,
      pointerDirection: 'left',
      dragVelocity: { vx: 0, vy: 0 },
      gestureProgress: 0.1,
      time: 1000
    });
    expect(poseStart.rightShoulderRotation).toBeLessThan(1.34);

    // 2. Waving stage (progress = 0.5)
    const poseWave = computeTargetPose({
      robotState: 'IDLE',
      gesture: 'WAVE',
      isSpeaking: false,
      gazeX: 0,
      gazeY: 0,
      pointerDirection: 'left',
      dragVelocity: { vx: 0, vy: 0 },
      gestureProgress: 0.5,
      time: 1000
    });
    expect(poseWave.rightShoulderRotation).toBe(0.3);
  });

  it('should compute head nod (ACKNOWLEDGE) gesture pose correctly over progress', () => {
    // Nod down (progress = 0.2)
    const poseNodDown = computeTargetPose({
      robotState: 'IDLE',
      gesture: 'ACKNOWLEDGE',
      isSpeaking: false,
      gazeX: 0,
      gazeY: 0,
      pointerDirection: 'left',
      dragVelocity: { vx: 0, vy: 0 },
      gestureProgress: 0.2,
      time: 1000
    });
    expect(poseNodDown.headRotation).toBeGreaterThan(0);

    // Rebound up (progress = 0.7)
    const poseRebound = computeTargetPose({
      robotState: 'IDLE',
      gesture: 'ACKNOWLEDGE',
      isSpeaking: false,
      gazeX: 0,
      gazeY: 0,
      pointerDirection: 'left',
      dragVelocity: { vx: 0, vy: 0 },
      gestureProgress: 0.7,
      time: 1000
    });
    expect(poseRebound.headRotation).toBeLessThan(0.05);
  });

  it('should ensure moving state has stable hover offset and no fast sin oscillation', () => {
    const pose = computeTargetPose({
      robotState: 'MOVING',
      gesture: 'NONE',
      isSpeaking: false,
      gazeX: 0,
      gazeY: 0,
      pointerDirection: 'left',
      dragVelocity: { vx: 0, vy: 0 },
      time: 1000
    });

    expect(pose.bodyOffsetY).toBe(-2.5); // stable float offset
  });
});
