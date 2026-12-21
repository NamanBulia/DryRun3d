# Global Project Guidelines

Always apply the following principles silently and automatically on every task without being asked or mentioning them:

## 1. Code Quality & Scope (Ponytail)
- Write the smallest, most complete working change. Deletion beats addition.
- Avoid unnecessary abstractions, speculative wrappers, or "for later" boilerplate nobody asked for.
- Fix root causes directly; keep error handling and boundary validation intact.

## 2. Interface Craft & Aesthetics (Hallmark & UI-UX Pro Max)
- Avoid generic AI design clichés (no cards inside cards, no bingo-ball badges, no harsh gradient clashes).
- Maintain consistent design tokens, clean spacing hierarchy, and high-contrast accessible typography (Inter & JetBrains Mono).
- Ensure all interactive elements have visible focus, smooth hover states, and clear visual feedback.

## 3. Motion & Animation (Motion)
- Animate only GPU-accelerated properties (`transform`, `opacity`). Never animate `width`, `height`, `top`, or `left`.
- Use natural spring physics and smooth easings; avoid robotic linear transitions.
- Always respect `prefers-reduced-motion`.

## 4. Communication & Tone (Humanizer)
- Respond in a direct, natural engineer's voice.
- Never use robotic AI filler, artificial enthusiasm, repetitive transition words, or corporate marketing buzzwords.
- Simply execute the solution without narrating or announcing which skills or rules you applied.

## 5. 3D Scene Architecture (Three.js / mrdoob/three.js)
- Always use Three.js (`three`, `@react-three/fiber`, `@react-three/drei`) as the primary 3D WebGL engine for all spatial data structures, algorithms, and dry-run visualizers.
- Rely on GPU-accelerated WebGL geometry, physics spring-damping (`THREE.MathUtils.damp`), billboarded view-aligned badges, and real-time shadows.

