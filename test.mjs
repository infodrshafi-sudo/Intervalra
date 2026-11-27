// ESM-compatible entry point for the maintained clinical regression suite.
// The project intentionally uses classic scripts so index.html also works from file://.
import { spawnSync } from 'node:child_process';
const result = spawnSync(process.execPath, ['test.cjs'], { stdio: 'inherit' });
process.exit(result.status ?? 1);
