import { useLayoutEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  IconArrowRight,
  IconFilePlus,
  IconSparkles,
  type Icon as TablerIcon,
} from '@tabler/icons-react';
import { BrandMark } from '@/components/BrandMark';
import { themeController } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { m } from '../i18n/index.js';
import { Scene } from '../features/tailor-wizard/Scene.js';

/**
 * The landing page's "Build a resume with AI" (`/try/start`): one page, before
 * anything is created, that asks how to begin — tailored to a job posting, or
 * a blank resume. No account is asked for; each choice continues into the
 * existing guest entry, which starts the guest session itself.
 */
export function StartPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Light, continuing the landing page, as every guest page is.
  useLayoutEffect(() => themeController.pin('light'), []);

  /* The landing page's `from` tag travels on, so a visit is still attributed
     to the button that started it. */
  const from = params.get('from');
  const go = (path: string) =>
    navigate(from ? `${path}?from=${encodeURIComponent(from)}` : path);

  return (
    <div className="flex min-h-dvh flex-col bg-ground">
      <header className="relative flex shrink-0 items-center gap-2.5 border-b bg-[color-mix(in_oklab,var(--color-bg)_72%,transparent)] px-[max(1rem,env(safe-area-inset-left))] py-3 backdrop-blur-md sm:px-6">
        <span className="size-8 shrink-0">
          <BrandMark />
        </span>
        <span className="font-heading font-semibold">{m.app_name()}</span>
        <span
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-px h-0.5 bg-[linear-gradient(90deg,#3d6ef0,#7c5cf5,#22b8e0)]"
        />
      </header>

      <main className="flex flex-1 items-center px-[max(1rem,env(safe-area-inset-left))] py-10 sm:px-6 sm:py-16">
        <Scene title={m.guest_start_title()} lede={m.guest_start_lede()}>
          <div className="grid gap-4 sm:grid-cols-2">
            <StartChoice
              icon={IconSparkles}
              title={m.guest_start_tailor()}
              hint={m.guest_start_tailor_hint()}
              badge={m.guest_start_recommended()}
              onSelect={() => go('/try/tailor')}
            />
            <StartChoice
              icon={IconFilePlus}
              title={m.guest_start_blank()}
              hint={m.guest_start_blank_hint()}
              onSelect={() => go('/try')}
            />
          </div>
          <p className="text-center text-sm text-(--color-text-muted)">
            {m.guest_start_free()}
          </p>
        </Scene>
      </main>
    </div>
  );
}

/** One way to begin: a large card that goes on at once when pressed. */
function StartChoice({
  icon: Icon,
  title,
  hint,
  badge,
  onSelect,
}: {
  icon: TablerIcon;
  title: string;
  hint: string;
  badge?: string;
  onSelect(): void;
}) {
  const featured = Boolean(badge);
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'group relative flex cursor-pointer flex-col gap-4 rounded-lg border bg-card p-5 text-start transition-[border-color,background,translate,box-shadow] duration-(--dur-fast) ease-(--ease-out) outline-none hover:-translate-y-0.5 hover:border-(--color-border-hover) hover:shadow-[0_12px_28px_-18px_rgb(15_23_42/0.35)] focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:hover:translate-y-0',
        featured &&
          'border-primary bg-(--color-accent-weak) hover:border-primary',
      )}
    >
      <span className="flex items-center justify-between gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'flex size-11 items-center justify-center rounded-md bg-(--color-surface-2) text-(--color-text-muted)',
            featured && 'bg-primary text-primary-foreground',
          )}
        >
          <Icon size={22} />
        </span>
        {badge && (
          <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
            {badge}
          </span>
        )}
      </span>
      <span className="flex flex-col gap-1">
        <span className="font-heading text-lg font-semibold">{title}</span>
        <span className="text-sm text-(--color-text-muted)">{hint}</span>
      </span>
      <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
        {m.guest_start_go()}
        <IconArrowRight
          size={16}
          aria-hidden="true"
          className="transition-transform duration-(--dur-base) group-hover:translate-x-1"
        />
      </span>
    </button>
  );
}
