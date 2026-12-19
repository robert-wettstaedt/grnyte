import { useCallback, useEffect, useRef, useState } from 'react';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';

type Stat = { frames: number; ms: number; over25: number; over50: number; over100: number; max: number };
const zero = (): Stat => ({ frames: 0, ms: 0, over25: 0, over50: 0, over100: 0, max: 0 });
const show = (name: string, s: Stat) =>
  `${name} ${s.frames}f ${(s.ms / 1000).toFixed(1)}s ${s.ms ? ((s.frames * 1000) / s.ms).toFixed(1) : 0}fps >25:${s.over25} >50:${s.over50} >100:${s.over100} max:${Math.round(s.max)}`;

/**
 * Frame gaps on both threads between start() and stop(): the UI thread through Reanimated's frame
 * callback, the JS thread through requestAnimationFrame. A gap over 25 ms is a visible hitch.
 */
export function useFrameStats() {
  const ui = useSharedValue<Stat>(zero());
  const on = useSharedValue(false);
  const js = useRef<Stat>(zero());
  const running = useRef(false);
  const [result, setResult] = useState('idle');
  const last = useRef('');

  useFrameCallback((info) => {
    'worklet';
    if (!on.value || info.timeSincePreviousFrame == null) return;
    const gap = info.timeSincePreviousFrame;
    const s = ui.value;
    ui.value = {
      frames: s.frames + 1, ms: s.ms + gap,
      over25: s.over25 + (gap > 25 ? 1 : 0), over50: s.over50 + (gap > 50 ? 1 : 0), over100: s.over100 + (gap > 100 ? 1 : 0),
      max: Math.max(s.max, gap),
    };
  });

  useEffect(() => {
    let last = 0;
    let handle = 0;
    const tick = (t: number) => {
      if (running.current && last) {
        const gap = t - last;
        const s = js.current;
        s.frames++; s.ms += gap; s.max = Math.max(s.max, gap);
        if (gap > 25) s.over25++;
        if (gap > 50) s.over50++;
        if (gap > 100) s.over100++;
      }
      last = t;
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, []);

  const start = useCallback(() => {
    js.current = zero();
    ui.value = zero();
    on.value = true;
    running.current = true;
    setResult('running');
  }, [on, ui]);

  const stop = useCallback(() => {
    on.value = false;
    running.current = false;
    const text = `${show('UI', ui.value)} | ${show('JS', js.current)}`;
    setResult(text);
    last.current = text;
    console.log(`LISTPROBE ${text}`);
  }, [on, ui]);

  return { start, stop, result, last };
}
