// Prints every scripted line as JSON (see collect.ts). Run through tools/vo/extract.sh.
import { collectLines } from './collect';
console.log(JSON.stringify(collectLines(), null, 1));
