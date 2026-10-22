import { useState } from 'react';
import { m } from '../../i18n/index.js';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';

export interface VerifyEmailBannerProps {
  email: string;
  resend: () => Promise<void>;
  /** Resolves true once the address is verified. */
  recheck: () => Promise<boolean>;
}

type Note = 'sent' | 'not_yet' | null;

/**
 * Asks a password account to verify its address, while the API refuses its
 * writes until it does (`CVGS_REQUIRE_VERIFIED_EMAIL`, #98). Stays until the
 * address is verified; says so in place rather than sending the person away.
 */
export function VerifyEmailBanner({
  email,
  resend,
  recheck,
}: VerifyEmailBannerProps) {
  const [verified, setVerified] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);

  if (verified) return null;

  async function act(run: () => Promise<Note | 'verified'>) {
    setBusy(true);
    try {
      const outcome = await run();
      if (outcome === 'verified') setVerified(true);
      else setNote(outcome);
    } catch {
      setNote(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Alert variant="warning" className="[&_p]:mt-0 [&_p]:mb-(--space-2)">
      <p>{m.verify_email_banner({ email })}</p>
      {note && (
        <p>
          {note === 'sent' ? m.verify_email_sent() : m.verify_email_not_yet()}
        </p>
      )}
      <div className="flex flex-wrap gap-(--space-2)">
        <Button
          size="sm"
          disabled={busy}
          onClick={() =>
            void act(async () => ((await recheck()) ? 'verified' : 'not_yet'))
          }
        >
          {m.verify_email_check()}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() =>
            void act(async () => {
              await resend();
              return 'sent';
            })
          }
        >
          {m.verify_email_resend()}
        </Button>
      </div>
    </Alert>
  );
}
