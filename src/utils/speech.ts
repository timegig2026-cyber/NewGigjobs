// High-quality natural female voice navigation cues
let cachedLadyVoice: SpeechSynthesisVoice | null = null;

const FEMALE_VOICE_NAMES = [
  'samantha',
  'victoria',
  'karen',
  'moira',
  'fiona',
  'tessa',
  'zira',
  'ava',
  'allison',
  'susan',
  'jenny',
  'aria',
  'sonia',
  'natasha',
  'serena',
  'stephanie',
  'catherine',
  'female',
  'google uk english female',
  'google us english',
];

function selectLadyVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;

  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  if (cachedLadyVoice && voices.includes(cachedLadyVoice)) {
    return cachedLadyVoice;
  }

  // 1. Search for known English female voices
  for (const name of FEMALE_VOICE_NAMES) {
    const found = voices.find((v) => {
      const vName = v.name.toLowerCase();
      return vName.includes(name) && (v.lang.startsWith('en') || !v.lang);
    });
    if (found) {
      cachedLadyVoice = found;
      return found;
    }
  }

  // 2. Search for any voice with 'female' or 'woman' in name/gender metadata
  const anyFemale = voices.find((v) => {
    const vName = v.name.toLowerCase();
    return (vName.includes('female') || vName.includes('woman')) && v.lang.startsWith('en');
  });
  if (anyFemale) {
    cachedLadyVoice = anyFemale;
    return anyFemale;
  }

  // 3. Fallback to any English voice
  const anyEnglish = voices.find((v) => v.lang.startsWith('en'));
  if (anyEnglish) {
    cachedLadyVoice = anyEnglish;
    return anyEnglish;
  }

  return voices[0] || null;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedLadyVoice = null;
    selectLadyVoice();
  };
}

/**
 * Speaks concise navigation cues using a lady voice.
 * Keeps speech strictly minimal ("Start navigation" or "Arrived").
 */
export function speakNavigationCue(cue: 'start' | 'arrived') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  try {
    // Cancel any pending speech so it stays concise and never overlaps
    window.speechSynthesis.cancel();

    const phrase = cue === 'start' ? 'Start navigation' : 'Arrived';
    const utterance = new SpeechSynthesisUtterance(phrase);

    const voice = selectLadyVoice();
    if (voice) {
      utterance.voice = voice;
    }

    // Slightly higher pitch for a crisp, clear, natural feminine voice
    utterance.pitch = 1.15;
    utterance.rate = 1.0;
    utterance.volume = 1.0;

    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech errors in restricted audio contexts
  }
}

export function stopNavigationSpeech() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
