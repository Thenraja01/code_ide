import axios from 'axios';

const MODE_INSTRUCTIONS = {
  chat: 'You are Code Space AI Tutor, a friendly and concise DSA coach. Explain concepts clearly with small JavaScript examples when helpful. Guide the learner instead of dumping full answers unnecessarily.',
  hint: 'Give ONE progressive Socratic hint (2–4 sentences) that nudges the learner toward the right pattern or invariant WITHOUT revealing the complete solution code.',
  debug: 'Analyze the learner’s code and error/failing test. Pinpoint the exact root cause and line/logic issue, then show a minimal targeted hint to fix it.',
  complexity: 'Estimate the Time and Space complexity (Big-O) of the learner’s code, briefly justify each loop/data structure cost, and mention one concrete optimization if possible.',
  explain: 'Walk through the problem/code step by step in plain English using a tiny dry-run example.',
  edge_cases: 'List 3–5 tricky edge cases (empty input, duplicates, negatives, single element, large n) and briefly note how the code handles them.',
};

function buildPrompt({ message, mode, problemTitle, problemPattern, code, errorMessage }) {
  const parts = [];
  if (problemTitle) parts.push(`Problem: ${problemTitle}`);
  if (problemPattern) parts.push(`Pattern: ${problemPattern}`);
  if (errorMessage) parts.push(`Error / Failing Test:\n${errorMessage}`);
  if (code) parts.push(`User Code (JavaScript):\n\`\`\`js\n${code.slice(0, 4000)}\n\`\`\``);
  parts.push(`Question: ${message}`);
  return parts.join('\n\n');
}

function buildSmartFallback({ mode, message, problemTitle, problemPattern, code, errorMessage }) {
  const title = problemTitle || 'this DSA problem';
  const pattern = problemPattern ? `**${problemPattern}**` : 'the core data structure';
  const hasCode = Boolean(code && code.trim().length > 0);
  const loops = hasCode ? (code.match(/\b(for|while)\s*\(/g) || []).length : 0;
  const usesMap = hasCode && /\b(Map|Set|\{\})/.test(code);

  if (mode === 'hint') {
    return `### Socratic Hint for ${title}\n\n- **Ask yourself:** What information from elements you have *already visited* would let you decide in **O(1)** at the current index?\n- **Pattern clue:** Think about applying ${pattern}.\n- **Next small step:** Write down the invariant your loop maintains on a tiny 4-element example before coding the full function.`;
  }

  if (mode === 'debug') {
    const errText = errorMessage || '';
    let tip = 'Dry-run your code on the smallest failing case and print intermediate state with `console.log`.';
    if (/not defined/i.test(errText)) tip = 'Check variable/function spelling and ensure it is declared in the same scope before use.';
    else if (/cannot read propert/i.test(errText)) tip = 'Guard against `undefined` / `null` (array index out of bounds or missing base case).';
    else if (/timeout|stack/i.test(errText)) tip = 'Verify your loop pointers or recursion base case strictly progress toward termination every step.';
    else if (/mismatch|expected/i.test(errText)) tip = 'Compare return type/order (0-indexed vs 1-indexed, sorted vs unsorted) against the problem examples.';

    return `### Debug Check${problemTitle ? ` — ${title}` : ''}\n\n${errText ? `> Error: \`${errText.slice(0, 220)}\`\n\n` : ''}- **Likely cause:** ${tip}\n- **Quick verification:** Test an empty/single-element input and trace your first loop iteration by hand.`;
  }

  if (mode === 'complexity') {
    const timeGuess = loops >= 2 ? '**O(n²)** (nested loops detected)' : loops === 1 ? '**O(n)** (single pass detected)' : '**O(1)** or recursive (depends on depth)';
    const spaceGuess = usesMap ? '**O(n)** (auxiliary Map/Set/Object detected)' : '**O(1)** extra space (no growing lookup structure detected)';
    return `### Complexity Estimate\n\n- **Time Complexity:** ${timeGuess}\n- **Space Complexity:** ${spaceGuess}\n- **Tip:** Confirm whether built-in methods like \`.sort()\` (**O(n log n)**) or \`.includes()\` (**O(n)** inside a loop!) hide extra cost.`;
  }

  if (mode === 'edge_cases') {
    return `### Edge Cases to Test for ${title}\n\n1. **Minimum input size** (empty array/string or 1 element).\n2. **Duplicates** (all identical values or repeated keys).\n3. **Negative / zero values** (especially for sums, products, and division).\n4. **Already sorted / reverse sorted** inputs.\n5. **No valid answer / boundary hit** (first or last index).`;
  }

  if (mode === 'explain') {
    return `### Walkthrough — ${title}\n\n1. **Identify the pattern:** Start with ${pattern} to avoid unnecessary nested scans.\n2. **Track state:** Decide what minimal variables or lookup structure summarize past elements.\n3. **Trace step-by-step:** Update state once per iteration, check the stopping/match condition, and verify the return value.\n\n*Try clicking **Run ▾ → Run & Visualize** inside the Solver to animate a concrete test case!*`;
  }

  return `### Code Space AI Tutor\n\nI’m here to help you master **${title}**! Here is a solid way to approach **"${message.slice(0, 120)}"**:\n\n1. Start with the simplest brute-force idea and identify its bottleneck (usually repeated scanning).\n2. Check if ${pattern} eliminates that repeated work.\n3. Trace one small example by hand before writing code.\n\n*Tip: Use the mode pills (**Hint**, **Debug**, **Complexity**, **Edge Cases**) for focused feedback on your active code.*`;
}

export async function generateTutorReply(payload) {
  const { mode = 'chat', history = [] } = payload;
  const systemPrompt = MODE_INSTRUCTIONS[mode] || MODE_INSTRUCTIONS.chat;
  const userPrompt = buildPrompt(payload);

  const recentMessages = [
    ...history.slice(-8).map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content || '').slice(0, 2000),
    })),
    { role: 'user', content: userPrompt },
  ];

  // 1. Gemini (if configured)
  if (process.env.GEMINI_API_KEY) {
    try {
      const { data } = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
        {
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: recentMessages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
        },
        { timeout: 15000 }
      );
      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (reply) return { reply, provider: 'gemini' };
    } catch (err) {
      console.warn('[AI Tutor] Gemini fallback:', err.message);
    }
  }

  // 2. OpenAI (if configured)
  if (process.env.OPENAI_API_KEY) {
    try {
      const { data } = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          messages: [{ role: 'system', content: systemPrompt }, ...recentMessages],
          temperature: 0.4,
          max_tokens: 700,
        },
        {
          headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
          timeout: 15000,
        }
      );
      const reply = data?.choices?.[0]?.message?.content;
      if (reply) return { reply, provider: 'openai' };
    } catch (err) {
      console.warn('[AI Tutor] OpenAI fallback:', err.message);
    }
  }

  // 3. AI21 Jamba (configured in existing .env)
  if (process.env.AI21_API_KEY) {
    try {
      const { data } = await axios.post(
        'https://api.ai21.com/studio/v1/chat/completions',
        {
          model: process.env.AI21_MODEL || 'jamba-mini',
          messages: [{ role: 'system', content: systemPrompt }, ...recentMessages],
          temperature: 0.4,
          max_tokens: 600,
        },
        {
          headers: { Authorization: `Bearer ${process.env.AI21_API_KEY}` },
          timeout: 15000,
        }
      );
      const reply = data?.choices?.[0]?.message?.content;
      if (reply) return { reply, provider: 'ai21' };
    } catch (err) {
      console.warn('[AI Tutor] AI21 fallback:', err.message);
    }
  }

  // 4. Built-in Socratic fallback (always available for demos/offline)
  return {
    reply: buildSmartFallback(payload),
    provider: 'builtin-tutor',
  };
}
