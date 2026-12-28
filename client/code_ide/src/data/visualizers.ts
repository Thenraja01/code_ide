import type { PatternId } from '@/types/dsa';

export interface StepMetrics {
  comparisons: number;
  swaps: number;
  reads: number;
}

export interface ArrayStep {
  array: number[];
  active?: number[];
  comparing?: number[];
  sorted?: number[];
  found?: number;
  windowRange?: [number, number];
  pointers?: Record<string, number>;
  line: number;
  message: string;
  vars: Record<string, string | number>;
  metrics: StepMetrics;
}

export interface VisualizerPreset {
  label: string;
  array: number[];
  param?: number;
}

export type VisualizerId =
  | 'binary-search'
  | 'two-pointers'
  | 'sliding-window'
  | 'bubble-sort'
  | 'insertion-sort'
  | 'grid-search';

export type VisualizerCategory =
  | 'Searching'
  | 'Two Pointers'
  | 'Sliding Window'
  | 'Sorting'
  | 'Graphs';

export type VisualizerLevel = 'Beginner' | 'Intermediate';

export interface VisualizerMeta {
  id: VisualizerId;
  name: string;
  category: VisualizerCategory;
  level: VisualizerLevel;
  patternId: PatternId;
  timeComplexity: string;
  spaceComplexity: string;
  description: string;
  useWhen: string[];
  nextConceptId?: VisualizerId;
  pseudocode: string[];
  defaultArray?: number[];
  defaultParam?: number;
  paramLabel?: string;
  presets?: VisualizerPreset[];
}

export const VISUALIZER_CATEGORIES: VisualizerCategory[] = [
  'Searching',
  'Two Pointers',
  'Sliding Window',
  'Sorting',
  'Graphs',
];

export const VISUALIZER_CATALOG: VisualizerMeta[] = [
  {
    id: 'binary-search',
    name: 'Binary Search',
    category: 'Searching',
    level: 'Beginner',
    patternId: 'binary-search',
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    description: 'Halve a sorted array every iteration to locate a target in logarithmic time.',
    useWhen: ['Sorted input', 'Boundary lookup', 'Answer search'],
    nextConceptId: 'two-pointers',
    defaultArray: [2, 5, 9, 14, 18, 23, 31, 37, 45, 52],
    defaultParam: 31,
    paramLabel: 'Target',
    presets: [
      { label: 'Default', array: [2, 5, 9, 14, 18, 23, 31, 37, 45, 52], param: 31 },
      { label: 'Best Case', array: [2, 5, 9, 14, 18, 23, 31, 37, 45, 52], param: 18 },
      { label: 'Worst Case', array: [2, 5, 9, 14, 18, 23, 31, 37, 45, 52], param: 52 },
      { label: 'Not Found', array: [2, 5, 9, 14, 18, 23, 31, 37, 45, 52], param: 20 },
    ],
    pseudocode: [
      'left = 0, right = n - 1',
      'while left <= right:',
      '  mid = floor((left + right) / 2)',
      '  if arr[mid] == target: return mid',
      '  if arr[mid] < target: left = mid + 1',
      '  else: right = mid - 1',
      'return -1',
    ],
  },
  {
    id: 'two-pointers',
    name: 'Two Pointers (Pair Sum)',
    category: 'Two Pointers',
    level: 'Beginner',
    patternId: 'two-pointers',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description: 'Converge left and right indices on sorted data to find a target pair without nested loops.',
    useWhen: ['Sorted pairs', 'In-place', 'Palindrome check'],
    nextConceptId: 'sliding-window',
    defaultArray: [1, 3, 4, 6, 8, 10, 13, 17],
    defaultParam: 14,
    paramLabel: 'Target Sum',
    presets: [
      { label: 'Default', array: [1, 3, 4, 6, 8, 10, 13, 17], param: 14 },
      { label: 'Edge Pair', array: [2, 5, 8, 11, 14, 20], param: 22 },
      { label: 'Not Found', array: [1, 3, 5, 7, 9, 11], param: 3 },
      { label: 'Duplicates', array: [2, 2, 4, 4, 6, 6], param: 8 },
    ],
    pseudocode: [
      'left = 0, right = n - 1',
      'while left < right:',
      '  sum = arr[left] + arr[right]',
      '  if sum == target: return [left, right]',
      '  if sum < target: left++',
      '  else: right--',
      'return not found',
    ],
  },
  {
    id: 'sliding-window',
    name: 'Sliding Window (Max Sum K)',
    category: 'Sliding Window',
    level: 'Beginner',
    patternId: 'sliding-window',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description: 'Slide a fixed-size window across the array, reusing the running sum in constant time per step.',
    useWhen: ['Contiguous subarray', 'Fixed window k', 'Streaming sum'],
    nextConceptId: 'bubble-sort',
    defaultArray: [4, 2, 1, 7, 8, 1, 2, 8, 1, 0],
    defaultParam: 3,
    paramLabel: 'Window k',
    presets: [
      { label: 'Default (k=3)', array: [4, 2, 1, 7, 8, 1, 2, 8, 1, 0], param: 3 },
      { label: 'Pair (k=2)', array: [2, 3, 4, 1, 5, 9, 2], param: 2 },
      { label: 'Wide (k=4)', array: [1, 12, -5, -6, 50, 3], param: 4 },
      { label: 'Negatives', array: [-4, -1, -7, -2, -5], param: 2 },
    ],
    pseudocode: [
      'sum = sum(arr[0..k-1]), best = sum',
      'for right = k to n - 1:',
      '  sum = sum + arr[right] - arr[right - k]',
      '  if sum > best:',
      '    best = sum',
      'return best',
    ],
  },
  {
    id: 'bubble-sort',
    name: 'Bubble Sort',
    category: 'Sorting',
    level: 'Beginner',
    patternId: 'arrays-hashing',
    timeComplexity: 'O(n²)',
    spaceComplexity: 'O(1)',
    description: 'Repeatedly compare and swap adjacent pairs so the largest unsorted value bubbles to the end.',
    useWhen: ['Learning swaps', 'Tiny arrays', 'Nearly sorted'],
    nextConceptId: 'insertion-sort',
    defaultArray: [38, 17, 45, 12, 29, 8, 33, 21],
    presets: [
      { label: 'Default', array: [38, 17, 45, 12, 29, 8, 33, 21] },
      { label: 'Already Sorted', array: [5, 12, 19, 24, 31, 38, 44] },
      { label: 'Reverse Sorted', array: [48, 41, 34, 27, 20, 13, 6] },
      { label: 'Duplicates', array: [20, 10, 20, 30, 10, 30, 20] },
    ],
    pseudocode: [
      'for i = 0 to n - 2:',
      '  for j = 0 to n - i - 2:',
      '    if arr[j] > arr[j + 1]:',
      '      swap(arr[j], arr[j + 1])',
      '  mark index n - i - 1 sorted',
      'return arr',
    ],
  },
  {
    id: 'insertion-sort',
    name: 'Insertion Sort',
    category: 'Sorting',
    level: 'Intermediate',
    patternId: 'arrays-hashing',
    timeComplexity: 'O(n²)',
    spaceComplexity: 'O(1)',
    description: 'Build a sorted prefix one card at a time, shifting larger elements right to insert each key.',
    useWhen: ['Online sorting', 'Nearly sorted', 'Small partitions'],
    nextConceptId: 'grid-search',
    defaultArray: [29, 14, 42, 7, 23, 18, 35, 11],
    presets: [
      { label: 'Default', array: [29, 14, 42, 7, 23, 18, 35, 11] },
      { label: 'Already Sorted', array: [6, 11, 18, 25, 32, 40, 49] },
      { label: 'Reverse Sorted', array: [45, 39, 32, 26, 19, 12, 5] },
      { label: 'Duplicates', array: [15, 8, 15, 22, 8, 22, 15] },
    ],
    pseudocode: [
      'for i = 1 to n - 1:',
      '  key = arr[i], j = i - 1',
      '  while j >= 0 and arr[j] > key:',
      '    arr[j + 1] = arr[j], j--',
      '  arr[j + 1] = key',
      'return arr',
    ],
  },
  {
    id: 'grid-search',
    name: 'Grid BFS / DFS',
    category: 'Graphs',
    level: 'Intermediate',
    patternId: 'trees-graphs',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    description: 'Explore a 2D grid wave-by-wave (BFS shortest path) or deep-first (DFS) with interactive walls.',
    useWhen: ['Shortest path', 'Connected islands', 'Maze traversal'],
    nextConceptId: 'binary-search',
    pseudocode: [
      'frontier = [start]; visited.add(start)',
      'while frontier not empty:',
      '  cur = mode == BFS ? shift() : pop()',
      '  if cur == goal: reconstruct path',
      '  for neighbor of cur (up/down/left/right):',
      '    if open and unvisited: mark + push',
    ],
  },
];

export const PATTERN_DEFAULT_VISUALIZER: Partial<Record<PatternId, VisualizerId>> = {
  'binary-search': 'binary-search',
  'two-pointers': 'two-pointers',
  'sliding-window': 'sliding-window',
  'arrays-hashing': 'bubble-sort',
  'trees-graphs': 'grid-search',
};

export function generateBinarySearchSteps(input: number[], target: number): ArrayStep[] {
  const arr = [...input].sort((a, b) => a - b);
  const steps: ArrayStep[] = [];
  let left = 0;
  let right = arr.length - 1;
  let comparisons = 0;
  let reads = 0;
  const m = (): StepMetrics => ({ comparisons, swaps: 0, reads });

  steps.push({
    array: arr,
    pointers: { L: left, R: right },
    windowRange: [left, right],
    line: 0,
    message: `Initialize search range [${left}, ${right}] for target ${target}.`,
    vars: { left, right, target },
    metrics: m(),
  });

  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2);
    reads++;
    steps.push({
      array: arr,
      active: [mid],
      windowRange: [left, right],
      pointers: { L: left, M: mid, R: right },
      line: 2,
      message: `Inspect middle index ${mid} (value = ${arr[mid]}).`,
      vars: { left, mid, right, 'arr[mid]': arr[mid], target },
      metrics: m(),
    });

    comparisons++;
    if (arr[mid] === target) {
      steps.push({
        array: arr,
        found: mid,
        pointers: { M: mid },
        line: 3,
        message: `Found target ${target} at index ${mid}!`,
        vars: { index: mid, value: arr[mid] },
        metrics: m(),
      });
      return steps;
    }

    comparisons++;
    if (arr[mid] < target) {
      left = mid + 1;
      steps.push({
        array: arr,
        windowRange: left <= right ? [left, right] : undefined,
        pointers: left <= right ? { L: left, R: right } : undefined,
        line: 4,
        message: `${arr[mid]} < ${target} — discard left half, move L to ${left}.`,
        vars: { left, right, target },
        metrics: m(),
      });
    } else {
      right = mid - 1;
      steps.push({
        array: arr,
        windowRange: left <= right ? [left, right] : undefined,
        pointers: left <= right ? { L: left, R: right } : undefined,
        line: 5,
        message: `${arr[mid]} > ${target} — discard right half, move R to ${right}.`,
        vars: { left, right, target },
        metrics: m(),
      });
    }
  }

  steps.push({
    array: arr,
    line: 6,
    message: `Range exhausted. Target ${target} is not in the array.`,
    vars: { result: -1 },
    metrics: m(),
  });
  return steps;
}

export function generateTwoPointerSteps(input: number[], target: number): ArrayStep[] {
  const arr = [...input].sort((a, b) => a - b);
  const steps: ArrayStep[] = [];
  let left = 0;
  let right = arr.length - 1;
  let comparisons = 0;
  let reads = 0;
  const m = (): StepMetrics => ({ comparisons, swaps: 0, reads });

  steps.push({
    array: arr,
    pointers: { L: left, R: right },
    line: 0,
    message: `Place L at start (0) and R at end (${right}).`,
    vars: { left, right, target },
    metrics: m(),
  });

  while (left < right) {
    reads += 2;
    const sum = arr[left] + arr[right];
    comparisons++;
    steps.push({
      array: arr,
      comparing: [left, right],
      pointers: { L: left, R: right },
      line: 2,
      message: `Check arr[${left}] + arr[${right}] = ${arr[left]} + ${arr[right]} = ${sum}.`,
      vars: { left, right, sum, target },
      metrics: m(),
    });

    if (sum === target) {
      steps.push({
        array: arr,
        active: [left, right],
        pointers: { L: left, R: right },
        line: 3,
        message: `Pair found! [${arr[left]}, ${arr[right]}] at indices [${left}, ${right}].`,
        vars: { pair: `[${left}, ${right}]`, sum },
        metrics: m(),
      });
      return steps;
    }
    comparisons++;
    if (sum < target) {
      left++;
      steps.push({
        array: arr,
        pointers: { L: left, R: right },
        line: 4,
        message: `${sum} < ${target} — need a larger sum, move L right to ${left}.`,
        vars: { left, right, target },
        metrics: m(),
      });
    } else {
      right--;
      steps.push({
        array: arr,
        pointers: { L: left, R: right },
        line: 5,
        message: `${sum} > ${target} — need a smaller sum, move R left to ${right}.`,
        vars: { left, right, target },
        metrics: m(),
      });
    }
  }

  steps.push({
    array: arr,
    line: 6,
    message: `Pointers met — no pair sums to ${target}.`,
    vars: { result: 'none' },
    metrics: m(),
  });
  return steps;
}

export function generateSlidingWindowSteps(input: number[], rawK: number): ArrayStep[] {
  const arr = [...input];
  const k = Math.max(1, Math.min(rawK, arr.length));
  const steps: ArrayStep[] = [];
  let comparisons = 0;
  let reads = 0;
  const m = (): StepMetrics => ({ comparisons, swaps: 0, reads });

  let sum = 0;
  for (let i = 0; i < k; i++) {
    sum += arr[i];
    reads++;
  }
  let best = sum;
  let bestStart = 0;

  steps.push({
    array: arr,
    windowRange: [0, k - 1],
    pointers: { L: 0, R: k - 1 },
    line: 0,
    message: `Initial window [0..${k - 1}] has sum = ${sum}.`,
    vars: { window: `[0..${k - 1}]`, sum, best },
    metrics: m(),
  });

  for (let right = k; right < arr.length; right++) {
    const left = right - k + 1;
    reads += 2;
    const outVal = arr[right - k];
    const inVal = arr[right];
    sum = sum + inVal - outVal;
    comparisons++;

    steps.push({
      array: arr,
      windowRange: [left, right],
      active: [right],
      pointers: { L: left, R: right },
      line: 2,
      message: `Slide right: +${inVal} (in), -${outVal} (out) → sum = ${sum}.`,
      vars: { window: `[${left}..${right}]`, sum, best },
      metrics: m(),
    });

    if (sum > best) {
      best = sum;
      bestStart = left;
      steps.push({
        array: arr,
        windowRange: [left, right],
        pointers: { L: left, R: right },
        line: 4,
        message: `New best sum! best updated to ${best}.`,
        vars: { best, bestWindow: `[${bestStart}..${bestStart + k - 1}]` },
        metrics: m(),
      });
    }
  }

  steps.push({
    array: arr,
    windowRange: [bestStart, bestStart + k - 1],
    pointers: { L: bestStart, R: bestStart + k - 1 },
    line: 5,
    message: `Done! Maximum subarray sum of size ${k} is ${best}.`,
    vars: { best, bestWindow: `[${bestStart}..${bestStart + k - 1}]` },
    metrics: m(),
  });
  return steps;
}

export function generateBubbleSortSteps(input: number[]): ArrayStep[] {
  const arr = [...input];
  const n = arr.length;
  const sorted: number[] = [];
  let comparisons = 0;
  let swaps = 0;
  let reads = 0;
  const m = (): StepMetrics => ({ comparisons, swaps, reads });

  const steps: ArrayStep[] = [
    {
      array: [...arr],
      line: 0,
      message: `Start Bubble Sort on ${n} elements.`,
      vars: { n, swaps: 0 },
      metrics: m(),
    },
  ];

  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - i - 1; j++) {
      reads += 2;
      comparisons++;
      steps.push({
        array: [...arr],
        comparing: [j, j + 1],
        sorted: [...sorted],
        line: 2,
        message: `Compare arr[${j}] (${arr[j]}) and arr[${j + 1}] (${arr[j + 1]}).`,
        vars: { i, j, swaps },
        metrics: m(),
      });
      if (arr[j] > arr[j + 1]) {
        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
        swaps++;
        swapped = true;
        steps.push({
          array: [...arr],
          active: [j, j + 1],
          sorted: [...sorted],
          line: 3,
          message: `Swap ${arr[j + 1]} and ${arr[j]}.`,
          vars: { i, j, swaps },
          metrics: m(),
        });
      }
    }
    sorted.push(n - i - 1);
    steps.push({
      array: [...arr],
      sorted: [...sorted],
      line: 4,
      message: `Pass ${i + 1} complete — ${arr[n - i - 1]} locked in final position.`,
      vars: { pass: i + 1, swaps },
      metrics: m(),
    });
    if (!swapped) break;
  }

  steps.push({
    array: [...arr],
    sorted: arr.map((_, idx) => idx),
    line: 5,
    message: `Array is fully sorted with ${swaps} swap(s).`,
    vars: { swaps, status: 'sorted' },
    metrics: m(),
  });
  return steps;
}

export function generateInsertionSortSteps(input: number[]): ArrayStep[] {
  const arr = [...input];
  const n = arr.length;
  let comparisons = 0;
  let swaps = 0; // tracks shifts/writes
  let reads = 0;
  const m = (): StepMetrics => ({ comparisons, swaps, reads });

  const steps: ArrayStep[] = [
    {
      array: [...arr],
      sorted: [0],
      line: 0,
      message: `Index 0 (${arr[0]}) starts as a sorted prefix.`,
      vars: { n },
      metrics: m(),
    },
  ];

  for (let i = 1; i < n; i++) {
    reads++;
    const key = arr[i];
    let j = i - 1;
    steps.push({
      array: [...arr],
      active: [i],
      sorted: Array.from({ length: i }, (_, k) => k),
      line: 1,
      message: `Pick key = ${key} at index ${i} to insert into sorted prefix.`,
      vars: { i, key, j },
      metrics: m(),
    });

    while (j >= 0) {
      reads++;
      comparisons++;
      if (arr[j] > key) {
        arr[j + 1] = arr[j];
        swaps++;
        steps.push({
          array: [...arr],
          comparing: [j, j + 1],
          sorted: Array.from({ length: i }, (_, k) => k),
          line: 3,
          message: `${arr[j]} > ${key} — shift ${arr[j]} right to index ${j + 1}.`,
          vars: { i, key, j },
          metrics: m(),
        });
        j--;
      } else {
        break;
      }
    }

    arr[j + 1] = key;
    steps.push({
      array: [...arr],
      active: [j + 1],
      sorted: Array.from({ length: i + 1 }, (_, k) => k),
      line: 4,
      message: `Insert key = ${key} at index ${j + 1}.`,
      vars: { i, key, insertedAt: j + 1 },
      metrics: m(),
    });
  }

  steps.push({
    array: [...arr],
    sorted: arr.map((_, k) => k),
    line: 5,
    message: `Insertion Sort complete!`,
    vars: { status: 'sorted' },
    metrics: m(),
  });
  return steps;
}
