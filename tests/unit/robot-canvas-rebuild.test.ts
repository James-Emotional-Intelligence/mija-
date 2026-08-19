import { describe, it, expect } from 'vitest';
import { getRobotRenderSize, ROBOT_LOGICAL_WIDTH, ROBOT_LOGICAL_HEIGHT } from '../../src/features/robot/robot-size';
import { DEFAULT_POSE } from '../../src/features/robot/canvas/robot-canvas-types';

describe('MIJA Robot V6 Full-Body Canvas Rebuild', () => {
  it('should maintain a strict 320 x 500 logical aspect ratio', () => {
    const ratio = ROBOT_LOGICAL_WIDTH / ROBOT_LOGICAL_HEIGHT;
    expect(ratio).toBe(0.64);
  });

  it('should return correct render sizes for desktop and mobile', () => {
    const desktopSize = getRobotRenderSize(1024, 1.0, 768);
    expect(desktopSize.height).toBe(246);
    expect(desktopSize.width).toBe(170);

    const mobileSize = getRobotRenderSize(390, 1.0, 768);
    expect(mobileSize.height).toBe(169);
    expect(mobileSize.width).toBe(117);
  });

  it('should scale size proportionally', () => {
    const scaledSize = getRobotRenderSize(1024, 0.8, 768);
    expect(scaledSize.height).toBe(197); // 246 * 0.8
    expect(scaledSize.width).toBe(136);
  });

  it('should contain all required new leg/pelvis parameters in the default pose', () => {
    expect(DEFAULT_POSE.leftHipRotation).toBeDefined();
    expect(DEFAULT_POSE.leftKneeRotation).toBeDefined();
    expect(DEFAULT_POSE.leftAnkleRotation).toBeDefined();
    expect(DEFAULT_POSE.rightHipRotation).toBeDefined();
    expect(DEFAULT_POSE.rightKneeRotation).toBeDefined();
    expect(DEFAULT_POSE.rightAnkleRotation).toBeDefined();
    expect(DEFAULT_POSE.pelvisOffsetY).toBeDefined();
    expect(DEFAULT_POSE.pelvisRotation).toBeDefined();
    expect(DEFAULT_POSE.leftFootGlow).toBeDefined();
    expect(DEFAULT_POSE.rightFootGlow).toBeDefined();
  });
});
