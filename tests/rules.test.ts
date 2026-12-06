import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STAGES,
  createInitialRunStats,
  updateSyndicateAI,
  type EnemyEntity,
  type DroneStrikeTelegraph,
  type HazardEntity,
} from '../src/game/rules.ts';

function makeEnemy(overrides: Partial<EnemyEntity> = {}): EnemyEntity {
  return {
    id: 'enemy_1',
    type: 'interceptor',
    x: 0,
    z: 0,
    lane: 0,
    targetLane: 0,
    speed: 30,
    health: 100,
    maxHealth: 100,
    telegraphTimer: 0,
    telegraphDuration: 0.7,
    isAttacking: false,
    attackCooldown: 0,
    stunTimer: 0,
    width: 2.2,
    length: 4.6,
    ...overrides,
  };
}

test('createInitialRunStats initializes all metrics to zero or null', () => {
  const stats = createInitialRunStats();
  assert.deepEqual(stats, {
    score: 0,
    distanceTraveled: 0,
    topSpeedMph: 0,
    best0to60: null,
    syndicateNeutralized: 0,
    nearMissCount: 0,
    thrusterTimeUsed: 0,
    damageTaken: 0,
    timeElapsed: 0,
  });
});

test('STAGES define 4 valid escalating sectors with Endless Protocol at stage 4', () => {
  assert.equal(STAGES.length, 4);
  assert.deepEqual(
    STAGES.map((s) => s.id),
    [1, 2, 3, 4],
  );
  assert.ok(STAGES[0].targetDistance > 0);
  assert.ok(STAGES[1].targetDistance > STAGES[0].targetDistance);
  assert.ok(STAGES[2].targetDistance > STAGES[1].targetDistance);
  assert.equal(STAGES[3].targetDistance, 0);

  for (const stage of STAGES) {
    assert.ok(stage.enemySpawnRate > 0);
    assert.ok(stage.maxEnemies > 0);
    assert.ok(stage.allowedTypes.length > 0);
    assert.ok(stage.hazardFrequency >= 0 && stage.hazardFrequency <= 1);
    assert.ok(stage.target0to60Time > 0);
  }
});

test('interceptor steers toward player lane, surges from behind, and fires telegraph warning', () => {
  const telegraphed: string[] = [];
  const interceptor = makeEnemy({
    id: 'int_1',
    type: 'interceptor',
    x: 2.5,
    z: -20,
    speed: 25,
  });

  const { updatedEnemies } = updateSyndicateAI(
    [interceptor],
    [],
    [],
    0,
    0,
    40,
    0.1,
    (type) => telegraphed.push(type),
  );

  assert.equal(updatedEnemies.length, 1);
  assert.ok(updatedEnemies[0].x < 2.5, 'Interceptor should move closer to player x=0');
  assert.ok(updatedEnemies[0].speed > 40, 'Interceptor behind player should surge faster than player');
  assert.ok(updatedEnemies[0].telegraphTimer > 0, 'Interceptor in close pursuit lane should enter telegraph');
  assert.deepEqual(telegraphed, ['interceptor']);
});

test('interceptor surges forward and sets cooldown when telegraph timer expires', () => {
  const interceptor = makeEnemy({
    id: 'int_surge',
    type: 'interceptor',
    x: 0,
    z: -15,
    speed: 40,
    telegraphTimer: 0.05,
    attackCooldown: 0,
  });

  const { updatedEnemies } = updateSyndicateAI([interceptor], [], [], 0, 0, 50, 0.1);

  assert.equal(updatedEnemies.length, 1);
  assert.ok(updatedEnemies[0].telegraphTimer <= 0);
  assert.equal(updatedEnemies[0].speed, 74); // playerSpeed + 24
  assert.ok(Math.abs(updatedEnemies[0].attackCooldown - 2.9) < 1e-9);
});

test('enforcer blocks player lane and deploys shock_barrier hazard when within drop range', () => {
  const telegraphed: string[] = [];
  const enforcer = makeEnemy({
    id: 'enf_1',
    type: 'enforcer',
    x: 0,
    z: 20,
    speed: 35,
    width: 3.2,
    length: 6.2,
  });

  const { updatedHazards } = updateSyndicateAI(
    [enforcer],
    [],
    [],
    0,
    0,
    40,
    0.1,
    (type) => telegraphed.push(type),
  );

  assert.equal(updatedHazards.length, 1);
  assert.equal(updatedHazards[0].type, 'shock_barrier');
  assert.equal(updatedHazards[0].active, true);
  assert.equal(updatedHazards[0].z, 12); // enemy.z - 8
  assert.deepEqual(telegraphed, ['enforcer']);
});

test('drone paints orbital strike ahead of player and triggers detonation callback once on expiry', () => {
  const telegraphed: string[] = [];
  let detonationCount = 0;

  const drone = makeEnemy({
    id: 'drone_1',
    type: 'drone',
    x: 1,
    z: 10,
    speed: 35,
  });

  const step1 = updateSyndicateAI(
    [drone],
    [],
    [],
    0,
    0,
    40,
    0.1,
    (type) => telegraphed.push(type),
  );

  assert.deepEqual(telegraphed, ['drone']);
  assert.equal(step1.updatedStrikes.length, 1);
  const strike: DroneStrikeTelegraph = step1.updatedStrikes[0];
  assert.ok(strike.z >= 18, 'Strike should be painted ahead of player');
  assert.equal(strike.hasExploded, false);

  // Advance timer past 0.85s windup, then once more within the 0.25s post-explosion window
  strike.timer = 0.05;
  const step2 = updateSyndicateAI(
    [],
    [strike],
    [],
    0,
    0,
    40,
    0.1,
    undefined,
    () => {
      detonationCount += 1;
    },
  );
  assert.equal(detonationCount, 1);
  assert.equal(step2.updatedStrikes.length, 1);
  assert.equal(step2.updatedStrikes[0].hasExploded, true);

  // Detonation callback must not fire twice on the same strike
  const step3 = updateSyndicateAI(
    [],
    step2.updatedStrikes,
    [],
    0,
    0,
    40,
    0.1,
    undefined,
    () => {
      detonationCount += 1;
    },
  );
  assert.equal(detonationCount, 1);
  assert.equal(step3.updatedStrikes.length, 1);

  // Strike expires after timer <= -0.25
  const step4 = updateSyndicateAI([], step3.updatedStrikes, [], 0, 0, 40, 0.2);
  assert.equal(step4.updatedStrikes.length, 0);
});

test('EMP stunned enemies decelerate and suppress attacks', () => {
  const telegraphed: string[] = [];
  const stunnedEnforcer = makeEnemy({
    id: 'enf_stunned',
    type: 'enforcer',
    x: 0,
    z: 20,
    speed: 50,
    stunTimer: 2.0,
    attackCooldown: 0,
  });

  const { updatedEnemies, updatedHazards } = updateSyndicateAI(
    [stunnedEnforcer],
    [],
    [],
    0,
    0,
    40,
    0.1,
    (type) => telegraphed.push(type),
  );

  assert.equal(updatedEnemies.length, 1);
  assert.ok(updatedEnemies[0].stunTimer < 2.0);
  assert.ok(updatedEnemies[0].speed < 50, 'Stunned enemy should decelerate');
  assert.equal(updatedHazards.length, 0, 'Stunned enforcer must not deploy hazards');
  assert.equal(telegraphed.length, 0);
});

test('out-of-bounds enemies, defeated enemies, and inactive/distant hazards are culled', () => {
  const enemies: EnemyEntity[] = [
    makeEnemy({ id: 'too_far_behind', z: -165, health: 100 }),
    makeEnemy({ id: 'too_far_ahead', z: 225, health: 100 }),
    makeEnemy({ id: 'dead', z: 10, health: 0 }),
    makeEnemy({ id: 'in_bounds', z: 50, health: 40 }),
  ];

  const hazards: HazardEntity[] = [
    { id: 'h_inactive', type: 'shock_barrier', x: 0, z: 10, width: 3.5, length: 1.5, active: false },
    { id: 'h_far', type: 'shock_barrier', x: 0, z: 150, width: 3.5, length: 1.5, active: true },
    { id: 'h_keep', type: 'shock_barrier', x: 0, z: 40, width: 3.5, length: 1.5, active: true },
  ];

  const { updatedEnemies, updatedHazards } = updateSyndicateAI(enemies, [], hazards, 0, 0, 30, 0.1);

  assert.deepEqual(
    updatedEnemies.map((e) => e.id),
    ['in_bounds'],
  );
  assert.deepEqual(
    updatedHazards.map((h) => h.id),
    ['h_keep'],
  );
});
