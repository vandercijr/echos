# ECHOS --- Project Definition

> **Where sound draws space.**

## 1. Project Overview

ECHOS is a computer adaptation of an original inclusive team sport
designed primarily for blind and low-vision athletes, though the
physical sport also envisions an open modality for sighted players.
The physical sport uses sound, touch, and floor vibrations as essential
sources of spatial information. The digital adaptation must preserve
that identity rather than turning the concept into a conventional
visually driven sports game.

The initial target is a 2D PC game that runs in a modern desktop web
browser. The game should be designed around audio-first interaction,
with visual rendering available as an additional representation of the
match.

The central design principle is:

**Sound is part of the gameplay system. It is not merely decoration or
background audio.**

The project should be developed incrementally, beginning with a playable
single-player prototype and leaving room for local multiplayer, AI
opponents, and online multiplayer in later phases.

## 2. Product Goals

### Primary goals

-   Create a playable digital version of ECHOS that communicates the
    original sport's rules and strategic identity.
-   Make core gameplay understandable and playable without relying
    exclusively on vision.
-   Represent the ball, players, arena boundaries, impacts, and
    important events through distinct and learnable audio cues.
-   Provide an optional visual representation for low-vision players,
    sighted players, spectators, and development/debugging.
-   Keep the game simulation deterministic and independent from
    rendering and audio systems.
-   Make the codebase modular and straightforward for future
    contributors and AI coding agents to understand.

### Non-goals for the first prototype

-   Photorealistic graphics or a fully 3D stadium.
-   Full simulation of physical floor vibration hardware.
-   Official competitive, Paralympic, or classification certification.
-   Online matchmaking, ranking systems, or accounts.
-   Complex commentary, broadcast production, or spectator tooling.

These may be considered after the core gameplay has been validated.

## 3. Original Sport: Rules and Identity

### 3.1 Arena

The physical sport uses an octagonal arena approximately 18 meters in
diameter. The octagonal shape was chosen to avoid tight corners and to
favor ball circulation and sound propagation. Each Resonance Totem is a
circular target approximately 1.5 meters in diameter.

For the digital game:

-   Represent the arena as an octagon in a top-down 2D view.
-   Use consistent world coordinates and dimensions, independent of
    screen resolution.
-   Include a center line that divides the two halves of the arena.
-   Place one Resonance Totem at each end of the arena.
-   Use arena boundaries as meaningful gameplay elements: players may
    intentionally use the sides to create indirect ball trajectories.
-   Keep collision geometry separate from visual decoration.

In the physical arena, LED rings around impact points represent
collisions as expanding light waves, allowing the audience to follow
player movement visually. The physical floor's acoustic wooden modules,
impact sensors, and tactile actuators can be represented digitally
through sound events and optional visual feedback (concentric wave
animations for impacts).

### 3.2 Teams and players

-   Two opposing teams.
-   Three players per team.
-   Each team attacks the opponent's Resonance Totem and defends its
    own.
-   Use clear team identities. The original visual language uses cyan
    and amber.
-   Player identity and position must be communicated through audio in
    the audio-first mode; color alone is never sufficient.

### 3.3 Ball --- Pulse Sphere

The Pulse Sphere is a dense rubber ball approximately the size of a
handball, with an electronic core that emits sound.

In the digital game, the ball must have:

-   A clear and recognizable sound signature.
-   Audio characteristics that communicate movement and relevant changes
    in state.
-   A physical position and velocity in the simulation.
-   Collision responses against players, arena boundaries, and Resonance
    Totems.
-   A sound event when it hits a target or boundary.

The sound should help players estimate the ball's direction, distance,
and movement. Avoid making the sound merely louder or quieter without a
meaningful relationship to the game state.

### 3.4 Match duration

-   Two periods of six minutes each.
-   The match ends after the second period.
-   The team with the highest score wins.
-   The prototype may provide a configurable accelerated match duration
    for development and testing, but the default rules should remain
    faithful to the original sport.

### 3.5 Movement and ball handling

-   Each team has three players.
-   A player may carry the ball for up to three steps before passing or
    throwing.
-   The ball may be rolled along the floor or bounced to teammates.
-   Throws above knee height are not allowed.
-   Players may use the arena sides to create indirect trajectories.

Translate these rules into explicit, testable simulation rules. The
digital implementation must define how a step is counted, how possession
is acquired, and what happens when a player exceeds the allowed number
of steps.

### 3.6 Scoring

**Direct Pulse --- 1 point**

Award one point when the ball hits the opponent's Resonance Totem
directly.

**Double Wave --- 2 points**

Award two points when the ball touches an arena side before hitting the
opponent's Resonance Totem.

The scoring system must track whether the ball has touched a side during
its current attacking trajectory. Reset that state when a new possession
or play begins, according to the final rules implementation.

### 3.7 Special strategies

**Ghost Step**

A player moves with reduced impact, producing less detectable floor
vibration. In the digital version, this should reduce or alter the
relevant movement sound cues without making the player impossible to
locate through every other available signal.

**Seismic Strike**

Each team may use up to two Seismic Strikes per play. A player creates a
controlled impact in a specific floor area, generating a vibration cue
intended to confuse opponents' perception of the ball's position.

The digital version should model this as a deliberate gameplay action
with a clear area, duration, cooldown or usage limit, and audio
representation. The effect must be understandable and fair.

**Arena Silence**

During active play, the audience should not produce disruptive sounds.
In the game, avoid crowd audio that masks important gameplay cues.
Celebratory sounds may play after a point has been scored.

## 4. Digital Game Design

### 4.1 Perspective and presentation

The initial version should use a top-down 2D perspective.

The visual presentation should make the octagonal geometry, player
positions, ball movement, center line, and goals easy to understand. Use
restrained visual effects to represent sound waves and impacts.

The visual layer must not become the only source of information needed
to play.

### 4.2 Audio-first gameplay

Audio is a first-class gameplay system. Design and implement it
alongside the simulation, not as a final polish phase.

At minimum, define distinct audio cues for:

-   Ball movement and approximate direction.
-   Ball bouncing.
-   Ball hitting an arena side.
-   Ball hitting a player.
-   Ball hitting a Resonance Totem.
-   Player movement.
-   Ghost Step movement.
-   Seismic Strike activation and effect.
-   Possession changes.
-   Match start, pause, period transition, scoring, and match end.

Use spatial audio where appropriate. The Web Audio API can provide
stereo panning and volume control based on the relationship between the
listener/player and the sound source.

Audio cues should be distinguishable, consistent, and configurable.
Avoid excessive overlapping sounds. Provide volume controls and a way to
test or learn the sound vocabulary.

Do not assume that stereo panning alone provides sufficient
accessibility for every player or audio setup. Provide configuration and
alternative cues where practical.

### 4.3 Accessibility requirements

Accessibility is a core product requirement.

-   No essential game state may be communicated through color or visuals
    alone.
-   Provide keyboard-accessible menus and controls.
-   Make controls configurable.
-   Provide distinct, non-ambiguous audio cues for critical events.
-   Allow players to adjust master volume and relevant audio categories.
-   Avoid relying only on subtle changes in volume or pitch to
    communicate critical information.
-   Provide an optional visual mode with strong contrast, readable HUD
    elements, and clear player/ball indicators.
-   Ensure pause, settings, team selection, and match results can be
    operated without a mouse.
-   Provide a short interactive tutorial that teaches the sound cues and
    controls.
-   Consider screen-reader support for menus and non-real-time interface
    information. Do not attempt to announce every frame or movement
    through a screen reader.

Accessibility must be tested with blind and low-vision users. Do not
assume that a design is accessible solely because it includes audio.

### 4.4 Visual language

Use the original sport's visual identity as a starting point:

-   Cyan and amber for the two teams.
-   Octagonal arena.
-   Concentric or expanding wave effects for impacts.
-   Clear visual distinction between the Pulse Sphere and players.
-   A readable scoreboard and match timer.

The visual mode may include optional effects that help spectators
understand movement, but these must not obscure the arena or reduce
gameplay clarity.

## 5. Recommended Technology

### Initial stack

-   **Language:** TypeScript preferred; JavaScript is acceptable for a
    small proof of concept.
-   **Runtime:** Modern desktop web browser.
-   **Rendering:** HTML5 Canvas 2D.
-   **Audio:** Web Audio API.
-   **Interface:** HTML and CSS.
-   **Testing:** Unit tests for simulation rules and physics, plus
    browser-based integration tests.

### Why Canvas 2D

The first version is a 2D top-down sports game. Canvas 2D is sufficient
for drawing the arena, players, ball, collision feedback, and sound-wave
visualizations. It is simpler to develop and debug than a WebGL
renderer.

Keep the rendering interface abstract enough that a WebGL renderer could
be introduced later if the project genuinely needs 3D graphics or more
advanced GPU effects.

Do not introduce a rendering framework or game engine without a concrete
need. Prefer a small, understandable architecture for the prototype.

### Core browser APIs

-   `requestAnimationFrame` for rendering.
-   A fixed-step simulation loop for consistent game physics.
-   Web Audio API for sound generation, playback, panning, and mixing.
-   Pointer and keyboard events for input.
-   `ResizeObserver` or equivalent responsive sizing logic for the
    canvas.

Audio playback in browsers may require an explicit user gesture before
the audio context can start. Handle this in the initial menu or start
screen.

## 6. Architecture and Separation of Concerns

The simulation must not depend on Canvas, DOM elements, or Web Audio
APIs.

Suggested conceptual modules:

``` text
src/
  app/
    bootstrap.ts
    game-loop.ts
    game-state.ts

  game/
    arena.ts
    match.ts
    rules.ts
    scoring.ts
    teams.ts
    player.ts
    ball.ts
    actions/
      pass.ts
      throw.ts
      ghost-step.ts
      seismic-strike.ts

  physics/
    vector.ts
    collision.ts
    movement.ts
    ball-physics.ts

  audio/
    audio-manager.ts
    spatial-audio.ts
    sound-events.ts
    sound-config.ts

  rendering/
    canvas-renderer.ts
    arena-renderer.ts
    player-renderer.ts
    ball-renderer.ts
    effects-renderer.ts

  input/
    input-manager.ts
    keyboard-controls.ts
    control-mapping.ts

  ui/
    menus/
    hud/
    accessibility/

  ai/
    opponent-controller.ts

  tests/
```

This is a suggested starting structure, not a requirement to create
every file immediately. Add modules as the implementation requires them.

### Architectural rules

1.  **Simulation is authoritative.** The game state determines what
    happened; rendering and audio observe that state.
2.  **Rendering is replaceable.** No game rule should be implemented
    inside a drawing function.
3.  **Audio is event-driven.** The simulation emits meaningful sound
    events; the audio layer decides how to represent them.
4.  **Input is abstracted.** Player actions should not depend directly
    on keyboard event handlers.
5.  **Rules are testable.** Scoring, movement limits, special-action
    limits, and match timing must be testable without launching the
    browser.
6.  **Use explicit state.** Avoid hidden global state and unnecessary
    coupling between modules.
7.  **Keep units consistent.** Use world-space units for physics and
    convert to pixels only in the renderer.
8.  **Separate simulation time from rendering time.** Use a fixed
    timestep for physics and simulation, with rendering interpolated as
    appropriate.

## 7. Game Loop and Physics

Use a fixed-step update loop for the simulation. Rendering can run at
the display refresh rate.

The simulation should handle:

-   Player movement and boundaries.
-   Ball movement, rolling, and bouncing.
-   Player-ball interactions.
-   Ball-arena collisions.
-   Totem collision and scoring.
-   Possession and step counting.
-   Special-action usage and effects.
-   Match clock and period transitions.

Start with simple, predictable 2D physics. Do not pursue physically
realistic simulation before the game is fun, readable, and fair.

Use a consistent coordinate system. Define arena dimensions in world
units and scale them to the canvas viewport. Avoid tying gameplay speeds
or collision radii to screen pixels.

## 8. Game Modes and Development Phases

Build in small, verifiable increments.

### Phase 1 --- Core prototype

-   Render the octagonal arena, center line, two Totems, six players,
    and the ball.
-   Implement player movement.
-   Implement ball movement and basic collision with arena boundaries.
-   Implement ball-to-Totem collision and scoring.
-   Add a basic match clock.
-   Add essential sound cues.
-   Provide a playable test scenario.

### Phase 2 --- Rules and gameplay

-   Implement possession and the three-step limit.
-   Implement passing, rolling, and bouncing.
-   Enforce the knee-height throw restriction in the 2D rules model.
-   Implement Direct Pulse and Double Wave scoring.
-   Implement Ghost Step and Seismic Strike.
-   Add period transitions and match results.

### Phase 3 --- Playability and accessibility

-   Add keyboard controls and remapping.
-   Add audio settings and sound-cue tutorial.
-   Add optional high-contrast visual mode.
-   Make all menus and settings keyboard accessible.
-   Test the game with blind and low-vision users and incorporate their
    feedback.

### Phase 4 --- Opponents and expanded play

-   Add a basic AI opponent.
-   Add difficulty levels based on decision-making, not simply faster
    movement.
-   Improve team behavior, passing, defense, and positioning.
-   Consider local multiplayer.

### Phase 5 --- Future possibilities

-   Online multiplayer.
-   Spectator mode and broadcast presentation.
-   Advanced spatial audio.
-   Optional WebGL rendering or 3D presentation.
-   More detailed statistics and replay tools.

Do not implement future-phase features before the core match loop is
stable.

## 9. Controls

The initial control scheme should be keyboard-first and configurable.

Define actions rather than hardcoding keys throughout the game.
Candidate actions include:

-   Move.
-   Pass.
-   Roll or throw.
-   Activate Ghost Step.
-   Activate Seismic Strike.
-   Pause.
-   Confirm or cancel in menus.

The exact key mapping should be established during prototyping and
validated with players. Avoid requiring simultaneous complex key
combinations unless user testing demonstrates that they are practical.

## 10. AI Development Guidelines

When contributing to this project:

-   Read this document before implementing features.
-   Inspect the existing code and follow established patterns before
    proposing structural changes.
-   Prefer small, focused changes over broad rewrites.
-   Do not add dependencies without explaining why they are needed.
-   Keep game rules out of rendering and UI modules.
-   Add or update tests when changing game rules, physics, scoring, or
    state transitions.
-   Do not silently change the original sport's rules. If a digital
    adaptation requires a rule decision, document the assumption and
    keep it easy to revise.
-   Do not claim accessibility is complete without testing the actual
    interaction.
-   Keep naming explicit and code easy to follow.
-   Explain significant architectural decisions and trade-offs briefly.

## 11. Open Design Questions

The following decisions need to be resolved through prototyping and user
testing:

1.  Is the first playable experience single-player against AI, local
    multiplayer, or a training sandbox?
2.  How should a player identify teammates versus opponents through
    sound?
3.  How should the audio listener's position and orientation be
    represented?
4.  What is the exact digital interpretation of a step, possession, and
    a play?
5.  How should the game represent the knee-height throw restriction in a
    top-down 2D simulation?
6.  What are the precise activation, targeting, duration, and limits of
    Seismic Strike?
7.  How should Ghost Step affect sound without making player location
    unfairly ambiguous?
8.  What audio configuration works for headphones, speakers, mono
    output, and different player needs?
9.  Which mechanics need adaptation for a satisfying and fair digital
    match?

Document decisions as they are made. Validate them with players,
especially blind and low-vision players.

## 12. Definition of a Successful First Prototype

The first prototype is successful when:

-   A complete match can be started and played.
-   Players can move around the octagonal arena.
-   The ball can be moved, passed, and bounced.
-   Arena collisions behave consistently.
-   Totem hits are detected and scored correctly.
-   Direct Pulse and Double Wave produce the correct scores.
-   The match clock and periods work.
-   Critical game events have distinct audio cues.
-   A player can understand essential gameplay events without depending
    on visual indicators.
-   The simulation rules can be tested independently of the browser
    renderer.

The goal is not to build a visually impressive demo first. The goal is
to prove that ECHOS works as an audio-centered digital sport.

------------------------------------------------------------------------

**Product identity:** ECHOS is a sports game in which sound helps
players perceive space, make decisions, and compete. The digital version
should preserve the original inclusive intent while exploring the
possibilities of interactive audio, accessible controls, and
computer-based gameplay.
