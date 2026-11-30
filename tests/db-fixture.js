import { readFile } from "node:fs/promises";
export const ids = {
  alice: "a0000000-0000-4000-8000-000000000001",
  bob: "b0000000-0000-4000-8000-000000000001",
  show: "30000000-0000-4000-8000-000000000001",
  seat: "40000000-0000-4000-8000-000000000001",
  vip: "40000000-0000-4000-8000-000000000002",
  wrong: "40000000-0000-4000-8000-000000000003",
  req: "50000000-0000-4000-8000-000000000001",
};
export async function setup(db) {
  await db.exec(
    `create role anon nologin; create role authenticated nologin; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth to anon,authenticated; grant execute on function auth.uid() to anon,authenticated; insert into auth.users values ('${ids.alice}'),('${ids.bob}');`,
  );
  await db.exec(
    await readFile(
      new URL(
        "../supabase/migrations/202611300001_booking.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  await db.exec(
    `insert into public.movies(id,title,duration_minutes,age_rating) values ('10000000-0000-4000-8000-000000000001','Test',120,'P'); insert into public.rooms(id,name) values ('20000000-0000-4000-8000-000000000001','Room'),('20000000-0000-4000-8000-000000000002','Other'); insert into public.seats(id,room_id,label,surcharge) values ('${ids.seat}','20000000-0000-4000-8000-000000000001','A1',0),('${ids.vip}','20000000-0000-4000-8000-000000000001','D1',20000),('${ids.wrong}','20000000-0000-4000-8000-000000000002','A1',0); insert into public.showtimes(id,movie_id,room_id,starts_at,base_price) values ('${ids.show}','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001',now()+interval '1 day',75000);`,
  );
}
export const holdSql = (seat = ids.seat, req = ids.req) =>
  `select public.hold_seats('${ids.show}',array['${seat}']::uuid[],'${req}') as id`;
