// The sweep for the test homes in one place (packages/sweep/src/homes.ts). One file per place so they run side by side.
import { sweepPlace } from './sweep-place.ts';

await sweepPlace('vancouver');
