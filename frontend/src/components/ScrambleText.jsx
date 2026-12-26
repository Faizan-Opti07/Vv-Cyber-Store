import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '../fx/bus';

const GLYPHS = '#$%&/<>[]{}=+*01';
const HOLD_MS = 3200;
const TICK_MS = 45;

// Cycles through words, "decrypting" each one letter by letter. Screen readers only get the first word.
export default function ScrambleText({ words }) {
  const [text, setText] = useState(words[0]);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    let index = 0;
    let timer;
    const decrypt = (word, solved) => {
      const noise = Array.from(word.slice(solved), () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join('');
      setText(word.slice(0, solved) + noise);
      timer = solved < word.length
        ? setTimeout(() => decrypt(word, solved + 0.5), TICK_MS)
        : setTimeout(next, HOLD_MS);
    };
    const next = () => {
      index = (index + 1) % words.length;
      decrypt(words[index], 0);
    };
    timer = setTimeout(next, HOLD_MS);
    return () => clearTimeout(timer);
  }, [words]);

  return (
    <>
      <span className="sr-only">{words[0]}</span>
      <span aria-hidden="true">{text}</span>
    </>
  );
}
