// State Machine per State Model in SPEC.
// States: NOT_STARTED, IN_PROGRESS, COMPLETED
// Invalid transitions are rejected with errors.

import { AuditState } from '../types.js';
export { AuditState };

type TransitionListener = (from: AuditState, to: AuditState) => void;

const VALID_TRANSITIONS: Readonly<Record<AuditState, readonly AuditState[]>> = {
  [AuditState.NOT_STARTED]: [AuditState.IN_PROGRESS],
  [AuditState.IN_PROGRESS]: [AuditState.IN_PROGRESS, AuditState.COMPLETED],
  [AuditState.COMPLETED]: [AuditState.NOT_STARTED],
};

export class AuditStateMachine {
  private _state: AuditState = AuditState.NOT_STARTED;
  private _listeners: TransitionListener[] = [];

  get state(): AuditState {
    return this._state;
  }

  canTransition(newState: AuditState): boolean {
    const allowed = VALID_TRANSITIONS[this._state];
    return allowed.includes(newState);
  }

  transition(newState: AuditState): void {
    if (!this.canTransition(newState)) {
      throw new Error(
        `Invalid state transition: ${this._state} → ${newState}`
      );
    }
    const prev = this._state;
    this._state = newState;
    this._listeners.forEach(fn => fn(prev, newState));
  }

  onTransition(fn: TransitionListener): () => void {
    this._listeners.push(fn);
    return () => {
      this._listeners = this._listeners.filter(l => l !== fn);
    };
  }

  reset(): void {
    this._state = AuditState.NOT_STARTED;
  }
}
