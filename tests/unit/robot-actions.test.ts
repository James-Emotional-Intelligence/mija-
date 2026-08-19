import { describe, it, expect } from 'vitest';
import { ROBOT_GUIDES, SELECTOR_REGISTRY, getSelector } from '../../src/features/robot/robot-page-registry';

describe('Robot Page & Selector Registry', () => {
  it('should have standard guides registered', () => {
    expect(ROBOT_GUIDES['teacher.attendance.basic']).toBeDefined();
    expect(ROBOT_GUIDES['teacher.ai-studio.create-material']).toBeDefined();
    expect(ROBOT_GUIDES['school.classes.create']).toBeDefined();
  });

  it('should map targetIds to stable DOM data attributes', () => {
    expect(getSelector('attendance.class-select')).toBe('[data-robot-id="attendance.class-select"]');
    expect(getSelector('ai-studio.generate')).toBe('[data-robot-id="ai-studio.generate"]');
    expect(getSelector('classes.submit-btn')).toBe('[data-robot-id="classes.submit-btn"]');
  });

  it('should return null for unregistered targets', () => {
    expect(getSelector('non.existent.target')).toBeNull();
  });

  it('should have valid steps inside registered guides', () => {
    const attendanceSteps = ROBOT_GUIDES['teacher.attendance.basic'].steps;
    expect(attendanceSteps.length).toBe(6);
    expect(attendanceSteps[0].targetId).toBe('attendance.class-select');
    expect(attendanceSteps[0].expectedInteraction).toBe('change');
  });
});
