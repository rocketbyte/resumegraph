import type { CareerProfile, ProfileSource } from '@cvgs/core';
import { GlassPanel, Icon, type IconName } from '../../ui/index.js';

const KIND_ICON: Record<ProfileSource['kind'], IconName> = {
  upload: 'upload',
  run: 'description',
  manual: 'auto_fix',
};

const KIND_LABEL: Record<ProfileSource['kind'], string> = {
  upload: 'Uploaded document',
  run: 'A resume you tailored here',
  manual: 'Typed by you',
};

function whenAdded(iso: string): string {
  if (!iso) return '';
  const when = new Date(iso);
  return Number.isNaN(when.getTime()) ? '' : when.toLocaleDateString();
}

export interface SourcesPanelProps {
  profile: CareerProfile;
  /** The selected line's path, or null when nothing is selected. */
  selection: string | null;
  /** What supports the selected line. */
  selectedSources: readonly ProfileSource[];
}

/**
 * Where the record's content came from.
 *
 * Two disclosures, because they answer two different questions. "What is this
 * record built from?" is a property of the whole profile and is readable at a
 * glance. "Why does it say _this_?" is a property of one line, and is only asked
 * while looking at that line — so it rides on the selection the editor already
 * tracks.
 *
 * Before `profile-ingestion` (#41) there is one source and this is nearly empty.
 * That is deliberate: a panel introduced alongside the ingestion that fills it
 * would have been designed against one example, and the honest case — "you typed
 * this" — is the one worth being able to see first.
 */
export function SourcesPanel({
  profile,
  selection,
  selectedSources,
}: SourcesPanelProps) {
  return (
    <aside className="profile-aside" aria-label="Where this comes from">
      <GlassPanel className="aside-card">
        <h3 className="aside-card__title">
          <Icon name="description" size={16} />
          Built from
        </h3>
        <ul className="profile-sources">
          {profile.sources.map((source) => (
            <li key={source.id} className="profile-sources__item">
              <Icon name={KIND_ICON[source.kind]} size={16} />
              <span>
                <strong>{source.label}</strong>
                <small>
                  {KIND_LABEL[source.kind]}
                  {whenAdded(source.added_at) &&
                    ` · ${whenAdded(source.added_at)}`}
                </small>
              </span>
            </li>
          ))}
        </ul>
        {profile.sources.length === 0 && (
          <p className="aside-card__note">
            Nothing has been added to this record yet.
          </p>
        )}
      </GlassPanel>

      <GlassPanel className="aside-card">
        <h3 className="aside-card__title">
          <Icon name="lightbulb" size={16} />
          This line
        </h3>
        {selection === null ? (
          <p className="aside-card__note">
            Select a line to see what it is based on.
          </p>
        ) : selectedSources.length === 0 ? (
          <p className="aside-card__note">
            Nothing on record supports this line yet.
          </p>
        ) : (
          <ul className="profile-sources">
            {selectedSources.map((source) => (
              <li key={source.id} className="profile-sources__item">
                <Icon name={KIND_ICON[source.kind]} size={16} />
                <span>
                  <strong>{source.label}</strong>
                  <small>{KIND_LABEL[source.kind]}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
      </GlassPanel>
    </aside>
  );
}
