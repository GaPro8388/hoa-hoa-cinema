import pg from "pg";
import assert from "node:assert/strict";
import { setup, ids, holdSql } from "./db-fixture.js";
import { createStore } from "../server/store.js";
import { execute } from "../shared/commands.js";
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
  const storeA = createStore({ databaseUrl: process.env.TEST_DATABASE_URL });
  let storeB;
  try {
    const state = await storeA.transaction();
    storeB = createStore({ databaseUrl: process.env.TEST_DATABASE_URL });
    await storeB.transaction();
    const show = state.shows.find((s) => s.startsAt > Date.now() + 86400000);
    const result = await Promise.allSettled(
      [storeA, storeB].map((store, i) =>
        store.transaction((s) =>
          execute(
            s,
            "hold",
            { showId: show.id, seats: ["D1"], requestId: `pg-${i}` },
            `guest-${i}`,
          ),
        ),
      ),
    );
    assert.equal(result.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal((await storeA.transaction()).bookings.length, 1);
    await assert.rejects(
      storeB.transaction((s) => {
        s.movies = [];
        throw new Error("rollback proof");
      }),
      /rollback proof/,
    );
    assert.equal((await storeA.transaction()).movies.length, 35);
    const grants = await admin.query(
      "SELECT has_table_privilege('anon','hhc_private.app_state','SELECT') AS anon, has_table_privilege('authenticated','hhc_private.app_state','SELECT') AS authenticated",
    );
    assert.equal(grants.rows[0].anon, false);
    assert.equal(grants.rows[0].authenticated, false);
    console.log(
      "PASS: Express PostgreSQL stores enforce cross-process seat locking, rollback and private table grants.",
    );
  } finally {
    await storeA.close();
    await storeB?.close();
  }
} finally {
  await Promise.all(clients.map((c) => c.end()));
  await admin.end();
}
