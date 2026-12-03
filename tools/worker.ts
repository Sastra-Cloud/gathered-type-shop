import { runJobs } from "../src/server/jobs";
import { pool } from "../src/server/db";
console.log(await runJobs());
await pool.end();
