// Group C from the sweep (Dapo's review of c7cdd66): polish or judgement calls, not fixed, each written up in
// docs/after-launch.md under the same id. The sweep tests leave these failures out, and fail if an entry no longer
// matches anything (fixed, so take it off the list) or if a failure matches nothing here (a new problem).
import type { Failure } from './checks.ts';

export interface Known { id: string; title: string; match: (f: Failure) => boolean }

const is = (check: string, where: RegExp, detail: RegExp) => (f: Failure) => f.check === check && where.test(f.where) && detail.test(f.detail);

export const AFTER_LAUNCH: Known[] = [
  { id: 'C1', title: 'Task costs have no source', match: is('data', /^plan /, /^cost with no source$/) },
  { id: 'C2', title: 'Four My home rows have no typical life', match: is('data', /^(My home row|tracker My home)/, /no typical life/) },
  { id: 'C3', title: 'Hurricane wording where there is no hurricane risk', match: is('climate fit', /./, /^hurricane wording/) },
  { id: 'C4', title: '"Embers" in three explanations where wildfire is not a risk', match: is('climate fit', /./, /^wildfire wording.*embers/i) },
  { id: 'C5', title: '"Ice dams" in three explanations in Houston', match: is('climate fit', /./, /^ice dam wording/) },
  { id: 'C6', title: '"Snow removal" in the condo bylaws step in Miami', match: is('climate fit', /^PDF page/, /snow removal/) },
  { id: 'C7', title: '"Flooded basement" in the flood clean-up steps for homes without a basement', match: is('home fit', /after-flood$/, /^basement/) },
  { id: 'C8', title: '"Check the basement after heavy rain" for crawl space homes', match: is('home fit', /basement-after-heavy-rain$/, /^basement/) },
  { id: 'C9', title: '"Granules in downspouts" after a hailstorm for homes without gutters', match: is('home fit', /after-hailstorm$/, /^gutters/) },
  { id: 'C10', title: 'Furnace and boiler wording in three safety jobs for homes heated another way', match: is('home fit', /(heating-clearance|heating-vents-clear|heating-vents-after-snow)$/, /^(furnace|boiler)/) },
  { id: 'C11', title: 'Water lines job names the dishwasher for homes without one', match: is('home fit', /appliance-supply-lines$/, /^dishwasher/) },
  { id: 'C12', title: '"Valve in your basement floor" for crawl space homes', match: is('home fit', /backwater-valve-check$/, /^basement/) },
  { id: 'C13', title: '"Keep the window well clear" for homes without window wells', match: is('home fit', /basement-egress-check$/, /^window wells/) },
  { id: 'C14', title: '"Or the attic" in the carpenter ant steps for condos', match: is('home fit', /carpenter-ant-check$/, /^attic/) },
  { id: 'C15', title: 'Garage door step in door weatherstripping for homes without a garage', match: is('home fit', /door-weatherstripping$/, /^garage/) },
  { id: 'C16', title: '"And in the garage" in the extinguisher job for homes without a garage', match: is('home fit', /extinguisher-check$/, /^garage/) },
  { id: 'C17', title: '"In the basement" in the humid-season check for homes without one', match: is('home fit', /humid-season-humidity-check$/, /^basement/) },
  { id: 'C18', title: '"Window wells" in the spring melt short line for homes without them', match: is('home fit', /spring-melt-prep$/, /^window wells/) },
  { id: 'C19', title: '"Lower the humidifier" for homes without one', match: is('home fit', /winter-humidity-check$/, /^humidifier/) },
  { id: 'C20', title: 'Snow wording left in five jobs in Houston and Phoenix: the no-snow wording would drop freeze advice, or the job is a safety job', match: (f) => f.check === 'climate fit' && /^snow or meltwater wording/.test(f.detail) && /(houston|phoenix)-/.test(f.home) && /heat-pump-outdoor-clear|downspout-extensions|attic-inspect|heating-vents-clear|tree-check|outdoor unit|snow clearing|Brush them clear|vent through the wall|keep snow cleared|Dead branches/.test(`${f.where} ${f.detail}`) },
  { id: 'C21', title: 'Twice-yearly jobs less than three months apart', match: is('dates and labels', /^plan /, /^twice-yearly job only/) },
  { id: 'C22', title: "A condo's month notes talk about the outside of a house", match: is('home fit', /note$/, /^condo month note/) },
  { id: 'C23', title: '"Your furnace filter size" in Know your home for homes without a furnace', match: is('home fit', /^checklist record-model-numbers$/, /^furnace/) },
];

/** The failures nothing in group C explains: groups A and B. */
export function unexplained(fs: Failure[]): Failure[] {
  return fs.filter((f) => !AFTER_LAUNCH.some((k) => k.match(f)));
}
