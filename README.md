# Apex Pursuit 3D

A high-speed 3D WebGL cyberpunk pursuit racing game (*Tesla Roadster: Apex Pursuit*) built with Three.js, React, TypeScript, and procedural Web Audio.

## Gameplay Overview

Pilot a Tri-Motor Plaid Roadster equipped with SpaceX cold-gas thrusters and an EMP disruptor down rain-slicked neon highway corridors while evading escalating Syndicate pursuit waves.

### Features
- **Vehicle Dynamics Simulation** (`src/game/physics.ts`): Electric motor torque curve, aerodynamic drag, active aero rear spoiler (downforce and airbrake), regenerative braking, bicycle-model lateral slip/drifting, dynamic pitch/roll weight transfer, battery thermal modeling, and 0–60 mph sprint telemetry.
- **Syndicate AI & Encounters** (`src/game/rules.ts`):
  - **Interceptor**: High-speed pursuit unit that matches lanes and telegraphs laser-guided ramming surges.
  - **Armored Enforcer**: Heavy road blocker that moves ahead of the player and deploys shock barriers.
  - **Skyline Drone**: Aerial pursuit unit that paints orbital pulse strike telegraphs along the road ahead.
- **4 Progressive Operations**:
  1. **Sector 7: Neon Highway** (2,500 m target)
  2. **Coastal Causeway Blockade** (4,000 m target)
  3. **Midnight Apex Extraction** (6,000 m target)
  4. **Endless Protocol** (infinite survival)
- **Customization & Cameras**: 5 chassis paint finishes and Chase, Hood, and Cockpit cameras plus a cinematic title turntable.
- **Zero External Asset Dependencies**: Procedural 3D geometries/textures (`three`) and real-time synthesized audio (`AudioContext`).

## Controls

| Key | Action |
| --- | --- |
| `W` / `ArrowUp` | Throttle |
| `S` / `ArrowDown` | Brake / Reverse |
| `A` / `D` or `ArrowLeft` / `ArrowRight` | Steer |
| `Shift` | SpaceX Cold-Gas Thruster Boost |
| `Space` | Handbrake / Drift |
| `E` | Deploy EMP Disruptor Shockwave |
| `C` | Cycle Camera View (`Chase` / `Hood` / `Cockpit`) |
| `M` | Mute / Unmute Audio |
| `Esc` / `P` | Pause / Resume |

## Tech Stack

- **3D Rendering**: Three.js (`WebGLRenderer`, ACES Filmic tone mapping, `RoomEnvironment` PMREM lighting)
- **UI & HUD**: React 19, Tailwind CSS v4, TypeScript
- **Audio**: Procedural Web Audio API synthesizer (`SoundEngine`)
- **Build & Tooling**: Vite 8, Node.js built-in test runner (`node --test`)

## Local Development

### Prerequisites
- Node.js 22+ (Node 24 recommended for native TypeScript type stripping in tests)
- npm

### Commands

```bash
# Install dependencies
npm install

# Start development server (http://localhost:3000)
npm run dev

# Typecheck
npm run lint

# Run unit tests (pure game logic & physics, no DOM required)
npm test

# Build production bundle to dist/
npm run build

# Preview production build
npm run preview
```

## Project Structure

```text
src/
  App.tsx                  # Root state orchestration & canvas lifecycle
  components/
    TitleScreen.tsx        # Paint customizer, stage selector, launch CTA
    GameHUD.tsx            # Low-occlusion telemetry HUD & EMP trigger
    StatusModals.tsx       # Pause, Victory, and Game Over modals
  game/
    physics.ts             # Vehicle dynamics & collision impulse model
    rules.ts               # Stage configs, scoring stats & Syndicate AI
    audio.ts               # Procedural Web Audio motor/thruster/synth engine
    three/
      carModel.ts          # Procedural 3D Roadster mesh & materials
      world.ts             # Looping neon highway, skyline, rain & FX
      engine.ts            # Main render loop, camera rig & input hub
tests/
  rules.test.ts            # Unit tests for Syndicate AI, stages, bounds & stats
  physics.test.ts          # Unit tests for vehicle dynamics, thrusters & collisions
```

## Security

This application runs purely on the client side and does not expose server secrets or API keys in the Vite bundle. See [SECURITY.md](SECURITY.md) for vulnerability reporting guidelines.

## License

Licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE) for full terms.
