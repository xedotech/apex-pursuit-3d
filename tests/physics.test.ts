import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialVehicleState,
  stepVehiclePhysics,
  applyCollisionImpulse,
  ROADSTER_CONSTANTS,
  type VehicleInputs,
} from '../src/game/physics.ts';

const emptyInputs: VehicleInputs = {
  throttle: 0,
  brake: 0,
  steer: 0,
  thruster: false,
  handbrake: false,
  emp: false,
};

test('createInitialVehicleState initializes at given spawn coordinates with full reserves', () => {
  const state = createInitialVehicleState(4, 12);
  assert.equal(state.x, 4);
  assert.equal(state.z, 12);
  assert.equal(state.speed, 0);
  assert.equal(state.thrusterGas, 100);
  assert.equal(state.hullIntegrity, 100);
  assert.equal(state.empCharge, 100);
  assert.equal(state.sprint0to60, null);
});

test('full throttle accelerates forward and records 0-60 mph sprint benchmark', () => {
  let state = createInitialVehicleState();
  const throttleInput: VehicleInputs = { ...emptyInputs, throttle: 1.0 };

  for (let i = 0; i < 60; i++) {
    state = stepVehiclePhysics(state, throttleInput, 0.05);
  }

  assert.ok(state.speed >= 26.8224, `Expected >= 60 mph (26.8224 m/s), got ${state.speed}`);
  assert.ok(state.sprint0to60 !== null && state.sprint0to60 > 0, '0-60 mph benchmark should be recorded');
  assert.equal(state.sprintActive, false, 'Sprint timer should stop once 60 mph is reached');
  assert.ok(state.totalDistance > 0, 'Total distance should increase');
});

test('SpaceX cold-gas thruster accelerates faster, consumes gas, and recharges when disengaged', () => {
  let normal = createInitialVehicleState();
  let boosted = createInitialVehicleState();

  for (let i = 0; i < 20; i++) {
    normal = stepVehiclePhysics(normal, { ...emptyInputs, throttle: 1.0 }, 0.05);
    boosted = stepVehiclePhysics(boosted, { ...emptyInputs, throttle: 1.0, thruster: true }, 0.05);
  }

  assert.ok(boosted.speed > normal.speed * 1.25);
  assert.ok(boosted.thrusterGas < 100 && boosted.thrusterGas >= 0);

  const gasAfterBoost = boosted.thrusterGas;
  boosted = stepVehiclePhysics(boosted, { ...emptyInputs, throttle: 1.0, thruster: false }, 0.05);
  assert.equal(boosted.thrusterActive, false);
  assert.ok(boosted.thrusterGas > gasAfterBoost, 'Thruster gas should recharge when inactive');
});

test('braking and thermal/EMP bounds stay clamped within valid ranges', () => {
  let state = createInitialVehicleState();
  state.speed = 45;
  state.empCharge = 20;
  state.batteryThermal = 99;

  for (let i = 0; i < 40; i++) {
    state = stepVehiclePhysics(state, { ...emptyInputs, brake: 1.0 }, 0.05);
  }

  assert.ok(state.speed < 20, `Expected strong deceleration from 45 m/s, got ${state.speed}`);
  assert.ok(state.batteryThermal >= 22 && state.batteryThermal <= 100);
  assert.ok(state.empCharge > 20 && state.empCharge <= 100);

  // Oversized dt is clamped to 0.05s and constants remain intact
  const dtClampedState = stepVehiclePhysics(createInitialVehicleState(), { ...emptyInputs, throttle: 1 }, 5.0);
  assert.ok(dtClampedState.speed < ROADSTER_CONSTANTS.MAX_FORWARD_SPEED);
});

test('handbrake and steering trigger drifting state at speed', () => {
  let state = createInitialVehicleState();
  state.speed = 28;

  for (let i = 0; i < 12; i++) {
    state = stepVehiclePhysics(state, { ...emptyInputs, steer: 0.85, handbrake: true }, 0.05);
  }

  assert.equal(state.isDrifting, true);
});

test('applyCollisionImpulse clamps speed >= -5 and hullIntegrity >= 0', () => {
  const state = createInitialVehicleState();
  state.speed = 10;

  applyCollisionImpulse(state, 1, 0, 10);

  assert.equal(state.speed, -5);
  assert.equal(state.hullIntegrity, 0);
  assert.ok(state.lateralVelocity > 0);
});
