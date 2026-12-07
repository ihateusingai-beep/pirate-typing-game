// ===========================================================================
// Web Speech TTS — SEN 粵語短句（出題／啱／錯）
// ===========================================================================

let unlocked = false;

/** Call once on first user gesture so speech works on iPad/Chrome */
export function unlockSpeech(): void {
  unlocked = true;
  try {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance('');
    u.volume = 0;
    window.speechSynthesis.speak(u);
  } catch {
    // ignore
  }
}

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  const prefer = [
    (v: SpeechSynthesisVoice) => /zh[-_]?HK/i.test(v.lang),
    (v: SpeechSynthesisVoice) => /yue/i.test(v.lang) || /cantonese/i.test(v.name),
    (v: SpeechSynthesisVoice) => /zh[-_]?TW/i.test(v.lang),
    (v: SpeechSynthesisVoice) => /zh/i.test(v.lang),
  ];
  for (const pred of prefer) {
    const hit = voices.find(pred);
    if (hit) return hit;
  }
  return voices[0] ?? null;
}

export function speak(text: string, opts?: { rate?: number; force?: boolean }): void {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  if (!unlocked && !opts?.force) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = opts?.rate ?? 0.9;
    u.pitch = 1;
    u.volume = 1;
    const voice = pickVoice();
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    } else {
      u.lang = 'zh-HK';
    }
    window.speechSynthesis.speak(u);
  } catch {
    // ignore
  }
}

export function stopSpeak(): void {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    // ignore
  }
}

/** 「大寫 A」／「小寫 a」 */
export function speakLetter(ch: string): void {
  if (!ch) return;
  const isUpper = ch.length === 1 && ch === ch.toUpperCase() && ch !== ch.toLowerCase();
  const isLower = ch.length === 1 && ch === ch.toLowerCase() && ch !== ch.toUpperCase();
  const letter = ch.toUpperCase();
  if (isUpper) {
    speak(`大寫 ${letter}`);
  } else if (isLower) {
    speak(`小寫 ${letter}`);
  } else {
    speak(letter);
  }
}

export function speakCorrect(ch: string): void {
  const letter = ch.length === 1 ? ch.toUpperCase() : ch;
  speak(`${letter}，啱喇`);
}

export function speakWrong(): void {
  speak('再試一次');
}
