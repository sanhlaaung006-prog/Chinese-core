// Invalid state jumps, and the rule that a cleared hold never becomes a listing.
import { canTransition, whyNot, TRANSITIONS, TERMINAL } from '../src/core/states.mjs';

let pass = 0;
const fails = [];
const ok = (n, c, d = '') => {
  if (c) { pass++; } else { fails.push(n); console.log(`  FAIL  ${n}  ${d}`); }
};
const eq = (n, a, b) => ok(n, a === b, `got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

console.log('state machine');

// --- the legal path ----------------------------------------------------------
ok('draft -> inspection', canTransition('draft', 'inspection'));
ok('draft -> held', canTransition('draft', 'held'));
ok('held -> inspection (a person approved)', canTransition('held', 'inspection'));
ok('held -> rejected', canTransition('held', 'rejected'));
ok('inspection -> listed', canTransition('inspection', 'listed'));
ok('listed -> reserved', canTransition('listed', 'reserved'));
ok('reserved -> sold', canTransition('reserved', 'sold'));
ok('reserved -> listed (buyer backed out)', canTransition('reserved', 'listed'));

// --- the jumps that must not exist -------------------------------------------
ok('draft -> listed is refused (no inspection shortcut)', !canTransition('draft', 'listed'));
ok('held -> listed is refused (a cleared hold is not a checked phone)', !canTransition('held', 'listed'));
ok('inspection -> sold is refused', !canTransition('inspection', 'sold'));
ok('listed -> inspection is refused (would re-enter the queue)', !canTransition('listed', 'inspection'));
eq('sold is terminal', canTransition('sold', 'listed'), false);
eq('rejected is terminal', canTransition('rejected', 'held'), false);
eq('sold cannot go anywhere', TRANSITIONS.sold.length, 0);
ok('TERMINAL contains sold and rejected', TERMINAL.has('sold') && TERMINAL.has('rejected'));

// --- unknown input -----------------------------------------------------------
eq('an invented status has no transitions', canTransition('banana', 'listed'), false);
eq('an undefined target is refused', canTransition('draft', undefined), false);
eq('a null target is refused', canTransition('draft', null), false);

// --- explanations are usable ------------------------------------------------
ok('whyNot explains a blocked jump', /inspection/.test(whyNot('draft', 'listed')));
ok('whyNot says a terminal state is final', /final/.test(whyNot('sold', 'listed')));
eq('whyNot returns null when allowed', whyNot('draft', 'inspection'), null);
ok('whyNot names an unknown status', /not a known status/.test(whyNot('banana', 'listed')));

// --- every state appears somewhere ------------------------------------------
const allTargets = new Set(Object.values(TRANSITIONS).flat());
for (const state of Object.keys(TRANSITIONS))
  ok(`${state} is reachable or is the entry state`, state === 'draft' || allTargets.has(state));

// --- no state can transition to itself --------------------------------------
let selfLoops = 0;
for (const [from, tos] of Object.entries(TRANSITIONS)) if (tos.includes(from)) selfLoops++;
eq('no state transitions to itself', selfLoops, 0);

console.log(`\n${pass} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
