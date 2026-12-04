export interface ParentalChallenge {
  questionText: string;
  answer: number;
  options: number[];
}

const NUMBER_WORDS: Record<number, string> = {
  2: 'Hai',
  3: 'Ba',
  4: 'Bốn',
  5: 'Năm',
  6: 'Sáu',
  7: 'Bảy',
  8: 'Tám',
  9: 'Chín',
  10: 'Mười',
  11: 'Mười một',
  12: 'Mười hai',
  13: 'Mười ba',
  14: 'Mười bốn',
  15: 'Mười lăm',
  16: 'Mười sáu',
  17: 'Mười bảy',
  18: 'Mười tám',
};

/**
 * Generates an adult-friendly math question written in Vietnamese words
 * so young children cannot accidentally bypass external links or settings
 * (Google Play Families / COPPA Parental Gate).
 */
export function generateParentalChallenge(seed?: number): ParentalChallenge {
  const rand = seed !== undefined ? Math.abs(Math.sin(seed) * 10000) % 1 : Math.random();
  const a = 6 + Math.floor(rand * 7); // 6..12
  const b = 3 + Math.floor(((rand * 37) % 1) * 6); // 3..8
  const isAdd = Math.floor(rand * 10) % 2 === 0;

  let questionText: string;
  let answer: number;

  if (isAdd) {
    answer = a + b;
    questionText = `${NUMBER_WORDS[a] ?? a} cộng ${NUMBER_WORDS[b]?.toLowerCase() ?? b} bằng mấy?`;
  } else {
    const big = Math.max(a, b) + 4;
    const small = Math.min(a, b);
    answer = big - small;
    questionText = `${NUMBER_WORDS[big] ?? big} trừ ${NUMBER_WORDS[small]?.toLowerCase() ?? small} bằng mấy?`;
  }

  const distractors = new Set<number>([answer]);
  const offsets = [-3, -2, -1, 1, 2, 3];
  for (const offset of offsets) {
    if (distractors.size >= 4) break;
    const candidate = answer + offset;
    if (candidate > 0) distractors.add(candidate);
  }

  const options = Array.from(distractors).sort((x, y) => x - y);
  return { questionText, answer, options };
}

export function verifyParentalAnswer(challenge: ParentalChallenge, selected: number): boolean {
  return challenge.answer === selected;
}
