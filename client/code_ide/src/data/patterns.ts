import type { PatternGuide, PatternId } from '@/types/dsa';

export const PATTERNS: PatternGuide[] = [
  {
    id: 'arrays-hashing',
    name: 'Arrays & Hashing',
    shortName: 'Arrays',
    order: 1,
    tagline: 'Trade O(n) memory for O(1) lookups to turn quadratic scans into linear passes.',
    description:
      'Hash maps and sets let you remember what you have already seen. Whenever a brute-force solution checks every pair (i, j) or counts frequencies repeatedly, reach for a Map or Set first.',
    color: '#6366f1',
    typicalComplexity: 'O(n) time · O(n) space',
    whenToUse: [
      'Checking for duplicates or membership in O(1) average time.',
      'Finding pairs that sum to a target value (complement lookup).',
      'Counting character/element frequencies or grouping anagrams.',
      'Computing prefix sums for fast range/subarray queries.',
    ],
    pitfalls: [
      'Forgetting that JS Map preserves insertion order and supports non-string keys, unlike plain objects.',
      'Confusing index storage (store index in Map) with value counting (store frequency).',
      'Mutating the input array when sorting creates a hidden O(n log n) cost.',
    ],
    templateTitle: 'Complement Lookup (Hash Map)',
    templateCode: `function solve(nums, target) {
  const seen = new Map(); // value -> index

  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) {
      return [seen.get(need), i];
    }
    seen.set(nums[i], i);
  }
  return [];
}`,
  },
  {
    id: 'two-pointers',
    name: 'Two Pointers',
    shortName: 'Two Pointers',
    order: 2,
    tagline: 'Coordinate two indices to eliminate nested loops on sorted or symmetric data.',
    description:
      'By moving left/right pointers inward (or slow/fast pointers forward), you discard impossible candidates in constant time per step while keeping auxiliary space at O(1).',
    color: '#06b6d4',
    typicalComplexity: 'O(n) time · O(1) space',
    whenToUse: [
      'Input is sorted and you want pairs or triplets matching a target.',
      'Checking palindromes or reversing sequences in place.',
      'Partitioning arrays or deduplicating elements with slow/fast indices.',
      'Maximizing/minimizing area or distance between two boundaries.',
    ],
    pitfalls: [
      'Using left < right vs left <= right inconsistently (off-by-one bugs).',
      'Forgetting to skip duplicate values in problems like 3Sum.',
      'Assuming the array is already sorted when it is not.',
    ],
    templateTitle: 'Converging Opposite Pointers',
    templateCode: `function twoPointers(sortedNums, target) {
  let left = 0;
  let right = sortedNums.length - 1;

  while (left < right) {
    const sum = sortedNums[left] + sortedNums[right];
    if (sum === target) return [left, right];
    if (sum < target) left++;
    else right--;
  }
  return [-1, -1];
}`,
  },
  {
    id: 'sliding-window',
    name: 'Sliding Window',
    shortName: 'Window',
    order: 3,
    tagline: 'Maintain a dynamic contiguous subarray or substring without recomputing from scratch.',
    description:
      'Expand the right boundary to include new elements and shrink the left boundary whenever a constraint breaks (or the window exceeds fixed size k). Every element enters and leaves the window at most once.',
    color: '#10b981',
    typicalComplexity: 'O(n) time · O(1) or O(k) space',
    whenToUse: [
      'Problems asking for longest/shortest contiguous subarray or substring.',
      'Fixed-size window aggregates (max sum, average, anagrams).',
      'Variable-size window with monotonic condition (e.g. positive numbers only).',
    ],
    pitfalls: [
      'Applying sliding window to arrays with negative numbers when shrinking is not monotonic.',
      'Forgetting to update window state when incrementing left.',
      'Updating best answer before shrinking when looking for the shortest valid window.',
    ],
    templateTitle: 'Variable-Size Sliding Window',
    templateCode: `function variableWindow(items) {
  let left = 0;
  let best = 0;
  const state = new Map();

  for (let right = 0; right < items.length; right++) {
    // 1. Expand: add items[right] to state
    state.set(items[right], (state.get(items[right]) || 0) + 1);

    // 2. Shrink while window is invalid
    while (/* window is invalid */ state.get(items[right]) > 1) {
      const ch = items[left++];
      state.set(ch, state.get(ch) - 1);
    }

    // 3. Record optimal window
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
  },
  {
    id: 'stack-queue',
    name: 'Stack & Queue',
    shortName: 'Stack/Queue',
    order: 4,
    tagline: 'Track nested structure (LIFO), monotonic extrema, and level-order processing (FIFO).',
    description:
      'Stacks excel at matching brackets, undo/backtracking, and finding the next greater/smaller element in O(n). Queues drive breadth-first search and streaming sliding-window order.',
    color: '#f59e0b',
    typicalComplexity: 'O(n) time · O(n) space',
    whenToUse: [
      'Balanced brackets, HTML/expression parsing, or nested evaluation.',
      'Next greater/smaller element using a monotonic stack.',
      'Tracking running min/max alongside pushes and pops.',
      'Simulating BFS or level-order queues.',
    ],
    pitfalls: [
      'Calling pop() or indexing the top without checking stack.length > 0.',
      'Storing values instead of indices in monotonic stack problems.',
      'Using Array.shift() on huge queues (O(n) per dequeue — use a head pointer instead).',
    ],
    templateTitle: 'Monotonic Decreasing Stack',
    templateCode: `function nextGreaterElement(nums) {
  const result = new Array(nums.length).fill(-1);
  const stack = []; // holds indices with decreasing values

  for (let i = 0; i < nums.length; i++) {
    while (stack.length > 0 && nums[i] > nums[stack[stack.length - 1]]) {
      const idx = stack.pop();
      result[idx] = nums[i];
    }
    stack.push(i);
  }
  return result;
}`,
  },
  {
    id: 'binary-search',
    name: 'Binary Search',
    shortName: 'Binary Search',
    order: 5,
    tagline: 'Halve the search space every step — works on sorted arrays AND monotonic answer ranges.',
    description:
      'Whenever you can split candidates into "false, false, ..., true, true" with a predicate, binary search finds the exact boundary in O(log n).',
    color: '#8b5cf6',
    typicalComplexity: 'O(log n) time · O(1) space',
    whenToUse: [
      'Searching in a sorted or rotated sorted array.',
      'Finding first/last occurrence (lower_bound / upper_bound).',
      'Minimizing a maximum or maximizing a minimum ("binary search on answer").',
    ],
    pitfalls: [
      'Infinite loop when low = mid instead of mid + 1 (or wrong mid rounding).',
      'Confusing closed interval [left, right] with half-open [left, right).',
      'Integer overflow in other languages — prefer left + Math.floor((right - left) / 2).',
    ],
    templateTitle: 'Boundary Binary Search',
    templateCode: `function binarySearch(nums, target) {
  let left = 0;
  let right = nums.length - 1;

  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}`,
  },
  {
    id: 'trees-graphs',
    name: 'Trees & Graphs',
    shortName: 'Trees/Graphs',
    order: 6,
    tagline: 'Explore hierarchies, grids, and networks cleanly with DFS recursion or BFS queues.',
    description:
      'Master two core traversals: DFS (go deep — great for connected components, paths, and subtree aggregation) and BFS (level-by-level — guarantees shortest path in unweighted graphs and grids).',
    color: '#ec4899',
    typicalComplexity: 'O(V + E) time · O(V) space',
    whenToUse: [
      'Shortest path in an unweighted graph or 2D grid (use BFS).',
      'Counting islands / connected components or detecting cycles (DFS or Union-Find).',
      'Tree depth, validation, and bottom-up aggregations (post-order DFS).',
      'Dependency ordering / prerequisites (topological sort).',
    ],
    pitfalls: [
      'Marking a node visited when popping instead of when pushing in BFS (causes duplicate enqueues).',
      'Missing bounds checks or cycle detection (infinite recursion).',
      'Mutating grid cells unintentionally without documenting it.',
    ],
    templateTitle: 'Grid BFS Shortest Path',
    templateCode: `function gridBfs(grid, sr, sc) {
  const rows = grid.length, cols = grid[0].length;
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const queue = [[sr, sc, 0]];
  visited[sr][sc] = true;
  const dirs = [[1,0], [-1,0], [0,1], [0,-1]];

  let head = 0;
  while (head < queue.length) {
    const [r, c, dist] = queue[head++];
    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !visited[nr][nc] && grid[nr][nc] === 0) {
        visited[nr][nc] = true;
        queue.push([nr, nc, dist + 1]);
      }
    }
  }
}`,
  },
  {
    id: 'dynamic-programming',
    name: 'Dynamic Programming',
    shortName: 'DP',
    order: 7,
    tagline: 'Cache overlapping subproblems by defining state, transition, and base cases.',
    description:
      'Start from the recursive decision (what choice do I make at index i?), spot repeated states, and memoize top-down or tabulate bottom-up. Many 1D DP problems compress down to O(1) space.',
    color: '#ef4444',
    typicalComplexity: 'O(states × transitions)',
    whenToUse: [
      'Counting number of ways to reach a goal.',
      'Optimal min/max cost, profit, or subsequence length.',
      'Greedy fails because a local choice affects future choices.',
    ],
    pitfalls: [
      'Jumping straight to a DP table before clearly defining what dp[i] means.',
      'Forgetting base cases (empty string, 0 amount, index 0).',
      'Iterating coins/items in the wrong loop order (combinations vs permutations).',
    ],
    templateTitle: 'Bottom-Up 1D DP',
    templateCode: `function dpTemplate(n) {
  if (n <= 1) return n;
  let prev2 = 0;
  let prev1 = 1;

  for (let i = 2; i <= n; i++) {
    const curr = prev1 + prev2;
    prev2 = prev1;
    prev1 = curr;
  }
  return prev1;
}`,
  },
];

export const PATTERN_MAP: Record<PatternId, PatternGuide> = Object.fromEntries(
  PATTERNS.map((p) => [p.id, p])
) as Record<PatternId, PatternGuide>;
