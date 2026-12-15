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
import { LedgerThumb } from './templates/ledger/LedgerThumb.js';
import { TerminalThumb } from './templates/terminal/TerminalThumb.js';
import { PosterThumb } from './templates/poster/PosterThumb.js';
import { TilesThumb } from './templates/tiles/TilesThumb.js';
import { RegentThumb } from './templates/regent/RegentThumb.js';
import { GazetteThumb } from './templates/gazette/GazetteThumb.js';
import { SandstoneThumb } from './templates/sandstone/SandstoneThumb.js';
import { ClinicThumb } from './templates/clinic/ClinicThumb.js';
import { IndexGridThumb } from './templates/index-grid/IndexGridThumb.js';
import { FacetThumb } from './templates/facet/FacetThumb.js';
import { NordThumb } from './templates/nord/NordThumb.js';
import { AtelierThumb } from './templates/atelier/AtelierThumb.js';
import { BlueprintThumb } from './templates/blueprint/BlueprintThumb.js';
import { RibbonThumb } from './templates/ribbon/RibbonThumb.js';
import { KeystoneThumb } from './templates/keystone/KeystoneThumb.js';
import { MarkerThumb } from './templates/marker/MarkerThumb.js';
import { PlateThumb } from './templates/plate/PlateThumb.js';
import { AuroraThumb } from './templates/aurora/AuroraThumb.js';
import { ForgeThumb } from './templates/forge/ForgeThumb.js';
import { BistroThumb } from './templates/bistro/BistroThumb.js';
import { MatrixThumb } from './templates/matrix/MatrixThumb.js';
import { CampusThumb } from './templates/campus/CampusThumb.js';
import { CivicThumb } from './templates/civic/CivicThumb.js';
import { DuoThumb } from './templates/duo/DuoThumb.js';
import { FrameThumb } from './templates/frame/FrameThumb.js';
import { HaloThumb } from './templates/halo/HaloThumb.js';
import { ReelThumb } from './templates/reel/ReelThumb.js';
import { FernThumb } from './templates/fern/FernThumb.js';
import { BalanceThumb } from './templates/balance/BalanceThumb.js';
import { PassportThumb } from './templates/passport/PassportThumb.js';
import { BlockThumb } from './templates/block/BlockThumb.js';
import { LabThumb } from './templates/lab/LabThumb.js';
import { HavenThumb } from './templates/haven/HavenThumb.js';
import { FoldThumb } from './templates/fold/FoldThumb.js';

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
  ledger: LedgerThumb,
  terminal: TerminalThumb,
  poster: PosterThumb,
  tiles: TilesThumb,
  regent: RegentThumb,
  gazette: GazetteThumb,
  sandstone: SandstoneThumb,
  clinic: ClinicThumb,
  'index-grid': IndexGridThumb,
  facet: FacetThumb,
  nord: NordThumb,
  atelier: AtelierThumb,
  blueprint: BlueprintThumb,
  ribbon: RibbonThumb,
  keystone: KeystoneThumb,
  marker: MarkerThumb,
  plate: PlateThumb,
  aurora: AuroraThumb,
  forge: ForgeThumb,
  bistro: BistroThumb,
  matrix: MatrixThumb,
  campus: CampusThumb,
  civic: CivicThumb,
  duo: DuoThumb,
  frame: FrameThumb,
  halo: HaloThumb,
  reel: ReelThumb,
  fern: FernThumb,
  balance: BalanceThumb,
  passport: PassportThumb,
  block: BlockThumb,
  lab: LabThumb,
  haven: HavenThumb,
  fold: FoldThumb,
};
