import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { ids, setup, holdSql } from "./db-fixture.js";
test("actual migration: auth, RLS, grants, price, ownership, expiry, cancellation and idempotency", async () => {
  const db = new PGlite();
  try {
    await setup(db);
    const asUser = async (id = ids.alice) => {
      await db.exec(
        `reset role; set request.jwt.claim.sub='${id}'; set role authenticated;`,
      );
    };
    await db.exec("set role anon");
    await assert.rejects(db.query(holdSql()), /permission denied/);
    await assert.rejects(
      db.query("select * from public.bookings"),
      /permission denied/,
    );
    await asUser("");
    await assert.rejects(db.query(holdSql()), /authentication_required/);
    await asUser();
    await assert.rejects(
      db.query(
        `insert into public.movies(title,duration_minutes,age_rating) values('bad',90,'P')`,
      ),
      /row-level security/,
    );
    await assert.rejects(
      db.query("select * from private.admins"),
      /permission denied/,
    );
    await assert.rejects(
      db.query("delete from public.bookings"),
      /permission denied/,
    );
    await assert.rejects(db.query(holdSql(ids.wrong)), /invalid_room_seats/);
    await assert.rejects(
      db.query(
        `select public.hold_seats('${ids.show}',array['${ids.seat}','${ids.seat}']::uuid[],'${ids.req}')`,
      ),
      /invalid_seats/,
    );
    const booking = (await db.query(holdSql(ids.vip))).rows[0].id;
    assert.equal(
      (await db.query("select total from public.bookings")).rows[0].total,
      95000,
    );
    assert.equal((await db.query(holdSql(ids.vip))).rows[0].id, booking);
    await assert.rejects(db.query(holdSql(ids.seat)), /idempotency_mismatch/);
    await assert.rejects(
      db.query(`select public.confirm_demo_booking('${booking}')`),
      /demo_checkout_disabled/,
    );
    await db.exec(
      "reset role; update private.settings set demo_checkout=true;",
    );
    await asUser(ids.bob);
    assert.equal(
      (await db.query("select * from public.bookings")).rows.length,
      0,
    );
    assert.equal(
      (await db.query("select * from public.booking_seats")).rows.length,
      0,
    );
    await assert.rejects(
      db.query(`select public.confirm_demo_booking('${booking}')`),
      /booking_not_found/,
    );
    await assert.rejects(
      db.query(`select public.cancel_hold('${booking}')`),
      /booking_not_found/,
    );
    await assert.rejects(db.query(holdSql(ids.vip)), /seat_unavailable/);
    assert.equal(
      (await db.query(`select * from public.occupied_seats('${ids.show}')`))
        .rows.length,
      1,
    );
    await asUser();
    await db.query(`select public.confirm_demo_booking('${booking}')`);
    await db.query(`select public.confirm_demo_booking('${booking}')`);
    assert.equal(
      (await db.query("select payment_mode from public.bookings")).rows[0]
        .payment_mode,
      "simulated",
    );
    await assert.rejects(
      db.query(`select public.cancel_hold('${booking}')`),
      /not_held/,
    );
    const other = (
      await db.query(holdSql(ids.seat, "50000000-0000-4000-8000-000000000002"))
    ).rows[0].id;
    await db.exec(
      `reset role; update public.bookings set expires_at=now()-interval '1 second' where id='${other}';`,
    );
    await asUser();
    await assert.rejects(
      db.query(`select public.confirm_demo_booking('${other}')`),
      /hold_expired/,
    );
    await asUser(ids.bob);
    const reclaimed = (await db.query(holdSql())).rows[0].id;
    await db.query(`select public.cancel_hold('${reclaimed}')`);
    assert.equal(
      (await db.query(`select * from public.occupied_seats('${ids.show}')`))
        .rows.length,
      1,
    );
    await db.exec(
      `reset role; insert into private.admins values('${ids.alice}')`,
    );
    await asUser();
    await db.query(`insert into public.rooms(name) values('Admin room')`);
  } finally {
    await db.close();
  }
});
