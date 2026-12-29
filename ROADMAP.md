# Loom Aperture — 21 Development Phases

1. **Phase 1 — Canvas & Context Initialization**: Set up the 960×540 HTML5 Canvas, 2D rendering context, and DOM HUD bindings.
2. **Phase 2 — Delta-Time Game Loop**: `requestAnimationFrame` loop with clamped `dt` for frame-rate independent physics.
3. **Phase 3 — Input Manager**: Keyboard state tracking (`isDown`) and single-frame edge triggers (`wasPressed`) for `WASD`, `Arrows`, `Space`, `E`, `Shift`, and `R`.
4. **Phase 4 — Web Audio Procedural Synthesizer**: Zero-dependency Web Audio API sound effects for jumping, phase-shifting, collecting threads, hazards, and level completion.
5. **Phase 5 — Player Entity & Kinesthetic Physics**: Acceleration, friction, gravity, coyote time, and jump buffering.
6. **Phase 6 — AABB Collision Resolution**: Separate horizontal and vertical axis-aligned bounding-box sweeps against solid geometry.
7. **Phase 7 — Loom Aperture Phase-Shift**: Toggle between **Cyan** (`phase: 1`) and **Violet** (`phase: 2`) realities, dynamically enabling/disabling phase-locked platforms.
8. **Phase 8 — Smooth Camera System**: Lerp-based camera tracking with level boundary clamping and screen shake on phase-shift/impact.
9. **Phase 9 — Parallax Loom Grid**: Dynamic background grid that shifts with camera movement and tints to the active aperture phase.
10. **Phase 10 — Moving Platforms**: Horizontal patrol platforms with player velocity inheritance.
11. **Phase 11 — Luminous Thread Collectibles**: Bobbing golden threads with radial pickup detection.
12. **Phase 12 — Hazard System**: Static Void Spikes and patrolling Drones that trigger respawn on contact.
13. **Phase 13 — Particle System**: Gravity-affected particle bursts for jumps, phase-shifts, thread pickups, and respawns.
14. **Phase 14 — Loom Gate Exit**: Level exit portal that unlocks once all Luminous Threads in the level are collected.
15. **Phase 15 — Level Data Architecture**: Declarative level schema supporting platforms, moving platforms, threads, spikes, drones, and gates.
16. **Phase 16 — Level 1 ("The First Weave")**: Introductory level teaching movement, jumping, thread collection, and Cyan/Violet phase-shifting.
17. **Phase 17 — Level 2 ("Aperture Nexus")**: Advanced level combining moving platforms, patrol drones, and mid-air phase-shifts.
18. **Phase 18 — HUD Synchronization**: Live DOM updates for Level, Threads, Aperture Phase, and Elapsed Time.
19. **Phase 19 — Overlay & State Machine**: Title screen, level-complete transition, and victory screen with direct level selection.
20. **Phase 20 — Respawn & Quick Restart**: Instant `R` key restart and hazard respawn.
21. **Phase 21 — Final Polish**: Dashed ghost outlines for inactive phase platforms, directional player visor, and responsive layout.
