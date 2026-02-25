import { describe, it, expect } from 'vitest';
import { AuditStateMachine, AuditState } from '../src/core/state.js';

describe('State Machine', () => {
  it('starts in NOT_STARTED state', () => {
    const sm = new AuditStateMachine();
    expect(sm.state).toBe(AuditState.NOT_STARTED);
  });

  it('transitions NOT_STARTED → IN_PROGRESS', () => {
    const sm = new AuditStateMachine();
    sm.transition(AuditState.IN_PROGRESS);
    expect(sm.state).toBe(AuditState.IN_PROGRESS);
  });

  it('transitions IN_PROGRESS → IN_PROGRESS', () => {
    const sm = new AuditStateMachine();
    sm.transition(AuditState.IN_PROGRESS);
    sm.transition(AuditState.IN_PROGRESS);
    expect(sm.state).toBe(AuditState.IN_PROGRESS);
  });

  it('transitions IN_PROGRESS → COMPLETED', () => {
    const sm = new AuditStateMachine();
    sm.transition(AuditState.IN_PROGRESS);
    sm.transition(AuditState.COMPLETED);
    expect(sm.state).toBe(AuditState.COMPLETED);
  });

  it('transitions COMPLETED → NOT_STARTED', () => {
    const sm = new AuditStateMachine();
    sm.transition(AuditState.IN_PROGRESS);
    sm.transition(AuditState.COMPLETED);
    sm.transition(AuditState.NOT_STARTED);
    expect(sm.state).toBe(AuditState.NOT_STARTED);
  });

  it('rejects NOT_STARTED → COMPLETED', () => {
    const sm = new AuditStateMachine();
    expect(() => sm.transition(AuditState.COMPLETED)).toThrow('Invalid state transition');
  });

  it('rejects COMPLETED → IN_PROGRESS', () => {
    const sm = new AuditStateMachine();
    sm.transition(AuditState.IN_PROGRESS);
    sm.transition(AuditState.COMPLETED);
    expect(() => sm.transition(AuditState.IN_PROGRESS)).toThrow('Invalid state transition');
  });

  it('fires transition listeners', () => {
    const sm = new AuditStateMachine();
    const transitions: Array<{ from: AuditState; to: AuditState }> = [];
    sm.onTransition((from, to) => transitions.push({ from, to }));
    sm.transition(AuditState.IN_PROGRESS);
    expect(transitions).toEqual([{ from: AuditState.NOT_STARTED, to: AuditState.IN_PROGRESS }]);
  });

  it('canTransition returns correct boolean', () => {
    const sm = new AuditStateMachine();
    expect(sm.canTransition(AuditState.IN_PROGRESS)).toBe(true);
    expect(sm.canTransition(AuditState.COMPLETED)).toBe(false);
  });

  it('reset returns to NOT_STARTED', () => {
    const sm = new AuditStateMachine();
    sm.transition(AuditState.IN_PROGRESS);
    sm.reset();
    expect(sm.state).toBe(AuditState.NOT_STARTED);
  });
});
