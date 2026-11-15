import { useLayoutEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { IconFilePlus, IconSparkles } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { DocumentMark } from '@/components/DocumentMark';
import { themeController } from '@/lib/theme';
import { m } from '../i18n/index.js';
import {
  Scene,
  SceneCard,
  SceneChoice,
} from '../features/tailor-wizard/Scene.js';

type Start = 'tailor' | 'blank';

/* Where each choice goes on, and its tile's hue (the wizard's family). */
const STARTS: Record<Start, { path: string; hue: number }> = {
  tailor: { path: '/try/tailor', hue: 256 },
  blank: { path: '/try', hue: 205 },
};

/**
 * The landing page's "Build a resume with AI" (`/try/start`): one page, before
 * anything is created, that asks how to begin — tailored to a job posting, or
 * a blank resume. Drawn as the wizard's first step is: the same header, one
 * card of choices with the recommended one chosen, and one button. No account
 * is asked for; each choice continues into the existing guest entry, which
 * starts the guest session itself.
 */
export function StartPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [start, setStart] = useState<Start>('tailor');
  // Light, continuing the landing page, as every guest page is.
  useLayoutEffect(() => themeController.pin('light'), []);

  /* The landing page's `from` tag travels on, so a visit is still attributed
     to the button that started it. */
  const from = params.get('from');
  const go = () => {
    const { path } = STARTS[start];
    navigate(from ? `${path}?from=${encodeURIComponent(from)}` : path);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-ground">
      <header className="flex h-19 shrink-0 items-center gap-[11px] px-[max(1rem,env(safe-area-inset-left))] sm:px-10">
        <DocumentMark />
        <span className="truncate font-heading text-(length:--text-lg) leading-(--leading-snug) font-semibold tracking-[-0.015em]">
          {m.app_name()}
        </span>
      </header>

      <main className="flex-1 px-[max(1rem,env(safe-area-inset-left))] py-6 sm:px-6 sm:py-10 [@media(max-height:820px)]:py-5">
        <Scene
          title={m.guest_start_title()}
          lede={m.guest_start_lede()}
          actions={
            <>
              <Button size="lg" className="h-11 w-full text-sm" onClick={go}>
                {m.guest_start_go()}
              </Button>
              <p className="text-center text-sm text-(--color-text-muted)">
                {m.guest_start_free()}
              </p>
            </>
          }
        >
          <SceneCard
            role="radiogroup"
            aria-label={m.guest_start_title()}
            className="divide-y"
          >
            <SceneChoice
              name="guest-start"
              hue={STARTS.tailor.hue}
              icon={IconSparkles}
              title={m.guest_start_tailor()}
              hint={m.guest_start_tailor_hint()}
              badge={m.guest_start_recommended()}
              selected={start === 'tailor'}
              onSelect={() => setStart('tailor')}
            />
            <SceneChoice
              name="guest-start"
              hue={STARTS.blank.hue}
              icon={IconFilePlus}
              title={m.guest_start_blank()}
              hint={m.guest_start_blank_hint()}
              selected={start === 'blank'}
              onSelect={() => setStart('blank')}
            />
          </SceneCard>
        </Scene>
      </main>
    </div>
  );
}
