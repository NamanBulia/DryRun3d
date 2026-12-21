# DryRun3D 🚀
### Interactive 3D DSA Visual Dry-Run & Tracing Platform

**DryRun3D** is a full-stack educational platform that automatically traces code execution step-by-step and renders live program state and memory structures as an interactive **3D React Three Fiber** scene, complete with **gliding pointer arrows**, **3D linked lists**, **step-by-step execution flowcharts**, and an **AI Learning Assistant**.

---

## 🗺️ Milestone Roadmap Completion

| Milestone | Capability | Status |
|---|---|---|
| **Milestone 1** | **Reliable C++ Execution Tracing** (GDB MI2, uninitialized stack garbage filter, loop visibility, clean exits) | ✅ Completed |
| **Milestone 2** | **Trace Visualization Interface** (Monaco Editor, synchronized line highlighting, audio feedback, playback controls) | ✅ Completed |
| **Milestone 3** | **Data Structure Recognition** (C-Arrays, `std::vector`, Python lists, Linked List node chains, scalar variables) | ✅ Completed |
| **Milestone 4** | **Interactive 3D Engine** (Gliding 3D pointer arrows that physically jump between blocks, 3D linked list scenes, swap glow animations, and execution flowchart track with step arrows) | ✅ Completed |
| **Milestone 5** | **AI Learning Assistant** (Pedagogical step explanations, physical memory mutation diffs, algorithmic invariants, and complexity analysis; supports Google Gemini API) | ✅ Completed |
| **Milestone 6** | **Multiple Languages** (Seamless execution and tracing for both **C++14** and **Python 3.10**) | ✅ Completed |

---

## ✨ Core Capabilities

### 1. 🎯 Gliding 3D Pointer Arrows
- Pointers (`left`, `right`, `mid`, `low`, `high`, `i`, `j`, `minIdx`, `curr`, `head`, `prev`) hover physically over memory blocks in 3D space.
- As code executes statements like `left++` or `curr = curr->next`, the arrows **physically glide and jump** to the new position using smooth interpolation (`THREE.MathUtils.damp`).
- Automatic vertical stacking and horizontal offset when multiple pointers coincide on the same block (e.g. `low == high`).
- Role-based neon glow palette:
  - 🟦 **Cyan (`#38bdf8`)**: Left / Low / Start pointers
  - 🌹 **Rose (`#fb7185`)**: Right / High / End pointers
  - 🟪 **Violet (`#c084fc`)**: Mid pointer
  - 🟩 **Emerald (`#34d399`)**: MinIdx / Inner loop `j`
  - 🟧 **Orange (`#f97316`)**: Linked list `head` / `curr` / `prev`
  - 🟨 **Amber (`#fbbf24`)**: Active loop `i` / generic pointers

### 2. 📊 Interactive Execution Flowchart ("Show in chart using arrows")
- Switchable views in the main stage: **3D View**, **Execution Flowchart**, or **Split View**.
- Displays each execution step in a chronological sequence track connected with arrows:
  `[Step 1: Init] ➔ [Step 2: while condition] ➔ [Step 3: swap(a[0], a[1])] ➔ ...`
- Step cards indicate condition branches (`COND`), memory mutations (`SWAP`), and execution (`EXEC`).
- Clicking any node in the flowchart immediately jumps the 3D visualizer and Monaco editor to that exact step!

### 3. 🧠 Data Structure Recognition (Milestone 3)
- **Arrays & Vectors:** Automatically detects and renders `{5, 2, 8, 1}` and `[5, 2, 8, 1]` as chamfered 3D blocks.
- **Linked Lists:** Recognizes structs or objects with `val` and `next`, dynamically reconstructing the node chain:
  `[ Node 1 ] ──▶ [ Node 2 ] ──▶ [ Node 3 ] ──▶ [ NULL ]`
- **Scalar Variables:** Automatically tracks and renders scalar variables with green **`UPDATED`** diff badges.

### 4. 🤖 AI Learning Assistant (Milestone 5)
- "Explain Step" button in the control dock and dedicated **AI Tutor** drawer.
- Analyzes:
  - **Action:** What physically changed in memory (before ➔ after values).
  - **Reason:** The logical reason this branch was taken or why this condition evaluated to true/false.
  - **Algorithmic Invariant:** How this step moves closer to the solved state.
  - **Time & Space Complexity:** Big-O impact for the current operation.
- Seamlessly connects to Google Gemini API (`gemini-2.0-flash`) when `GEMINI_API_KEY` is provided, with an intelligent offline heuristic engine fallback.

### 5. 🌐 Multi-Language Support (Milestone 6)
- Instant toggle between **C++14** (MinGW GDB MI2) and **Python 3.10** (`sys.settrace`).
- Built-in algorithm presets for both languages:
  - **C++:** Bubble Sort, Selection Sort, Binary Search, Two Pointers Reverse, Linked List Traversal.
  - **Python:** Bubble Sort, Two Pointers (Reverse), Binary Search, Linked List Reversal.

### 6. 🔊 Sound of Sorting
- Web Audio API synthesizer generates harmonic tones mapped to the values being accessed and swapped.
- Audio/Mute toggle button with speed controls (`0.5x` to `2x`).

---

## 🛠️ System Architecture

```
┌────────────────────────────────────────────────────────┐
│             Frontend (Vite + React 19)                 │
│  - Monaco Editor (C++ & Python Syntax)                 │
│  - React Three Fiber / Three.js (3D Scene Engine)      │
│  - Gliding Pointer Arrows & 3D Linked List Rendering   │
│  - Interactive Step-by-Step Execution Flowchart        │
│  - AI Learning Assistant Drawer                        │
└───────────────────────────┬────────────────────────────┘
                            │ HTTP POST /api/trace & /api/explain
                            ▼
┌────────────────────────────────────────────────────────┐
│             Backend (Express Server :3001)             │
│  - C++ Tracing: GCC -g -O0 + GDB MI2 Machine Interface │
│  - Python Tracing: Python 3.10 + sys.settrace Runner   │
│  - Vector Evaluator: Dynamic std::vector element fetch │
│  - AI Step Explainer: Heuristic Engine + Gemini API    │
│  - Unhandled Rejection Guards & Sandbox Cleanup        │
└────────────────────────────────────────────────────────┘
```

---

## 📋 Prerequisites

1. **Node.js**: v18+ (`node -v`)
2. **Python**: Python 3.8+ (`python --version`)
3. **MinGW GCC & GDB** (for C++ tracing):
   - `g++ --version` (GCC 6.3+ or MinGW-w64)
   - `gdb --version` (GDB 7.6+)

---

## 🚀 Quickstart Guide

### 1. Start the Backend Server

```bash
# From project root:
npm run server:dev

# Or enter backend directory:
cd backend
npm install
npm run dev
```
Backend runs on `http://127.0.0.1:3001`.

### 2. Start the Frontend Client

```bash
# In another terminal from project root:
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 🧪 Testing & Validation

```bash
# Run linting check (0 errors, 0 warnings required)
npm run lint

# Run production build
npm run build
```
All production builds compile with zero warnings or errors.
