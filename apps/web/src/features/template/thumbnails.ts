import type { ComponentType } from 'react';
import type { TemplateId } from '@resumegraph/core';
import { HarvardThumb } from './templates/harvard/HarvardThumb.js';
import { IvyThumb } from './templates/ivy/IvyThumb.js';
import { ClassicThumb } from './templates/classic/ClassicThumb.js';
import { CompactThumb } from './templates/compact/CompactThumb.js';
import { TimelineThumb } from './templates/timeline/TimelineThumb.js';
import { ModernThumb } from './templates/modern/ModernThumb.js';
import { StylishThumb } from './templates/stylish/StylishThumb.js';
import { CreativeThumb } from './templates/creative/CreativeThumb.js';
import { ContemporaryThumb } from './templates/contemporary/ContemporaryThumb.js';
import { DoubleColumnThumb } from './templates/double-column/DoubleColumnThumb.js';
import { DoubleColumnLogosThumb } from './templates/double-column-logos/DoubleColumnLogosThumb.js';
import { ElegantThumb } from './templates/elegant/ElegantThumb.js';
import { ElegantLogosThumb } from './templates/elegant-logos/ElegantLogosThumb.js';
import { PolishedThumb } from './templates/polished/PolishedThumb.js';
import { ExecutiveThumb } from './templates/executive/ExecutiveThumb.js';
import { MeridianThumb } from './templates/meridian/MeridianThumb.js';
import { CobaltThumb } from './templates/cobalt/CobaltThumb.js';
import { CrimsonThumb } from './templates/crimson/CrimsonThumb.js';
import { EngineerThumb } from './templates/engineer/EngineerThumb.js';
import { SplitThumb } from './templates/split/SplitThumb.js';
import { AcademicThumb } from './templates/academic/AcademicThumb.js';
import { AltaThumb } from './templates/alta/AltaThumb.js';
import { PrismThumb } from './templates/prism/PrismThumb.js';
import { HipsterThumb } from './templates/hipster/HipsterThumb.js';
import { ScholarThumb } from './templates/scholar/ScholarThumb.js';
import { PortraitThumb } from './templates/portrait/PortraitThumb.js';
import { CurveThumb } from './templates/curve/CurveThumb.js';

/**
 * A miniature per template, for the chooser.
 *
 * Deliberately **not** part of `registry.ts`. That map carries the Craft.js
 * documents and their resolvers, so importing it to draw a 5rem picture would
 * pull the whole editing machinery into the chooser — and would mean no test of
 * the chooser can run without standing up an `<Editor>`. That coupling is
 * exactly why the rail had no test of its own, and why two templates shipped
 * sharing one generic drawing.
 *
 * `Record<TemplateId, …>` makes the obligation total: a catalog entry with no
 * miniature is a type error, not a blank card found in review.
 */
export const TEMPLATE_THUMBS: Record<TemplateId, ComponentType> = {
  harvard: HarvardThumb,
  ivy: IvyThumb,
  classic: ClassicThumb,
  compact: CompactThumb,
  timeline: TimelineThumb,
  modern: ModernThumb,
  stylish: StylishThumb,
  creative: CreativeThumb,
  contemporary: ContemporaryThumb,
  'double-column': DoubleColumnThumb,
  'double-column-logos': DoubleColumnLogosThumb,
  elegant: ElegantThumb,
  'elegant-logos': ElegantLogosThumb,
  polished: PolishedThumb,
  executive: ExecutiveThumb,
  meridian: MeridianThumb,
  cobalt: CobaltThumb,
  crimson: CrimsonThumb,
  engineer: EngineerThumb,
  split: SplitThumb,
  academic: AcademicThumb,
  alta: AltaThumb,
  prism: PrismThumb,
  hipster: HipsterThumb,
  scholar: ScholarThumb,
  portrait: PortraitThumb,
  curve: CurveThumb,
};
