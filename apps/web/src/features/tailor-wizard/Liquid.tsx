import { useSyncExternalStore } from 'react';
import { useReducedMotion } from 'motion/react';
import { MeshGradient } from '@paper-design/shaders-react';
import { cn } from '@/lib/utils';

/*
 * The wizard's colour (#140): a slow, liquid mesh of the brand's blue with
 * violet and cyan, drawn on the GPU by Paper's shader rather than by a stack
 * of animated blurred blobs. The canvas is decoration only — never content —
 * so it is hidden from assistive technology, held still for readers who ask
 * for less motion, and replaced by the same colours as a static gradient where
 * WebGL is not available (and in tests).
 */

const PALETTES = {
  light: {
    soft: ['#eef3ff', '#c9d8ff', '#ddd1ff', '#c8f1fb', '#f6f8ff'],
    vivid: ['#3d6ef0', '#7c5cf5', '#33c4ea', '#a5b8ff', '#e9efff'],
  },
  dark: {
    soft: ['#11151f', '#1c2a52', '#2a1f4d', '#0f3640', '#151a26'],
    vivid: ['#2f5ee0', '#6a46e8', '#1aa6cc', '#3a4fae', '#121a33'],
  },
} as const;

const FALLBACK = {
  soft: 'radial-gradient(60% 80% at 20% 20%, #c9d8ff 0%, transparent 70%), radial-gradient(50% 70% at 80% 30%, #ddd1ff 0%, transparent 70%), radial-gradient(60% 80% at 50% 90%, #c8f1fb 0%, transparent 70%), #eef3ff',
  vivid:
    'radial-gradient(60% 80% at 20% 20%, #3d6ef0 0%, transparent 70%), radial-gradient(50% 70% at 80% 30%, #7c5cf5 0%, transparent 70%), radial-gradient(60% 80% at 50% 90%, #33c4ea 0%, transparent 70%), #a5b8ff',
};

let webgl: boolean | undefined;
function canDrawWebGL(): boolean {
  if (webgl !== undefined) return webgl;
  try {
    webgl =
      typeof WebGL2RenderingContext !== 'undefined' &&
      Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    webgl = false;
  }
  return webgl;
}

/** The app's theme, as `data-theme` on <html> says it — and when it changes. */
function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  return () => observer.disconnect();
}
type Theme = keyof typeof PALETTES;
const themeNow = (): Theme =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

export function Liquid({
  tone = 'soft',
  speed = 0.25,
  className,
}: {
  /** `soft` for a ground behind content; `vivid` for a surface of its own. */
  tone?: 'soft' | 'vivid';
  /** How fast it flows: calm while the reader works, quicker while we do. */
  speed?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const theme = useSyncExternalStore<Theme>(
    subscribeTheme,
    themeNow,
    () => 'light',
  );
  const drawn = canDrawWebGL();

  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none overflow-hidden', className)}
      style={drawn ? undefined : { background: FALLBACK[tone] }}
    >
      {drawn && (
        <MeshGradient
          className="size-full"
          colors={[...PALETTES[theme][tone]]}
          distortion={0.85}
          swirl={0.55}
          grainMixer={0}
          grainOverlay={tone === 'vivid' ? 0.06 : 0}
          speed={reduce ? 0 : speed}
          minPixelRatio={1}
          maxPixelCount={1280 * 720}
        />
      )}
    </div>
  );
}
