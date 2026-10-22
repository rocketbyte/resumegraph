import { useCallback, useEffect, useState } from 'react';
import { IconPlus } from '@tabler/icons-react';
import type {
  ApplicationView,
  ReminderView,
  UpNextItem,
} from '@resumegraph/core';
import { Button } from '@/components/ui/button';
import type { ApplicationClient } from '../../api.js';
import { m } from '../../i18n/index.js';
import { ReminderSheet } from './ReminderSheet.js';
import { UpNextRow } from './UpNextPanel.js';
import { useUpNext } from './upNext.js';

/** The application's open reminders and suggestions, with a way to add one. */
export function NextSteps({
  view,
  client,
}: {
  view: ApplicationView;
  client: ApplicationClient;
}) {
  const { data, refresh } = useUpNext();
  const [reminders, setReminders] = useState<ReminderView[]>([]);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    try {
      setReminders(
        (await client.listReminders(view.id)).filter(
          (r) => r.status === 'open',
        ),
      );
    } catch {
      setReminders([]);
    }
  }, [client, view.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const suggestions = [
    ...(data?.overdue ?? []),
    ...(data?.today ?? []),
    ...(data?.week ?? []),
  ].filter(
    (item): item is Extract<UpNextItem, { type: 'suggestion' }> =>
      item.type === 'suggestion' && item.suggestion.application_id === view.id,
  );
  const items: UpNextItem[] = [
    ...suggestions,
    ...reminders.map((reminder): UpNextItem => ({
      type: 'reminder',
      reminder,
    })),
  ];
  const changed = () => {
    void load();
    refresh();
  };

  return (
    <section className="grid gap-2">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-semibold">
          {m.next_steps_title()}
        </h3>
        <Button
          size="sm"
          variant="ghost"
          className="-mr-2 text-muted-foreground"
          onClick={() => setAdding(true)}
        >
          <IconPlus />
          {m.reminder_add()}
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{m.next_steps_empty()}</p>
      ) : (
        <ul className="divide-y rounded-xl border px-4">
          {items.map((item) => (
            <UpNextRow
              key={
                item.type === 'reminder'
                  ? item.reminder.id
                  : item.type === 'suggestion'
                    ? item.suggestion.key
                    : item.id
              }
              item={item}
              client={client}
              onChanged={changed}
              showApplication={false}
            />
          ))}
        </ul>
      )}
      <ReminderSheet
        open={adding}
        fixed
        applications={[
          { id: view.id, title: view.title, company: view.company },
        ]}
        onClose={() => setAdding(false)}
        onSubmit={async (reminder) => {
          await client.createReminder(reminder);
          changed();
        }}
      />
    </section>
  );
}
