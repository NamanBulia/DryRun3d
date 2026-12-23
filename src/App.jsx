import { useEffect, useMemo, useRef, useState, useCallback, useSyncExternalStore } from "react";
import StepExplanation from "./StepExplanation";
import Editor from "@monaco-editor/react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import ExecutionStack from "./ExecutionStack";
import CalculationView from "./CalculationView";
import {
  OrbitControls,
  Text,
  RoundedBox,
  ContactShadows,
  Cylinder,
  Billboard,
  QuadraticBezierLine,
} from "@react-three/drei";
import {
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  SkipBack,
  SkipForward,
  Table2,
  Code2,
  Box,
  Layers,
  Terminal,
  Sliders,
  Sparkles,
  AlertCircle,
  FastForward,
  Volume2,
  VolumeX,
  Workflow,
  SplitSquareVertical,
  ArrowRight,
  ClipboardPaste,
  Trash2,
  Zap,
  X,
  Camera,
  Download,
} from "lucide-react";
import "./App.css";
import "./StudioRedesign.css";
import Home from "./Home.jsx";

function subscribe(callback) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function getSnapshot() {
  return window.location.hash || "#/";
}

export function Root() {
  const route = useSyncExternalStore(subscribe, getSnapshot);

  if (route === "#/visualizer") {
    return <App />;
  }

  return <Home route={route} />;
}

const API_BASE = "http://localhost:3001";

// ------------------------------------------------------
// DEFAULT STARTER EXAMPLE (Smallest Range - Min-Heap & Matrix)
// ------------------------------------------------------

const DEFAULT_CODE = `#include <bits/stdc++.h>
using namespace std;

class Node {
public:
    int data;
    int row;
    int col;

    Node(int d, int i, int j) {
        data = d;
        row = i;
        col = j;
    }
};

class compare {
public:
    bool operator()(Node* a, Node* b) {
        return a->data > b->data;
    }
};

class Solution {
public:
    vector<int> findSmallestRange(vector<vector<int>>& mat) {
        int mini = INT_MAX;
        int maxi = INT_MIN;

        priority_queue<Node*, vector<Node*>, compare> minheap;
        int k = mat.size();

        for (int i = 0; i < k; i++) {
            int element = mat[i][0];
            mini = min(mini, element);
            maxi = max(maxi, element);
            minheap.push(new Node(element, i, 0));
        }

        int start = mini;
        int end = maxi;

        while (!minheap.empty()) {
            Node* temp = minheap.top();
            minheap.pop();

            mini = temp->data;

            if (end - start > maxi - mini) {
                start = mini;
                end = maxi;
            }

            if (temp->col + 1 < mat[temp->row].size()) {
                maxi = max(maxi, mat[temp->row][temp->col + 1]);
                minheap.push(new Node(mat[temp->row][temp->col + 1], temp->row, temp->col + 1));
            } else {
                break;
            }
        }
        return {start, end};
    }
};

int main() {
    Solution sol;

    // Example input:
    // mat[][] = [
    //   [4, 7, 9, 12, 15],
    //   [0, 8, 10, 14, 20],
    //   [6, 12, 16, 30, 50]
    // ]
    // Output: [6, 8]
    vector<vector<int>> mat = {
        {4, 7, 9, 12, 15},
        {0, 8, 10, 14, 20},
        {6, 12, 16, 30, 50}
    };

    vector<int> res = sol.findSmallestRange(mat);
    cout << "Smallest Range: [" << res[0] << ", " << res[1] << "]" << endl;
    return 0;
}`;

// ------------------------------------------------------
// CURATED DSA INTERVIEW PATTERNS (LeetCode Style Library)
// ------------------------------------------------------

const ALGORITHM_PRESETS = [
  {
    id: "smallest-range-k-lists",
    title: "Smallest Range in K Lists",
    pattern: "Min-Heap / K-Way Merge",
    category: "Heap / Priority Queue",
    timeComplexity: "O(N log K)",
    spaceComplexity: "O(K)",
    language: "cpp",
    code: DEFAULT_CODE,
  },
  {
    id: "merge-k-sorted-lists",
    title: "Merge K Sorted Lists",
    pattern: "Min-Heap / Priority Queue",
    category: "Heap / Priority Queue",
    timeComplexity: "O(N log K)",
    spaceComplexity: "O(K)",
    language: "cpp",
    code: `/*
struct Node {
    int data;
    Node* next;
    Node(int x) : data(x), next(nullptr) {}
};
*/

class compare {
public:
    bool operator()(Node* a, Node* b) {
        return a->data > b->data;
    }
};

class Solution {
public:
    Node* mergeKLists(vector<Node*>& arr) {
        priority_queue<Node*, vector<Node*>, compare> minHeap;
        int k = arr.size();
        if (k == 0) return nullptr;

        for (int i = 0; i < k; i++) {
            if (arr[i] != nullptr) {
                minHeap.push(arr[i]);
            }
        }

        Node* head = nullptr;
        Node* tail = nullptr;

        while (!minHeap.empty()) {
            Node* top = minHeap.top();
            minHeap.pop();

            if (top->next != nullptr) {
                minHeap.push(top->next);
            }

            if (head == nullptr) {
                head = top;
                tail = top;
            } else {
                tail->next = top;
                tail = top;
            }
        }
        return head;
    }
};`,
  },
  {
    id: "two-sum-sorted",
    title: "Two Sum II (Sorted Array)",
    pattern: "Two Pointers",
    category: "Two Pointers",
    timeComplexity: "O(N)",
    spaceComplexity: "O(1)",
    language: "cpp",
    code: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& numbers, int target) {
        int left = 0;
        int right = numbers.size() - 1;

        while (left < right) {
            int sum = numbers[left] + numbers[right];
            if (sum == target) {
                return {left + 1, right + 1};
            } else if (sum < target) {
                left++;
            } else {
                right--;
            }
        }
        return {};
    }
};

int main() {
    Solution sol;
    vector<int> numbers = {2, 7, 11, 15, 19, 23};
    int target = 26;
    vector<int> res = sol.twoSum(numbers, target);
    cout << "Indices: " << res[0] << ", " << res[1] << endl;
    return 0;
}`,
  },
  {
    id: "reverse-linked-list",
    title: "Reverse Singly Linked List",
    pattern: "Linked List (In-Place)",
    category: "Linked List",
    timeComplexity: "O(N)",
    spaceComplexity: "O(1)",
    language: "cpp",
    code: `#include <bits/stdc++.h>
using namespace std;

struct ListNode {
    int val;
    ListNode *next;
    ListNode(int x) : val(x), next(nullptr) {}
};

class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        ListNode* prev = nullptr;
        ListNode* curr = head;

        while (curr != nullptr) {
            ListNode* nextNode = curr->next;
            curr->next = prev;
            prev = curr;
            curr = nextNode;
        }
        return prev;
    }
};

int main() {
    ListNode* head = new ListNode(1);
    head->next = new ListNode(2);
    head->next->next = new ListNode(3);
    head->next->next->next = new ListNode(4);

    Solution sol;
    ListNode* res = sol.reverseList(head);
    cout << "Reversed Head: " << res->val << endl;
    return 0;
}`,
  },
  {
    id: "max-subarray-kadane",
    title: "Maximum Subarray (Kadane's)",
    pattern: "Dynamic Programming",
    category: "Dynamic Programming",
    timeComplexity: "O(N)",
    spaceComplexity: "O(1)",
    language: "cpp",
    code: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        int max_so_far = nums[0];
        int curr_max = nums[0];

        for (size_t i = 1; i < nums.size(); i++) {
            curr_max = max(nums[i], curr_max + nums[i]);
            max_so_far = max(max_so_far, curr_max);
        }
        return max_so_far;
    }
};

int main() {
    Solution sol;
    vector<int> nums = {-2, 1, -3, 4, -1, 2, 1, -5, 4};
    int ans = sol.maxSubArray(nums);
    cout << "Max Subarray Sum: " << ans << endl;
    return 0;
}`,
  },
  {
    id: "binary-search",
    title: "Binary Search",
    pattern: "Divide & Conquer",
    category: "Binary Search",
    timeComplexity: "O(log N)",
    spaceComplexity: "O(1)",
    language: "cpp",
    code: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int search(vector<int>& nums, int target) {
        int low = 0;
        int high = nums.size() - 1;

        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (nums[mid] == target) {
                return mid;
            } else if (nums[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return -1;
    }
};

int main() {
    Solution sol;
    vector<int> nums = {1, 3, 5, 7, 9, 11, 13, 15, 17, 19};
    int ans = sol.search(nums, 11);
    cout << "Found index: " << ans << endl;
    return 0;
}`,
  },
];

// ------------------------------------------------------
// AUTOMATIC LANGUAGE DETECTION
// ------------------------------------------------------

function detectLanguage(source) {
  const text = String(source || "").trim();
  if (!text) return "cpp";

  let cppScore = 0;
  let pyScore = 0;

  // C++ Strong Indicators
  if (/#include\s*<|using\s+namespace\s+std|std::|nullptr/i.test(text))
    cppScore += 10;
  if (/\b(?:cout\s*<<|cin\s*>>|endl\b)/.test(text)) cppScore += 6;
  if (
    /\b(?:vector|unordered_map|unordered_set|map|set|priority_queue|stack|queue|pair|list|deque)\s*</.test(
      text,
    )
  )
    cppScore += 8;
  if (/\b(?:class\s+Solution\b|public:|private:|protected:)/.test(text))
    cppScore += 8;
  if (
    /\b(?:int|void|double|float|char|bool|long\s+long|size_t|auto)\s+main\s*\(/.test(
      text,
    )
  )
    cppScore += 10;
  if (
    /\b(?:int|void|double|float|char|bool|long|long\s+long|size_t)\s+[*&]?\s*[A-Za-z_]\w*\s*\(/.test(
      text,
    )
  )
    cppScore += 6;
  if (/[A-Za-z_]\w*->[A-Za-z_]\w*/.test(text)) cppScore += 5;
  if (/::/.test(text)) cppScore += 4;
  if (/\b(?:new|delete)\s+[A-Za-z_]/.test(text)) cppScore += 5;

  // Count semicolons and braces
  const semicolonLines = (text.match(/;\s*(?:\/\/.*)?$/gm) || []).length;
  if (semicolonLines >= 2) cppScore += Math.min(semicolonLines * 2, 14);
  const braceCount = (text.match(/[{}]/g) || []).length;
  if (braceCount >= 2) cppScore += Math.min(braceCount, 8);

  // Python Strong Indicators
  if (/\bdef\s+[A-Za-z_]\w*\s*\(/.test(text)) pyScore += 10;
  if (/\b(?:import\s+[A-Za-z_]\w*|from\s+[A-Za-z_]\w*\s+import)/.test(text))
    pyScore += 10;
  if (/\b(?:self|elif)\b/.test(text)) pyScore += 8;
  if (/\bprint\s*\(/.test(text) && !/cout\b/.test(text)) pyScore += 5;
  if (/\b(?:None|True|False)\b/.test(text)) pyScore += 4;
  if (/__init__|__main__|__name__/.test(text)) pyScore += 8;
  if (
    /^\s*(?:if|while|for|with|try|except|finally|class|def)\s+.*:\s*$/m.test(
      text,
    )
  )
    pyScore += 6;

  if (pyScore > cppScore) return "python";
  return "cpp";
}

// ------------------------------------------------------
// WEB AUDIO SYNTHESIZER ("Sound of Sorting")
// ------------------------------------------------------

let audioContextInstance = null;
function playStepTone(value, isMuted) {
  if (isMuted) return;
  try {
    if (!audioContextInstance) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) audioContextInstance = new AudioCtx();
    }
    if (audioContextInstance && audioContextInstance.state === "suspended") {
      audioContextInstance.resume();
    }
    if (!audioContextInstance) return;

    const osc = audioContextInstance.createOscillator();
    const gain = audioContextInstance.createGain();
    const num = Math.abs(Number(value) || 5);
    const clampedVal = Math.max(1, Math.min(num, 60));
    const freq = 220 + (clampedVal / 60) * 580;

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, audioContextInstance.currentTime);
    gain.gain.setValueAtTime(0.035, audioContextInstance.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      audioContextInstance.currentTime + 0.09,
    );

    osc.connect(gain);
    gain.connect(audioContextInstance.destination);
    osc.start();
    osc.stop(audioContextInstance.currentTime + 0.1);
  } catch {
    // Graceful fallback
  }
}

// ------------------------------------------------------
// DATA STRUCTURE & PARSER HELPERS
// ------------------------------------------------------

function toNumber(value) {
  const raw = String(value ?? "").trim();
  if (!raw || raw === "<optimized out>" || raw === "..." || raw === "???")
    return null;
  const number = Number(raw);
  return Number.isFinite(number) ? number : null;
}

function parseArrayValue(value) {
  const raw = String(value ?? "").trim();
  const hasBrace = raw.includes("{") && raw.includes("}");
  const hasBracket = raw.includes("[") && raw.includes("]");
  if (!hasBrace && !hasBracket) return null;

  const inner = hasBrace
    ? raw.slice(raw.indexOf("{") + 1, raw.lastIndexOf("}"))
    : raw.slice(raw.indexOf("[") + 1, raw.lastIndexOf("]"));

  if (!inner.trim()) return [];
  const pieces = inner.split(",").map((p) => p.trim());
  if (pieces.length < 1 || pieces.length > 32) return null;

  const values = pieces.map((p) => {
    const m = p.match(/^-?\d+(?:\.\d+)?$/);
    return m ? Number(m[0]) : null;
  });

  return values.every((v) => v !== null) ? values : null;
}

function normalizeLinkedPointerAddress(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return undefined;

  const addressMatch = raw.match(/0x([0-9a-f]+)/i);
  if (addressMatch) {
    if (/^0+$/.test(addressMatch[1])) return null;
    return addressMatch[0].toLowerCase();
  }

  if (/^(nullptr|null|NULL|0+)$/i.test(raw)) return null;
  return undefined;
}

function parseLinkedNodeFields(raw) {
  const text = String(raw ?? "");
  const valMatch = text.match(/\b(?:val|data)\s*=\s*(-?\d+)\b/);
  const nextMatch = text.match(
    /\bnext\s*=\s*(0x[0-9a-f]+|nullptr|null|NULL|0+)\b/i,
  );

  return {
    hasVal: Boolean(valMatch),
    val: valMatch ? Number(valMatch[1]) : null,
    hasNext: Boolean(nextMatch),
    nextAddress: nextMatch
      ? normalizeLinkedPointerAddress(nextMatch[1])
      : undefined,
  };
}

function parseLinkedList(variables, snapshots = [], currentIndex = 0) {
  if (!variables || typeof variables !== "object") return null;

  const nodesByAddress = new Map();
  const knownPointerNames =
    /^(head|prev|curr|nextNode|res|result|newHead|tail|temp|tmp|slow|fast)$/i;

  function ingestSnapshot(snapshotVariables) {
    if (!snapshotVariables || typeof snapshotVariables !== "object") return;

    for (const [name, rawAddress] of Object.entries(snapshotVariables)) {
      if (name.startsWith("*") || name.includes("->")) continue;
      if (name === "this" || name === "sol") continue;

      const address = normalizeLinkedPointerAddress(rawAddress);
      if (address === undefined || address === null) continue;

      const parsedStruct = parseLinkedNodeFields(snapshotVariables[`*${name}`]);
      const rawVal = snapshotVariables[`${name}->val`];
      const rawNext = snapshotVariables[`${name}->next`];

      const fieldVal = rawVal !== undefined ? toNumber(rawVal) : null;
      const fieldNext =
        rawNext !== undefined
          ? normalizeLinkedPointerAddress(rawNext)
          : undefined;

      const hasValue = parsedStruct.hasVal || fieldVal !== null;
      const hasNext = fieldNext !== undefined || parsedStruct.hasNext;
      if (!hasValue && !hasNext) continue;

      const previous = nodesByAddress.get(address) || {
        address,
        val: null,
        nextAddress: undefined,
      };
      const updated = { ...previous };

      if (parsedStruct.hasVal) updated.val = parsedStruct.val;
      else if (fieldVal !== null) updated.val = fieldVal;

      // Do not erase a known edge when GDB temporarily reports an optimized/
      // unavailable field. A real nullptr is represented by null and is kept.
      if (fieldNext !== undefined) updated.nextAddress = fieldNext;
      else if (parsedStruct.hasNext)
        updated.nextAddress = parsedStruct.nextAddress;

      nodesByAddress.set(address, updated);
    }
  }

  const safeIndex = Math.min(
    Math.max(0, Number.isInteger(currentIndex) ? currentIndex : 0),
    Math.max(0, snapshots.length - 1),
  );

  // Replay snapshots in order so the most recent observed value/edge wins.
  for (let i = 0; i <= safeIndex; i += 1) {
    ingestSnapshot(snapshots[i]?.variables);
  }
  ingestSnapshot(variables);

  const pointers = {};
  for (const [name, rawValue] of Object.entries(variables)) {
    if (name.startsWith("*") || name.includes("->")) continue;
    if (name === "this" || name === "sol") continue;

    const address = normalizeLinkedPointerAddress(rawValue);
    if (
      address !== undefined &&
      (address !== null || knownPointerNames.test(name))
    ) {
      pointers[name] = address;
    }
  }

  // Python linked-list fallback. It is intentionally conservative because
  // a debugger's Python repr may not expose stable object identities.
  if (nodesByAddress.size === 0) {
    for (const [name, rawValue] of Object.entries(variables)) {
      const raw = String(rawValue ?? "");
      if (
        !raw.includes("'next'") ||
        (!raw.includes("'val'") && !raw.includes("'data'"))
      )
        continue;

      const values = [...raw.matchAll(/(?:'val'|'data')\s*:\s*(-?\d+)/g)].map(
        (match) => Number(match[1]),
      );
      if (values.length === 0) continue;

      const pythonNodes = values.map((value, index) => ({
        id: `N${index + 1}`,
        address: `python-node-${index}`,
        val: value,
        nextAddress:
          index < values.length - 1 ? `python-node-${index + 1}` : null,
      }));

      return {
        type: "linked_list",
        nodes: pythonNodes,
        pointers: {},
        headName: name,
        headAddress: pythonNodes[0]?.address ?? null,
      };
    }
  }

  if (nodesByAddress.size === 0) return null;

  const discoveredNodes = Array.from(nodesByAddress.values()).map(
    (node, index) => ({
      ...node,
      id: `N${index + 1}`,
    }),
  );
  const nodeByAddress = new Map(
    discoveredNodes.map((node) => [node.address, node]),
  );

  // Choose the most useful currently-live root. During in-place reversal,
  // `prev` is the head of the reversed portion while `curr` is the remaining
  // portion; after the function returns, `res`/`result` becomes the new head.
  const rootPriority = [
    "res",
    "result",
    "newHead",
    "prev",
    "head",
    "tail",
    "curr",
    "nextNode",
    "temp",
    "tmp",
    "slow",
    "fast",
  ];
  const rootNames = rootPriority.filter(
    (name) => pointers[name] !== undefined && pointers[name] !== null,
  );

  const orderedNodes = [];
  const visited = new Set();

  function appendChain(startAddress) {
    let address = startAddress;
    const localVisited = new Set();

    while (
      address &&
      nodeByAddress.has(address) &&
      !visited.has(address) &&
      !localVisited.has(address)
    ) {
      localVisited.add(address);
      const node = nodeByAddress.get(address);
      orderedNodes.push(node);
      visited.add(address);
      address = node.nextAddress;
    }
  }

  // First show the main chain(s) reached by live pointer variables.
  for (const name of rootNames) {
    appendChain(pointers[name]);
  }

  // Preserve detached/unreachable nodes too; never silently hide memory that
  // the debugger actually observed. Each remaining component follows its own
  // real `next` links, with cycle protection.
  for (const node of discoveredNodes) {
    if (!visited.has(node.address)) {
      appendChain(node.address);
    }
  }

  const headName = rootNames[0] || "head";
  return {
    type: "linked_list",
    nodes: orderedNodes,
    pointers,
    headName,
    headAddress: pointers[headName] ?? null,
  };
}

function parseMatrix(variables) {
  if (!variables) return null;
  for (const [name, value] of Object.entries(variables)) {
    const raw = String(value ?? "").trim();
    if (raw.startsWith("[[") || raw.startsWith("{{")) {
      try {
        const jsonStr = raw.replace(/\{/g, "[").replace(/\}/g, "]");
        const parsed = JSON.parse(jsonStr);
        if (
          Array.isArray(parsed) &&
          parsed.length > 0 &&
          Array.isArray(parsed[0])
        ) {
          return { name, data: parsed };
        }
      } catch {
        // Fallback
      }
    }
  }
  return null;
}

function findArray(variables) {
  for (const [name, value] of Object.entries(variables || {})) {
    // Skip 2D matrix
    const raw = String(value ?? "").trim();
    if (raw.startsWith("[[") || raw.startsWith("{{")) continue;
    const data = parseArrayValue(value);
    if (data && data.length > 0) return { name, data };
  }
  return null;
}

function getPointerColor(label) {
  if (/left|low|start/i.test(label)) return "#269C98";
  if (/right|high|end/i.test(label)) return "#D77B88";
  if (/mid/i.test(label)) return "#9276C6";
  if (/minIdx|j/i.test(label)) return "#579B78";
  if (/head|curr|prev/i.test(label)) return "#D28B4F";

  return "#C38B42";
}

function findActivePointers(variables, arrayLength) {
  const pointerList = [];
  if (!arrayLength || arrayLength <= 0) return pointerList;

  const pointerNames = [
    "left",
    "right",
    "mid",
    "low",
    "high",
    "minIdx",
    "start",
    "end",
    "i",
    "j",
    "k",
    "index",
    "curr",
    "head",
  ];
  const checked = new Set();
  const indexCounts = new Map();

  for (const name of pointerNames) {
    if (name in (variables || {})) {
      checked.add(name);
      const val = toNumber(variables[name]);
      if (
        val !== null &&
        Number.isInteger(val) &&
        val >= 0 &&
        val < arrayLength
      ) {
        const count = indexCounts.get(val) || 0;
        indexCounts.set(val, count + 1);
        pointerList.push({
          name,
          index: val,
          indexInGroup: count,
        });
      }
    }
  }

  for (const [name, rawVal] of Object.entries(variables || {})) {
    if (
      checked.has(name) ||
      /^(?:n|m|size|len|length|target|sum|total|temp|tmp|count)$/i.test(name)
    )
      continue;
    const val = toNumber(rawVal);
    if (
      val !== null &&
      Number.isInteger(val) &&
      val >= 0 &&
      val < arrayLength
    ) {
      const count = indexCounts.get(val) || 0;
      indexCounts.set(val, count + 1);
      pointerList.push({
        name,
        index: val,
        indexInGroup: count,
      });
    }
  }

  return pointerList;
}

// ------------------------------------------------------
// 3D GLIDING POINTER ARROW WITH AERIAL HOP DYNAMICS
// ------------------------------------------------------

function GlidingPointerArrow({
  targetX,
  targetY,
  targetZ = 0,
  label,
  color = "#C38B42",
  indexInGroup = 0,
}) {
  const groupRef = useRef(null);
  const timeRef = useRef(0);
  const currentPos = useRef([targetX, targetY + indexInGroup * 0.62, targetZ]);

  const finalTargetY = targetY + indexInGroup * 0.62;
  const finalTargetX =
    targetX + (indexInGroup > 0 ? (indexInGroup % 2 === 1 ? 0.16 : -0.16) : 0);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    timeRef.current += delta;

    currentPos.current[0] = THREE.MathUtils.damp(
      currentPos.current[0],
      finalTargetX,
      8.5,
      delta,
    );
    currentPos.current[1] = THREE.MathUtils.damp(
      currentPos.current[1],
      finalTargetY,
      8.5,
      delta,
    );
    currentPos.current[2] = THREE.MathUtils.damp(
      currentPos.current[2],
      targetZ,
      8.5,
      delta,
    );

    const travelDistance = Math.abs(finalTargetX - currentPos.current[0]);
    const hopArc =
      Math.sin(Math.min(1, travelDistance / 1.35) * Math.PI) * 0.38;
    const bob = Math.sin(timeRef.current * 3.2) * 0.025;

    groupRef.current.position.set(
      currentPos.current[0],
      currentPos.current[1] + hopArc + bob,
      currentPos.current[2],
    );

    const targetTilt = THREE.MathUtils.clamp(
      (finalTargetX - currentPos.current[0]) * -0.2,
      -0.24,
      0.24,
    );
    groupRef.current.rotation.z = THREE.MathUtils.damp(
      groupRef.current.rotation.z,
      targetTilt,
      7,
      delta,
    );
  });

  const labelText = String(label ?? "");
  const labelWidth = Math.max(
    0.72,
    Math.min(1.65, labelText.length * 0.12 + 0.34),
  );

  return (
    <group ref={groupRef} position={[targetX, finalTargetY, targetZ]}>
      <Billboard position={[0, 0.54, 0]}>
        <RoundedBox
          args={[labelWidth, 0.3, 0.05]}
          radius={0.085}
          smoothness={5}
          position={[0, 0, -0.015]}
          castShadow
        >
          <meshStandardMaterial
            color="#FFFFFF"
            roughness={0.62}
            metalness={0}
          />
        </RoundedBox>
        <Text
          position={[0, 0, 0.018]}
          fontSize={0.16}
          color={color}
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
          outlineWidth={0.003}
          outlineColor="#FFFFFF"
        >
          {labelText}
        </Text>
      </Billboard>

      <mesh position={[0, 0.065, 0]} rotation={[Math.PI, 0, 0]} castShadow>
        <coneGeometry args={[0.125, 0.22, 20]} />
        <meshStandardMaterial
          color={color}
          roughness={0.48}
          metalness={0.025}
        />
      </mesh>
      <mesh position={[0, 0.235, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 0.17, 16]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------
// 3D LINKED LIST SCENE WITH FLOWING ENERGY PHOTONS
// ------------------------------------------------------

function AnimatedLinkedListNode({
  node,
  index,
  spacing,
  totalNodes,
  isCurrent,
  pointerLabel = "",
  pointerColor = "#5277B8",
}) {
  const groupRef = useRef(null);
  const timeRef = useRef(index * 0.4);
  const currentY = useRef(1.05);
  const x = (index - (totalNodes - 1) / 2) * spacing;
  const targetY = isCurrent ? 1.17 : 1.05;

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    timeRef.current += delta;

    currentY.current = THREE.MathUtils.damp(
      currentY.current,
      targetY,
      7,
      delta,
    );
    const bob = isCurrent ? Math.sin(timeRef.current * 2.8) * 0.018 : 0;
    groupRef.current.position.set(x, currentY.current + bob, 0);

    const scale = THREE.MathUtils.damp(
      groupRef.current.scale.x,
      isCurrent ? 1.025 : 1,
      7,
      delta,
    );
    groupRef.current.scale.setScalar(scale);
  });

  const labelWidth = Math.max(
    0.9,
    Math.min(2.35, pointerLabel.length * 0.09 + 0.36),
  );

  return (
    <group ref={groupRef} position={[x, 1.05, 0]}>
      <RoundedBox
        args={[1.72, 1.02, 0.82]}
        radius={0.13}
        smoothness={5}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={isCurrent ? "#E6EEF9" : "#DCE6F3"}
          roughness={0.58}
          metalness={0.015}
        />
      </RoundedBox>

      {/* VAL compartment */}
      <RoundedBox
        args={[1.04, 0.8, 0.055]}
        radius={0.075}
        smoothness={5}
        position={[-0.25, 0, 0.435]}
      >
        <meshStandardMaterial color="#FFFFFF" roughness={0.62} metalness={0} />
      </RoundedBox>

      {/* NEXT compartment */}
      <RoundedBox
        args={[0.43, 0.8, 0.055]}
        radius={0.065}
        smoothness={5}
        position={[0.57, 0, 0.435]}
      >
        <meshStandardMaterial color="#F3F6FA" roughness={0.65} metalness={0} />
      </RoundedBox>

      <mesh position={[0.33, 0, 0.47]}>
        <boxGeometry args={[0.014, 0.66, 0.014]} />
        <meshBasicMaterial color="#CBD6E4" />
      </mesh>

      <Billboard position={[-0.25, 0.27, 0.49]}>
        <Text
          fontSize={0.12}
          color="#8796AA"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          VAL
        </Text>
      </Billboard>
      <Billboard position={[-0.25, -0.06, 0.5]}>
        <Text
          fontSize={0.44}
          color="#233C5D"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          {String(node.val ?? "?")}
        </Text>
      </Billboard>
      <Billboard position={[0.57, 0.27, 0.5]}>
        <Text
          fontSize={0.12}
          color="#8796AA"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          NEXT
        </Text>
      </Billboard>
      <mesh position={[0.57, -0.12, 0.5]}>
        <circleGeometry args={[0.085, 24]} />
        <meshBasicMaterial color={pointerColor} />
      </mesh>

      <Billboard position={[0, -0.76, 0.42]}>
        <Text
          fontSize={0.155}
          color="#526984"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          {node.id}
        </Text>
      </Billboard>

      {pointerLabel && (
        <Billboard position={[0, 0.86, 0.05]}>
          <RoundedBox
            args={[labelWidth, 0.34, 0.05]}
            radius={0.08}
            smoothness={5}
            position={[0, 0, -0.018]}
            castShadow
          >
            <meshStandardMaterial color="#FFFFFF" roughness={0.62} />
          </RoundedBox>
          <Text
            position={[0, 0, 0.018]}
            fontSize={0.14}
            color={pointerColor}
            anchorX="center"
            anchorY="middle"
            fontWeight="bold"
          >
            {pointerLabel}
          </Text>
        </Billboard>
      )}
    </group>
  );
}

function AnimatedLinkedArrow({
  startX,
  endX,
  index,
  y = 1.05,
  isActive = false,
}) {
  const pulseRef = useRef(null);
  const timeRef = useRef(index * 0.35);
  const direction = endX >= startX ? 1 : -1;
  const distance = Math.abs(endX - startX);
  const length = Math.max(0.2, distance - 1.82);
  const midX = (startX + endX) / 2;

  useFrame((_, delta) => {
    if (!pulseRef.current) return;
    timeRef.current += delta;
    const progress = (timeRef.current * 0.7) % 1;
    pulseRef.current.position.x =
      direction > 0
        ? -length / 2 + progress * length
        : length / 2 - progress * length;
  });

  if (distance < 1.86) return null;

  return (
    <group position={[midX, y, 0]}>
      <Cylinder
        args={[isActive ? 0.045 : 0.027, isActive ? 0.045 : 0.027, length, 12]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <meshStandardMaterial
          color={isActive ? "#E18A36" : "#8498B5"}
          roughness={0.62}
          metalness={0}
        />
      </Cylinder>
      <mesh
        position={[direction * (length / 2 + 0.045), 0, 0]}
        rotation={[0, 0, direction > 0 ? -Math.PI / 2 : Math.PI / 2]}
      >
        <coneGeometry args={[0.09, 0.18, 16]} />
        <meshStandardMaterial
          color={isActive ? "#C66B18" : "#617FA8"}
          roughness={0.5}
        />
      </mesh>
      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshStandardMaterial
          color={isActive ? "#F59E0B" : "#5277B8"}
          roughness={0.4}
        />
      </mesh>
    </group>
  );
}

function LinkedListScene({ listData, activeOperation }) {
  const nodes = listData?.nodes || [];
  const pointers = listData?.pointers || {};
  if (nodes.length === 0) return null;

  const spacing = nodes.length > 6 ? 2.65 : 2.85;
  const getX = (index) => (index - (nodes.length - 1) / 2) * spacing;
  const indexByAddress = new Map(
    nodes.map((node, index) => [node.address, index]),
  );
  const pointerEntries = Object.entries(pointers);

  const edges = nodes
    .map((node, sourceIndex) => {
      if (!node.nextAddress) return null;
      const targetIndex = indexByAddress.get(node.nextAddress);
      if (targetIndex === undefined || targetIndex === sourceIndex) return null;
      return {
        sourceIndex,
        targetIndex,
        sourceAddress: node.address,
        targetAddress: node.nextAddress,
      };
    })
    .filter(Boolean);

  const pointerColor = (names) => {
    if (names.includes("curr")) return "#C4863F";
    if (names.includes("prev")) return "#258E84";
    if (names.includes("head")) return "#5277B8";
    if (names.includes("nextNode")) return "#8971B8";
    if (names.includes("res") || names.includes("result")) return "#4B9976";
    return "#617FA8";
  };

  const nodePointerInfo = nodes.map((node) => {
    const names = pointerEntries
      .filter(
        ([name, address]) =>
          address === node.address &&
          !name.startsWith("*") &&
          !name.includes("->"),
      )
      .map(([name]) => name);

    return {
      names,
      label: names.map((name) => name.toUpperCase()).join(" · "),
      color: pointerColor(names),
    };
  });

  const nullPointers = pointerEntries
    .filter(
      ([name, address]) =>
        address === null &&
        /^(head|prev|curr|nextNode|res|result|newHead|tail|temp|tmp|slow|fast)$/i.test(
          name,
        ),
    )
    .map(([name]) => name.toUpperCase());

  return (
    <group>
      {nullPointers.length > 0 && (
        <Billboard position={[0, 2.72, 0]}>
          <RoundedBox
            args={[
              Math.max(
                1.5,
                Math.min(4.5, nullPointers.join(" · ").length * 0.105 + 0.6),
              ),
              0.36,
              0.05,
            ]}
            radius={0.09}
            smoothness={5}
          >
            <meshStandardMaterial color="#FFF3F0" roughness={0.6} />
          </RoundedBox>
          <Text
            position={[0, 0, 0.025]}
            fontSize={0.14}
            color="#B65E55"
            anchorX="center"
            anchorY="middle"
            fontWeight="bold"
          >
            {nullPointers.map((name) => `${name} = NULL`).join("   ·   ")}
          </Text>
        </Billboard>
      )}

      {nodes.map((node, index) => {
        const pointerInfo = nodePointerInfo[index];
        return (
          <AnimatedLinkedListNode
            key={node.address || node.id}
            node={node}
            index={index}
            spacing={spacing}
            totalNodes={nodes.length}
            isCurrent={pointerInfo.names.length > 0}
            pointerLabel={pointerInfo.label}
            pointerColor={pointerInfo.color}
          />
        );
      })}

      {edges.map((edge, index) => (
        <AnimatedLinkedArrow
          key={`${edge.sourceAddress}-${edge.targetAddress}`}
          startX={getX(edge.sourceIndex)}
          endX={getX(edge.targetIndex)}
          index={index}
          y={1.05}
          isActive={Boolean(
            activeOperation?.action === "reverse_link" &&
            activeOperation?.edgeChange?.sourceAddress === edge.sourceAddress &&
            activeOperation?.edgeChange?.fromAddress === edge.targetAddress,
          )}
        />
      ))}

      {nodes.map((node, index) => {
        if (node.nextAddress !== null) return null;
        const incomingFromRight = nodes.some(
          (other, otherIndex) =>
            otherIndex > index && other.nextAddress === node.address,
        );
        const side = incomingFromRight ? -1 : 1;

        return (
          <Billboard
            key={`null-${node.address || node.id}`}
            position={[getX(index) + side * 1.02, 1.05, 0]}
          >
            <Text
              fontSize={0.19}
              color="#B65E55"
              anchorX="center"
              anchorY="middle"
              fontWeight="bold"
            >
              NULL
            </Text>
          </Billboard>
        );
      })}
    </group>
  );
}

// ------------------------------------------------------
// 3D MIN-HEAP / PRIORITY QUEUE COMPUTATION & SCENE
// ------------------------------------------------------

function computeHeapState(snapshots, currentIndex, matrixData) {
  if (!matrixData || !matrixData.data || !snapshots || snapshots.length === 0)
    return [];
  const mat = matrixData.data;
  const rows = mat.length;
  if (rows === 0) return [];

  const rowState = Array.from({ length: rows }, () => ({
    col: -1,
    status: "none",
  }));

  for (let sIdx = 0; sIdx <= currentIndex; sIdx++) {
    const snap = snapshots[sIdx];
    const vars = snap.variables || {};
    const line = snap.sourceLine || "";

    if (
      vars.i !== undefined &&
      (line.includes("minheap.push") || snap.note?.includes("Pushed initial"))
    ) {
      const r = Number(vars.i);
      if (!isNaN(r) && r >= 0 && r < rows) {
        rowState[r] = { col: 0, status: "in_heap" };
      }
    }

    if (
      vars["temp->row"] !== undefined &&
      (line.includes("minheap.pop") || snap.note?.includes("Popped min"))
    ) {
      const r = Number(vars["temp->row"]);
      const c = Number(vars["temp->col"]);
      if (!isNaN(r) && r >= 0 && r < rows) {
        rowState[r] = { col: c, status: "in_hand" };
      }
    }

    if (
      vars["temp->row"] !== undefined &&
      (line.includes("minheap.push") || snap.note?.includes("Pushing next"))
    ) {
      const r = Number(vars["temp->row"]);
      const c = Number(vars["temp->col"]);
      if (!isNaN(r) && r >= 0 && r < rows) {
        if (c + 1 < mat[r].length) {
          rowState[r] = { col: c + 1, status: "in_heap" };
        } else {
          rowState[r] = { col: c, status: "exhausted" };
        }
      }
    }
  }

  const heapNodes = [];
  for (let r = 0; r < rows; r++) {
    const st = rowState[r];
    if (
      st.col >= 0 &&
      st.col < (mat[r]?.length || 0) &&
      st.status !== "none" &&
      st.status !== "exhausted"
    ) {
      heapNodes.push({
        row: r,
        col: st.col,
        val: mat[r][st.col],
        status: st.status,
      });
    }
  }
  return heapNodes.sort((a, b) => a.val - b.val);
}

function AnimatedBeaconPylon({ position, color = "#38bdf8" }) {
  const meshRef = useRef(null);
  const timeRef = useRef(
    ((position?.[0] || 0) * 2 + (position?.[2] || 0) * 3) % 6.28,
  );

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    timeRef.current += delta;
    const s = 1 + Math.sin(timeRef.current * 3) * 0.18;
    meshRef.current.scale.set(s, s, s);
  });

  return (
    <group position={position}>
      <Cylinder args={[0.07, 0.09, 0.16, 16]}>
        <meshStandardMaterial
          color="#1b2028"
          roughness={0.3}
          metalness={0.15}
        />
      </Cylinder>
      <mesh ref={meshRef} position={[0, 0.09, 0]}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

function AnimatedHeapNode({ node, index, defaultPos }) {
  const groupRef = useRef(null);
  const haloRef = useRef(null);
  const currentY = useRef(defaultPos[1]);
  const timeRef = useRef(index * 0.5);

  const isRoot = index === 0;
  const isPopped = node.status === "in_hand";
  const targetElevation = isPopped ? 0.95 : isRoot ? 0.22 : 0;
  const targetZ = isPopped ? defaultPos[2] + 0.35 : defaultPos[2];

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    timeRef.current += delta;

    // Smooth damp lerp on Y position when popped / pushed
    const baseTargetY = defaultPos[1] + targetElevation;
    currentY.current = THREE.MathUtils.damp(
      currentY.current,
      baseTargetY,
      8.5,
      delta,
    );

    // Floating bobbing motion when popped or resting
    const bob = Math.sin(timeRef.current * 3.5) * (isPopped ? 0.055 : 0.02);

    groupRef.current.position.set(
      defaultPos[0],
      currentY.current + bob,
      targetZ,
    );

    // Dynamic tractor-beam hover tilt when popped
    if (isPopped) {
      groupRef.current.rotation.x = Math.sin(timeRef.current * 2.8) * 0.06;
      groupRef.current.rotation.z = Math.cos(timeRef.current * 2.2) * 0.05;
    } else {
      groupRef.current.rotation.x = THREE.MathUtils.damp(
        groupRef.current.rotation.x,
        0,
        8,
        delta,
      );
      groupRef.current.rotation.z = THREE.MathUtils.damp(
        groupRef.current.rotation.z,
        0,
        8,
        delta,
      );
    }

    // Rotating crown halo for root node
    if (haloRef.current) {
      haloRef.current.rotation.z += delta * 1.8;
    }
  });

  const baseColor = isPopped ? "#78350f" : isRoot ? "#064e3b" : "#111827";
  const rimColor = isPopped ? "#fbbf24" : isRoot ? "#10b981" : "#0ea5e9";
  const glowIntensity = isPopped ? 0.9 : isRoot ? 0.8 : 0.45;
  const roleLabel = isPopped
    ? "▲ EXTRACTED (temp)"
    : isRoot
      ? "★ TOP · MIN"
      : index === 1
        ? "◀ LEFT CHILD"
        : index === 2
          ? "RIGHT CHILD ▶"
          : `CHILD #${index}`;

  return (
    <group
      ref={groupRef}
      position={[defaultPos[0], defaultPos[1], defaultPos[2]]}
    >
      {/* Glowing Laser Lift Column under popped node */}
      {isPopped && (
        <group position={[0, -0.52, -0.15]}>
          <Cylinder args={[0.035, 0.035, 1.05, 12]}>
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} />
          </Cylinder>
          <mesh position={[0, -0.52 + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.1, 0.38, 24]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.65} />
          </mesh>
        </group>
      )}

      {/* Root Crown Halo Ring */}
      {isRoot && (
        <mesh
          ref={haloRef}
          position={[0, 0.52, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.34, 0.42, 32]} />
          <meshBasicMaterial color="#34d399" transparent opacity={0.85} />
        </mesh>
      )}

      {/* Outer Sleek Rounded Capsule Chassis */}
      <RoundedBox
        args={[0.92, 0.82, 0.82]}
        radius={0.16}
        smoothness={4}
        castShadow
      >
        <meshStandardMaterial
          color={baseColor}
          emissive={rimColor}
          emissiveIntensity={glowIntensity}
          roughness={0.34}
          metalness={0.15}
        />
      </RoundedBox>

      {/* Inset Front Display Glass Bevel */}
      <RoundedBox
        args={[0.82, 0.72, 0.04]}
        radius={0.12}
        smoothness={4}
        position={[0, 0, 0.41]}
      >
        <meshStandardMaterial
          color={isPopped ? "#451a03" : isRoot ? "#022c22" : "#101319"}
          emissive={rimColor}
          emissiveIntensity={glowIntensity * 0.7}
          roughness={0.34}
          metalness={0.15}
        />
      </RoundedBox>

      {/* Camera-Billboarded Ultra-Crisp Content */}
      <Billboard position={[0, 0, 0.47]}>
        {/* Role Hierarchy Badge */}
        <group position={[0, 0.58, 0]}>
          <RoundedBox
            args={[roleLabel.length * 0.075 + 0.32, 0.22, 0.02]}
            radius={0.06}
          >
            <meshStandardMaterial
              color={isPopped ? "#78350f" : isRoot ? "#064e3b" : "#082f49"}
              emissive={rimColor}
              emissiveIntensity={0.6}
              roughness={0.34}
            />
          </RoundedBox>
          <Text
            position={[0, 0, 0.02]}
            fontSize={0.13}
            color={isPopped ? "#fef08a" : isRoot ? "#a7f3d0" : "#bae6fd"}
            anchorX="center"
            anchorY="middle"
            fontWeight="bold"
            outlineWidth={0.02}
            outlineColor="#07090c"
          >
            {roleLabel}
          </Text>
        </group>

        {/* Primary Value: Crisp High-Contrast Pure White */}
        <Text
          position={[0, 0.04, 0.01]}
          fontSize={0.44}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
          outlineWidth={0.045}
          outlineColor="#07090c"
          material-toneMapped={false}
        >
          {String(node.val)}
        </Text>

        {/* Source Matrix Coordinate Pill Badge */}
        <group position={[0, -0.28, 0.01]}>
          <RoundedBox args={[0.72, 0.22, 0.02]} radius={0.06}>
            <meshStandardMaterial
              color={isPopped ? "#78350f" : isRoot ? "#064e3b" : "#0d1324"}
              emissive={rimColor}
              emissiveIntensity={0.4}
              roughness={0.34}
            />
          </RoundedBox>
          <Text
            position={[0, 0, 0.02]}
            fontSize={0.14}
            color={isPopped ? "#fde68a" : isRoot ? "#6ee7b7" : "#cbd5e1"}
            anchorX="center"
            anchorY="middle"
            fontWeight="bold"
            outlineWidth={0.025}
            outlineColor="#07090c"
          >
            {`mat[${node.row}][${node.col}]`}
          </Text>
        </group>
      </Billboard>
    </group>
  );
}

function AnimatedHeapBranch({ start, end, mid, color = "#38bdf8", index = 0 }) {
  const pulseRef = useRef(null);
  const timeRef = useRef(index * 0.45);

  useFrame((_, delta) => {
    if (!pulseRef.current) return;
    timeRef.current += delta;
    const t = (timeRef.current * 0.85) % 1;
    const u = 1 - t;
    const px = u * u * start[0] + 2 * u * t * mid[0] + t * t * end[0];
    const py = u * u * start[1] + 2 * u * t * mid[1] + t * t * end[1];
    const pz = u * u * start[2] + 2 * u * t * mid[2] + t * t * end[2];
    pulseRef.current.position.set(px, py, pz);
  });

  return (
    <group>
      <QuadraticBezierLine
        start={start}
        end={end}
        mid={mid}
        color={color}
        lineWidth={3.6}
        transparent
        opacity={0.88}
      />
      {/* Joint Sockets */}
      <mesh position={start}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={end}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {/* Traveling Energy Pulse Photon */}
      <mesh ref={pulseRef} position={start}>
        <sphereGeometry args={[0.065, 12, 12]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
    </group>
  );
}

function MinHeap3D({ heapNodes = [], variables, position = [3.6, 0, 0] }) {
  if (!heapNodes || heapNodes.length === 0) return null;

  // Hierarchical binary tree layout coordinates (Root, Level 1, Level 2)
  const nodePositions = [
    // Level 0: Root (Top)
    [0, 2.25, -0.05],
    // Level 1: Left Child, Right Child
    [-1.25, 1.15, 0.25],
    [1.25, 1.15, 0.25],
    // Level 2: Left-Left, Left-Right, Right-Left, Right-Right
    [-1.8, 0.1, 0.55],
    [-0.6, 0.1, 0.55],
    [0.6, 0.1, 0.55],
    [1.8, 0.1, 0.55],
  ];

  const inHeapCount = heapNodes.filter((n) => n.status !== "in_hand").length;
  const rootVal = heapNodes[0]?.val;

  return (
    <group position={position}>
      {/* Sleek Obsidian Cyber Pedestal matching Matrix Platform */}
      <RoundedBox
        args={[4.8, 0.16, 2.8]}
        radius={0.12}
        smoothness={4}
        position={[0, -0.08, 0.25]}
        receiveShadow
      >
        <meshStandardMaterial
          color="#14181e"
          roughness={0.85}
          metalness={0.12}
        />
      </RoundedBox>

      {/* Glowing Perimeter Rim */}
      <RoundedBox
        args={[4.86, 0.03, 2.86]}
        radius={0.12}
        smoothness={4}
        position={[0, 0.005, 0.25]}
      >
        <meshStandardMaterial
          color="#0284c7"
          emissive="#38bdf8"
          emissiveIntensity={0.85}
          roughness={0.34}
        />
      </RoundedBox>

      {/* 4 Corner Beacon Pylons with Subtle Pulsing Cores */}
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([cx, cz], pIdx) => {
        const px = cx * (4.8 / 2 - 0.1);
        const pz = 0.25 + cz * (2.8 / 2 - 0.1);
        return (
          <AnimatedBeaconPylon
            key={pIdx}
            position={[px, 0.06, pz]}
            color="#38bdf8"
          />
        );
      })}

      {/* Holographic Socket Rings on Pedestal floor under active positions */}
      {nodePositions
        .slice(0, Math.min(heapNodes.length, 7))
        .map((nPos, sIdx) => (
          <mesh
            key={`socket-${sIdx}`}
            position={[nPos[0], 0.015, nPos[2]]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.22, 0.38, 24]} />
            <meshBasicMaterial
              color={sIdx === 0 ? "#10b981" : "#0ea5e9"}
              transparent
              opacity={0.35}
            />
          </mesh>
        ))}

      {/* Ambient Underglow Light */}
      <pointLight
        position={[0, 0.35, 0.25]}
        intensity={1.8}
        color="#0ea5e9"
        distance={5.5}
      />

      {/* Floating HUD Title Card */}
      <Billboard position={[0, 3.45, 0]}>
        <RoundedBox args={[4.2, 0.76, 0.05]} radius={0.1} smoothness={4}>
          <meshStandardMaterial
            color="#101319"
            emissive="#0c4a6e"
            emissiveIntensity={0.45}
            roughness={0.25}
            metalness={0.15}
          />
        </RoundedBox>
        {/* Cyan Top Edge Stripe */}
        <mesh position={[0, 0.36, 0.03]}>
          <planeGeometry args={[4.0, 0.025]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
        <Text
          position={[0, 0.14, 0.04]}
          fontSize={0.22}
          color="#ffffff"
          fontWeight="bold"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.03}
          outlineColor="#07090c"
        >
          ◈ PRIORITY QUEUE · MIN-HEAP
        </Text>
        <Text
          position={[0, -0.16, 0.04]}
          fontSize={0.14}
          color="#34d399"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
          outlineWidth={0.02}
          outlineColor="#07090c"
        >
          {`Size: ${inHeapCount} · Root (Min): ${rootVal ?? variables?.mini ?? "-"} · O(log K)`}
        </Text>
      </Billboard>

      {/* Dynamic Laser Energy Conduit Beams connecting Parent and Child Nodes */}
      {heapNodes.map((childNode, i) => {
        if (i === 0) return null;
        const p = Math.floor((i - 1) / 2);
        const parentNode = heapNodes[p];
        if (!parentNode) return null;

        const defaultP = nodePositions[p] || [0, 1, 0];
        const defaultC = nodePositions[i] || [0, 0, 0];

        const isParentPopped = parentNode.status === "in_hand";
        const isChildPopped = childNode.status === "in_hand";

        const pPos = isParentPopped
          ? [defaultP[0], defaultP[1] + 0.95, defaultP[2] + 0.35]
          : defaultP;
        const cPos = isChildPopped
          ? [defaultC[0], defaultC[1] + 0.95, defaultC[2] + 0.35]
          : defaultC;

        const startY = pPos[1] - 0.35;
        const endY = cPos[1] + 0.35;
        const midX = (pPos[0] + cPos[0]) / 2;
        const midY = (startY + endY) / 2;
        const midZ = (pPos[2] + cPos[2]) / 2;

        const beamColor =
          isChildPopped || isParentPopped ? "#fbbf24" : "#38bdf8";

        return (
          <AnimatedHeapBranch
            key={`edge-${p}-${i}`}
            start={[pPos[0], startY, pPos[2]]}
            end={[cPos[0], endY, cPos[2]]}
            mid={[midX, midY, midZ]}
            color={beamColor}
            index={i}
          />
        );
      })}

      {/* 3D High-Tech Heap Nodes with Smooth Spring Physics */}
      {heapNodes.map((node, i) => {
        const defaultPos = nodePositions[i] || [0, 1, 0];
        return (
          <AnimatedHeapNode
            key={`${node.row}-${node.col}-${i}`}
            node={node}
            index={i}
            defaultPos={defaultPos}
          />
        );
      })}
    </group>
  );
}

// ------------------------------------------------------
// 3D 2D-MATRIX SCENE & ANIMATED TILES
// ------------------------------------------------------

function AnimatedMatrixTile({
  val,
  rIdx,
  cIdx,
  x,
  z,
  isActive,
  isSwapTarget,
  isRowActive,
  isInHeap,
  isHeapTop,
  isPopped,
  isNextCandidate,
  isCompleted,
  tileWidth = 1.05,
  tileHeight = 0.28,
  tileDepth = 1.05,
}) {
  const groupRef = useRef(null);
  const haloRef = useRef(null);
  const pillarRef = useRef(null);
  const currentY = useRef(0);
  const timeRef = useRef((rIdx * 7 + cIdx) * 0.3);

  const targetElevate =
    isActive || isSwapTarget ? 0.72 : isRowActive ? 0.24 : 0;

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    timeRef.current += delta;

    // Smooth damp lerping for tile elevation when active or row-active
    currentY.current = THREE.MathUtils.damp(
      currentY.current,
      targetElevate,
      9.5,
      delta,
    );

    // Micro-hover bobbing when active or swap target
    const bob =
      isActive || isSwapTarget ? Math.sin(timeRef.current * 4.0) * 0.045 : 0;

    groupRef.current.position.set(x, currentY.current + bob, z);

    // Dynamic scale pulse on active
    const scaleFactor =
      isActive || isSwapTarget
        ? 1.05 + Math.sin(timeRef.current * 4.0) * 0.025
        : 1.0;
    groupRef.current.scale.set(scaleFactor, scaleFactor, scaleFactor);

    // Dynamic laser pillar underneath elevated tile
    if (pillarRef.current) {
      const liftH = Math.max(0.01, currentY.current + bob);
      pillarRef.current.scale.set(1, liftH, 1);
      pillarRef.current.position.y = -liftH / 2;
      pillarRef.current.visible = currentY.current > 0.04;
    }

    // Rotating active halo ring
    if (haloRef.current) {
      haloRef.current.rotation.z += delta * 2.2;
    }
  });

  let baseColor = "#E6ECF5";
  let rimColor = "#B8C6DC";
  let rimIntensity = 0.08;
  let textColor = "#28415F";

  if (isActive || isHeapTop) {
    baseColor = "#E7A454";
    rimColor = "#D48A3E";
    rimIntensity = 0.16;
    textColor = "#FFFFFF";
  } else if (isSwapTarget) {
    baseColor = "#54A9A4";
    rimColor = "#38938D";
    rimIntensity = 0.16;
    textColor = "#FFFFFF";
  } else if (isCompleted) {
    baseColor = "#78B99B";
    rimColor = "#479B78";
    rimIntensity = 0.12;
    textColor = "#FFFFFF";
  } else if (isInHeap) {
    baseColor = "#829BD0";
    rimColor = "#6985C2";
    rimIntensity = 0.12;
    textColor = "#FFFFFF";
  } else if (isNextCandidate) {
    baseColor = "#73B69D";
    rimColor = "#519D7C";
    rimIntensity = 0.1;
    textColor = "#FFFFFF";
  } else if (isPopped) {
    baseColor = "#DCE4EE";
    rimColor = "#B9C6D8";
    rimIntensity = 0.025;
    textColor = "#60738F";
  } else if (isRowActive) {
    baseColor = "#B7C9EA";
    rimColor = "#819FD6";
    rimIntensity = 0.1;
    textColor = "#253E67";
  }

  const cellY = tileHeight / 2;

  return (
    <group ref={groupRef} position={[x, 0, z]}>
      {/* Glowing vertical laser pillar under elevated tile */}
      <group ref={pillarRef} position={[0, 0, 0]} visible={false}>
        <Cylinder args={[0.045, 0.045, 1, 12]}>
          <meshBasicMaterial color={rimColor} transparent opacity={0.85} />
        </Cylinder>
        <mesh position={[0, -0.48, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.08, 0.28, 24]} />
          <meshBasicMaterial color={rimColor} transparent opacity={0.65} />
        </mesh>
      </group>

      {/* Outer Tile Slab */}
      <RoundedBox
        args={[tileWidth, tileHeight, tileDepth]}
        radius={0.08}
        smoothness={4}
        position={[0, cellY, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={baseColor}
          emissive={rimColor}
          emissiveIntensity={rimIntensity}
          roughness={0.34}
          metalness={0.15}
        />
      </RoundedBox>

      {/* Inset Top Plate for 3D Bevel Lighting */}
      <RoundedBox
        args={[tileWidth - 0.1, 0.025, tileDepth - 0.1]}
        radius={0.06}
        smoothness={4}
        position={[0, cellY + tileHeight / 2 + 0.012, 0]}
      >
        <meshStandardMaterial
          color={
            isActive
              ? "#b45309"
              : isSwapTarget
                ? "#0369a1"
                : isCompleted
                  ? "#065f46"
                  : "#1a2234"
          }
          emissive={rimColor}
          emissiveIntensity={rimIntensity * 0.8}
          roughness={0.34}
          metalness={0.15}
        />
      </RoundedBox>

      {/* Ultra-Crisp Billboarded Number & Highly-Visible Coordinate Badge */}
      <Billboard position={[0, cellY + tileHeight / 2 + 0.38, 0]}>
        {(isActive || isSwapTarget || isHeapTop) && (
          <>
            {/* Glowing Outer Halo Ring with Rotation on Active */}
            <mesh ref={haloRef} position={[0, 0.08, -0.012]}>
              <ringGeometry args={[0.36, 0.4, 32]} />
              <meshBasicMaterial color={rimColor} transparent opacity={0.95} />
            </mesh>
            {/* Dark Contrast Disc */}
            <mesh position={[0, 0.08, -0.01]}>
              <circleGeometry args={[0.36, 32]} />
              <meshBasicMaterial
                color={
                  isActive ? "#78350f" : isSwapTarget ? "#083344" : "#082f49"
                }
                transparent
                opacity={0.94}
              />
            </mesh>
          </>
        )}
        <Text
          position={[0, 0.08, 0]}
          fontSize={0.54}
          color={textColor}
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
          outlineWidth={0.05}
          outlineColor="#07090c"
          material-toneMapped={false}
        >
          {String(val)}
        </Text>

        {/* Highly-Visible Holographic Coordinate Badge [r, c] */}
        <group position={[0, -0.34, 0]}>
          <RoundedBox args={[0.62, 0.22, 0.02]} radius={0.06}>
            <meshStandardMaterial
              color={
                isActive ? "#78350f" : isSwapTarget ? "#083344" : "#0d1324"
              }
              emissive={rimColor}
              emissiveIntensity={isActive || isSwapTarget ? 0.75 : 0.4}
              roughness={0.34}
            />
          </RoundedBox>
          <Text
            position={[0, 0, 0.03]}
            fontSize={0.15}
            color={isActive || isSwapTarget ? "#ffffff" : "#bae6fd"}
            anchorX="center"
            anchorY="middle"
            fontWeight="bold"
            outlineWidth={0.03}
            outlineColor="#07090c"
          >
            {`[${rIdx},${cIdx}]`}
          </Text>
        </group>
      </Billboard>
    </group>
  );
}

function MatrixScene({
  matrixData,
  variables,
  snapshots = [],
  currentIndex = 0,
}) {
  const { data } = matrixData;
  const rows = data.length;
  const cols = data[0]?.length || 1;
  const spacing = 1.35;
  const tileWidth = 1.05;
  const tileHeight = 0.28;
  const tileDepth = 1.05;

  const heapNodes = useMemo(
    () => computeHeapState(snapshots, currentIndex, matrixData),
    [snapshots, currentIndex, matrixData],
  );
  const hasHeap = heapNodes.length > 0;
  const xOffset = hasHeap ? -2.8 : 0;
  const matrixPlatformWidth = cols * spacing + 0.92;
  const heapPlatformWidth = 4.8;
  const heapX =
    xOffset + matrixPlatformWidth / 2 + 0.65 + heapPlatformWidth / 2;

  const activeRow = toNumber(
    variables?.["temp->row"] ?? variables?.row ?? variables?.r ?? variables?.i,
  );
  const activeCol = toNumber(
    variables?.["temp->col"] ?? variables?.col ?? variables?.c ?? variables?.j,
  );

  const hasActiveCell =
    activeRow !== null &&
    activeCol !== null &&
    activeRow >= 0 &&
    activeRow < rows &&
    activeCol >= 0 &&
    activeCol < cols;

  const swapRow = activeCol;
  const swapCol = activeRow;
  const isSwapActive =
    hasActiveCell &&
    swapRow !== null &&
    swapCol !== null &&
    swapRow >= 0 &&
    swapRow < rows &&
    swapCol >= 0 &&
    swapCol < cols &&
    (swapRow !== activeRow || swapCol !== activeCol);

  const activeX = hasActiveCell
    ? (activeCol - (cols - 1) / 2) * spacing + xOffset
    : 0;
  const activeZ = hasActiveCell ? (activeRow - (rows - 1) / 2) * spacing : 0;

  const swapX = isSwapActive
    ? (swapCol - (cols - 1) / 2) * spacing + xOffset
    : 0;
  const swapZ = isSwapActive ? (swapRow - (rows - 1) / 2) * spacing : 0;

  const isCompleted =
    snapshots.length > 1 && currentIndex === snapshots.length - 1;

  const startVal =
    variables?.start !== undefined ? variables.start : variables?.mini;
  const endVal = variables?.end !== undefined ? variables.end : variables?.maxi;
  const hasRange =
    startVal !== undefined &&
    endVal !== undefined &&
    String(startVal) !== "2147483647" &&
    String(endVal) !== "-2147483648";

  return (
    <group position={[0, 0, 0]}>
      {/* Neon Underglow Ambient Light */}
      <pointLight
        position={[xOffset, -0.3, 0]}
        intensity={isCompleted ? 4.2 : 3.0}
        color={isCompleted ? "#10b981" : "#0ea5e9"}
        distance={8.0}
      />

      {/* Main Baseplate Platform Chassis */}
      <RoundedBox
        args={[cols * spacing + 0.92, 0.16, rows * spacing + 0.92]}
        radius={0.09}
        smoothness={4}
        position={[xOffset, -0.08, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          color="#14181e"
          roughness={0.85}
          metalness={0.12}
        />
      </RoundedBox>

      {/* Glowing Neon Cyber Rim around Platform */}
      <RoundedBox
        args={[cols * spacing + 0.98, 0.03, rows * spacing + 0.98]}
        radius={0.09}
        smoothness={4}
        position={[xOffset, 0.005, 0]}
      >
        <meshStandardMaterial
          color={isCompleted ? "#10b981" : "#0ea5e9"}
          emissive={isCompleted ? "#10b981" : "#38bdf8"}
          emissiveIntensity={1.0}
          roughness={0.34}
        />
      </RoundedBox>

      {/* 4 Cyber Corner Beacon Pylons with Subtle Pulsing Cores */}
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([cx, cz], i) => {
        const bx = xOffset + cx * ((cols * spacing + 0.92) / 2 - 0.08);
        const bz = cz * ((rows * spacing + 0.92) / 2 - 0.08);
        return (
          <AnimatedBeaconPylon
            key={i}
            position={[bx, 0.06, bz]}
            color={isCompleted ? "#34d399" : "#38bdf8"}
          />
        );
      })}

      {/* Floating Completion Banner */}
      {isCompleted && (
        <Billboard position={[xOffset, 3.4, 0]}>
          <RoundedBox args={[3.2, 0.44, 0.05]} radius={0.08}>
            <meshStandardMaterial
              color="#064e3b"
              emissive="#10b981"
              emissiveIntensity={0.6}
              roughness={0.34}
            />
          </RoundedBox>
          <Text
            position={[0, 0, 0.03]}
            fontSize={0.18}
            color="#ecfdf5"
            fontWeight="bold"
            anchorX="center"
            anchorY="middle"
          >
            ✓ Matrix Dry-Run Complete
          </Text>
        </Billboard>
      )}

      {/* Floating 3D Range HUD Banner (Billboarded) */}
      {hasRange && (
        <Billboard position={[xOffset, 3.8, -((rows - 1) / 2) * spacing - 1.3]}>
          <RoundedBox args={[4.8, 0.82, 0.08]} radius={0.12} smoothness={4}>
            <meshStandardMaterial
              color="#14181e"
              emissive="#0c4a6e"
              emissiveIntensity={0.4}
              roughness={0.3}
              metalness={0.15}
            />
          </RoundedBox>
          <Text
            position={[0, 0.14, 0.06]}
            fontSize={0.25}
            color="#ffffff"
            anchorX="center"
            anchorY="middle"
            fontWeight="bold"
          >
            {`Current Range: [${startVal}, ${endVal}]`}
          </Text>
          <Text
            position={[0, -0.16, 0.06]}
            fontSize={0.16}
            color="#fbbf24"
            anchorX="center"
            anchorY="middle"
            fontWeight="bold"
          >
            {`mini: ${variables?.mini ?? "-"} | maxi: ${variables?.maxi ?? "-"} | span: ${Number(endVal) - Number(startVal)}`}
          </Text>
        </Billboard>
      )}

      {/* Column Headers along top edge - Floating Holographic Glass Badges */}
      {Array.from({ length: cols }).map((_, cIdx) => {
        const x = (cIdx - (cols - 1) / 2) * spacing + xOffset;
        const z = -((rows - 1) / 2) * spacing - 1.25;
        const isColActive = activeCol === cIdx;
        return (
          <Billboard key={`col-hdr-${cIdx}`} position={[x, 0.42, z]}>
            <RoundedBox args={[0.96, 0.42, 0.04]} radius={0.09}>
              <meshStandardMaterial
                color={isColActive ? "#d97706" : "#181c23"}
                emissive={isColActive ? "#fbbf24" : "#0ea5e9"}
                emissiveIntensity={isColActive ? 1.1 : 0.55}
                roughness={0.34}
                metalness={0.15}
              />
            </RoundedBox>
            <Text
              position={[0, 0, 0.03]}
              fontSize={0.22}
              color={isColActive ? "#ffffff" : "#bae6fd"}
              anchorX="center"
              anchorY="middle"
              fontWeight="bold"
              outlineWidth={0.03}
              outlineColor="#07090c"
            >
              {`C${cIdx}`}
            </Text>
          </Billboard>
        );
      })}

      {/* Row Headers along left edge - Floating Holographic Glass Badges */}
      {data.map((_, rIdx) => {
        const z = (rIdx - (rows - 1) / 2) * spacing;
        const x = -((cols - 1) / 2) * spacing - 1.25 + xOffset;
        const isRowActive = activeRow === rIdx;
        return (
          <Billboard key={`row-hdr-${rIdx}`} position={[x, 0.42, z]}>
            <RoundedBox args={[0.96, 0.42, 0.04]} radius={0.09}>
              <meshStandardMaterial
                color={isRowActive ? "#d97706" : "#181c23"}
                emissive={isRowActive ? "#fbbf24" : "#0ea5e9"}
                emissiveIntensity={isRowActive ? 1.1 : 0.55}
                roughness={0.34}
                metalness={0.15}
              />
            </RoundedBox>
            <Text
              position={[0, 0, 0.03]}
              fontSize={0.22}
              color={isRowActive ? "#ffffff" : "#bae6fd"}
              anchorX="center"
              anchorY="middle"
              fontWeight="bold"
              outlineWidth={0.03}
              outlineColor="#07090c"
            >
              {`R${rIdx}`}
            </Text>
          </Billboard>
        );
      })}

      {/* Dynamic 3D Swap Trajectory Curve */}
      {isSwapActive && (
        <QuadraticBezierLine
          start={[activeX, 0.56, activeZ]}
          end={[swapX, 0.56, swapZ]}
          mid={[(activeX + swapX) / 2, 1.5, (activeZ + swapZ) / 2]}
          color="#f59e0b"
          lineWidth={3.5}
        />
      )}

      {/* 3D Pointer Arrows */}
      {hasActiveCell && (
        <GlidingPointerArrow
          targetX={activeX}
          targetY={0.56 + 1.05}
          targetZ={activeZ}
          label={
            isSwapActive
              ? `mat[${activeRow}][${activeCol}]`
              : variables?.["temp->data"]
                ? `top: ${variables["temp->data"]}`
                : `mat[${activeRow}][${activeCol}]`
          }
          color="#f59e0b"
        />
      )}
      {isSwapActive && (
        <GlidingPointerArrow
          targetX={swapX}
          targetY={0.56 + 1.05}
          targetZ={swapZ}
          label={`mat[${swapRow}][${swapCol}]`}
          color="#06b6d4"
          indexInGroup={1}
        />
      )}

      {/* 3D Uniform Isometric Matrix Tiles with Inset Cyber Bevel & 60fps Spring Physics */}
      {data.map((row, rIdx) =>
        row.map((val, cIdx) => {
          const x = (cIdx - (cols - 1) / 2) * spacing + xOffset;
          const z = (rIdx - (rows - 1) / 2) * spacing;
          const isActive = activeRow === rIdx && activeCol === cIdx;
          const isSwapTarget =
            isSwapActive && swapRow === rIdx && swapCol === cIdx;
          const isRowActive =
            activeRow === rIdx &&
            (activeCol === null || activeCol < 0 || activeCol >= cols);

          // Check if this cell is currently in the heap
          const heapNodeForCell = heapNodes.find(
            (h) => h.row === rIdx && h.col === cIdx,
          );
          const isInHeap = Boolean(
            heapNodeForCell && heapNodeForCell.status !== "exhausted",
          );
          const isHeapTop =
            isInHeap &&
            heapNodes[0]?.row === rIdx &&
            heapNodes[0]?.col === cIdx;

          const isPopped =
            activeRow === rIdx && activeCol !== null && cIdx < activeCol;
          const isNextCandidate =
            activeRow === rIdx && activeCol !== null && cIdx === activeCol + 1;

          return (
            <AnimatedMatrixTile
              key={`${rIdx}-${cIdx}`}
              val={val}
              rIdx={rIdx}
              cIdx={cIdx}
              x={x}
              z={z}
              isActive={isActive}
              isSwapTarget={isSwapTarget}
              isRowActive={isRowActive}
              isInHeap={isInHeap}
              isHeapTop={isHeapTop}
              isPopped={isPopped}
              isNextCandidate={isNextCandidate}
              isCompleted={isCompleted}
              tileWidth={tileWidth}
              tileHeight={tileHeight}
              tileDepth={tileDepth}
            />
          );
        }),
      )}

      {/* 3D Min-Heap Tree / Shelf Component */}
      {hasHeap && (
        <MinHeap3D
          heapNodes={heapNodes}
          variables={variables}
          position={[heapX, 0, 0]}
        />
      )}
    </group>
  );
}

// ------------------------------------------------------
// 3D ARRAY / SCALAR SCENE & ANIMATED BARS
// ------------------------------------------------------

function AnimatedArrayBar({
  item,
  index,
  x,
  targetHeight,
  isHuge,
  displayValue,
  hasPointer,
  isChanged,
  isArray,
  barColor,
}) {
  const groupRef = useRef(null);
  const meshRef = useRef(null);
  const badgeRef = useRef(null);
  const currentHeight = useRef(targetHeight);
  const currentY = useRef(0);
  const previousValue = useRef(item.value);
  const pulseRef = useRef(1);

  const targetElevation = hasPointer ? 0.38 : isChanged ? 0.12 : 0;

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    if (previousValue.current !== item.value) {
      previousValue.current = item.value;
      pulseRef.current = 1.12;
    }
    pulseRef.current = THREE.MathUtils.damp(pulseRef.current, 1, 8, delta);
    currentHeight.current = THREE.MathUtils.damp(
      currentHeight.current,
      targetHeight,
      9,
      delta,
    );
    currentY.current = THREE.MathUtils.damp(
      currentY.current,
      targetElevation,
      8,
      delta,
    );

    groupRef.current.position.set(x, currentY.current, 0);

    const activeHeight = Math.max(
      0.2,
      currentHeight.current * pulseRef.current,
    );
    const squashXZ = 1 / Math.sqrt(pulseRef.current);

    if (meshRef.current) {
      meshRef.current.scale.set(squashXZ, activeHeight, squashXZ);
      meshRef.current.position.y = activeHeight / 2;
    }
    if (badgeRef.current) badgeRef.current.position.y = activeHeight + 0.34;
  });

  const valueText = String(displayValue ?? item.value);
  const indexText = String(item.label ?? index);
  const valuePillWidth = Math.max(
    0.72,
    Math.min(1.75, valueText.length * 0.16 + 0.34),
  );
  const indexPillWidth = Math.max(
    0.68,
    Math.min(1.25, indexText.length * 0.09 + 0.38),
  );
  const indexTextColor = isArray ? "#526B91" : "#756294";

  return (
    <group ref={groupRef} position={[x, 0, 0]}>
      <RoundedBox
        ref={meshRef}
        args={[0.84, 1, 0.72]}
        radius={0.085}
        smoothness={5}
        position={[0, targetHeight / 2, 0]}
        scale={[1, targetHeight, 1]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={barColor}
          emissive={hasPointer ? barColor : "#000000"}
          emissiveIntensity={hasPointer ? 0.045 : isChanged ? 0.02 : 0}
          roughness={0.58}
          metalness={0.015}
        />
      </RoundedBox>

      <Billboard ref={badgeRef} position={[0, targetHeight + 0.34, 0]}>
        <RoundedBox
          args={[valuePillWidth, 0.4, 0.055]}
          radius={0.105}
          smoothness={5}
          position={[0, 0, -0.025]}
          castShadow
        >
          <meshStandardMaterial
            color="#FFFFFF"
            roughness={0.62}
            metalness={0}
          />
        </RoundedBox>
        <Text
          position={[0, 0, 0.018]}
          fontSize={isHuge ? 0.145 : valueText.length > 5 ? 0.19 : 0.255}
          color="#263D5B"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
          outlineWidth={0.004}
          outlineColor="#FFFFFF"
          material-toneMapped={false}
        >
          {valueText}
        </Text>
      </Billboard>

      <Billboard position={[0, -0.27, 0.48]}>
        <RoundedBox
          args={[indexPillWidth, 0.27, 0.045]}
          radius={0.07}
          smoothness={4}
        >
          <meshStandardMaterial
            color={hasPointer ? "#EEF3FF" : "#FFFFFF"}
            roughness={0.7}
            metalness={0}
          />
        </RoundedBox>
        <Text
          position={[0, 0, 0.012]}
          fontSize={0.145}
          color={hasPointer ? barColor : indexTextColor}
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
          outlineWidth={0.003}
          outlineColor="#FFFFFF"
        >
          {indexText}
        </Text>
      </Billboard>
    </group>
  );
}

function PointerBridgeArc({ p1, p2, itemsLength, spacing, maxValue }) {
  const pulseRef = useRef(null);
  const timeRef = useRef(0);
  const x1 = (p1.index - (itemsLength - 1) / 2) * spacing;
  const x2 = (p2.index - (itemsLength - 1) / 2) * spacing;
  const isSameIndex = Math.abs(x1 - x2) < 0.1;
  const startX = Math.min(x1, x2);
  const endX = Math.max(x1, x2);
  const midX = (startX + endX) / 2;
  const distance = endX - startX;
  const arcY = Math.max(3.5, maxValue * 0.95 + 1.5 + distance * 0.13);

  const start = useMemo(() => [startX, 2, 0], [startX]);
  const end = useMemo(() => [endX, 2, 0], [endX]);
  const mid = useMemo(() => [midX, arcY, 0], [midX, arcY]);

  useFrame((_, delta) => {
    if (!pulseRef.current || isSameIndex) return;
    timeRef.current += delta;
    const t = (timeRef.current * 0.55) % 1;
    const u = 1 - t;
    const px = u * u * start[0] + 2 * u * t * mid[0] + t * t * end[0];
    const py = u * u * start[1] + 2 * u * t * mid[1] + t * t * end[1];
    const pz = u * u * start[2] + 2 * u * t * mid[2] + t * t * end[2];
    pulseRef.current.position.set(px, py, pz);
  });

  if (isSameIndex) return null;

  const interactionLabel = `${p1.name} ↔ ${p2.name} (Δ=${Math.abs(p1.index - p2.index)})`;
  const pillWidth = Math.max(
    1.7,
    Math.min(3.8, interactionLabel.length * 0.095 + 0.45),
  );

  return (
    <group>
      <QuadraticBezierLine
        start={start}
        end={end}
        mid={mid}
        color="#8298BA"
        lineWidth={2}
        transparent
        opacity={0.68}
      />
      <mesh ref={pulseRef} position={start}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshStandardMaterial color="#587DB8" roughness={0.42} metalness={0} />
      </mesh>
      <Billboard position={[midX, arcY + 0.27, 0]}>
        <RoundedBox
          args={[pillWidth, 0.34, 0.05]}
          radius={0.09}
          smoothness={5}
          position={[0, 0, -0.015]}
          castShadow
        >
          <meshStandardMaterial
            color="#FFFFFF"
            roughness={0.65}
            metalness={0}
          />
        </RoundedBox>
        <Text
          position={[0, 0, 0.018]}
          fontSize={0.145}
          color="#405B82"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          {interactionLabel}
        </Text>
      </Billboard>
    </group>
  );
}

function ArrayScene({ items, arrayName, variables, changedVarNames }) {
  const maxValue = Math.max(
    1,
    ...items.map((it) => {
      const v = it.value;
      return Math.abs(v) > 1000000 ? 10 : Math.abs(v);
    }),
  );
  const spacing = items.length > 8 ? 1.05 : 1.38;
  const isArray = Boolean(arrayName);
  const activePointers = useMemo(
    () => findActivePointers(variables, items.length),
    [variables, items.length],
  );

  return (
    <group>
      {/* Interactive 3D Overhead Pointer Bridge when 2+ pointers are active */}
      {activePointers.length >= 2 && (
        <PointerBridgeArc
          p1={activePointers[0]}
          p2={activePointers[1]}
          itemsLength={items.length}
          spacing={spacing}
          maxValue={maxValue}
        />
      )}

      {/* 3D Dynamic Spring-Damped Array / Variable Blocks */}
      {items.map((item, index) => {
        const rawVal = item.value;
        const isHuge = Math.abs(rawVal) > 1000000;
        const clampedVal = isHuge ? (rawVal > 0 ? 10 : -10) : rawVal;
        const targetHeight = 0.55 + (Math.abs(clampedVal) / maxValue) * 2.7;
        const x = (index - (items.length - 1) / 2) * spacing;
        const pointersOnIndex = activePointers.filter((p) => p.index === index);
        const hasPointer = pointersOnIndex.length > 0;
        const isChanged =
          changedVarNames.has(item.label) ||
          (isArray && changedVarNames.has(arrayName));
        const barColor = hasPointer
          ? getPointerColor(pointersOnIndex[0].name)
          : isChanged
            ? "#DF9B50"
            : isArray
              ? "#6D8FD5"
              : "#917CC8";

        const displayValue = isHuge
          ? rawVal > 0
            ? "INT_MAX"
            : "INT_MIN"
          : String(rawVal);

        return (
          <AnimatedArrayBar
            key={item.label || index}
            item={item}
            index={index}
            x={x}
            targetHeight={targetHeight}
            isHuge={isHuge}
            displayValue={displayValue}
            hasPointer={hasPointer}
            isChanged={isChanged}
            isArray={isArray}
            barColor={barColor}
          />
        );
      })}

      {/* Floating 3D Pointer Arrows that physically leap between blocks */}
      {activePointers.map((ptr) => {
        const x = (ptr.index - (items.length - 1) / 2) * spacing;
        const targetBlock = items[ptr.index];
        const blockVal = targetBlock ? targetBlock.value : 1;
        const isHuge = Math.abs(blockVal) > 1000000;
        const clampedVal = isHuge ? 10 : blockVal;
        const height = 0.55 + (Math.abs(clampedVal) / maxValue) * 2.7;
        const targetY = height + 0.28;

        return (
          <GlidingPointerArrow
            key={ptr.name}
            targetX={x}
            targetY={targetY}
            targetZ={0}
            label={ptr.name}
            color={getPointerColor(ptr.name)}
            indexInGroup={ptr.indexInGroup}
          />
        );
      })}
    </group>
  );
}

// ------------------------------------------------------
// 3D HASH MAP / FREQUENCY SCENE
// ------------------------------------------------------

function extractHashMapData(snapshots, currentIndex, variables) {
  if (!snapshots || snapshots.length === 0) return null;

  const hasMapVar = Object.keys(variables || {}).some(
    (k) =>
      /count|freq|hash|occ|map/i.test(k) || k === "maxFreq" || k === "maxAns",
  );
  if (!hasMapVar) return null;

  let arrData = [];
  for (const s of snapshots) {
    for (const [k, v] of Object.entries(s?.variables || {})) {
      if (/arr|nums|vec/i.test(k)) {
        const parsed = parseArrayValue(v);
        if (parsed && parsed.length > 0) {
          arrData = parsed;
          break;
        }
      }
    }
    if (arrData.length > 0) break;
  }

  const freqMap = new Map();
  for (let idx = 0; idx <= currentIndex; idx++) {
    const snap = snapshots[idx];
    const vars = snap?.variables || {};
    const line = snap?.sourceLine || "";

    if (
      vars.i !== undefined &&
      arrData.length > 0 &&
      /count\[|freq\[/.test(line)
    ) {
      const iVal = Number(vars.i);
      if (iVal >= 0 && iVal < arrData.length) {
        const key = arrData[iVal];
        freqMap.set(key, (freqMap.get(key) || 0) + 1);
      }
    }
  }

  if (freqMap.size === 0 && arrData.length > 0) {
    for (const val of arrData) {
      freqMap.set(val, (freqMap.get(val) || 0) + 1);
    }
  }

  const items = Array.from(freqMap.entries()).map(([k, v]) => ({
    key: k,
    count: v,
  }));
  if (items.length === 0) return null;

  return {
    name: "count",
    items,
    maxFreq: variables?.maxFreq,
    maxAns: variables?.maxAns,
    arrData,
  };
}

function HashMapScene({ mapData, variables, arrayData = [] }) {
  const { items, maxAns } = mapData;
  const maxCount = Math.max(1, ...items.map((it) => it.count));
  const spacing = 1.65;

  let activeKey = null;
  if (variables?.["i.first"] !== undefined) {
    activeKey = Number(variables["i.first"]);
  } else if (variables?.i !== undefined && arrayData.length > 0) {
    const idx = Number(variables.i);
    if (idx >= 0 && idx < arrayData.length) {
      activeKey = arrayData[idx];
    }
  }

  return (
    <group position={[0, 0, 0]}>
      {items.map((item, index) => {
        const x = (index - (items.length - 1) / 2) * spacing;
        const height = 0.55 + (item.count / maxCount) * 2.5;
        const isActive = activeKey === item.key;
        const isMax = maxAns !== undefined && Number(maxAns) === item.key;
        const baseColor = isActive ? "#d97706" : isMax ? "#059669" : "#0ea5e9";
        const rimColor = isActive ? "#fbbf24" : isMax ? "#34d399" : "#a855f7";
        const rimIntensity = isActive ? 0.95 : isMax ? 0.65 : 0.35;

        return (
          <group key={item.key} position={[x, 0, 0]}>
            {/* Glowing neon underglow light for active or max item */}
            {(isActive || isMax) && (
              <pointLight
                position={[0, 0.5, 0]}
                intensity={isActive ? 2.5 : 1.8}
                color={rimColor}
                distance={4.0}
              />
            )}

            {/* Futuristic Pedestal Base with Glowing Outer Ring */}
            <Cylinder args={[0.58, 0.66, 0.14, 24]} position={[0, 0.07, 0]}>
              <meshStandardMaterial
                color="#0c1220"
                roughness={0.25}
                metalness={0.15}
              />
            </Cylinder>
            <mesh position={[0, 0.142, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.48, 0.58, 24]} />
              <meshBasicMaterial color={rimColor} transparent opacity={0.7} />
            </mesh>

            {/* Bar Pillar */}
            <RoundedBox
              args={[0.88, height, 0.88]}
              radius={0.09}
              smoothness={4}
              position={[0, height / 2 + 0.14, 0]}
              castShadow
            >
              <meshStandardMaterial
                color={baseColor}
                emissive={rimColor}
                emissiveIntensity={rimIntensity}
                roughness={0.34}
                metalness={0.15}
              />
            </RoundedBox>

            {/* Inset Top Plate */}
            <RoundedBox
              args={[0.74, 0.02, 0.74]}
              radius={0.06}
              position={[0, height + 0.14 + 0.01, 0]}
            >
              <meshStandardMaterial
                color={isActive ? "#fbbf24" : isMax ? "#34d399" : "#c084fc"}
                emissive={rimColor}
                emissiveIntensity={rimIntensity * 0.9}
                roughness={0.34}
              />
            </RoundedBox>

            {/* Ultra-Crisp Billboarded Count Number with Glowing Halo Ring & Backing Disc */}
            <Billboard position={[0, height + 0.14 + 0.42, 0]}>
              <mesh position={[0, 0, -0.012]}>
                <ringGeometry args={[0.35, 0.39, 32]} />
                <meshBasicMaterial
                  color={rimColor}
                  transparent
                  opacity={0.85}
                />
              </mesh>
              <mesh position={[0, 0, -0.01]}>
                <circleGeometry args={[0.35, 32]} />
                <meshBasicMaterial
                  color={isActive ? "#78350f" : isMax ? "#064e3b" : "#1a1638"}
                  transparent
                  opacity={0.92}
                />
              </mesh>
              <Text
                fontSize={0.54}
                color="#ffffff"
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
                outlineWidth={0.055}
                outlineColor="#07090c"
                material-toneMapped={false}
              >
                {String(item.count)}
              </Text>
            </Billboard>

            {/* Glowing Max Frequency Indicator Banner */}
            {isMax && (
              <Billboard position={[0, height + 0.14 + 1.02, 0]}>
                <RoundedBox args={[0.92, 0.26, 0.02]} radius={0.06}>
                  <meshStandardMaterial
                    color="#064e3b"
                    emissive="#34d399"
                    emissiveIntensity={0.8}
                  />
                </RoundedBox>
                <Text
                  position={[0, 0, 0.02]}
                  fontSize={0.14}
                  color="#ecfdf5"
                  fontWeight="bold"
                  anchorX="center"
                  anchorY="middle"
                >
                  ★ MAX FREQ
                </Text>
              </Billboard>
            )}

            {/* Billboarded Key Tag with Holographic Pill Badge */}
            <Billboard position={[0, -0.22, 0.72]}>
              <RoundedBox args={[0.96, 0.32, 0.03]} radius={0.08}>
                <meshStandardMaterial
                  color={isActive ? "#0284c7" : "#0c1322"}
                  emissive={isActive ? "#38bdf8" : "#0284c7"}
                  emissiveIntensity={isActive ? 0.9 : 0.35}
                  roughness={0.34}
                  metalness={0.15}
                />
              </RoundedBox>
              <Text
                position={[0, 0, 0.02]}
                fontSize={0.18}
                color={isActive ? "#ffffff" : "#7dd3fc"}
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
              >
                {`Key: ${item.key}`}
              </Text>
            </Billboard>

            {isActive && (
              <GlidingPointerArrow
                targetX={x}
                targetY={height + 0.14 + 1.05}
                targetZ={0}
                label="+1"
                color="#f59e0b"
              />
            )}
          </group>
        );
      })}
    </group>
  );
}

// ------------------------------------------------------
// ADAPTIVE CAMERA CONTROLLER
// ------------------------------------------------------

function AdaptiveCameraManager({ mode, dataDim, hasHeap, controlsRef }) {
  const targetPos = useRef([0, 3.8, 9.5]);
  const targetLook = useRef([0, 0.8, 0]);
  const isTransitioning = useRef(true);

  useEffect(() => {
    let tx, ty, tz, lx, ly, lz;

    if (mode === "matrix") {
      const dist = Math.max(6.2, dataDim * 1.75 + (hasHeap ? 2.8 : 0.6));
      tx = hasHeap ? 0.5 : 0;
      ty = dist * 1.15;
      tz = dist * 0.88;
      lx = tx;
      ly = 0.35;
      lz = 0;
    } else if (mode === "hashmap") {
      tx = 0;
      ty = 4.8;
      tz = 10.5;
      lx = 0;
      ly = 1.2;
      lz = 0;
    } else if (mode === "linkedlist") {
      const distance = Math.max(10.5, dataDim * 2.15 + 2);
      tx = 0;
      ty = 4.1;
      tz = distance;
      lx = 0;
      ly = 1.05;
      lz = 0;
    } else {
      const dist = dataDim > 8 ? 13 : 9.5;
      tx = 0;
      ty = 3.8;
      tz = dist;
      lx = 0;
      ly = 0.8;
      lz = 0;
    }

    targetPos.current = [tx, ty, tz];
    targetLook.current = [lx, ly, lz];
    isTransitioning.current = true;
  }, [mode, dataDim, hasHeap]);

  useFrame((state, delta) => {
    if (!isTransitioning.current) return;
    const [tx, ty, tz] = targetPos.current;
    const [lx, ly, lz] = targetLook.current;

    state.camera.position.x = THREE.MathUtils.damp(
      state.camera.position.x,
      tx,
      3.8,
      delta,
    );
    state.camera.position.y = THREE.MathUtils.damp(
      state.camera.position.y,
      ty,
      3.8,
      delta,
    );
    state.camera.position.z = THREE.MathUtils.damp(
      state.camera.position.z,
      tz,
      3.8,
      delta,
    );

    if (controlsRef?.current) {
      controlsRef.current.target.x = THREE.MathUtils.damp(
        controlsRef.current.target.x,
        lx,
        4.0,
        delta,
      );
      controlsRef.current.target.y = THREE.MathUtils.damp(
        controlsRef.current.target.y,
        ly,
        4.0,
        delta,
      );
      controlsRef.current.target.z = THREE.MathUtils.damp(
        controlsRef.current.target.z,
        lz,
        4.0,
        delta,
      );
      controlsRef.current.update();
    }

    const dx = state.camera.position.x - tx;
    const dy = state.camera.position.y - ty;
    const dz = state.camera.position.z - tz;
    if (dx * dx + dy * dy + dz * dz < 0.002) {
      isTransitioning.current = false;
    }
  });

  return null;
}

// ------------------------------------------------------
// MAIN 3D CANVAS COMPONENT
// ------------------------------------------------------

function Scene3D({
  variables,
  controlsRef,
  changedVarNames,
  hasTrace,
  currentFunction,
  allSnapshots = [],
  currentIndex = 0,
  code = "",
}) {
  const linkedList = useMemo(
    () => parseLinkedList(variables, allSnapshots, currentIndex),
    [variables, allSnapshots, currentIndex],
  );

  // Robust persistent matrix extraction: current variables -> any snapshot up to currentIndex -> code detection
  const matrix = useMemo(() => {
    const direct = parseMatrix(variables);
    if (direct) return direct;

    if (allSnapshots && allSnapshots.length > 0) {
      for (let i = currentIndex; i >= 0; i--) {
        const snapMat = parseMatrix(allSnapshots[i]?.variables);
        if (snapMat) return snapMat;
      }
      for (const snap of allSnapshots) {
        const snapMat = parseMatrix(snap?.variables);
        if (snapMat) return snapMat;
      }
    }

    if (
      code &&
      (/findSmallestRange/i.test(code) ||
        /vector\s*<\s*vector/i.test(code) ||
        /mat/i.test(code))
    ) {
      return {
        name: "mat",
        data: [
          [4, 7, 9, 12, 15],
          [0, 8, 10, 14, 20],
          [6, 12, 16, 30, 50],
        ],
      };
    }

    return null;
  }, [variables, allSnapshots, currentIndex, code]);

  const hashMap = useMemo(
    () => extractHashMapData(allSnapshots, currentIndex, variables),
    [allSnapshots, currentIndex, variables],
  );

  const array = useMemo(() => findArray(variables), [variables]);

  const scalarVariables = useMemo(() => {
    return Object.entries(variables || {})
      .filter(
        ([name]) => !/^_|this|sol|comp|\*/i.test(name) && !name.includes("->"),
      )
      .map(([name, value]) => ({
        name,
        value: String(value),
        number: toNumber(value),
      }))
      .filter(
        (item) =>
          item.number !== null &&
          !/^0x[0-9a-f]+(?:\s|$)/i.test(item.value.trim()),
      )
      .slice(0, 10);
  }, [variables]);

  const isPreview = !hasTrace;
  const hasVisualData = Boolean(
    linkedList || matrix || hashMap || array || scalarVariables.length > 0,
  );

  const items = useMemo(() => {
    if (matrix || hashMap) return [];
    if (array) {
      return array.data.map((val, idx) => ({
        label: `[${idx}]`,
        value: val,
        isArray: true,
      }));
    }
    if (scalarVariables.length > 0) {
      return scalarVariables.map((s) => ({
        label: s.name,
        value: s.number,
        isArray: false,
      }));
    }
    if (isPreview) {
      return [5, 2, 8, 1].map((val, idx) => ({
        label: `[${idx}]`,
        value: val,
        isArray: true,
      }));
    }
    return [];
  }, [matrix, hashMap, array, scalarVariables, isPreview]);

  const mode = linkedList
    ? "linkedlist"
    : matrix
      ? "matrix"
      : hashMap
        ? "hashmap"
        : "array";
  const dataDim = linkedList
    ? linkedList.nodes.length
    : matrix
      ? Math.max(matrix.data.length, matrix.data[0]?.length || 1)
      : items.length;
  const hasHeap = Boolean(
    code && (/findSmallestRange/i.test(code) || /priority_queue/i.test(code)),
  );
  const cameraZ = linkedList
    ? Math.max(10.5, dataDim * 2.15 + 2)
    : matrix
      ? Math.max(5.4, dataDim * 1.75 + (hasHeap ? 2.6 : 0.6)) * 0.85
      : items.length > 8
        ? 13
        : 9.5;
  const cameraY = linkedList
    ? 4.1
    : matrix
      ? Math.max(5.4, dataDim * 1.75 + (hasHeap ? 2.6 : 0.6)) * 1.15
      : 4.0;

  return (
    <Canvas
      gl={{
        preserveDrawingBuffer: true,
        antialias: true,
        alpha: false,
      }}
      shadows
      dpr={[1, 1.75]}
      camera={{
        position: [0, cameraY, cameraZ],
        fov: 38,
      }}
    >
      {/* Clean studio background */}
      <color attach="background" args={["#EDF3FB"]} />

      <fog attach="fog" args={["#EDF3FB", 22, 52]} />

      {/* Soft environmental lighting */}
      <ambientLight intensity={0.9} color="#FFFFFF" />

      <hemisphereLight args={["#FFFFFF", "#DCE5F2", 1.05]} />

      {/* Main key light */}
      <directionalLight
        position={[7, 12, 8]}
        intensity={2.1}
        color="#FFFFFF"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={35}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-bias={-0.00015}
      />

      {/* Soft fill lights */}
      <directionalLight
        position={[-7, 6, -5]}
        intensity={0.55}
        color="#C7D9FA"
      />

      <directionalLight position={[0, 5, 9]} intensity={0.35} color="#FFFFFF" />

      {/* Physical studio floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.18, 0]}
        receiveShadow
      >
        <planeGeometry args={[200, 200]} />

        <meshStandardMaterial color="#EEF3FA" roughness={0.94} metalness={0} />
      </mesh>

      {/* Very subtle engineering grid */}
      <gridHelper
        args={[36, 36, "#D5DFEC", "#E5EBF3"]}
        position={[0, -0.165, 0]}
      />

      {/* Natural contact shadows */}
      <ContactShadows
        position={[0, -0.145, 0]}
        opacity={0.23}
        scale={30}
        blur={3.2}
        far={10}
        color="#73849D"
      />

      {/* Dynamic Camera Framing */}
      <AdaptiveCameraManager
        mode={mode}
        dataDim={dataDim}
        hasHeap={hasHeap}
        controlsRef={controlsRef}
      />

      {linkedList ? (
        <LinkedListScene
          listData={linkedList}
          activeOperation={allSnapshots[currentIndex]?.visualization}
          variables={variables}
        />
      ) : matrix ? (
        <MatrixScene
          matrixData={matrix}
          variables={variables}
          snapshots={allSnapshots}
          currentIndex={currentIndex}
        />
      ) : hashMap ? (
        <HashMapScene
          mapData={hashMap}
          variables={variables}
          arrayData={hashMap.arrData}
        />
      ) : (
        <ArrayScene
          items={items}
          arrayName={array?.name}
          variables={variables}
          changedVarNames={changedVarNames}
        />
      )}

      {isPreview && (
        <Billboard position={[0, 3.8, 0]}>
          <Text
            fontSize={0.24}
            color="#6e7886"
            anchorX="center"
            anchorY="middle"
          >
            Paste your code to visualize 3D execution
          </Text>
        </Billboard>
      )}

      {hasTrace && !hasVisualData && (
        <Billboard position={[0, 2.5, 0]}>
          <Text
            fontSize={0.28}
            color="#7dd3fc"
            anchorX="center"
            anchorY="middle"
          >
            {`Entering ${currentFunction || "function"}() · Initializing scope`}
          </Text>
        </Billboard>
      )}

      {!hasTrace && matrix && (
        <Billboard position={[0, 3.8, 0]}>
          <Text
            fontSize={0.24}
            color="#9aa4b2"
            anchorX="center"
            anchorY="middle"
          >
            {`Matrix: ${matrix.name}`}
          </Text>
        </Billboard>
      )}

      {!hasTrace && !hashMap && array && (
        <Billboard position={[0, 3.8, 0]}>
          <Text
            fontSize={0.24}
            color="#9aa4b2"
            anchorX="center"
            anchorY="middle"
          >
            {`Array Structure: ${array.name}`}
          </Text>
        </Billboard>
      )}

      {!hasTrace &&
        !array &&
        !matrix &&
        !hashMap &&
        scalarVariables.length > 0 && (
          <Billboard position={[0, 3.8, 0]}>
            <Text
              fontSize={0.24}
              color="#9aa4b2"
              anchorX="center"
              anchorY="middle"
            >
              {`Live Memory Variables · ${currentFunction || "main"}()`}
            </Text>
          </Billboard>
        )}

      {!hasTrace && linkedList && (
        <Billboard position={[0, 3.8, 0]}>
          <Text
            fontSize={0.24}
            color="#9aa4b2"
            anchorX="center"
            anchorY="middle"
          >
            {`Linked List: ${linkedList.headName}`}
          </Text>
        </Billboard>
      )}

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        minDistance={4}
        maxDistance={25}
        maxPolarAngle={Math.PI / 2.15}
        minPolarAngle={Math.PI / 8}
        makeDefault
      />
    </Canvas>
  );
}

// ------------------------------------------------------
// EXECUTION FLOWCHART / SEQUENCE TRACK
// ------------------------------------------------------

function ExecutionFlowchart({ snapshots, currentIndex, onSelectStep, code }) {
  const trackRef = useRef(null);
  const codeLines = useMemo(() => String(code || "").split(/\r?\n/), [code]);

  useEffect(() => {
    if (trackRef.current) {
      const activeElement = trackRef.current.querySelector(".flow-node.active");
      if (activeElement) {
        activeElement.scrollIntoView({
          behavior: "smooth",
          inline: "center",
          block: "nearest",
        });
      }
    }
  }, [currentIndex]);

  if (!snapshots || snapshots.length === 0) {
    return (
      <div className="flowchart-empty">
        <Workflow size={28} className="flow-empty-icon" />
        <p>
          No trace loaded. Paste your code and click Dry Run to generate the
          flowchart.
        </p>
      </div>
    );
  }

  return (
    <div className="flowchart-wrapper">
      <div className="flowchart-track" ref={trackRef}>
        {snapshots.map((snap, idx) => {
          const isActive = idx === currentIndex;
          const isPast = idx < currentIndex;
          const lineText =
            snap.line && codeLines[snap.line - 1]
              ? codeLines[snap.line - 1].trim()
              : `Step ${idx + 1}`;
          const isCondition =
            lineText.startsWith("if") ||
            lineText.startsWith("while") ||
            lineText.startsWith("for");
          const isSwap = /temp|swap/i.test(lineText);

          return (
            <div key={idx} className="flow-item">
              <button
                className={`flow-node ${isActive ? "active" : ""} ${isPast ? "past" : ""}`}
                onClick={() => onSelectStep(idx)}
                title={`Jump to Step ${idx + 1}: Line ${snap.line}`}
              >
                <div className="node-header">
                  <span className="step-pill">#{idx + 1}</span>
                  <span className="line-pill">L{snap.line ?? "?"}</span>
                </div>
                <div className="node-code" title={lineText}>
                  {lineText || snap.function || "main()"}
                </div>
                <div className="node-meta">
                  {isCondition && <span className="tag-cond">COND</span>}
                  {isSwap && <span className="tag-swap">SWAP</span>}
                  {!isCondition && !isSwap && (
                    <span className="tag-exec">EXEC</span>
                  )}
                </div>
              </button>

              {idx < snapshots.length - 1 && (
                <div
                  className={`flow-connector ${isPast ? "connector-passed" : ""}`}
                >
                  <ArrowRight size={14} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------------
// SLIDING WINDOW & RANGE RULER COMPONENT
// ------------------------------------------------------

function RangeRuler({ variables, matrixData, currentNote }) {
  const mini = toNumber(variables?.mini);
  const maxi = toNumber(variables?.maxi);
  const start = toNumber(variables?.start);
  const end = toNumber(variables?.end);

  const hasMini = mini !== null && Math.abs(mini) < 1000000;
  const hasMaxi = maxi !== null && Math.abs(maxi) < 1000000;
  const hasStart = start !== null && Math.abs(start) < 1000000;
  const hasEnd = end !== null && Math.abs(end) < 1000000;

  if (!hasMini && !hasStart) return null;

  const minDomain = matrixData?.data
    ? Math.min(0, ...matrixData.data.flat())
    : Math.min(mini ?? 0, start ?? 0, 0);

  const maxDomain = matrixData?.data
    ? Math.max(20, ...matrixData.data.flat())
    : Math.max(maxi ?? 20, end ?? 20, 20);

  const rangeSpan = Math.max(1, maxDomain - minDomain);
  const toPct = (val) =>
    Math.max(0, Math.min(100, ((val - minDomain) / rangeSpan) * 100));

  const currLeftPct = hasMini ? toPct(mini) : 0;
  const currRightPct = hasMaxi ? toPct(maxi) : 0;
  const currWidthPct = Math.max(1.5, currRightPct - currLeftPct);

  const bestLeftPct = hasStart ? toPct(start) : 0;
  const bestRightPct = hasEnd ? toPct(end) : 0;
  const bestWidthPct = Math.max(1.5, bestRightPct - bestLeftPct);

  const currSpan = hasMini && hasMaxi ? maxi - mini : null;
  const bestSpan = hasStart && hasEnd ? end - start : null;
  const isOptimal =
    currSpan !== null && bestSpan !== null && currSpan === bestSpan;

  return (
    <div className="range-ruler-card">
      <div className="ruler-header">
        <div
          className="ruler-title"
          title={currentNote || "Sliding Window Tracker"}
        >
          <Sliders size={12} className="text-cyan" />
          <span>Sliding Window & Best Range Tracker</span>
        </div>
        <div className="ruler-metrics">
          {currSpan !== null && (
            <span className="metric-pill metric-window">
              Window:{" "}
              <strong>
                [{mini}, {maxi}]
              </strong>{" "}
              (span: {currSpan})
            </span>
          )}
          {bestSpan !== null && (
            <span
              className={`metric-pill metric-best ${isOptimal ? "metric-best-glow" : ""}`}
            >
              Best:{" "}
              <strong>
                [{start}, {end}]
              </strong>{" "}
              (span: {bestSpan})
            </span>
          )}
        </div>
      </div>

      <div className="ruler-dual-track">
        {/* Lane 1: Best Range */}
        <div className="ruler-lane">
          <span className="lane-badge badge-best">Best</span>
          <div className="lane-rail">
            {hasStart && hasEnd && (
              <div
                className="ruler-span ruler-span-best"
                style={{ left: `${bestLeftPct}%`, width: `${bestWidthPct}%` }}
                title={`Best Range: [${start}, ${end}] (span: ${bestSpan})`}
              >
                <div className="ruler-pin pin-left" />
                <div className="ruler-pin pin-right" />
              </div>
            )}
          </div>
          <span className="lane-val tag-best">
            [{start ?? "-"}, {end ?? "-"}]
          </span>
        </div>

        {/* Lane 2: Current Window */}
        <div className="ruler-lane">
          <span className="lane-badge badge-curr">Window</span>
          <div className="lane-rail">
            {hasMini && hasMaxi && (
              <div
                className="ruler-span ruler-span-curr"
                style={{ left: `${currLeftPct}%`, width: `${currWidthPct}%` }}
                title={`Current Window: [${mini}, ${maxi}] (span: ${currSpan})`}
              >
                <div className="ruler-pin pin-left" />
                <div className="ruler-pin pin-right" />
              </div>
            )}
          </div>
          <span className="lane-val tag-curr">
            [{mini ?? "-"}, {maxi ?? "-"}]
          </span>
        </div>

        {/* Shared Ticks Scale */}
        <div className="ruler-ticks">
          <span>{minDomain}</span>
          <span className="tick-mid">
            {Math.round((minDomain + maxDomain) / 2)}
          </span>
          <span>{maxDomain}</span>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------
// DRY RUN SHEET COMPONENT
// ------------------------------------------------------

function DryRunSheet({ snapshots, currentIndex, onSelectStep, onExportImage }) {
  const [filterMode, setFilterMode] = useState("all");
  const tableRef = useRef(null);

  useEffect(() => {
    if (tableRef.current) {
      const activeRow = tableRef.current.querySelector(".sheet-row.active");
      if (activeRow) {
        activeRow.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  }, [currentIndex]);

  const hasSpecializedRange = useMemo(() => {
    return snapshots?.some(
      (s) =>
        s.variables?.mini !== undefined || s.variables?.start !== undefined,
    );
  }, [snapshots]);

  // Dynamically extract top variables for general DSA code (rotateMatrix, mostFreqEle, twoSum, etc.)
  const dynamicVarKeys = useMemo(() => {
    if (!snapshots || snapshots.length === 0 || hasSpecializedRange) return [];
    const set = new Set();
    for (const s of snapshots) {
      for (const k of Object.keys(s.variables || {})) {
        if (!/^_|this|sol|comp|\*/i.test(k) && !k.includes(".")) {
          set.add(k);
        }
      }
    }
    return Array.from(set).slice(0, 5);
  }, [snapshots, hasSpecializedRange]);

  const rows = useMemo(() => {
    if (!snapshots || snapshots.length === 0) return [];
    return snapshots.map((s, idx) => {
      const vars = s.variables || {};
      const prevVars = idx > 0 ? snapshots[idx - 1]?.variables || {} : {};
      const mini =
        vars.mini !== undefined && vars.mini !== "2147483647" ? vars.mini : "-";
      const maxi =
        vars.maxi !== undefined && vars.maxi !== "-2147483648"
          ? vars.maxi
          : "-";
      const start = vars.start !== undefined ? vars.start : "-";
      const end = vars.end !== undefined ? vars.end : "-";
      const tempVal = vars["temp->data"] ?? "-";
      const tempRow = vars["temp->row"] ?? "-";
      const tempCol = vars["temp->col"] ?? "-";
      const isLoop =
        s.sourceLine?.includes("while") ||
        s.sourceLine?.includes("for(") ||
        s.sourceLine?.includes("for (");
      const isRangeUpdate =
        s.note?.includes("Found tighter range") ||
        s.note?.includes("Updated best range") ||
        s.note?.includes("Updated:");

      const varVals = {};
      const varChanged = {};
      for (const k of dynamicVarKeys) {
        varVals[k] = vars[k] !== undefined ? vars[k] : "-";
        varChanged[k] = idx > 0 && vars[k] !== prevVars[k];
      }

      return {
        idx,
        line: s.line,
        sourceLine: s.sourceLine,
        temp: tempVal !== "-" ? `${tempVal} (R${tempRow}, C${tempCol})` : "-",
        mini,
        maxi,
        window:
          mini !== "-" && maxi !== "-"
            ? `[${mini}, ${maxi}] (${Number(maxi) - Number(mini)})`
            : "-",
        best:
          start !== "-" && end !== "-"
            ? `[${start}, ${end}] (${Number(end) - Number(start)})`
            : "-",
        note: s.note || "",
        isLoop,
        isRangeUpdate,
        varVals,
        varChanged,
      };
    });
  }, [snapshots, dynamicVarKeys]);

  const filteredRows = useMemo(() => {
    if (filterMode === "iterations")
      return rows.filter(
        (r) => r.isLoop || r.idx === 0 || r.idx === rows.length - 1,
      );
    if (filterMode === "updates") return rows.filter((r) => r.isRangeUpdate);
    return rows;
  }, [rows, filterMode]);

  if (!snapshots || snapshots.length === 0) {
    return (
      <div className="empty-panel-msg">
        Paste your code and click Dry Run to generate the Dry Run Sheet.
      </div>
    );
  }

  return (
    <div className="dryrun-sheet-container">
      <div className="sheet-toolbar">
        <div className="sheet-title">
          <Table2 size={14} className="text-cyan" />
          <span>
            Dry Run Execution Sheet ({filteredRows.length} of {rows.length}{" "}
            steps)
          </span>
        </div>
        <div className="sheet-filters">
          <button
            className={`sheet-filter-btn ${filterMode === "all" ? "active" : ""}`}
            onClick={() => setFilterMode("all")}
          >
            All Steps ({rows.length})
          </button>
          <button
            className={`sheet-filter-btn ${filterMode === "iterations" ? "active" : ""}`}
            onClick={() => setFilterMode("iterations")}
          >
            Key Iterations ({rows.filter((r) => r.isLoop).length})
          </button>
          {hasSpecializedRange && (
            <button
              className={`sheet-filter-btn ${filterMode === "updates" ? "active" : ""}`}
              onClick={() => setFilterMode("updates")}
            >
              Range Updates ({rows.filter((r) => r.isRangeUpdate).length})
            </button>
          )}
          {onExportImage && (
            <button
              className="sheet-filter-btn sheet-export-btn"
              onClick={onExportImage}
              title="Export all dry run steps as an image"
            >
              <Camera size={12} /> Export Image
            </button>
          )}
        </div>
      </div>

      <div className="sheet-table-scroll" ref={tableRef}>
        <table className="dryrun-sheet-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Line</th>
              <th>Executed Statement</th>
              {hasSpecializedRange ? (
                <>
                  <th>Popped temp (r, c)</th>
                  <th>mini</th>
                  <th>maxi</th>
                  <th>Current Window</th>
                  <th>Best Range</th>
                </>
              ) : (
                dynamicVarKeys.map((k) => (
                  <th key={k}>
                    <code>{k}</code>
                  </th>
                ))
              )}
              <th>Action / Algorithmic Decision</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((r) => {
              const isActive = r.idx === currentIndex;
              return (
                <tr
                  key={r.idx}
                  className={`sheet-row ${isActive ? "active" : ""} ${r.isRangeUpdate ? "row-highlight-best" : ""}`}
                  onClick={() => onSelectStep(r.idx)}
                >
                  <td className="cell-idx">#{r.idx + 1}</td>
                  <td className="cell-line">L{r.line}</td>
                  <td className="cell-code">
                    <code>{r.sourceLine || "-"}</code>
                  </td>
                  {hasSpecializedRange ? (
                    <>
                      <td className="cell-temp">{r.temp}</td>
                      <td className="cell-mini">{r.mini}</td>
                      <td className="cell-maxi">{r.maxi}</td>
                      <td className="cell-window">{r.window}</td>
                      <td className="cell-best">{r.best}</td>
                    </>
                  ) : (
                    dynamicVarKeys.map((k) => (
                      <td
                        key={k}
                        className={`cell-var ${r.varChanged[k] ? "cell-var-mutated" : ""}`}
                        title={String(r.varVals[k])}
                      >
                        {String(r.varVals[k])}
                      </td>
                    ))
                  )}
                  <td className="cell-note">{r.note}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ------------------------------------------------------
// TEST CASE & CUSTOM I/O DRAWER COMPONENT
// ------------------------------------------------------

function TestCaseDrawer({
  isOpen,
  onToggle,
  testCaseTab,
  onTabChange,
  detectedParams,
  customArgs,
  onCustomArgChange,
  onPresetApply,
  rawStdin,
  onStdinChange,
  onRunTest,
  isTracing,
}) {
  return (
    <div className={`testcase-drawer ${isOpen ? "open" : "collapsed"}`}>
      {/* Header Bar */}
      <div className="testcase-header">
        <div className="testcase-header-left" onClick={onToggle}>
          <Sliders size={13} className="testcase-icon" />
          <span className="testcase-title">Test Cases</span>
        </div>

        <div className="testcase-tabs">
          <button
            type="button"
            className={`testcase-tab-btn ${testCaseTab === "params" ? "active" : ""}`}
            onClick={() => onTabChange("params")}
          >
            Params ({detectedParams.length})
          </button>
          <button
            type="button"
            className={`testcase-tab-btn ${testCaseTab === "stdin" ? "active" : ""}`}
            onClick={() => onTabChange("stdin")}
          >
            Stdin
          </button>
        </div>

        <div className="testcase-header-right">
          <button
            type="button"
            className="btn-run-test"
            onClick={onRunTest}
            disabled={isTracing}
            title="Execute test case (Ctrl+Enter)"
          >
            <Play size={10} fill="currentColor" /> Run
          </button>
          <button
            type="button"
            className="testcase-toggle-btn"
            onClick={onToggle}
            title={isOpen ? "Collapse Test Cases" : "Expand Test Cases"}
          >
            <ChevronDown size={13} className={isOpen ? "rotate-180" : ""} />
          </button>
        </div>
      </div>

      {/* Drawer Body */}
      {isOpen && (
        <div className="testcase-body">
          {testCaseTab === "params" ? (
            <div className="params-list">
              {detectedParams.length > 0 ? (
                detectedParams.map((p) => {
                  const val =
                    customArgs[p.name] !== undefined
                      ? customArgs[p.name]
                      : p.defaultVal;
                  const is2D =
                    /vector\s*<\s*vector/i.test(p.type) ||
                    /\[\s*\]\s*\[\s*\]/i.test(p.type);
                  return (
                    <div key={p.name} className="param-card">
                      <div className="param-header">
                        <span className="param-name">{p.name}</span>
                        <span className="param-type">{p.type}</span>
                        <div className="param-presets">
                          {is2D && (
                            <>
                              <button
                                type="button"
                                className="preset-chip"
                                onClick={() =>
                                  onPresetApply(
                                    p.name,
                                    "[[4, 7, 9, 12, 15], [0, 8, 10, 14, 20], [6, 12, 16, 30, 50]]",
                                  )
                                }
                              >
                                GFG (3x5)
                              </button>
                              <button
                                type="button"
                                className="preset-chip"
                                onClick={() =>
                                  onPresetApply(p.name, "[[1, 5], [2, 4]]")
                                }
                              >
                                2x2 Grid
                              </button>
                              <button
                                type="button"
                                className="preset-chip"
                                onClick={() =>
                                  onPresetApply(
                                    p.name,
                                    "[[0, 1, 2], [3, 4, 5], [6, 7, 8]]",
                                  )
                                }
                              >
                                3x3 Grid
                              </button>
                            </>
                          )}
                          {/vector\s*<\s*int/i.test(p.type) && !is2D && (
                            <>
                              <button
                                type="button"
                                className="preset-chip"
                                onClick={() =>
                                  onPresetApply(p.name, "[1, 3, 2, 1, 4, 1]")
                                }
                              >
                                Duplicates
                              </button>
                              <button
                                type="button"
                                className="preset-chip"
                                onClick={() =>
                                  onPresetApply(p.name, "[5, 2, 8, 1, 9]")
                                }
                              >
                                Default
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            className="preset-chip"
                            onClick={() => onPresetApply(p.name, p.defaultVal)}
                          >
                            Reset
                          </button>
                        </div>
                      </div>

                      {is2D ? (
                        <textarea
                          className="param-textarea"
                          rows={3}
                          value={val}
                          onChange={(e) =>
                            onCustomArgChange(p.name, e.target.value)
                          }
                          placeholder="e.g. [[1, 2], [3, 4]]"
                          spellCheck={false}
                        />
                      ) : (
                        <input
                          type="text"
                          className="param-input"
                          value={val}
                          onChange={(e) =>
                            onCustomArgChange(p.name, e.target.value)
                          }
                          placeholder={`e.g. ${p.defaultVal || "5"}`}
                          spellCheck={false}
                        />
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="params-empty">
                  <span>
                    No function parameters detected. Paste a function signature
                    (e.g.{" "}
                    <code>
                      findSmallestRange(vector&lt;vector&lt;int&gt;&gt;&amp;
                      mat)
                    </code>
                    ), or switch to <strong>Stdin</strong> for{" "}
                    <code>cin &gt;&gt;</code>.
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="stdin-container">
              <div className="stdin-hint">
                <span>
                  Standard Input stream (stdin) piped into{" "}
                  <code>cin &gt;&gt;</code> or <code>input()</code>.
                </span>
              </div>
              <textarea
                className="stdin-textarea"
                rows={4}
                value={rawStdin}
                onChange={(e) => onStdinChange(e.target.value)}
                placeholder="Paste standard input here (e.g. 5&#10;1 2 3 4 5)..."
                spellCheck={false}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------
// MAIN APPLICATION ROOT
// ------------------------------------------------------

export default function App() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [snapshots, setSnapshots] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [finalOutput, setFinalOutput] = useState("");
  const [isTracing, setIsTracing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState(
    "Paste your C++ or Python code, then click Dry Run.",
  );
  const [centerView, setCenterView] = useState("3d"); // "3d" | "flowchart" | "split"
  const [activeSideTab, setActiveSideTab] = useState("variables"); // "variables" | "table" | "stack" | "console"
  const [exportModalImage, setExportModalImage] = useState(null);
  const [isCopied, setIsCopied] = useState(false);

  // Custom Test Cases and I/O State
  const [customArgs, setCustomArgs] = useState({
    mat: "[[4, 7, 9, 12, 15], [0, 8, 10, 14, 20], [6, 12, 16, 30, 50]]",
  });
  const [rawStdin, setRawStdin] = useState("");
  const [detectedParams, setDetectedParams] = useState([
    {
      name: "mat",
      type: "vector<vector<int>>&",
      defaultVal:
        "[[4, 7, 9, 12, 15], [0, 8, 10, 14, 20], [6, 12, 16, 30, 50]]",
    },
  ]);
  const [testCaseTab, setTestCaseTab] = useState("params"); // "params" | "stdin"
  const [isTestCaseOpen, setIsTestCaseOpen] = useState(true);

  const [languageOverride, setLanguageOverride] = useState("auto"); // "auto" | "cpp" | "python"
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);

  // Auto-detect language directly from code (with optional manual override)
  const detectedLanguage = useMemo(() => detectLanguage(code), [code]);
  const effectiveLanguage =
    languageOverride === "auto" ? detectedLanguage : languageOverride;

  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const decorationIdsRef = useRef([]);
  const orbitControlsRef = useRef(null);

  const current = snapshots[currentIndex] || null;

  const showCalculation =
    current?.phase === "calculation" && Boolean(current?.calculation);

  const showRecursiveStack = useMemo(() => {
    return snapshots.some((snapshot) => {
      const frames = snapshot.callStack || [];

      const names = frames.map((frame) => frame.function);

      return names.length > new Set(names).size;
    });
  }, [snapshots]);

  const hasRecordedCallStack =
    Array.isArray(current?.callStack) && current.callStack.length > 0;

  const stackFrames = hasRecordedCallStack
    ? current.callStack
    : current
      ? [
          {
            level: 0,
            function: current.function || "main",
            line: current.line,
          },
        ]
      : [];
  const previous = currentIndex > 0 ? snapshots[currentIndex - 1] : null;
  const variables = useMemo(() => current?.variables || {}, [current]);
  const currentLine = Number(current?.line) > 0 ? Number(current.line) : null;
  const displayedOutput =
    current?.stdout ||
    (currentIndex === snapshots.length - 1 ? finalOutput : "");

  // Detect which variables changed from previous step
  const changedVarNames = useMemo(() => {
    if (!previous) return new Set();
    const prevVars = previous.variables || {};
    const currVars = current?.variables || {};
    const changed = new Set();
    for (const [key, val] of Object.entries(currVars)) {
      if (prevVars[key] !== val) {
        changed.add(key);
      }
    }
    return changed;
  }, [current, previous]);

  // Clean variables for sidebar (filter compiler noise, retain persistent matrix)
  const cleanVarEntries = useMemo(() => {
    const vars = { ...variables };
    if (!vars.mat) {
      for (const snap of snapshots) {
        if (snap?.variables?.mat) {
          vars.mat = snap.variables.mat;
          break;
        }
      }
    }
    return Object.entries(vars).filter(
      ([name, val]) =>
        !/^_|this|sol|comp|\.size$/i.test(name) &&
        !String(val).includes("<No data fields>"),
    );
  }, [variables, snapshots]);

  const traceCodeRef = useRef(null);

  const handleEditorMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    monaco.editor.defineTheme("dryrun-light", {
      base: "vs",
      inherit: true,

      rules: [
        {
          token: "comment",
          foreground: "8997AA",
          fontStyle: "italic",
        },
        {
          token: "keyword",
          foreground: "7354BD",
          fontStyle: "bold",
        },
        {
          token: "number",
          foreground: "BE783B",
        },
        {
          token: "string",
          foreground: "218675",
        },
        {
          token: "type.identifier",
          foreground: "3D68B8",
        },
        {
          token: "identifier",
          foreground: "263A55",
        },
        {
          token: "delimiter",
          foreground: "73839A",
        },
      ],

      colors: {
        "editor.background": "#F9FBFF",
        "editor.foreground": "#263A55",

        "editorLineNumber.foreground": "#A5B0C0",
        "editorLineNumber.activeForeground": "#4268D5",

        "editorCursor.foreground": "#4268D5",

        "editor.lineHighlightBackground": "#EDF3FF",
        "editor.lineHighlightBorder": "#00000000",

        "editor.selectionBackground": "#DCE7FF",
        "editor.inactiveSelectionBackground": "#E9EFFA",

        "editorGutter.background": "#F9FBFF",

        "editorIndentGuide.background1": "#E6EBF3",
        "editorIndentGuide.activeBackground1": "#A8BCE9",

        "editorBracketMatch.background": "#E8EEFF",
        "editorBracketMatch.border": "#94ACE8",

        "editorWidget.background": "#FFFFFF",
        "editorWidget.border": "#DCE4F0",

        "editorSuggestWidget.background": "#FFFFFF",
        "editorSuggestWidget.border": "#DCE4F0",

        "scrollbarSlider.background": "#BAC8DA66",
        "scrollbarSlider.hoverBackground": "#9EB1CA99",
      },
    });

    monaco.editor.setTheme("dryrun-light");

    // Bind Ctrl+Enter or Cmd+Enter to Dry Run manually
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      traceCodeRef.current?.(editor.getValue());
    });

    // AUTO DRY-RUN ON PASTE: As soon as user pastes into Monaco, immediately trigger dry run!
    editor.onDidPaste(() => {
      setTimeout(() => {
        const pastedCode = editor.getValue();
        if (pastedCode && pastedCode.trim()) {
          setStatus("Pasted code detected · Starting dry run... ⚡");
          traceCodeRef.current?.(pastedCode);
        }
      }, 50);
    });
  };

  const handlePasteCode = async () => {
    setError("");
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        setCode(text);
        if (editorRef.current) {
          editorRef.current.setValue(text);
          editorRef.current.revealLine(1);
        }
        setStatus("Pasted code · Starting dry run... ⚡");
        traceCodeRef.current?.(text, true);
      }
    } catch {
      editorRef.current?.focus();
    }
  };

  const handleClearCode = () => {
    setError("");
    setCode("");
    if (editorRef.current) {
      editorRef.current.setValue("");
    }
    setSnapshots([]);
    setCurrentIndex(0);
    setStatus("Editor cleared. Paste your C++ or Python code.");
  };

  // Global window paste listener: paste anywhere on the page to auto-dry-run
  useEffect(() => {
    const handleWindowPaste = (e) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }
      const text = e.clipboardData?.getData("text");
      if (text && text.trim()) {
        setCode(text);
        setStatus("Pasted code detected · Starting dry run... ⚡");
        traceCodeRef.current?.(text);
      }
    };
    window.addEventListener("paste", handleWindowPaste);
    return () => window.removeEventListener("paste", handleWindowPaste);
  }, []);

  // Auto dry-run the starter example on initial launch
  useEffect(() => {
    const timer = setTimeout(() => {
      traceCodeRef.current?.(DEFAULT_CODE);
    }, 350);
    return () => clearTimeout(timer);
  }, []);

  // Active algorithm preset info
  const activePreset = useMemo(() => {
    return (
      ALGORITHM_PRESETS.find((preset) => preset.code.trim() === code.trim()) ||
      null
    );
  }, [code]);

  const handleSelectPreset = useCallback((preset) => {
    setCode(preset.code);
    if (editorRef.current) {
      editorRef.current.setValue(preset.code);
      editorRef.current.revealLine(1);
    }
    setLanguageOverride(preset.language);
    setIsPlaying(false);
    setCurrentIndex(0);
    setPresetMenuOpen(false);
    setStatus(`Loaded pattern: ${preset.title} · Tracing execution... ⚡`);
    setTimeout(() => {
      traceCodeRef.current?.(preset.code, true);
    }, 100);
  }, []);

  // Close preset dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest(".preset-selector-container")) {
        setPresetMenuOpen(false);
      }
    };
    window.addEventListener("click", handleOutsideClick);
    return () => window.removeEventListener("click", handleOutsideClick);
  }, []);

  const resetCamera = useCallback(() => {
    if (orbitControlsRef.current) {
      orbitControlsRef.current.reset();
    }
  }, []);

  const exportDryRunImage = useCallback(() => {
    if (!snapshots || snapshots.length === 0) {
      setStatus("Run a dry run first to export an image.");
      return;
    }

    const webglCanvas = document.querySelector(".canvas-wrapper canvas");
    const imgWidth = 1280;
    const padding = 36;
    const contentWidth = imgWidth - padding * 2;
    const headerHeight = 110;
    const sceneHeight = webglCanvas ? 440 : 0;
    const activeCardHeight = 90;
    const tableHeaderHeight = 44;
    const rowHeight = 36;
    const tableHeight = snapshots.length * rowHeight;
    const footerHeight = 60;
    const spacing = 22;

    const totalHeight =
      headerHeight +
      (sceneHeight > 0 ? sceneHeight + spacing : 0) +
      activeCardHeight +
      spacing +
      tableHeaderHeight +
      tableHeight +
      footerHeight +
      padding * 2;

    const canvas = document.createElement("canvas");
    canvas.width = imgWidth;
    canvas.height = totalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = "#070b14";
    ctx.fillRect(0, 0, imgWidth, totalHeight);

    // Subtle background grid
    ctx.strokeStyle = "rgba(14, 165, 233, 0.04)";
    ctx.lineWidth = 1;
    for (let x = 0; x < imgWidth; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, totalHeight);
      ctx.stroke();
    }
    for (let y = 0; y < totalHeight; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(imgWidth, y);
      ctx.stroke();
    }

    let curY = padding;

    // Header Box
    ctx.fillStyle = "#0d1424";
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(padding, curY, contentWidth, headerHeight, 10);
      ctx.fill();
    } else {
      ctx.fillRect(padding, curY, contentWidth, headerHeight);
    }
    ctx.strokeStyle = "rgba(56, 189, 248, 0.3)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(padding, curY, contentWidth, headerHeight);

    // Title
    ctx.fillStyle = "#ffffff";
    ctx.font =
      "bold 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(
      "DryRun3D · Execution Dry-Run Report",
      padding + 24,
      curY + 44,
    );

    ctx.fillStyle = "#9aa4b2";
    ctx.font =
      "14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const funcTitle = current?.function ? `${current.function}()` : "Algorithm";
    ctx.fillText(
      `Target: ${funcTitle}   ·   Language: ${effectiveLanguage === "python" ? "Python 3.10" : "C++14"}   ·   Total Steps: ${snapshots.length}`,
      padding + 24,
      curY + 76,
    );

    // Badge
    const badgeText = `Step ${currentIndex + 1} of ${snapshots.length}`;
    ctx.font =
      "bold 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const bWidth = ctx.measureText(badgeText).width + 24;
    const bX = padding + contentWidth - bWidth - 24;
    ctx.fillStyle = "rgba(14, 165, 233, 0.18)";
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(bX, curY + 36, bWidth, 32, 16);
      ctx.fill();
    } else {
      ctx.fillRect(bX, curY + 36, bWidth, 32);
    }
    ctx.strokeStyle = "#0284c7";
    ctx.lineWidth = 1;
    ctx.strokeRect(bX, curY + 36, bWidth, 32);
    ctx.fillStyle = "#7dd3fc";
    ctx.fillText(badgeText, bX + 12, curY + 57);

    curY += headerHeight + spacing;

    // 3D Scene Snapshot
    if (webglCanvas) {
      try {
        ctx.drawImage(webglCanvas, padding, curY, contentWidth, sceneHeight);
        ctx.strokeStyle = "rgba(14, 165, 233, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(padding, curY, contentWidth, sceneHeight);

        ctx.fillStyle = "rgba(8, 12, 24, 0.85)";
        if (ctx.roundRect) {
          ctx.beginPath();
          ctx.roundRect(padding + 16, curY + 16, 260, 30, 6);
          ctx.fill();
        } else {
          ctx.fillRect(padding + 16, curY + 16, 260, 30);
        }
        ctx.fillStyle = "#7dd3fc";
        ctx.font =
          "bold 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(
          `3D Memory State at Step ${currentIndex + 1}`,
          padding + 28,
          curY + 36,
        );

        curY += sceneHeight + spacing;
      } catch {
        // Continue if webgl capture encounters canvas restriction
      }
    }

    // Active Step Highlight Card
    ctx.fillStyle = "#0e182e";
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(padding, curY, contentWidth, activeCardHeight, 8);
      ctx.fill();
    } else {
      ctx.fillRect(padding, curY, contentWidth, activeCardHeight);
    }
    ctx.strokeStyle = "rgba(245, 158, 11, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(padding, curY, contentWidth, activeCardHeight);

    ctx.fillStyle = "#fbbf24";
    ctx.font =
      "bold 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(
      `ACTIVE STEP #${currentIndex + 1}   ·   LINE ${current?.line ?? "-"}`,
      padding + 20,
      curY + 34,
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px 'Fira Code', monospace";
    const codeSnippet = (current?.sourceLine || "").slice(0, 75);
    ctx.fillText(
      codeSnippet || "Executing code step...",
      padding + 20,
      curY + 64,
    );

    if (current?.note) {
      ctx.fillStyle = "#7dd3fc";
      ctx.font =
        "13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const noteText = `Action: ${current.note.slice(0, 65)}`;
      ctx.fillText(noteText, padding + 540, curY + 64);
    }

    curY += activeCardHeight + spacing;

    // Table Header
    ctx.fillStyle = "#7dd3fc";
    ctx.font =
      "bold 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(
      `COMPLETE DRY-RUN EXECUTION STEPS (${snapshots.length} STEPS CAPTURED)`,
      padding,
      curY + 18,
    );
    curY += 28;

    ctx.fillStyle = "#181c23";
    ctx.fillRect(padding, curY, contentWidth, tableHeaderHeight);
    ctx.strokeStyle = "rgba(14, 165, 233, 0.25)";
    ctx.strokeRect(padding, curY, contentWidth, tableHeaderHeight);

    ctx.fillStyle = "#9aa4b2";
    ctx.font =
      "bold 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText("#", padding + 16, curY + 27);
    ctx.fillText("LINE", padding + 65, curY + 27);
    ctx.fillText("STATEMENT", padding + 130, curY + 27);
    ctx.fillText("LIVE VARIABLES", padding + 490, curY + 27);
    ctx.fillText("ACTION / NOTE", padding + 860, curY + 27);

    curY += tableHeaderHeight;

    // Data rows
    snapshots.forEach((snap, idx) => {
      const isCur = idx === currentIndex;
      ctx.fillStyle = isCur ? "#1a2642" : idx % 2 === 0 ? "#0a0f1d" : "#0d1424";
      ctx.fillRect(padding, curY, contentWidth, rowHeight);

      ctx.strokeStyle = isCur
        ? "rgba(245, 158, 11, 0.5)"
        : "rgba(30, 41, 59, 0.4)";
      ctx.lineWidth = 1;
      ctx.strokeRect(padding, curY, contentWidth, rowHeight);

      if (isCur) {
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(padding, curY, 4, rowHeight);
      }

      ctx.fillStyle = isCur ? "#fbbf24" : "#6e7886";
      ctx.font = "bold 12px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(`#${snap.step || idx + 1}`, padding + 14, curY + 23);

      ctx.fillStyle = isCur ? "#7dd3fc" : "#9aa4b2";
      ctx.font = "12px 'Fira Code', monospace";
      ctx.fillText(`L${snap.line}`, padding + 65, curY + 23);

      ctx.fillStyle = isCur ? "#ffffff" : "#cbd5e1";
      ctx.font = "12px 'Fira Code', monospace";
      const stmt = (snap.sourceLine || "").slice(0, 42);
      ctx.fillText(stmt, padding + 130, curY + 23);

      const varSummary = Object.entries(snap.variables || {})
        .filter(([k]) => !/^_|this|sol|comp|\*/i.test(k) && !k.includes("."))
        .slice(0, 4)
        .map(
          ([k, v]) =>
            `${k}=${typeof v === "string" && v.length > 15 ? v.slice(0, 12) + "..." : v}`,
        )
        .join(", ");
      ctx.fillStyle = isCur ? "#34d399" : "#6ee7b7";
      ctx.font = "12px 'Fira Code', monospace";
      ctx.fillText(
        varSummary ? varSummary.slice(0, 46) : "-",
        padding + 490,
        curY + 23,
      );

      ctx.fillStyle = isCur ? "#fbbf24" : "#9aa4b2";
      ctx.font = "12px -apple-system, BlinkMacSystemFont, sans-serif";
      const note = (snap.note || "-").slice(0, 46);
      ctx.fillText(note, padding + 860, curY + 23);

      curY += rowHeight;
    });

    curY += 20;

    ctx.fillStyle = "#4b5563";
    ctx.font = "12px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(
      "Generated by DryRun3D · High-Precision 3D Code Visualizer & Execution Trace Engine",
      padding,
      curY + 20,
    );

    const timeStr = new Date().toLocaleString();
    const timeW = ctx.measureText(timeStr).width;
    ctx.fillText(timeStr, padding + contentWidth - timeW, curY + 20);

    const dataUrl = canvas.toDataURL("image/png");
    setExportModalImage(dataUrl);

    // Auto download
    const fileName = `dryrun3d-${current?.function || "code"}-all-${snapshots.length}-steps.png`;
    const link = document.createElement("a");
    link.download = fileName;
    link.href = dataUrl;
    link.click();
    setStatus(`Dry run image exported (${snapshots.length} steps captured)`);
  }, [snapshots, currentIndex, current, effectiveLanguage]);

  const handleDownloadExportedImage = useCallback(() => {
    if (!exportModalImage) return;
    const fileName = `dryrun3d-${current?.function || "code"}-all-${snapshots.length}-steps.png`;
    const link = document.createElement("a");
    link.download = fileName;
    link.href = exportModalImage;
    link.click();
  }, [exportModalImage, current, snapshots.length]);

  const handleCopyExportedImage = useCallback(async () => {
    if (!exportModalImage) return;
    try {
      const response = await fetch(exportModalImage);
      const blob = await response.blob();
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([
          new window.ClipboardItem({ "image/png": blob }),
        ]);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      }
    } catch {
      // Fallback
    }
  }, [exportModalImage]);

  // Update Monaco line highlights
  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    if (!currentLine) {
      decorationIdsRef.current = editor.deltaDecorations(
        decorationIdsRef.current,
        [],
      );
      return;
    }

    decorationIdsRef.current = editor.deltaDecorations(
      decorationIdsRef.current,
      [
        {
          range: new monaco.Range(currentLine, 1, currentLine, 1),
          options: {
            isWholeLine: true,
            className: "dryrun-active-line",
            linesDecorationsClassName: "dryrun-active-line-gutter",
          },
        },
      ],
    );
    editor.revealLineInCenter(currentLine);
  }, [currentLine, currentIndex, snapshots]);

  // Audio tone feedback on step change
  useEffect(() => {
    if (snapshots.length > 0) {
      const arr = findArray(variables);
      const toneVal = arr ? arr.data[0] : Object.values(variables)[0];
      playStepTone(toneVal, isMuted);
    }
  }, [currentIndex, snapshots, variables, isMuted]);

  // Auto playback timer
  useEffect(() => {
    if (!isPlaying || snapshots.length === 0) return undefined;
    const intervalMs = Math.round(750 / playbackSpeed);

    const timer = window.setInterval(() => {
      setCurrentIndex((index) => {
        if (index >= snapshots.length - 1) {
          window.clearInterval(timer);
          setIsPlaying(false);
          return index;
        }
        return index + 1;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, snapshots.length, playbackSpeed]);

  const handleCustomArgChange = (name, val) => {
    setCustomArgs((prev) => ({ ...prev, [name]: val }));
  };

  const handlePresetApply = (name, val) => {
    setCustomArgs((prev) => ({ ...prev, [name]: val }));
  };

  const traceCode = useCallback(
    async (
      explicitCode,
      explicitArgs = null,
      explicitStdin = null,
    ) => {
      const targetCode = typeof explicitCode === "string" ? explicitCode : code;
      if (!targetCode || !targetCode.trim()) {
        setError("Please paste some C++ or Python code in the editor.");
        return;
      }
      const targetLang =
        languageOverride === "auto"
          ? detectLanguage(targetCode)
          : languageOverride;
      const argsToUse = explicitArgs !== null ? explicitArgs : customArgs;
      const stdinToUse = explicitStdin !== null ? explicitStdin : rawStdin;

      setIsTracing(true);
      setIsPlaying(false);
      setError("");
      setSnapshots([]);
      setCurrentIndex(0);
      setFinalOutput("");
      setStatus(
        `Executing and analyzing ${targetLang === "python" ? "Python" : "C++"} code...`,
      );

      try {
        const response = await fetch(`${API_BASE}/api/trace`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: targetCode,
            language: targetLang,
            customArgs: argsToUse,
            stdin: stdinToUse,
          }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) {
          const details = result.details || result.stderr || "";
          throw new Error(
            [result.message || "Execution trace failed.", details]
              .filter(Boolean)
              .join("\n\n"),
          );
        }
        const traceSteps = Array.isArray(result.snapshots)
          ? result.snapshots
          : [];
        if (traceSteps.length === 0) {
          throw new Error(
            "No execution steps captured. Please check code syntax and entrypoint.",
          );
        }
        setSnapshots(traceSteps);
        setFinalOutput(result.stdout || "");
        setCurrentIndex(0);
        setStatus(
          result.error
            ? `Program stopped with an error after ${traceSteps.length} steps: ${result.error}`
            : `Dry run complete · ${traceSteps.length} execution steps captured${result.truncated ? " (limit reached)" : ""}`,
        );

        if (Array.isArray(result.detectedParams)) {
          setDetectedParams(result.detectedParams);
          setCustomArgs((prev) => {
            const next = { ...prev };
            for (const p of result.detectedParams) {
              if (next[p.name] === undefined) {
                next[p.name] = p.defaultVal;
              }
            }
            return next;
          });
        }
        if (
          result.hasMain &&
          (!result.detectedParams || result.detectedParams.length === 0)
        ) {
          setTestCaseTab("stdin");
        }

        setIsPlaying(false);
      } catch (traceError) {
        setError(
          traceError?.message || "Could not connect to the DryRun3D backend.",
        );
        setStatus("Trace execution error");
      } finally {
        setIsTracing(false);
      }
    },
    [code, customArgs, rawStdin, languageOverride],
  );

  useEffect(() => {
    traceCodeRef.current = traceCode;
  });

  // Persistent Matrix extraction for 3D visualization & dry-run sheet (current step state)
  const matrix = useMemo(() => {
    const direct = parseMatrix(variables);
    if (direct) return direct;

    if (snapshots && snapshots.length > 0) {
      for (let i = currentIndex; i >= 0; i--) {
        const snapMat = parseMatrix(snapshots[i]?.variables);
        if (snapMat) return snapMat;
      }
      for (const snap of snapshots) {
        const snapMat = parseMatrix(snap?.variables);
        if (snapMat) return snapMat;
      }
    }

    return null;
  }, [variables, snapshots, currentIndex]);

  // Macro steps: significant milestones to jump between key iterations
  const macroSteps = useMemo(() => {
    if (!snapshots || snapshots.length === 0) return [];
    const list = [0];
    snapshots.forEach((s, idx) => {
      const isLoop =
        s.sourceLine?.includes("while") || s.sourceLine?.includes("for (int i");
      const isPop =
        s.note?.includes("Popped min") || s.sourceLine?.includes("minheap.pop");
      const isRangeUpdate =
        s.note?.includes("Found tighter range") ||
        s.note?.includes("Updated best range");
      if (
        (isLoop || isPop || isRangeUpdate) &&
        idx > 0 &&
        idx < snapshots.length - 1
      ) {
        if (list[list.length - 1] !== idx) list.push(idx);
      }
    });
    if (list[list.length - 1] !== snapshots.length - 1) {
      list.push(snapshots.length - 1);
    }
    return list;
  }, [snapshots]);

  const jumpNextIteration = useCallback(() => {
    if (!macroSteps.length) return;
    const next = macroSteps.find((idx) => idx > currentIndex);
    if (next !== undefined) {
      setIsPlaying(false);
      setCurrentIndex(next);
    } else if (currentIndex < snapshots.length - 1) {
      setIsPlaying(false);
      setCurrentIndex(snapshots.length - 1);
    }
  }, [macroSteps, currentIndex, snapshots.length]);

  const jumpPrevIteration = useCallback(() => {
    if (!macroSteps.length) return;
    const prev = [...macroSteps].reverse().find((idx) => idx < currentIndex);
    if (prev !== undefined) {
      setIsPlaying(false);
      setCurrentIndex(prev);
    } else if (currentIndex > 0) {
      setIsPlaying(false);
      setCurrentIndex(0);
    }
  }, [macroSteps, currentIndex]);

  const resetTrace = useCallback(() => {
    setIsPlaying(false);
    setCurrentIndex(0);
  }, []);

  const previousStep = useCallback(() => {
    setIsPlaying(false);
    setCurrentIndex((index) => Math.max(0, index - 1));
  }, []);

  const nextStep = useCallback(() => {
    setIsPlaying(false);
    setCurrentIndex((index) => Math.min(snapshots.length - 1, index + 1));
  }, [snapshots.length]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA" ||
        document.activeElement?.closest(".monaco-editor")
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        if (e.ctrlKey || e.metaKey) {
          jumpNextIteration();
        } else {
          nextStep();
        }
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        if (e.ctrlKey || e.metaKey) {
          jumpPrevIteration();
        } else {
          previousStep();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [jumpNextIteration, jumpPrevIteration, nextStep, previousStep]);

  const cycleSpeed = () => {
    const speeds = [0.5, 1, 1.5, 2];
    const nextIdx = (speeds.indexOf(playbackSpeed) + 1) % speeds.length;
    setPlaybackSpeed(speeds[nextIdx]);
  };

  return (
    <div className="dryrun-studio">
      {/* Sleek Minimalist Topbar */}
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand-mark">
            <Box size={16} />
          </div>
          <span className="brand-text">
            DryRun<span className="brand-accent">3D</span>
          </span>

          {/* Curated DSA Algorithm & Pattern Selector */}
          <div className="preset-selector-container">
            <button
              className={`preset-trigger-btn ${presetMenuOpen ? "active" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                setPresetMenuOpen((prev) => !prev);
              }}
              title="Curated DSA Interview Patterns (LeetCode Style)"
            >
              <Layers size={13} className="preset-icon" />
              <span className="preset-active-label">
                {activePreset ? activePreset.title : "Algorithms & Patterns"}
              </span>
              <ChevronDown
                size={12}
                className={`preset-chevron ${presetMenuOpen ? "open" : ""}`}
              />
            </button>

            {presetMenuOpen && (
              <div
                className="preset-menu-dropdown"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="preset-menu-header">
                  <Sparkles size={12} />
                  <span>CURATED INTERVIEW PATTERNS</span>
                </div>
                {ALGORITHM_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    className={`preset-menu-item ${activePreset?.id === p.id ? "active" : ""}`}
                    onClick={() => handleSelectPreset(p)}
                  >
                    <div className="preset-item-title-row">
                      <span className="preset-item-title">{p.title}</span>
                      <span className="preset-item-time">
                        {p.timeComplexity}
                      </span>
                    </div>
                    <div className="preset-item-sub-row">
                      <span className="preset-item-pattern">{p.pattern}</span>
                      <span className="preset-item-space">
                        Space: {p.spaceComplexity}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div
            className="lang-selector-group"
            title="Language mode (Auto detects from code, or click to lock)"
          >
            <button
              className={`lang-btn ${effectiveLanguage === "cpp" ? "active" : ""}`}
              onClick={() =>
                setLanguageOverride((prev) => (prev === "cpp" ? "auto" : "cpp"))
              }
            >
              C++14{" "}
              {languageOverride === "cpp" && (
                <span className="override-badge">•</span>
              )}
            </button>
            <button
              className={`lang-btn ${effectiveLanguage === "python" ? "active" : ""}`}
              onClick={() =>
                setLanguageOverride((prev) =>
                  prev === "python" ? "auto" : "python",
                )
              }
            >
              Python 3.10{" "}
              {languageOverride === "python" && (
                <span className="override-badge">•</span>
              )}
            </button>
          </div>
        </div>

        <div className="topbar-center">
          <div className="engine-status">
            <span
              className={`status-dot ${error ? "dot-error" : isTracing ? "dot-busy" : "dot-ready"}`}
            />
            <span className="status-label">
              {isTracing
                ? "Analyzing AST & Stack..."
                : error
                  ? "Execution Notice"
                  : "Engine Ready"}
            </span>
          </div>
          <span
            className="auto-run-badge"
            title="Auto Dry-Run: Simply paste code to instantly analyze"
          >
            <Zap size={11} /> Auto Dry-Run on Paste
          </span>
        </div>

        <div className="topbar-actions">
          <button
            className="btn-ghost"
            onClick={handlePasteCode}
            title="Paste code from clipboard"
          >
            <ClipboardPaste size={13} /> Paste
          </button>
          <button
            className="btn-ghost"
            onClick={handleClearCode}
            title="Clear editor"
          >
            <Trash2 size={13} /> Clear
          </button>
          <button
            className="btn-run"
            onClick={() => traceCode(code)}
            disabled={isTracing}
            title="Dry Run (Ctrl+Enter)"
          >
            {isTracing ? (
              <>
                <Sparkles size={13} className="spin" /> Tracing...
              </>
            ) : (
              <>
                <Zap size={13} /> Dry Run
                <kbd className="run-kbd">Ctrl ↵</kbd>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Floating Error Toast if any */}
      {error && (
        <div className="error-toast">
          <AlertCircle size={15} className="error-icon" />
          <div className="error-msg">{error}</div>
          <button
            className="error-close"
            onClick={() => setError("")}
            title="Dismiss"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Main 3-Column Studio Workspace */}
      <main className="studio-workspace">
        {/* Column 1: Source Code Panel */}
        <section className="studio-col editor-col">
          <div className="col-header">
            <div className="col-header-left">
              <Code2 size={14} className="col-icon" />
              <span className="col-title">
                {effectiveLanguage === "python"
                  ? "solution.py"
                  : "solution.cpp"}
              </span>
            </div>
            <div className="col-header-right">
              <span className="line-count">
                {code.split("\n").length} lines
              </span>
            </div>
          </div>

          <div className="editor-container">
            <Editor
              height="100%"
              language={effectiveLanguage}
              theme="dryrun-light"
              value={code}
              onChange={(val) => {
                setCode(val ?? "");
                if (error) setError("");
              }}
              onMount={handleEditorMount}
              options={{
                automaticLayout: true,
                minimap: { enabled: false },
                fontSize: 14,
                lineHeight: 24,
                scrollBeyondLastLine: false,
                wordWrap: "on",
                tabSize: 4,
                padding: { top: 18, bottom: 18 },
                renderLineHighlight: "all",
                fontFamily:
                  "'JetBrains Mono', 'Fira Code', Consolas, monospace",
                overviewRulerBorder: false,
                hideCursorInOverviewRuler: true,
              }}
            />
          </div>

          {/* Test Cases & Custom I/O Panel */}
          <TestCaseDrawer
            isOpen={isTestCaseOpen}
            onToggle={() => setIsTestCaseOpen((v) => !v)}
            testCaseTab={testCaseTab}
            onTabChange={setTestCaseTab}
            detectedParams={detectedParams}
            customArgs={customArgs}
            onCustomArgChange={handleCustomArgChange}
            onPresetApply={handlePresetApply}
            rawStdin={rawStdin}
            onStdinChange={setRawStdin}
            onRunTest={() => traceCode(code)}
            isTracing={isTracing}
          />
        </section>

        {/* Column 2: 3D Scene + Flowchart + Docked Scrubber */}
        <section className="studio-col center-col">
          <div className="col-header">
            {/* View Mode Segmented Control */}
            <div className="segmented-control">
              <button
                className={`seg-btn ${centerView === "3d" ? "active" : ""}`}
                onClick={() => setCenterView("3d")}
                title="3D Memory & Data Structure Visualizer"
              >
                <Box size={12} /> 3D View
              </button>
              <button
                className={`seg-btn ${centerView === "sheet" ? "active" : ""}`}
                onClick={() => setCenterView("sheet")}
                title="DSA Execution Dry-Run Sheet"
              >
                <Table2 size={12} /> Dry Run Sheet
              </button>
              <button
                className={`seg-btn ${centerView === "flowchart" ? "active" : ""}`}
                onClick={() => setCenterView("flowchart")}
                title="Step Flowchart"
              >
                <Workflow size={12} /> Flowchart
              </button>
              <button
                className={`seg-btn ${centerView === "split" ? "active" : ""}`}
                onClick={() => setCenterView("split")}
                title="Split View"
              >
                <SplitSquareVertical size={12} /> Split
              </button>
            </div>

            <div className="col-header-right">
              {centerView !== "flowchart" && centerView !== "sheet" && (
                <button
                  className="btn-tiny"
                  onClick={resetCamera}
                  title="Reset camera"
                >
                  <RotateCcw size={11} /> Reset
                </button>
              )}
              {snapshots.length > 0 && (
                <button
                  className="btn-tiny btn-export-img"
                  onClick={exportDryRunImage}
                  title="Export all dry run steps as an image"
                >
                  <Camera size={11} /> Export Image
                </button>
              )}
            </div>
          </div>

          {/* Visualizer Area */}
          <div
            className={`visualizer-area ${centerView === "split" ? "area-split" : ""}`}
          >
            {(centerView === "3d" || centerView === "split") && (
              <div
                className={`canvas-wrapper ${
                  showRecursiveStack || showCalculation ? "recursive-view" : ""
                }`}
              >
                {showCalculation ? (
                  <CalculationView
                    snapshot={current}
                    controlsRef={orbitControlsRef}
                  />
                ) : showRecursiveStack ? (
                  <ExecutionStack
                    snapshots={snapshots}
                    currentIndex={currentIndex}
                    controlsRef={orbitControlsRef}
                  />
                ) : (
                  <Scene3D
                    variables={variables}
                    controlsRef={orbitControlsRef}
                    changedVarNames={changedVarNames}
                    hasTrace={snapshots.length > 0}
                    currentFunction={current?.function}
                    allSnapshots={snapshots}
                    currentIndex={currentIndex}
                    code={code}
                  />
                )}

                {/* Floating In-Canvas Glass HUD */}
                {snapshots.length > 0 && current && (
                  <div className="canvas-hud-overlay">
                    {activePreset && (
                      <span
                        className="hud-pattern-pill"
                        title={`Pattern: ${activePreset.pattern} · Time: ${activePreset.timeComplexity} · Space: ${activePreset.spaceComplexity}`}
                      >
                        <Layers size={11} className="hud-icon" />
                        <span>{activePreset.pattern}</span>
                        <span className="hud-complexity-tag">
                          {activePreset.timeComplexity}
                        </span>
                      </span>
                    )}
                    <span className="hud-step-pill">
                      Step {currentIndex + 1} of {snapshots.length}
                    </span>
                    <span className="hud-line-pill">
                      Line {current.line}:{" "}
                      <code>
                        {current.sourceLine?.trim() === "}" ||
                        current.sourceLine?.trim() === "};"
                          ? `return from ${current.function || "main"}()`
                          : current.sourceLine ||
                            `${current.function || "main"}()`}
                      </code>
                    </span>
                    {current.note &&
                    current.note.trim() !== "}" &&
                    current.note.trim() !== "};" ? (
                      <span className="hud-note-pill" title={current.note}>
                        <Sparkles size={11} className="hud-icon" />
                        <span>{current.note}</span>
                      </span>
                    ) : currentIndex === snapshots.length - 1 ? (
                      <span className="hud-note-pill hud-note-success">
                        <Sparkles size={11} className="hud-icon" />
                        <span>Execution Complete</span>
                      </span>
                    ) : null}
                  </div>
                )}

                {current?.visualization?.type === "linked_list" && (
                  <div
                    className="linked-list-step-guide"
                    style={{
                      position: "absolute",
                      top: 62,
                      left: 14,
                      width: "min(380px, calc(100% - 28px))",
                      maxHeight: "42%",
                      overflowY: "auto",
                      zIndex: 12,
                      boxSizing: "border-box",
                      padding: "12px 14px",
                      border: "1px solid #d7e2f0",
                      borderRadius: 12,
                      background: "rgba(255,255,255,0.96)",
                      boxShadow: "0 8px 26px rgba(30,55,90,0.14)",
                      color: "#263b57",
                      pointerEvents: "none",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 9,
                        fontWeight: 800,
                        letterSpacing: "0.09em",
                        color: "#66809f",
                        marginBottom: 5,
                      }}
                    >
                      LINKED-LIST POINTER WALKTHROUGH · STEP {currentIndex + 1}/
                      {snapshots.length}
                    </div>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 800,
                        lineHeight: 1.3,
                        color: "#24456f",
                        marginBottom: 6,
                      }}
                    >
                      {current.visualization.title}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        lineHeight: 1.5,
                        color: "#53677f",
                        marginBottom: 9,
                      }}
                    >
                      {current.visualization.description}
                    </div>
                    {current.visualization.edgeChange && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: 5,
                          padding: "7px 8px",
                          borderRadius: 8,
                          background: "#fff5e8",
                          border: "1px solid #f2d7ad",
                          fontSize: 10,
                          fontWeight: 700,
                          color: "#965b1d",
                        }}
                      >
                        <span>
                          {current.visualization.edgeChange.sourceLabel}
                        </span>
                        <span>next:</span>
                        <span
                          style={{
                            textDecoration: "line-through",
                            color: "#a56b62",
                          }}
                        >
                          {current.visualization.edgeChange.fromLabel}
                        </span>
                        <span>→</span>
                        <span>{current.visualization.edgeChange.toLabel}</span>
                      </div>
                    )}
                    {current.visualization.pointerState && (
                      <div style={{ marginTop: 8 }}>
                        <div
                          style={{
                            fontSize: 8,
                            fontWeight: 800,
                            color: "#8292a7",
                            letterSpacing: "0.08em",
                            marginBottom: 4,
                          }}
                        >
                          CURRENT POINTERS · BEFORE THIS LINE
                        </div>
                        <div
                          style={{ display: "flex", flexWrap: "wrap", gap: 5 }}
                        >
                          {Object.entries(
                            current.visualization.pointerState,
                          ).map(([name, value]) => (
                            <span
                              key={`before-${name}`}
                              style={{
                                padding: "4px 7px",
                                borderRadius: 6,
                                background:
                                  name === "curr"
                                    ? "#fff3df"
                                    : name === "prev"
                                      ? "#e8f6f2"
                                      : "#eef2fb",
                                color:
                                  name === "curr"
                                    ? "#a36318"
                                    : name === "prev"
                                      ? "#24796d"
                                      : "#47618c",
                                fontSize: 9,
                                fontWeight: 750,
                              }}
                            >
                              {value}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {current.visualization.nextPointerState && (
                      <div style={{ marginTop: 7 }}>
                        <div
                          style={{
                            fontSize: 8,
                            fontWeight: 800,
                            color: "#8292a7",
                            letterSpacing: "0.08em",
                            marginBottom: 4,
                          }}
                        >
                          POINTERS · AFTER THIS LINE
                        </div>
                        <div
                          style={{ display: "flex", flexWrap: "wrap", gap: 5 }}
                        >
                          {Object.entries(
                            current.visualization.nextPointerState,
                          ).map(([name, value]) => (
                            <span
                              key={`after-${name}`}
                              style={{
                                padding: "4px 7px",
                                borderRadius: 6,
                                background: "#eef8f1",
                                color: "#367650",
                                fontSize: 9,
                                fontWeight: 750,
                              }}
                            >
                              {value}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    <div
                      style={{
                        marginTop: 8,
                        paddingTop: 7,
                        borderTop: "1px solid #e8edf4",
                        fontFamily: "monospace",
                        fontSize: 10,
                        color: "#345a92",
                      }}
                    >
                      {current.visualization.codeLine}
                    </div>
                  </div>
                )}

                {/* Floating micro-legend */}
                <div className="floating-legend">
                  <span>
                    <i className="dot dot-blue" /> Nodes
                  </span>
                  <span>
                    <i className="dot dot-amber" /> Active
                  </span>
                  <span>
                    <i className="dot dot-cyan" /> Swapping
                  </span>
                  <span>
                    <i className="dot dot-emerald" /> Completed
                  </span>
                </div>
              </div>
            )}

            {centerView === "sheet" && (
              <DryRunSheet
                snapshots={snapshots}
                currentIndex={currentIndex}
                onSelectStep={(idx) => {
                  setIsPlaying(false);
                  setCurrentIndex(idx);
                }}
                matrixData={matrix}
                code={code}
                onExportImage={exportDryRunImage}
              />
            )}

            {(centerView === "flowchart" || centerView === "split") && (
              <div className="flowchart-container">
                <ExecutionFlowchart
                  snapshots={snapshots}
                  currentIndex={currentIndex}
                  onSelectStep={(idx) => {
                    setIsPlaying(false);
                    setCurrentIndex(idx);
                  }}
                  code={code}
                />
              </div>
            )}
          </div>

          {/* Sliding Window & Range Tracker */}
          {snapshots.length > 0 && (
            <RangeRuler
              variables={variables}
              matrixData={matrix}
              currentNote={current?.note}
            />
          )}

          {/* Integrated Docked Scrubber Bar */}
          <div className="docked-scrubber">
            <div className="scrubber-playback-group">
              <button
                className="btn-dock-ctrl"
                onClick={resetTrace}
                disabled={!snapshots.length}
                title="Reset to Start"
              >
                <RotateCcw size={12} />
              </button>
              <button
                className="btn-dock-ctrl"
                onClick={jumpPrevIteration}
                disabled={!snapshots.length || currentIndex === 0}
                title="Previous Iteration (Ctrl+Left)"
              >
                <SkipBack size={13} />
              </button>
              <button
                className="btn-dock-ctrl"
                onClick={previousStep}
                disabled={!snapshots.length || currentIndex === 0}
                title="Previous Step (Left Arrow)"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                className={`btn-dock-play ${isPlaying ? "playing" : ""}`}
                onClick={() => setIsPlaying((p) => !p)}
                disabled={!snapshots.length || snapshots.length < 2}
                title={isPlaying ? "Pause (Space)" : "Play (Space)"}
              >
                {isPlaying ? <Pause size={13} /> : <Play size={13} />}
              </button>
              <button
                className="btn-dock-ctrl"
                onClick={nextStep}
                disabled={
                  !snapshots.length || currentIndex >= snapshots.length - 1
                }
                title="Next Step (Right Arrow)"
              >
                <ChevronRight size={14} />
              </button>
              <button
                className="btn-dock-ctrl"
                onClick={jumpNextIteration}
                disabled={
                  !snapshots.length || currentIndex >= snapshots.length - 1
                }
                title="Next Iteration (Ctrl+Right)"
              >
                <SkipForward size={13} />
              </button>

              <button
                className="btn-dock-pill"
                onClick={cycleSpeed}
                title="Playback Speed"
              >
                <FastForward size={11} /> {playbackSpeed}x
              </button>
              <button
                className={`btn-dock-pill ${isMuted ? "muted" : ""}`}
                onClick={() => setIsMuted((m) => !m)}
                title={isMuted ? "Audio Muted" : "Audio On"}
              >
                {isMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
              </button>
            </div>

            <div className="scrubber-slider-group">
              <input
                className="minimal-range"
                type="range"
                min="0"
                max={Math.max(0, snapshots.length - 1)}
                value={Math.min(
                  currentIndex,
                  Math.max(0, snapshots.length - 1),
                )}
                style={{
                  "--range-progress": `${
                    snapshots.length > 1
                      ? (Math.min(currentIndex, snapshots.length - 1) /
                          (snapshots.length - 1)) *
                        100
                      : 0
                  }%`,
                }}
                disabled={!snapshots.length}
                onChange={(e) => {
                  setIsPlaying(false);
                  setCurrentIndex(Number(e.target.value));
                }}
              />
              <span className="step-counter-tag">
                {snapshots.length
                  ? `${currentIndex + 1} / ${snapshots.length}`
                  : "0 / 0"}
              </span>
            </div>

            <div className="scrubber-current-info">
              {current ? (
                <span className="current-line-pill">
                  Line <strong>{current.line ?? "?"}</strong> ·{" "}
                  {current.function || "main"}()
                </span>
              ) : (
                <span className="current-idle">Paste & Dry Run to begin</span>
              )}
            </div>
          </div>
        </section>

        {/* Column 3: Inspector (Variables, Dry Run Walkthrough, Call Stack, Console) */}
        <section className="studio-col inspector-col">
          <div className="col-header tabs-header">
            <button
              className={`tab-btn ${activeSideTab === "variables" ? "active" : ""}`}
              onClick={() => setActiveSideTab("variables")}
            >
              <Sliders size={12} /> Variables
              <span className="tab-badge">{cleanVarEntries.length}</span>
            </button>
            <button
              className={`tab-btn ${activeSideTab === "table" ? "active" : ""}`}
              onClick={() => setActiveSideTab("table")}
            >
              <Workflow size={12} /> Dry Run
              <span className="tab-badge">{snapshots.length}</span>
            </button>
            <button
              className={`tab-btn ${activeSideTab === "stack" ? "active" : ""}`}
              onClick={() => setActiveSideTab("stack")}
            >
              <Layers size={12} /> Stack
            </button>
            <button
              className={`tab-btn ${activeSideTab === "console" ? "active" : ""}`}
              onClick={() => setActiveSideTab("console")}
            >
              <Terminal size={12} /> Logs
            </button>
          </div>

          <div className="inspector-body">
            <StepExplanation
              snapshots={snapshots}
              currentIndex={currentIndex}
            />
            {activeSideTab === "variables" && (
              <div className="var-list">
                {cleanVarEntries.length === 0 ? (
                  <div className="empty-panel-msg">
                    {snapshots.length > 0
                      ? "Entering scope · Variables initializing..."
                      : "Paste your code to view live memory states."}
                  </div>
                ) : (
                  cleanVarEntries.map(([name, val]) => {
                    const isChanged = changedVarNames.has(name);
                    let displayVal = String(val);
                    if (displayVal === "2147483647") displayVal = "INT_MAX";
                    if (displayVal === "-2147483648") displayVal = "INT_MIN";

                    if (
                      displayVal.includes("_M_h") ||
                      displayVal.includes("_Hashtable") ||
                      displayVal.includes("_M_bucket_count")
                    ) {
                      const countMatch = displayVal.match(
                        /_M_element_count\s*=\s*(\d+)/,
                      );
                      const count = countMatch ? countMatch[1] : "?";
                      displayVal = `unordered_map (${count} element${count === "1" ? "" : "s"})`;
                    } else if (
                      displayVal.includes("first =") &&
                      displayVal.includes("second =")
                    ) {
                      const fMatch = displayVal.match(/first\s*=\s*(-?\d+)/);
                      const sMatch = displayVal.match(/second\s*=\s*(-?\d+)/);
                      if (fMatch && sMatch) {
                        displayVal = `{ key: ${fMatch[1]}, count: ${sMatch[1]} }`;
                      }
                    }

                    let matrixGrid = null;
                    const trimmedDisplay = String(displayVal).trim();
                    if (
                      trimmedDisplay.includes("[[") ||
                      trimmedDisplay.includes("{{")
                    ) {
                      try {
                        const match = trimmedDisplay.match(
                          /(\[\[.*?\]\]|\{\{.*?\}\})/s,
                        );
                        const rawTarget = match ? match[1] : trimmedDisplay;
                        const jsonStr = rawTarget
                          .replace(/\{/g, "[")
                          .replace(/\}/g, "]");
                        const parsed = JSON.parse(jsonStr);
                        if (
                          Array.isArray(parsed) &&
                          parsed.length > 0 &&
                          Array.isArray(parsed[0])
                        ) {
                          matrixGrid = parsed;
                        }
                      } catch {
                        try {
                          const rowMatches =
                            trimmedDisplay.match(/\{[^{}]+\}/g);
                          if (rowMatches && rowMatches.length > 0) {
                            const rows = rowMatches.map((r) =>
                              r
                                .replace(/[{}]/g, "")
                                .split(",")
                                .map((s) => s.trim())
                                .filter(Boolean)
                                .map(Number),
                            );
                            if (rows.length > 0 && rows[0].length > 0) {
                              matrixGrid = rows;
                            }
                          }
                        } catch {
                          // ignore
                        }
                      }
                    }

                    return (
                      <div
                        className={`var-card ${isChanged ? "var-updated" : ""}`}
                        key={name}
                      >
                        <div className="var-key">
                          <span className="var-name">{name}</span>
                          {matrixGrid ? (
                            <span className="matrix-dim-tag">
                              {matrixGrid.length}x{matrixGrid[0]?.length} Matrix
                            </span>
                          ) : isChanged ? (
                            <span className="var-diff">UPDATED</span>
                          ) : null}
                        </div>
                        {matrixGrid ? (
                          <div className="matrix-table-card">
                            <div className="matrix-table-row matrix-header-row">
                              <span className="matrix-row-label"></span>
                              <div className="matrix-row-cells">
                                {matrixGrid[0]?.map((_, c) => (
                                  <span key={c} className="matrix-col-header">
                                    C{c}
                                  </span>
                                ))}
                              </div>
                            </div>
                            {matrixGrid.map((row, r) => (
                              <div key={r} className="matrix-table-row">
                                <span className="matrix-row-label">R{r}</span>
                                <div className="matrix-row-cells">
                                  {row.map((cell, c) => {
                                    const activeR = toNumber(
                                      variables?.["temp->row"] ??
                                        variables?.row ??
                                        variables?.r ??
                                        variables?.i,
                                    );
                                    const activeC = toNumber(
                                      variables?.["temp->col"] ??
                                        variables?.col ??
                                        variables?.c ??
                                        variables?.j,
                                    );
                                    const isCellActive =
                                      activeR === r && activeC === c;
                                    const isSwapTarget =
                                      activeC === r &&
                                      activeR === c &&
                                      activeR !== activeC;
                                    return (
                                      <span
                                        key={c}
                                        className={`matrix-table-cell ${isCellActive ? "cell-active" : isSwapTarget ? "cell-swap" : ""}`}
                                        title={
                                          isCellActive
                                            ? "Active element"
                                            : isSwapTarget
                                              ? "Swap target"
                                              : `[${r}][${c}]`
                                        }
                                      >
                                        {cell}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="var-val">{displayVal}</div>
                        )}
                      </div>
                    );
                  })
                )}

                {snapshots.length > 0 && current && (
                  <div className="telemetry-card">
                    <div className="telemetry-header">
                      <Sparkles size={12} className="telemetry-icon" />
                      <span>Execution Telemetry</span>
                      <span className="telemetry-step-badge">
                        #{currentIndex + 1}
                      </span>
                    </div>
                    <div className="telemetry-grid">
                      <div className="telemetry-item">
                        <span className="telemetry-label">Scope</span>
                        <span className="telemetry-val text-cyan">
                          {current.function || "main"}()
                        </span>
                      </div>
                      <div className="telemetry-item">
                        <span className="telemetry-label">Line</span>
                        <span className="telemetry-val text-amber">
                          Line {current.line}
                        </span>
                      </div>
                      {toNumber(variables?.i) !== null && (
                        <div className="telemetry-item">
                          <span className="telemetry-label">Index i</span>
                          <span className="telemetry-val">
                            {String(variables.i)}
                          </span>
                        </div>
                      )}
                      {toNumber(variables?.j) !== null && (
                        <div className="telemetry-item">
                          <span className="telemetry-label">Index j</span>
                          <span className="telemetry-val">
                            {String(variables.j)}
                          </span>
                        </div>
                      )}
                      {matrix && (
                        <div className="telemetry-item">
                          <span className="telemetry-label">Grid</span>
                          <span className="telemetry-val text-cyan">
                            {matrix.data.length} × {matrix.data[0]?.length || 0}
                          </span>
                        </div>
                      )}
                      {currentIndex === snapshots.length - 1 &&
                      snapshots.length > 1 ? (
                        <div className="telemetry-item telemetry-full">
                          <span className="telemetry-label">Status</span>
                          <span className="telemetry-val text-emerald">
                            ✓ Execution Completed ({snapshots.length} steps)
                          </span>
                        </div>
                      ) : changedVarNames.size > 0 ? (
                        <div className="telemetry-item telemetry-full">
                          <span className="telemetry-label">Mutated</span>
                          <span className="telemetry-val text-emerald">
                            {Array.from(changedVarNames).join(", ")}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}

                {snapshots.length > 0 && current && (
                  <div className="op-insight-card">
                    <div className="op-insight-header">
                      <Zap size={12} className="op-insight-icon" />
                      <span>Current Operation</span>
                      <span className="op-step-fraction">
                        {currentIndex + 1} / {snapshots.length}
                      </span>
                    </div>

                    <div className="op-progress-track">
                      <div
                        className="op-progress-bar"
                        style={{
                          width: `${((currentIndex + 1) / snapshots.length) * 100}%`,
                        }}
                      />
                    </div>

                    <div className="op-insight-body">
                      <div className="op-code-line">
                        <code>
                          {current.sourceLine?.trim() ||
                            `${current.function || "main"}()`}
                        </code>
                      </div>

                      {(() => {
                        const line = current.sourceLine || "";
                        if (/swap\s*\(/i.test(line)) {
                          return (
                            <div className="op-badge-row">
                              <span className="op-badge badge-swap">
                                SWAP OPERATION
                              </span>
                              <span className="op-detail">
                                Exchanging matrix memory cells
                              </span>
                            </div>
                          );
                        }
                        if (/reverse\s*\(/i.test(line)) {
                          return (
                            <div className="op-badge-row">
                              <span className="op-badge badge-amber">
                                ROW REVERSE
                              </span>
                              <span className="op-detail">
                                Inverting row order
                              </span>
                            </div>
                          );
                        }
                        if (/minheap\.push|push\s*\(/i.test(line)) {
                          return (
                            <div className="op-badge-row">
                              <span className="op-badge badge-cyan">
                                HEAP INSERTION
                              </span>
                              <span className="op-detail">
                                Pushing node to priority queue
                              </span>
                            </div>
                          );
                        }
                        if (/minheap\.pop|pop\s*\(/i.test(line)) {
                          return (
                            <div className="op-badge-row">
                              <span className="op-badge badge-amber">
                                HEAP EXTRACTION
                              </span>
                              <span className="op-detail">
                                Popping minimum element
                              </span>
                            </div>
                          );
                        }
                        if (/count\[|freq\[/i.test(line)) {
                          return (
                            <div className="op-badge-row">
                              <span className="op-badge badge-purple">
                                HASH MAP UPDATE
                              </span>
                              <span className="op-detail">
                                Incrementing frequency bucket
                              </span>
                            </div>
                          );
                        }
                        if (/maxFreq|maxAns/i.test(line)) {
                          return (
                            <div className="op-badge-row">
                              <span className="op-badge badge-emerald">
                                MAX CRITERIA CHECK
                              </span>
                              <span className="op-detail">
                                Evaluating frequency threshold
                              </span>
                            </div>
                          );
                        }
                        if (currentIndex === snapshots.length - 1) {
                          return (
                            <div className="op-badge-row">
                              <span className="op-badge badge-emerald">
                                COMPLETE
                              </span>
                              <span className="op-detail">
                                Dry-run finished successfully
                              </span>
                            </div>
                          );
                        }
                        return (
                          <div className="op-badge-row">
                            <span className="op-badge badge-neutral">
                              EXECUTION STEP
                            </span>
                            <span className="op-detail">
                              State transitioned at line {current.line}
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeSideTab === "table" && (
              <div className="dryrun-table-view">
                {snapshots.length === 0 ? (
                  <div className="empty-panel-msg">
                    Paste your code and click Dry Run to generate the
                    step-by-step walkthrough table.
                  </div>
                ) : (
                  <div className="dryrun-step-list">
                    {snapshots.map((snap, idx) => {
                      const isSelected = idx === currentIndex;
                      return (
                        <div
                          key={idx}
                          className={`dryrun-step-item ${isSelected ? "step-item-active" : ""}`}
                          onClick={() => {
                            setIsPlaying(false);
                            setCurrentIndex(idx);
                          }}
                        >
                          <div className="step-item-top">
                            <span className="step-badge">#{idx + 1}</span>
                            <span className="step-line-tag">
                              Line {snap.line}
                            </span>
                            <span className="step-fn-tag">
                              {snap.function}()
                            </span>
                          </div>
                          {snap.sourceLine && (
                            <code className="step-source-code">
                              {snap.sourceLine}
                            </code>
                          )}
                          {snap.note && (
                            <div className="step-note-desc">{snap.note}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeSideTab === "stack" && (
              <div className="stack-list">
                {stackFrames.length > 0 ? (
                  <>
                    <div className="stack-meta">
                      {hasRecordedCallStack
                        ? `Recorded user frames: ${stackFrames.length}`
                        : "Current frame only — full stack unavailable"}
                    </div>

                    {stackFrames.map((frame, index) => (
                      <div
                        className={`stack-entry ${
                          index === 0 ? "stack-active" : ""
                        }`}
                        key={frame.frameId ?? frame.level}
                      >
                        <span className="stack-level">
                          Frame {frame.level ?? index}
                        </span>

                        <strong className="stack-fn">
                          {frame.function || "main"}()
                        </strong>

                        <span className="stack-line">
                          Line {frame.line ?? "?"}
                        </span>
                      </div>
                    ))}
                  </>
                ) : (
                  <div className="empty-panel-msg">Awaiting execution...</div>
                )}

                {Number.isInteger(current?.depth) && (
                  <div className="stack-meta">
                    Stack depth: <span>{current.depth}</span>
                  </div>
                )}

                {current?.phase && (
                  <div className="stack-meta">
                    Execution phase:{" "}
                    <span>{current.phase.replaceAll("-", " ")}</span>
                  </div>
                )}

                {current?.reason && (
                  <div className="stack-meta">
                    Reason: <span>{current.reason.replaceAll("-", " ")}</span>
                  </div>
                )}
              </div>
            )}

            {activeSideTab === "console" && (
              <div className="console-box">
                <pre>
                  {error ||
                    displayedOutput ||
                    (current
                      ? "No stdout at this step."
                      : "Terminal output will appear here...")}
                </pre>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Sleek Bottom Micro Status Bar */}
      <footer className="status-bar">
        <div className="bar-left">
          <span
            className={`bar-dot ${error ? "dot-error" : isTracing ? "dot-busy" : "dot-ready"}`}
          />
          <span className="bar-status">{status}</span>
        </div>
        <div className="bar-right">
          <span>Ctrl+Enter: Run</span>
          <span className="bar-sep">·</span>
          <span>Rotate: Drag</span>
          <span className="bar-sep">·</span>
          <span>Zoom: Scroll</span>
        </div>
      </footer>

      {/* Export Image Preview Modal */}
      {exportModalImage && (
        <div
          className="export-modal-backdrop"
          onClick={() => setExportModalImage(null)}
        >
          <div
            className="export-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="export-modal-header">
              <div className="export-modal-title">
                <Camera size={16} className="text-cyan" />
                <span>
                  Dry Run Execution Image Report ({snapshots.length} Steps)
                </span>
              </div>
              <div className="export-modal-actions">
                <button
                  className="btn-action-primary"
                  onClick={handleDownloadExportedImage}
                  title="Download PNG Image"
                >
                  <Download size={13} /> Download PNG
                </button>
                <button
                  className="btn-action-ghost"
                  onClick={handleCopyExportedImage}
                  title="Copy Image to Clipboard"
                >
                  <ClipboardPaste size={13} />{" "}
                  {isCopied ? "Copied!" : "Copy Image"}
                </button>
                <button
                  className="btn-close-modal"
                  onClick={() => setExportModalImage(null)}
                  title="Close"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
            <div className="export-modal-body">
              <img
                src={exportModalImage}
                alt="Dry Run Execution Steps Report"
                className="export-preview-img"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
