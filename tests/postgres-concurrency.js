import pg from "pg";
import assert from "node:assert/strict";
import { setup, ids, holdSql } from "./db-fixture.js";
if (!process.env.TEST_DATABASE_URL)
  throw new Error(
    "TEST_DATABASE_URL must point to a disposable, empty test database.",
  );
const admin = new pg.Client({
  connectionString: process.env.TEST_DATABASE_URL,
});
const clients = [
  new pg.Client({ connectionString: process.env.TEST_DATABASE_URL }),
  new pg.Client({ connectionString: process.env.TEST_DATABASE_URL }),
];
try {
  await admin.connect();
  await setup({ exec: (sql) => admin.query(sql) });
  await Promise.all(
    clients.map(async (c, i) => {
      await c.connect();
      await c.query(
        `set request.jwt.claim.sub='${i ? ids.bob : ids.alice}'; set role authenticated`,
      );
    }),
  );
  // Separate sessions race on exactly the same showtime and seat.
  const results = await Promise.allSettled(
    clients.map((c) => c.query(holdSql())),
  );
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.match(
    results.find((r) => r.status === "rejected").reason.message,
    /seat_unavailable/,
  );
  assert.equal(
    Number(
      (await admin.query("select count(*) from public.seat_claims")).rows[0]
        .count,
    ),
    1,
  );
  console.log(
    "PASS: PostgreSQL concurrent sessions produce exactly one seat owner.",
  );
} finally {
  await Promise.all(clients.map((c) => c.end()));
  await admin.end();
}
