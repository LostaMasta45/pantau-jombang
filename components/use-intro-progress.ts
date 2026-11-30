'use client';
import {useLayoutEffect,useState} from 'react';
import {introStart,useIntroGate} from './intro-clock';
/** Only loader components subscribe to the percentage; workspaces see phase changes. */
export function useIntroProgress(active: boolean, exitDurationMs: number, key: 'map' | 'weather') {
  const gate = useIntroGate(key, active, exitDurationMs);
  const [progress,setProgress] = useState(1);
  useLayoutEffect(() => {
    if (!active) return;
    const update = () => setProgress(Math.max(1, Math.min(100, 1 + Math.floor((performance.now() - introStart(key)) / 17))));
    update();
    if (!gate.visible || gate.leaving) {setProgress(100); return;}
    const timer = setInterval(update, 17);
    return () => clearInterval(timer);
  }, [active,key,gate.visible,gate.leaving]);
  return {...gate,progress};
}
