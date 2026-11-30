-- Synthetic catalog only; run once in a dedicated Group 7 project after migrations.
begin;
insert into public.movies(id,title,duration_minutes,age_rating) values ('10000000-0000-4000-8000-000000000001','Phía sau bình minh',128,'T13');
insert into public.rooms(id,name) values ('20000000-0000-4000-8000-000000000001','Phòng 01 · Laser');
insert into public.seats(room_id,label,surcharge)
select '20000000-0000-4000-8000-000000000001', r || n, case when r in ('D','E') then 20000 else 0 end
from unnest(array['A','B','C','D','E','F']) r cross join generate_series(1,8) n;
insert into public.showtimes(movie_id,room_id,starts_at,base_price)
select '10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001',date_trunc('day',now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh' + interval '1 day 20 hours',90000;
commit;
