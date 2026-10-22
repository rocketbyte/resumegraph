import { useEffect, useState } from 'react';
import {
  PayPalCVVField,
  PayPalExpiryField,
  PayPalNameField,
  PayPalNumberField,
  usePayPalCardFields,
} from '@paypal/react-paypal-js';
import type { PayPalCardFieldsStateObject } from '@paypal/react-paypal-js';
import { m } from '../../i18n/index.js';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { themeController } from '@/lib/theme';

/**
 * Each field below is a document served by the provider and embedded as a
 * frame. Nothing here is an input of ours: we render containers, the provider
 * renders the fields inside them, and the card number never enters this
 * document, this bundle, or any request we make.
 *
 * That isolation is also why the fields have to be styled through a prop
 * rather than through the stylesheet. A frame is a separate document, so our
 * CSS — and in particular our custom properties — does not reach inside it.
 * The values are therefore RESOLVED here and passed across as concrete
 * strings, and re-resolved when the theme changes, or a dark screen would
 * paint the light theme's ink onto a dark field.
 */
function readFieldStyle(): Record<string, Record<string, string>> {
  const root = globalThis.document?.documentElement;
  const computed = root ? getComputedStyle(root) : null;
  /* Fallbacks are load-bearing: jsdom and a pre-paint render have no tokens. */
  const token = (name: string, fallback: string) =>
    computed?.getPropertyValue(name).trim() || fallback;

  const ink = token('--color-text', '#1a1a1a');
  return {
    input: {
      'font-family': token('--font-sans', 'system-ui, sans-serif'),
      'font-size': '14px',
      color: ink,
      padding: '0',
    },
    ':focus': { color: ink },
    '.invalid': { color: token('--color-danger', '#b3261e') },
  };
}

/*
 * What each provider error code means, in words a buyer can act on.
 *
 * Keyed loosely rather than by the provider's error union: that union is not
 * re-exported by the React package, and a code we have no wording for must
 * degrade to the fallback below rather than fail to compile.
 */
const MESSAGES: Record<string, () => string> = {
  INVALID_NAME: m.card_err_name,
  INVALID_NUMBER: m.card_err_number,
  INVALID_EXPIRY: m.card_err_expiry,
  INVALID_CVV: m.card_err_cvv,
  INELIGIBLE_CARD_VENDOR: m.card_err_vendor,
};

export interface CardFieldsProps {
  /** True while the selection itself cannot be bought. */
  disabled?: boolean;
}

/**
 * The card form: four provider frames, our layout, our submit button.
 *
 * Lives inside `PayPalCardFieldsProvider` because `usePayPalCardFields` only
 * resolves there.
 *
 * It carries no ineligibility handling, deliberately. The provider renders an
 * empty element and does NOT mount its children when the merchant cannot take
 * cards, so by the time this component exists the answer is already yes —
 * anything here that tried to report "ineligible" would be code that can never
 * run. Withdrawing the whole section is the parent's job, which is why the
 * heading and divider live inside the provider alongside these fields.
 */
export function CardFields({ disabled }: CardFieldsProps) {
  const { cardFieldsForm } = usePayPalCardFields();
  const [style, setStyle] = useState(readFieldStyle);
  const [state, setState] = useState<PayPalCardFieldsStateObject | null>(null);
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  /* A frame cannot inherit a theme change, so it is pushed one. */
  useEffect(
    () => themeController.subscribe(() => setStyle(readFieldStyle())),
    [],
  );

  const inputEvents = {
    onChange: setState,
    onBlur: (data: PayPalCardFieldsStateObject) => {
      setTouched(true);
      setState(data);
    },
  };

  /* Errors are shown once the buyer has left a field, not as they type into it. */
  const errors: string[] = touched ? (state?.errors ?? []) : [];
  const ready = Boolean(cardFieldsForm) && Boolean(state?.isFormValid);

  return (
    <div className="grid gap-(--space-3)">
      <Field label={m.card_name()}>
        <PayPalNameField
          placeholder={m.card_name()}
          style={style}
          inputEvents={inputEvents}
        />
      </Field>

      <Field label={m.card_number()}>
        <PayPalNumberField
          placeholder={m.card_number()}
          style={style}
          inputEvents={inputEvents}
        />
      </Field>

      <div className="grid grid-cols-2 gap-(--space-3)">
        <Field label={m.card_expiry()}>
          <PayPalExpiryField
            placeholder={m.card_expiry_placeholder()}
            style={style}
            inputEvents={inputEvents}
          />
        </Field>
        <Field label={m.card_cvc()}>
          <PayPalCVVField
            placeholder={m.card_cvc_placeholder()}
            style={style}
            inputEvents={inputEvents}
          />
        </Field>
      </div>

      {errors.length > 0 && (
        <ul
          className="m-0 grid list-none gap-(--space-1) p-0 text-(length:--text-sm) text-(--color-danger)"
          role="status"
        >
          {errors.map((code) => (
            <li key={code}>{(MESSAGES[code] ?? m.card_err_generic)()}</li>
          ))}
        </ul>
      )}

      {submitError && (
        <p
          className="m-0 grid list-none gap-(--space-1) p-0 text-(length:--text-sm) text-(--color-danger)"
          role="alert"
        >
          {submitError}
        </p>
      )}

      <button
        type="button"
        className={cn(buttonVariants(), 'w-full')}
        disabled={disabled || busy || !ready}
        onClick={async () => {
          if (!cardFieldsForm) return;
          setSubmitError(null);
          setBusy(true);
          try {
            /*
             * The provider submits its own frames. No card value passes through
             * this call, which is why there is nothing here to pass.
             */
            await cardFieldsForm.submit();
          } catch {
            /*
             * `submit()` REJECTS — on a declined authorization, an abandoned
             * verification challenge, or a network fault. Catching nothing left
             * the rejection unhandled and the buyer watching a button stop
             * spinning with nothing said, which reads as "it silently worked".
             *
             * The reason is deliberately not shown: it arrives as the
             * provider's own error object, and the fields the buyer would have
             * to fix are the ones we are forbidden from naming back to them.
             */
            setSubmitError(m.card_submit_failed());
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? m.card_paying() : m.card_pay()}
      </button>
    </div>
  );
}

/**
 * A visible label beside a frame.
 *
 * Deliberately not a `<label htmlFor>`: the control it names lives in another
 * document and has no id in this one, so a `for` would point at nothing. The
 * provider labels the real input inside the frame; this is the visible text.
 */
function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-(--space-1)">
      <span className="text-(length:--text-xs) text-(--color-text-muted)">
        {label}
      </span>
      {/*
       * The box is OURS and the frame inside it is the provider's. Border,
       * background and radius live out here because the frame's own document
       * cannot be reached by our stylesheet — and, as it happens, the
       * provider's style contract has no background property to pass across
       * either. So the frame contributes text and nothing else.
       */}
      <div className="box-border flex h-10 items-center rounded-(--radius-md) border border-(--color-border-strong) bg-(--color-surface) px-(--space-3) scheme-light dark:scheme-dark [&_iframe]:block [&_iframe]:size-full [&_iframe]:border-0 [&_iframe]:bg-transparent">
        {children}
      </div>
    </div>
  );
}
