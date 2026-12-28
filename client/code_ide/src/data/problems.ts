import type { Problem } from '@/types/dsa';

export const PROBLEMS: Problem[] = [
  // ─── ARRAYS & HASHING ────────────────────────────────────────────────────────
  {
    id: 'two-sum',
    number: 1,
    title: 'Two Sum',
    difficulty: 'Easy',
    pattern: 'arrays-hashing',
    tags: ['Hash Map', 'Array'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    description:
      'Given an array of integers `nums` and an integer `target`, return the indices of the two numbers such that they add up to `target`.\n\nYou may assume each input has **exactly one solution**, and you may not use the same element twice. Return the answer in any order.',
    examples: [
      { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]', explanation: 'nums[0] + nums[1] = 2 + 7 = 9.' },
      { input: 'nums = [3,2,4], target = 6', output: '[1,2]' },
    ],
    constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i] <= 10^9', 'Only one valid answer exists.'],
    hints: [
      'A brute-force approach checks every pair (i, j) in O(n²). As you visit nums[i], what exact value do you wish existed earlier in the array?',
      'Use a hash map (`Map`) that maps each visited number to its index so complement lookups take O(1) time.',
      'For i from 0 to n-1: let need = target - nums[i]. If map.has(need), return [map.get(need), i]. Otherwise map.set(nums[i], i).',
    ],
    editorial: {
      summary: 'Store each visited number and its index in a Map, checking for `target - nums[i]` before inserting so the same element is never reused.',
      steps: [
        'Initialize an empty Map `seen`.',
        'Iterate through `nums` with index `i`.',
        'Compute `complement = target - nums[i]`. If `seen.has(complement)`, return `[seen.get(complement), i]`.',
        'Otherwise store `seen.set(nums[i], i)`.',
      ],
      code: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}`,
    },
    functionName: 'twoSum',
    starterCode: `function twoSum(nums, target) {\n  // Return [i, j] such that nums[i] + nums[j] === target\n  \n}`,
    testCases: [
      { id: 'ts-1', args: [[2, 7, 11, 15], 9], expected: [0, 1], unordered: true },
      { id: 'ts-2', args: [[3, 2, 4], 6], expected: [1, 2], unordered: true },
      { id: 'ts-3', args: [[3, 3], 6], expected: [0, 1], unordered: true },
      { id: 'ts-4', args: [[-3, 4, 3, 90], 0], expected: [0, 2], hidden: true, unordered: true },
    ],
  },
  {
    id: 'contains-duplicate',
    number: 2,
    title: 'Contains Duplicate',
    difficulty: 'Easy',
    pattern: 'arrays-hashing',
    tags: ['Hash Set', 'Array'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    description:
      'Given an integer array `nums`, return `true` if any value appears **at least twice** in the array, and return `false` if every element is distinct.',
    examples: [
      { input: 'nums = [1,2,3,1]', output: 'true' },
      { input: 'nums = [1,2,3,4]', output: 'false' },
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^9 <= nums[i] <= 10^9'],
    hints: [
      'Sorting puts duplicates next to each other in O(n log n), but can you detect a duplicate in a single O(n) pass?',
      'A `Set` stores only unique values and supports O(1) lookup and insertion.',
      'Track visited elements in a Set; return true immediately if `seen.has(n)` — otherwise add it.',
    ],
    editorial: {
      summary: 'Insert elements into a Set one by one; returning early on the first collision is fast and avoids unnecessary work.',
      steps: ['Create `seen = new Set()`.', 'For each `num` in `nums`, return `true` if `seen.has(num)`.', 'Otherwise `seen.add(num)`. Return `false` after loop.'],
      code: `function containsDuplicate(nums) {
  const seen = new Set();
  for (const num of nums) {
    if (seen.has(num)) return true;
    seen.add(num);
  }
  return false;
}`,
    },
    functionName: 'containsDuplicate',
    starterCode: `function containsDuplicate(nums) {\n  \n}`,
    testCases: [
      { id: 'cd-1', args: [[1, 2, 3, 1]], expected: true },
      { id: 'cd-2', args: [[1, 2, 3, 4]], expected: false },
      { id: 'cd-3', args: [[1, 1, 1, 3, 3, 4, 3, 2, 4, 2]], expected: true },
      { id: 'cd-4', args: [[42]], expected: false, hidden: true },
    ],
  },
  {
    id: 'valid-anagram',
    number: 3,
    title: 'Valid Anagram',
    difficulty: 'Easy',
    pattern: 'arrays-hashing',
    tags: ['Hash Map', 'String'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Given two strings `s` and `t`, return `true` if `t` is an anagram of `s`, and `false` otherwise. Two strings are anagrams if they contain the exact same characters with the exact same frequencies.',
    examples: [
      { input: 's = "anagram", t = "nagaram"', output: 'true' },
      { input: 's = "rat", t = "car"', output: 'false' },
    ],
    constraints: ['1 <= s.length, t.length <= 5 * 10^4', 's and t consist of lowercase English letters.'],
    hints: [
      'If `s.length !== t.length`, can they ever be anagrams?',
      'Instead of sorting both strings, count character frequencies using a Map or a 26-slot array.',
      'Increment counts for characters in `s` and decrement for `t`. Every count should end at 0.',
    ],
    editorial: {
      summary: 'A single frequency map checks equality in linear time without sorting.',
      steps: ['Reject immediately if lengths differ.', 'Count each char in `s`.', 'Decrement for each char in `t`; return `false` if any char is missing or hits negative.'],
      code: `function isAnagram(s, t) {
  if (s.length !== t.length) return false;
  const counts = new Map();
  for (const ch of s) counts.set(ch, (counts.get(ch) || 0) + 1);
  for (const ch of t) {
    const c = (counts.get(ch) || 0) - 1;
    if (c < 0) return false;
    counts.set(ch, c);
  }
  return true;
}`,
    },
    functionName: 'isAnagram',
    starterCode: `function isAnagram(s, t) {\n  \n}`,
    testCases: [
      { id: 'va-1', args: ['anagram', 'nagaram'], expected: true },
      { id: 'va-2', args: ['rat', 'car'], expected: false },
      { id: 'va-3', args: ['a', 'ab'], expected: false },
      { id: 'va-4', args: ['listen', 'silent'], expected: true, hidden: true },
    ],
  },
  {
    id: 'product-except-self',
    number: 4,
    title: 'Product of Array Except Self',
    difficulty: 'Medium',
    pattern: 'arrays-hashing',
    tags: ['Prefix Sum', 'Array'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Given an integer array `nums`, return an array `answer` such that `answer[i]` equals the product of all elements of `nums` except `nums[i]`.\n\nSolve it in **O(n)** time and **without using division**.',
    examples: [
      { input: 'nums = [1,2,3,4]', output: '[24,12,8,6]' },
      { input: 'nums = [-1,1,0,-3,3]', output: '[0,0,9,0,0]' },
    ],
    constraints: ['2 <= nums.length <= 10^5', '-30 <= nums[i] <= 30'],
    hints: [
      'For any index i, the product except self equals (product of everything LEFT of i) × (product of everything RIGHT of i).',
      'Store prefix products in the output array during a left-to-right pass.',
      'Then sweep right-to-left keeping a running `suffix` scalar, multiplying `out[i] *= suffix` and `suffix *= nums[i]`.',
    ],
    editorial: {
      summary: 'Two linear sweeps compute prefix and suffix products directly in the output array for O(1) extra space.',
      steps: ['Initialize `res` of length n filled with 1.', 'Forward pass: `res[i] = prefix`, then `prefix *= nums[i]`.', 'Backward pass: `res[i] *= suffix`, then `suffix *= nums[i]`.'],
      code: `function productExceptSelf(nums) {
  const res = new Array(nums.length).fill(1);
  let prefix = 1;
  for (let i = 0; i < nums.length; i++) {
    res[i] = prefix;
    prefix *= nums[i];
  }
  let suffix = 1;
  for (let i = nums.length - 1; i >= 0; i--) {
    res[i] *= suffix;
    suffix *= nums[i];
  }
  return res;
}`,
    },
    functionName: 'productExceptSelf',
    starterCode: `function productExceptSelf(nums) {\n  // Do not use division\n  \n}`,
    testCases: [
      { id: 'pes-1', args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
      { id: 'pes-2', args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
      { id: 'pes-3', args: [[2, 3]], expected: [3, 2] },
      { id: 'pes-4', args: [[0, 0, 5]], expected: [0, 0, 0], hidden: true },
    ],
  },
  {
    id: 'group-anagrams',
    number: 5,
    title: 'Group Anagrams',
    difficulty: 'Medium',
    pattern: 'arrays-hashing',
    tags: ['Hash Map', 'String'],
    timeComplexity: 'O(n · k log k)',
    spaceComplexity: 'O(n · k)',
    description:
      'Given an array of strings `strs`, group the anagrams together. You may return the groups in any order.',
    examples: [
      { input: 'strs = ["eat","tea","tan","ate","nat","bat"]', output: '[["bat"],["nat","tan"],["ate","eat","tea"]]' },
      { input: 'strs = [""]', output: '[[""]]' },
    ],
    constraints: ['1 <= strs.length <= 10^4', '0 <= strs[i].length <= 100'],
    hints: [
      'Two strings are anagrams if and only if they share a canonical signature.',
      'Sorting a word\'s letters (e.g. "eat" → "aet") produces the same key for every anagram in its group.',
      'Use a Map<signature, string[]> and return `Array.from(map.values())`.',
    ],
    editorial: {
      summary: 'Map each word to its canonical sorted key (or 26-count key for O(n·k) time) and bucket matches together.',
      steps: ['Create `groups = new Map()`.', 'For each string `s`, build key `s.split("").sort().join("")`.', 'Push `s` into `groups.get(key)`.', 'Return `Array.from(groups.values())`.'],
      code: `function groupAnagrams(strs) {
  const groups = new Map();
  for (const s of strs) {
    const key = s.split('').sort().join('');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(s);
  }
  return Array.from(groups.values());
}`,
    },
    functionName: 'groupAnagrams',
    starterCode: `function groupAnagrams(strs) {\n  \n}`,
    testCases: [
      { id: 'ga-1', args: [['eat', 'tea', 'tan', 'ate', 'nat', 'bat']], expected: [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']], unordered: true },
      { id: 'ga-2', args: [['']], expected: [['']], unordered: true },
      { id: 'ga-3', args: [['a']], expected: [['a']], unordered: true },
    ],
  },

  // ─── TWO POINTERS ────────────────────────────────────────────────────────────
  {
    id: 'valid-palindrome',
    number: 6,
    title: 'Valid Palindrome',
    difficulty: 'Easy',
    pattern: 'two-pointers',
    tags: ['Two Pointers', 'String'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Given a string `s`, return `true` if it is a palindrome after converting all uppercase letters into lowercase and removing all non-alphanumeric characters.',
    examples: [
      { input: 's = "A man, a plan, a canal: Panama"', output: 'true', explanation: '"amanaplanacanalpanama" reads the same forwards and backwards.' },
      { input: 's = "race a car"', output: 'false' },
    ],
    constraints: ['1 <= s.length <= 2 * 10^5'],
    hints: [
      'Use two pointers starting at the left and right ends of the string.',
      'Skip over non-alphanumeric characters with inner while loops before comparing.',
      'Compare lowercase characters at left and right; return false on first mismatch.',
    ],
    editorial: {
      summary: 'Converging pointers compare mirrored alphanumeric characters in O(1) extra space.',
      steps: ['Initialize `l = 0, r = s.length - 1`.', 'Advance `l` / retreat `r` until both point to alphanumeric characters.', 'Compare lowercased chars; return `false` if unequal, else move both inward.'],
      code: `function isPalindrome(s) {
  const isAlnum = (ch) => /[a-z0-9]/i.test(ch);
  let l = 0, r = s.length - 1;
  while (l < r) {
    while (l < r && !isAlnum(s[l])) l++;
    while (l < r && !isAlnum(s[r])) r--;
    if (s[l].toLowerCase() !== s[r].toLowerCase()) return false;
    l++;
    r--;
  }
  return true;
}`,
    },
    functionName: 'isPalindrome',
    starterCode: `function isPalindrome(s) {\n  \n}`,
    testCases: [
      { id: 'vp-1', args: ['A man, a plan, a canal: Panama'], expected: true },
      { id: 'vp-2', args: ['race a car'], expected: false },
      { id: 'vp-3', args: [' '], expected: true },
      { id: 'vp-4', args: ['0P'], expected: false, hidden: true },
    ],
  },
  {
    id: 'two-sum-sorted',
    number: 7,
    title: 'Two Sum II (Sorted Input)',
    difficulty: 'Medium',
    pattern: 'two-pointers',
    tags: ['Two Pointers', 'Sorted Array'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Given a **1-indexed** array of integers `numbers` sorted in non-decreasing order, find two numbers that add up to `target` and return `[index1, index2]` (1-indexed) using **O(1) extra space**.',
    examples: [
      { input: 'numbers = [2,7,11,15], target = 9', output: '[1,2]' },
      { input: 'numbers = [2,3,4], target = 6', output: '[1,3]' },
    ],
    constraints: ['2 <= numbers.length <= 3 * 10^4', 'Array is sorted ascending.'],
    hints: [
      'Because the array is sorted, the sum of the leftmost and rightmost elements tells you which pointer to move.',
      'If `sum < target`, the current left value is too small to pair with anything ≤ right — increment `left`.',
      'If `sum > target`, decrement `right`. Remember to return `[left + 1, right + 1]` (1-indexed)!',
    ],
    editorial: {
      summary: 'Converging pointers eliminate an entire row/column of candidate pairs on every step in O(1) space.',
      steps: ['Start `left = 0`, `right = numbers.length - 1`.', 'Compute `sum = numbers[left] + numbers[right]`.', 'Return `[left + 1, right + 1]` on match; shift `left++` if small, `right--` if large.'],
      code: `function twoSumSorted(numbers, target) {
  let left = 0, right = numbers.length - 1;
  while (left < right) {
    const sum = numbers[left] + numbers[right];
    if (sum === target) return [left + 1, right + 1];
    if (sum < target) left++;
    else right--;
  }
  return [];
}`,
    },
    functionName: 'twoSumSorted',
    starterCode: `function twoSumSorted(numbers, target) {\n  // Return 1-indexed [i, j]\n  \n}`,
    testCases: [
      { id: 'tss-1', args: [[2, 7, 11, 15], 9], expected: [1, 2] },
      { id: 'tss-2', args: [[2, 3, 4], 6], expected: [1, 3] },
      { id: 'tss-3', args: [[-1, 0], -1], expected: [1, 2] },
      { id: 'tss-4', args: [[1, 3, 4, 5, 7, 10, 11], 9], expected: [3, 4], hidden: true },
    ],
  },
  {
    id: 'container-most-water',
    number: 8,
    title: 'Container With Most Water',
    difficulty: 'Medium',
    pattern: 'two-pointers',
    tags: ['Two Pointers', 'Greedy'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'You are given an integer array `height` of length `n`. Find two lines that together with the x-axis form a container such that the container holds the **most water**. Return the maximum area.',
    examples: [
      { input: 'height = [1,8,6,2,5,4,8,3,7]', output: '49', explanation: 'Lines at indices 1 and 8 give min(8,7) * (8-1) = 49.' },
      { input: 'height = [1,1]', output: '1' },
    ],
    constraints: ['2 <= n <= 10^5', '0 <= height[i] <= 10^4'],
    hints: [
      'Area between `l` and `r` is `min(height[l], height[r]) * (r - l)`. Start as wide as possible.',
      'Moving the taller pointer inward can only shrink the width without raising the limiting height!',
      'Always advance the shorter side inward and track `best`.',
    ],
    editorial: {
      summary: 'Greedily advancing the shorter boundary guarantees we never discard the optimal container.',
      steps: ['Set `l = 0, r = height.length - 1, best = 0`.', 'Compute area and update `best`.', 'Move whichever pointer has the smaller height inward.'],
      code: `function maxArea(height) {
  let l = 0, r = height.length - 1, best = 0;
  while (l < r) {
    const area = Math.min(height[l], height[r]) * (r - l);
    if (area > best) best = area;
    if (height[l] < height[r]) l++;
    else r--;
  }
  return best;
}`,
    },
    functionName: 'maxArea',
    starterCode: `function maxArea(height) {\n  \n}`,
    testCases: [
      { id: 'cmw-1', args: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], expected: 49 },
      { id: 'cmw-2', args: [[1, 1]], expected: 1 },
      { id: 'cmw-3', args: [[4, 3, 2, 1, 4]], expected: 16 },
      { id: 'cmw-4', args: [[1, 2, 1]], expected: 2, hidden: true },
    ],
  },
  {
    id: 'three-sum',
    number: 9,
    title: '3Sum',
    difficulty: 'Medium',
    pattern: 'two-pointers',
    tags: ['Two Pointers', 'Sorting'],
    timeComplexity: 'O(n²)',
    spaceComplexity: 'O(1)',
    description:
      'Given an integer array `nums`, return all **unique triplets** `[nums[i], nums[j], nums[k]]` such that `i != j != k` and `nums[i] + nums[j] + nums[k] == 0`.',
    examples: [
      { input: 'nums = [-1,0,1,2,-1,-4]', output: '[[-1,-1,2],[-1,0,1]]' },
      { input: 'nums = [0,1,1]', output: '[]' },
    ],
    constraints: ['3 <= nums.length <= 3000', '-10^5 <= nums[i] <= 10^5'],
    hints: [
      'Sort the array first — this turns finding duplicates into skipping adjacent equal values.',
      'Fix one index `i`, then run Two Sum II with `left = i + 1` and `right = n - 1` looking for `-nums[i]`.',
      'Skip duplicate values for `i`, and after recording a triplet, advance `left` past duplicates.',
    ],
    editorial: {
      summary: 'Sort + outer loop + converging two pointers solves 3Sum in O(n²) without a hash set.',
      steps: ['Sort `nums` ascending.', 'Loop `i`; skip duplicates and break early if `nums[i] > 0`.', 'Use two pointers `l, r` to match `-nums[i]`, skipping duplicate pairs.'],
      code: `function threeSum(nums) {
  nums.sort((a, b) => a - b);
  const res = [];
  for (let i = 0; i < nums.length - 2; i++) {
    if (nums[i] > 0) break;
    if (i > 0 && nums[i] === nums[i - 1]) continue;
    let l = i + 1, r = nums.length - 1;
    while (l < r) {
      const sum = nums[i] + nums[l] + nums[r];
      if (sum === 0) {
        res.push([nums[i], nums[l], nums[r]]);
        l++;
        r--;
        while (l < r && nums[l] === nums[l - 1]) l++;
        while (l < r && nums[r] === nums[r + 1]) r--;
      } else if (sum < 0) l++;
      else r--;
    }
  }
  return res;
}`,
    },
    functionName: 'threeSum',
    starterCode: `function threeSum(nums) {\n  \n}`,
    testCases: [
      { id: '3s-1', args: [[-1, 0, 1, 2, -1, -4]], expected: [[-1, -1, 2], [-1, 0, 1]], unordered: true },
      { id: '3s-2', args: [[0, 1, 1]], expected: [], unordered: true },
      { id: '3s-3', args: [[0, 0, 0, 0]], expected: [[0, 0, 0]], unordered: true },
    ],
  },

  // ─── SLIDING WINDOW ──────────────────────────────────────────────────────────
  {
    id: 'best-time-stock',
    number: 10,
    title: 'Best Time to Buy and Sell Stock',
    difficulty: 'Easy',
    pattern: 'sliding-window',
    tags: ['Sliding Window', 'Greedy'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Given an array `prices` where `prices[i]` is the price of a stock on day `i`, maximize your profit by choosing a **single day** to buy and a **later day** to sell. Return the maximum profit (or `0` if none is possible).',
    examples: [
      { input: 'prices = [7,1,5,3,6,4]', output: '5', explanation: 'Buy on day 1 (price=1), sell on day 4 (price=6) → profit = 5.' },
      { input: 'prices = [7,6,4,3,1]', output: '0' },
    ],
    constraints: ['1 <= prices.length <= 10^5', '0 <= prices[i] <= 10^4'],
    hints: [
      'You must buy before you sell. As you walk forward, what single past value matters most?',
      'Track the minimum price seen so far (`minPrice`).',
      'At each day, profit is `price - minPrice`. Update `maxProfit` and `minPrice` in one pass.',
    ],
    editorial: {
      summary: 'A sliding window where `left` jumps whenever we find a cheaper buy price.',
      steps: ['Track `minPrice = Infinity`, `maxProfit = 0`.', 'For each price, update `minPrice = Math.min(minPrice, price)` and `maxProfit = Math.max(maxProfit, price - minPrice)`.'],
      code: `function maxProfit(prices) {
  let minPrice = Infinity;
  let best = 0;
  for (const p of prices) {
    if (p < minPrice) minPrice = p;
    else if (p - minPrice > best) best = p - minPrice;
  }
  return best;
}`,
    },
    functionName: 'maxProfit',
    starterCode: `function maxProfit(prices) {\n  \n}`,
    testCases: [
      { id: 'bts-1', args: [[7, 1, 5, 3, 6, 4]], expected: 5 },
      { id: 'bts-2', args: [[7, 6, 4, 3, 1]], expected: 0 },
      { id: 'bts-3', args: [[2, 4, 1]], expected: 2 },
      { id: 'bts-4', args: [[5]], expected: 0, hidden: true },
    ],
  },
  {
    id: 'longest-unique-substring',
    number: 11,
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'Medium',
    pattern: 'sliding-window',
    tags: ['Sliding Window', 'Hash Map'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(min(n, charset))',
    description:
      'Given a string `s`, find the length of the **longest substring** without repeating characters.',
    examples: [
      { input: 's = "abcabcbb"', output: '3', explanation: 'The answer is "abc", length 3.' },
      { input: 's = "bbbbb"', output: '1' },
      { input: 's = "pwwkew"', output: '3' },
    ],
    constraints: ['0 <= s.length <= 5 * 10^4'],
    hints: [
      'Maintain a window `[left, right]` that contains only unique characters.',
      'Use a Set (or Map storing last seen index) to know when `s[right]` is already inside the window.',
      'If using a Map: when `lastSeen.get(ch) >= left`, jump `left = lastSeen.get(ch) + 1`.',
    ],
    editorial: {
      summary: 'Jump `left` directly past the previous occurrence of any duplicate to keep each character processed once.',
      steps: ['Maintain `last = new Map()`, `left = 0`, `best = 0`.', 'For each `right`, if `last.has(ch)` and `last.get(ch) >= left`, move `left = last.get(ch) + 1`.', 'Update `last.set(ch, right)` and `best = Math.max(best, right - left + 1)`.'],
      code: `function lengthOfLongestSubstring(s) {
  const last = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (last.has(ch) && last.get(ch) >= left) {
      left = last.get(ch) + 1;
    }
    last.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    },
    functionName: 'lengthOfLongestSubstring',
    starterCode: `function lengthOfLongestSubstring(s) {\n  \n}`,
    testCases: [
      { id: 'lus-1', args: ['abcabcbb'], expected: 3 },
      { id: 'lus-2', args: ['bbbbb'], expected: 1 },
      { id: 'lus-3', args: ['pwwkew'], expected: 3 },
      { id: 'lus-4', args: [''], expected: 0, hidden: true },
    ],
  },
  {
    id: 'max-sum-subarray-k',
    number: 12,
    title: 'Maximum Sum Subarray of Size K',
    difficulty: 'Easy',
    pattern: 'sliding-window',
    tags: ['Sliding Window', 'Fixed Window'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Given an array of integers `nums` and an integer `k`, return the **maximum sum** of any contiguous subarray of length `k`.',
    examples: [
      { input: 'nums = [2,1,5,1,3,2], k = 3', output: '9', explanation: 'Subarray [5,1,3] has the maximum sum 9.' },
      { input: 'nums = [2,3,4,1,5], k = 2', output: '7' },
    ],
    constraints: ['1 <= k <= nums.length <= 10^5'],
    hints: [
      'When sliding a window of size k one step right, k - 1 elements stay the same!',
      'Add the incoming element `nums[i]` and subtract the outgoing element `nums[i - k]`.',
      'Compute the first window sum, then slide from `i = k` to `nums.length - 1`.',
    ],
    editorial: {
      summary: 'Reuse the previous window sum by adding the new right item and removing the dropped left item.',
      steps: ['Sum indices `0..k-1` into `windowSum` and set `best = windowSum`.', 'For `i = k..n-1`: `windowSum += nums[i] - nums[i - k]` and update `best`.'],
      code: `function maxSubarraySumK(nums, k) {
  let windowSum = 0;
  for (let i = 0; i < k; i++) windowSum += nums[i];
  let best = windowSum;
  for (let i = k; i < nums.length; i++) {
    windowSum += nums[i] - nums[i - k];
    if (windowSum > best) best = windowSum;
  }
  return best;
}`,
    },
    functionName: 'maxSubarraySumK',
    starterCode: `function maxSubarraySumK(nums, k) {\n  \n}`,
    testCases: [
      { id: 'msk-1', args: [[2, 1, 5, 1, 3, 2], 3], expected: 9 },
      { id: 'msk-2', args: [[2, 3, 4, 1, 5], 2], expected: 7 },
      { id: 'msk-3', args: [[-1, -2, -3, -4], 2], expected: -3, hidden: true },
    ],
  },

  // ─── STACK & QUEUE ───────────────────────────────────────────────────────────
  {
    id: 'valid-parentheses',
    number: 13,
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    pattern: 'stack-queue',
    tags: ['Stack', 'String'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    description:
      'Given a string `s` containing only `(`, `)`, `{`, `}`, `[` and `]`, determine if the input string is valid: every open bracket must be closed by the **same type** in the **correct order**.',
    examples: [
      { input: 's = "()[]{}"', output: 'true' },
      { input: 's = "(]"', output: 'false' },
      { input: 's = "([)]"', output: 'false' },
    ],
    constraints: ['1 <= s.length <= 10^4'],
    hints: [
      'The most recently opened bracket must always be the first one closed — that is LIFO!',
      'Push opening brackets onto a stack (or push their expected closing bracket).',
      'On a closing bracket, check `stack.pop() === ch`. At the end, `stack.length === 0`.',
    ],
    editorial: {
      summary: 'A stack enforces LIFO nesting order in a single linear pass.',
      steps: ['Map each opening bracket to its closing partner.', 'Push openers; on closer, pop and confirm it matches.', 'Return `stack.length === 0`.'],
      code: `function isValid(s) {
  const pairs = { '(': ')', '{': '}', '[': ']' };
  const stack = [];
  for (const ch of s) {
    if (pairs[ch]) stack.push(pairs[ch]);
    else if (stack.pop() !== ch) return false;
  }
  return stack.length === 0;
}`,
    },
    functionName: 'isValid',
    starterCode: `function isValid(s) {\n  \n}`,
    testCases: [
      { id: 'vp-a', args: ['()[]{}'], expected: true },
      { id: 'vp-b', args: ['(]'], expected: false },
      { id: 'vp-c', args: ['([)]'], expected: false },
      { id: 'vp-d', args: ['{[]}'], expected: true },
      { id: 'vp-e', args: ['('], expected: false, hidden: true },
    ],
  },
  {
    id: 'daily-temperatures',
    number: 14,
    title: 'Daily Temperatures',
    difficulty: 'Medium',
    pattern: 'stack-queue',
    tags: ['Monotonic Stack', 'Array'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    description:
      'Given an array `temperatures`, return an array `answer` such that `answer[i]` is the number of days you have to wait after day `i` to get a **warmer temperature**. If there is no future warmer day, keep `0`.',
    examples: [
      { input: 'temperatures = [73,74,75,71,69,72,76,73]', output: '[1,1,4,2,1,1,0,0]' },
      { input: 'temperatures = [30,40,50,60]', output: '[1,1,1,0]' },
    ],
    constraints: ['1 <= temperatures.length <= 10^5'],
    hints: [
      'When you see a warmer temperature today, it can resolve *multiple* colder days from the past.',
      'Keep a monotonic decreasing stack of day **indices** waiting for a warmer day.',
      'While `temps[i] > temps[stack.at(-1)]`: pop `prev`, set `res[prev] = i - prev`. Then push `i`.',
    ],
    editorial: {
      summary: 'Each index is pushed once and popped at most once, turning an O(n²) scan into O(n).',
      steps: ['Initialize `res` with zeros and empty `stack`.', 'For each day `i`, resolve all strictly cooler days on top of the stack.', 'Push `i` onto the stack.'],
      code: `function dailyTemperatures(temperatures) {
  const res = new Array(temperatures.length).fill(0);
  const stack = [];
  for (let i = 0; i < temperatures.length; i++) {
    while (stack.length && temperatures[i] > temperatures[stack[stack.length - 1]]) {
      const prev = stack.pop();
      res[prev] = i - prev;
    }
    stack.push(i);
  }
  return res;
}`,
    },
    functionName: 'dailyTemperatures',
    starterCode: `function dailyTemperatures(temperatures) {\n  \n}`,
    testCases: [
      { id: 'dt-1', args: [[73, 74, 75, 71, 69, 72, 76, 73]], expected: [1, 1, 4, 2, 1, 1, 0, 0] },
      { id: 'dt-2', args: [[30, 40, 50, 60]], expected: [1, 1, 1, 0] },
      { id: 'dt-3', args: [[30, 60, 90]], expected: [1, 1, 0] },
      { id: 'dt-4', args: [[80, 70, 60]], expected: [0, 0, 0], hidden: true },
    ],
  },
  {
    id: 'eval-rpn',
    number: 15,
    title: 'Evaluate Reverse Polish Notation',
    difficulty: 'Medium',
    pattern: 'stack-queue',
    tags: ['Stack', 'Math'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    description:
      'Evaluate an arithmetic expression in Reverse Polish Notation (`tokens`). Valid operators are `+`, `-`, `*`, `/`. Division between integers **truncates toward zero**.',
    examples: [
      { input: 'tokens = ["2","1","+","3","*"]', output: '9', explanation: '((2 + 1) * 3) = 9' },
      { input: 'tokens = ["4","13","5","/","+"]', output: '6', explanation: '(4 + (13 / 5)) = 6' },
    ],
    constraints: ['1 <= tokens.length <= 10^4', 'Expression is always valid.'],
    hints: [
      'Numbers wait until an operator arrives to consume the two most recent values.',
      'Be careful with operand order on `-` and `/`: the first pop is `b`, the second pop is `a`, so compute `a op b`.',
      'Use `Math.trunc(a / b)` to truncate toward zero (not `Math.floor`, which differs on negative values!).',
    ],
    editorial: {
      summary: 'Postfix notation was literally designed to be evaluated with a single stack pass.',
      steps: ['Iterate through tokens.', 'Push parsed integers onto the stack.', 'On an operator, pop `b` then `a`, push `a op b`.', 'Return `stack[0]`.'],
      code: `function evalRPN(tokens) {
  const stack = [];
  for (const t of tokens) {
    if (t === '+' || t === '-' || t === '*' || t === '/') {
      const b = stack.pop();
      const a = stack.pop();
      if (t === '+') stack.push(a + b);
      else if (t === '-') stack.push(a - b);
      else if (t === '*') stack.push(a * b);
      else stack.push(Math.trunc(a / b));
    } else {
      stack.push(Number(t));
    }
  }
  return stack[0];
}`,
    },
    functionName: 'evalRPN',
    starterCode: `function evalRPN(tokens) {\n  \n}`,
    testCases: [
      { id: 'rpn-1', args: [['2', '1', '+', '3', '*']], expected: 9 },
      { id: 'rpn-2', args: [['4', '13', '5', '/', '+']], expected: 6 },
      { id: 'rpn-3', args: [['10', '6', '9', '3', '+', '-11', '*', '/', '*', '17', '+', '5', '+']], expected: 22, hidden: true },
    ],
  },

  // ─── BINARY SEARCH ───────────────────────────────────────────────────────────
  {
    id: 'binary-search',
    number: 16,
    title: 'Binary Search',
    difficulty: 'Easy',
    pattern: 'binary-search',
    tags: ['Binary Search', 'Array'],
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    description:
      'Given an array of integers `nums` sorted in ascending order and an integer `target`, return `target`\'s index if it exists, otherwise return `-1`. Write an algorithm with **O(log n)** runtime.',
    examples: [
      { input: 'nums = [-1,0,3,5,9,12], target = 9', output: '4' },
      { input: 'nums = [-1,0,3,5,9,12], target = 2', output: '-1' },
    ],
    constraints: ['1 <= nums.length <= 10^4', 'All integers in nums are unique.'],
    hints: [
      'Compare `target` to the middle element to discard half of the remaining array.',
      'Maintain a closed interval `[left, right]` and loop while `left <= right`.',
      'Set `left = mid + 1` if `nums[mid] < target`, or `right = mid - 1` if `nums[mid] > target`.',
    ],
    editorial: {
      summary: 'Classic closed-interval binary search cuts the search space in half every iteration.',
      steps: ['Initialize `left = 0, right = nums.length - 1`.', 'Compute `mid`. Return `mid` if equal.', 'Narrow interval strictly past `mid` until `left > right`.'],
      code: `function search(nums, target) {
  let left = 0, right = nums.length - 1;
  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}`,
    },
    functionName: 'search',
    starterCode: `function search(nums, target) {\n  \n}`,
    testCases: [
      { id: 'bs-1', args: [[-1, 0, 3, 5, 9, 12], 9], expected: 4 },
      { id: 'bs-2', args: [[-1, 0, 3, 5, 9, 12], 2], expected: -1 },
      { id: 'bs-3', args: [[5], 5], expected: 0 },
      { id: 'bs-4', args: [[5], -5], expected: -1, hidden: true },
    ],
  },
  {
    id: 'search-rotated',
    number: 17,
    title: 'Search in Rotated Sorted Array',
    difficulty: 'Medium',
    pattern: 'binary-search',
    tags: ['Binary Search', 'Rotated Array'],
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    description:
      'A sorted array of distinct integers was rotated at an unknown pivot. Given `nums` and `target`, return the index of `target` or `-1` in **O(log n)** time.',
    examples: [
      { input: 'nums = [4,5,6,7,0,1,2], target = 0', output: '4' },
      { input: 'nums = [4,5,6,7,0,1,2], target = 3', output: '-1' },
    ],
    constraints: ['1 <= nums.length <= 5000', 'All values are unique.'],
    hints: [
      'When you split a rotated sorted array at `mid`, **at least one half** is guaranteed to be normally sorted!',
      'Check `nums[left] <= nums[mid]` to tell whether the left half is sorted.',
      'Once you know which half is sorted, check if `target` lies strictly inside its bounds to decide which side to keep.',
    ],
    editorial: {
      summary: 'Determine the sorted half on every step, then check range containment in O(1).',
      steps: ['Compute `mid`; return if match.', 'If left half `[l..mid]` is sorted, narrow left if `nums[l] <= target < nums[mid]`, else right.', 'Otherwise right half `[mid..r]` is sorted; apply symmetric check.'],
      code: `function searchRotated(nums, target) {
  let l = 0, r = nums.length - 1;
  while (l <= r) {
    const mid = l + Math.floor((r - l) / 2);
    if (nums[mid] === target) return mid;
    if (nums[l] <= nums[mid]) {
      if (nums[l] <= target && target < nums[mid]) r = mid - 1;
      else l = mid + 1;
    } else {
      if (nums[mid] < target && target <= nums[r]) l = mid + 1;
      else r = mid - 1;
    }
  }
  return -1;
}`,
    },
    functionName: 'searchRotated',
    starterCode: `function searchRotated(nums, target) {\n  \n}`,
    testCases: [
      { id: 'sr-1', args: [[4, 5, 6, 7, 0, 1, 2], 0], expected: 4 },
      { id: 'sr-2', args: [[4, 5, 6, 7, 0, 1, 2], 3], expected: -1 },
      { id: 'sr-3', args: [[1], 0], expected: -1 },
      { id: 'sr-4', args: [[3, 1], 1], expected: 1, hidden: true },
    ],
  },
  {
    id: 'koko-bananas',
    number: 18,
    title: 'Koko Eating Bananas',
    difficulty: 'Medium',
    pattern: 'binary-search',
    tags: ['Binary Search on Answer'],
    timeComplexity: 'O(n log M)',
    spaceComplexity: 'O(1)',
    description:
      'Koko has `piles` of bananas and `h` hours. Each hour she picks one pile and eats up to `k` bananas from it (stopping if the pile empties). Return the **minimum integer speed `k`** so she finishes all piles within `h` hours.',
    examples: [
      { input: 'piles = [3,6,7,11], h = 8', output: '4' },
      { input: 'piles = [30,11,23,4,20], h = 5', output: '30' },
    ],
    constraints: ['1 <= piles.length <= h <= 10^5'],
    hints: [
      'Notice monotonicity: if speed `k` finishes in ≤ `h` hours, any faster speed also finishes in ≤ `h` hours.',
      'Binary search the *answer* `k` in `[1, Math.max(...piles)]`.',
      'Total hours for speed `k` is `sum(Math.ceil(p / k))`. Keep shrinking `right = mid` when feasible.',
    ],
    editorial: {
      summary: 'Binary search on the monotonic feasibility predicate `hours(k) <= h`.',
      steps: ['Search space is `l = 1`, `r = max(piles)`.', 'Compute hours needed at speed `mid`.', 'If `<= h`, try smaller (`r = mid`), else speed up (`l = mid + 1`).'],
      code: `function minEatingSpeed(piles, h) {
  let l = 1;
  let r = Math.max(...piles);
  while (l < r) {
    const mid = l + Math.floor((r - l) / 2);
    let hours = 0;
    for (const p of piles) hours += Math.ceil(p / mid);
    if (hours <= h) r = mid;
    else l = mid + 1;
  }
  return l;
}`,
    },
    functionName: 'minEatingSpeed',
    starterCode: `function minEatingSpeed(piles, h) {\n  \n}`,
    testCases: [
      { id: 'kb-1', args: [[3, 6, 7, 11], 8], expected: 4 },
      { id: 'kb-2', args: [[30, 11, 23, 4, 20], 5], expected: 30 },
      { id: 'kb-3', args: [[30, 11, 23, 4, 20], 6], expected: 23 },
    ],
  },

  // ─── TREES & GRAPHS ──────────────────────────────────────────────────────────
  {
    id: 'number-of-islands',
    number: 19,
    title: 'Number of Islands',
    difficulty: 'Medium',
    pattern: 'trees-graphs',
    tags: ['DFS', 'BFS', 'Grid'],
    timeComplexity: 'O(m · n)',
    spaceComplexity: 'O(m · n)',
    description:
      'Given an `m x n` 2D grid of `"1"`s (land) and `"0"`s (water), return the number of **islands**. An island is formed by connecting adjacent lands horizontally or vertically.',
    examples: [
      { input: 'grid = [["1","1","0","0"],["1","1","0","0"],["0","0","1","0"],["0","0","0","1"]]', output: '3' },
    ],
    constraints: ['1 <= m, n <= 300'],
    hints: [
      'Every time you discover an unvisited `"1"`, you found a brand new island — increment count.',
      'Flood-fill (DFS or BFS) all connected `"1"`s so you never count the same island twice.',
      'Mark visited cells as `"0"` (or use a visited set) while checking 4-direction bounds.',
    ],
    editorial: {
      summary: 'Scan the grid; each unvisited land cell kicks off a DFS that sinks its entire connected component.',
      steps: ['Iterate over every cell `(r, c)`.', 'If `grid[r][c] === "1"`, increment `count` and run DFS.', 'DFS flips `"1"` to `"0"` and recurses on the 4 neighbors.'],
      code: `function numIslands(grid) {
  const rows = grid.length, cols = grid[0].length;
  let count = 0;

  function dfs(r, c) {
    if (r < 0 || c < 0 || r >= rows || c >= cols || grid[r][c] !== '1') return;
    grid[r][c] = '0';
    dfs(r + 1, c);
    dfs(r - 1, c);
    dfs(r, c + 1);
    dfs(r, c - 1);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === '1') {
        count++;
        dfs(r, c);
      }
    }
  }
  return count;
}`,
    },
    functionName: 'numIslands',
    starterCode: `function numIslands(grid) {\n  \n}`,
    testCases: [
      {
        id: 'ni-1',
        args: [[['1', '1', '0', '0'], ['1', '1', '0', '0'], ['0', '0', '1', '0'], ['0', '0', '0', '1']]],
        expected: 3,
      },
      {
        id: 'ni-2',
        args: [[['1', '1', '1'], ['0', '1', '0'], ['1', '1', '1']]],
        expected: 1,
      },
      {
        id: 'ni-3',
        args: [[['0', '0'], ['0', '0']]],
        expected: 0,
        hidden: true,
      },
    ],
  },
  {
    id: 'max-tree-depth',
    number: 20,
    title: 'Maximum Depth of Nested Tree Array',
    difficulty: 'Easy',
    pattern: 'trees-graphs',
    tags: ['Tree', 'DFS', 'Recursion'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(h)',
    description:
      'Given a binary tree represented as `{ val, left, right }` (or `null`), return its **maximum depth** — the number of nodes along the longest path from the root node down to the farthest leaf node.',
    examples: [
      { input: 'root = { val: 3, left: { val: 9, left: null, right: null }, right: { val: 20, left: { val: 15, left: null, right: null }, right: { val: 7, left: null, right: null } } }', output: '3' },
      { input: 'root = null', output: '0' },
    ],
    constraints: ['Number of nodes is in [0, 10^4].'],
    hints: [
      'What is the depth of an empty tree (`root === null`)?',
      'Assume you already know the max depth of `root.left` and `root.right`. How do you combine them?',
      'Return `1 + Math.max(maxDepth(root.left), maxDepth(root.right))`.',
    ],
    editorial: {
      summary: 'A textbook post-order DFS: a tree\'s height is 1 plus the taller subtree.',
      steps: ['Base case: `if (!root) return 0`.', 'Recurse on `root.left` and `root.right`.', 'Return `1 + Math.max(left, right)`.'],
      code: `function maxDepth(root) {
  if (!root) return 0;
  return 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
}`,
    },
    functionName: 'maxDepth',
    starterCode: `function maxDepth(root) {\n  // root is null or { val, left, right }\n  \n}`,
    testCases: [
      {
        id: 'md-1',
        args: [{ val: 3, left: { val: 9, left: null, right: null }, right: { val: 20, left: { val: 15, left: null, right: null }, right: { val: 7, left: null, right: null } } }],
        expected: 3,
      },
      { id: 'md-2', args: [null], expected: 0 },
      { id: 'md-3', args: [{ val: 1, left: null, right: { val: 2, left: null, right: null } }], expected: 2, hidden: true },
    ],
  },
  {
    id: 'course-schedule',
    number: 21,
    title: 'Course Schedule (Cycle Detection)',
    difficulty: 'Medium',
    pattern: 'trees-graphs',
    tags: ['Graph', 'Topological Sort', 'BFS'],
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V + E)',
    description:
      'There are `numCourses` courses labeled `0` to `numCourses - 1`. Each pair `[a, b]` in `prerequisites` means you must take course `b` before course `a`. Return `true` if you can finish **all** courses (i.e. no cycle exists).',
    examples: [
      { input: 'numCourses = 2, prerequisites = [[1,0]]', output: 'true' },
      { input: 'numCourses = 2, prerequisites = [[1,0],[0,1]]', output: 'false' },
    ],
    constraints: ['1 <= numCourses <= 2000'],
    hints: [
      'Model prerequisites as directed edges `b -> a`. Finishing all courses is possible iff the graph is a DAG (no cycle).',
      'Try Kahn\'s Algorithm (BFS): count `indegree` for every node and enqueue all nodes with `indegree === 0`.',
      'Pop a node, decrement its neighbors\' indegree, enqueue any reaching 0. Return `taken === numCourses`.',
    ],
    editorial: {
      summary: 'Kahn\'s topological sort peels off nodes with zero prerequisites; if every node is processed, no cycle exists.',
      steps: ['Build adjacency list `adj` and `indegree` array.', 'Push all nodes with `indegree === 0` into a queue.', 'BFS, counting popped nodes. Return `taken === numCourses`.'],
      code: `function canFinish(numCourses, prerequisites) {
  const adj = Array.from({ length: numCourses }, () => []);
  const indegree = new Array(numCourses).fill(0);
  for (const [course, pre] of prerequisites) {
    adj[pre].push(course);
    indegree[course]++;
  }
  const queue = [];
  for (let i = 0; i < numCourses; i++) {
    if (indegree[i] === 0) queue.push(i);
  }
  let taken = 0, head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    taken++;
    for (const next of adj[cur]) {
      if (--indegree[next] === 0) queue.push(next);
    }
  }
  return taken === numCourses;
}`,
    },
    functionName: 'canFinish',
    starterCode: `function canFinish(numCourses, prerequisites) {\n  \n}`,
    testCases: [
      { id: 'cs-1', args: [2, [[1, 0]]], expected: true },
      { id: 'cs-2', args: [2, [[1, 0], [0, 1]]], expected: false },
      { id: 'cs-3', args: [4, [[1, 0], [2, 1], [3, 2]]], expected: true },
      { id: 'cs-4', args: [3, [[0, 1], [1, 2], [2, 0]]], expected: false, hidden: true },
    ],
  },

  // ─── DYNAMIC PROGRAMMING ─────────────────────────────────────────────────────
  {
    id: 'climbing-stairs',
    number: 22,
    title: 'Climbing Stairs',
    difficulty: 'Easy',
    pattern: 'dynamic-programming',
    tags: ['DP', 'Fibonacci'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'You are climbing a staircase with `n` steps. Each time you can climb either **1 or 2 steps**. In how many distinct ways can you reach the top?',
    examples: [
      { input: 'n = 2', output: '2', explanation: '1+1 or 2.' },
      { input: 'n = 3', output: '3', explanation: '1+1+1, 1+2, or 2+1.' },
    ],
    constraints: ['1 <= n <= 45'],
    hints: [
      'To land on step `n`, your last move came from either step `n - 1` or step `n - 2`.',
      'Therefore `ways(n) = ways(n - 1) + ways(n - 2)` — Fibonacci!',
      'Only store the last two values instead of an entire DP array.',
    ],
    editorial: {
      summary: 'Bottom-up Fibonacci recurrence using two rolling variables achieves O(1) space.',
      steps: ['Base cases: `n <= 2` returns `n`.', 'Maintain `prev2 = 1, prev1 = 2`.', 'Loop `i = 3..n`, updating rolling sum.'],
      code: `function climbStairs(n) {
  if (n <= 2) return n;
  let prev2 = 1, prev1 = 2;
  for (let i = 3; i <= n; i++) {
    const curr = prev1 + prev2;
    prev2 = prev1;
    prev1 = curr;
  }
  return prev1;
}`,
    },
    functionName: 'climbStairs',
    starterCode: `function climbStairs(n) {\n  \n}`,
    testCases: [
      { id: 'cst-1', args: [2], expected: 2 },
      { id: 'cst-2', args: [3], expected: 3 },
      { id: 'cst-3', args: [5], expected: 8 },
      { id: 'cst-4', args: [10], expected: 89, hidden: true },
    ],
  },
  {
    id: 'house-robber',
    number: 23,
    title: 'House Robber',
    difficulty: 'Medium',
    pattern: 'dynamic-programming',
    tags: ['DP', 'Array'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Given an array `nums` representing cash in each house along a street, return the **maximum amount** you can rob without robbing two **adjacent** houses.',
    examples: [
      { input: 'nums = [1,2,3,1]', output: '4', explanation: 'Rob house 0 (1) + house 2 (3) = 4.' },
      { input: 'nums = [2,7,9,3,1]', output: '12', explanation: 'Rob 2 + 9 + 1 = 12.' },
    ],
    constraints: ['1 <= nums.length <= 100', '0 <= nums[i] <= 400'],
    hints: [
      'At house `i`, you have exactly two choices: **skip it** (keep `prev1`) or **rob it** (`nums[i] + prev2`).',
      'Recurrence: `curr = Math.max(prev1, prev2 + nums[i])`.',
      'Roll `prev2 = prev1; prev1 = curr` after each house.',
    ],
    editorial: {
      summary: 'A classic include/exclude 1D DP compressed to two rolling variables.',
      steps: ['Start `prev2 = 0, prev1 = 0`.', 'For each value `x`, compute `curr = Math.max(prev1, prev2 + x)`.', 'Shift `prev2 = prev1`, `prev1 = curr`. Return `prev1`.'],
      code: `function rob(nums) {
  let prev2 = 0, prev1 = 0;
  for (const x of nums) {
    const curr = Math.max(prev1, prev2 + x);
    prev2 = prev1;
    prev1 = curr;
  }
  return prev1;
}`,
    },
    functionName: 'rob',
    starterCode: `function rob(nums) {\n  \n}`,
    testCases: [
      { id: 'hr-1', args: [[1, 2, 3, 1]], expected: 4 },
      { id: 'hr-2', args: [[2, 7, 9, 3, 1]], expected: 12 },
      { id: 'hr-3', args: [[2, 1, 1, 2]], expected: 4 },
      { id: 'hr-4', args: [[5]], expected: 5, hidden: true },
    ],
  },
  {
    id: 'coin-change',
    number: 24,
    title: 'Coin Change',
    difficulty: 'Medium',
    pattern: 'dynamic-programming',
    tags: ['DP', 'Unbounded Knapsack'],
    timeComplexity: 'O(amount · coins)',
    spaceComplexity: 'O(amount)',
    description:
      'Given coin denominations `coins` and a total `amount`, return the **fewest number of coins** needed to make up that amount. If impossible, return `-1`.',
    examples: [
      { input: 'coins = [1,2,5], amount = 11', output: '3', explanation: '5 + 5 + 1 = 11.' },
      { input: 'coins = [2], amount = 3', output: '-1' },
      { input: 'coins = [1], amount = 0', output: '0' },
    ],
    constraints: ['1 <= coins.length <= 12', '0 <= amount <= 10^4'],
    hints: [
      'Greedy (always pick the largest coin) fails on `[1, 3, 4]` for amount `6`! You need DP.',
      'Let `dp[a]` = minimum coins to form amount `a`. Base case: `dp[0] = 0`, all others `Infinity`.',
      'For `a = 1..amount`, try every coin `c <= a`: `dp[a] = Math.min(dp[a], 1 + dp[a - c])`.',
    ],
    editorial: {
      summary: 'Bottom-up tabulation builds the minimum coin count for every sub-amount from 0 to `amount`.',
      steps: ['Allocate `dp` of size `amount + 1` filled with `amount + 1` (sentinel). Set `dp[0] = 0`.', 'Loop `a` from 1 to `amount`, relaxing with every coin `c <= a`.', 'Return `dp[amount] > amount ? -1 : dp[amount]`.'],
      code: `function coinChange(coins, amount) {
  const dp = new Array(amount + 1).fill(amount + 1);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (c <= a) dp[a] = Math.min(dp[a], 1 + dp[a - c]);
    }
  }
  return dp[amount] > amount ? -1 : dp[amount];
}`,
    },
    functionName: 'coinChange',
    starterCode: `function coinChange(coins, amount) {\n  \n}`,
    testCases: [
      { id: 'cc-1', args: [[1, 2, 5], 11], expected: 3 },
      { id: 'cc-2', args: [[2], 3], expected: -1 },
      { id: 'cc-3', args: [[1], 0], expected: 0 },
      { id: 'cc-4', args: [[1, 3, 4], 6], expected: 2, hidden: true },
    ],
  },
];

export const PROBLEM_MAP: Record<string, Problem> = Object.fromEntries(
  PROBLEMS.map((p) => [p.id, p])
);
