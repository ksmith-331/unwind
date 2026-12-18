begin;

select extensions.no_plan();

insert into auth.users (id, aud, role, email)
values
  ('00000000-0000-0000-0000-00000000f801', 'authenticated', 'authenticated', 'stats-user-a@example.invalid'),
  ('00000000-0000-0000-0000-00000000f802', 'authenticated', 'authenticated', 'stats-user-b@example.invalid'),
  ('00000000-0000-0000-0000-00000000f803', 'authenticated', 'authenticated', 'stats-streak@example.invalid');

insert into public.profiles (id, username)
values
  ('00000000-0000-0000-0000-00000000f801', 'stats-user-a'),
  ('00000000-0000-0000-0000-00000000f802', 'stats-user-b'),
  ('00000000-0000-0000-0000-00000000f803', 'stats-streak-user');

insert into public.user_stats (user_id, daily_streak, longest_streak, last_activity_date)
values
  ('00000000-0000-0000-0000-00000000f801', 3, 5, '2026-12-01'),
  ('00000000-0000-0000-0000-00000000f802', 2, 4, '2026-12-01'),
  ('00000000-0000-0000-0000-00000000f803', 0, 3, null);

insert into public.project_types (id, name)
values
  ('00000000-0000-0000-0000-00000000f811', 'stats-type-a'),
  ('00000000-0000-0000-0000-00000000f812', 'stats-type-b'),
  ('00000000-0000-0000-0000-00000000f813', 'stats-type-c');

insert into public.patterns (
  id,
  project_type_id,
  name,
  created_by,
  publication_status,
  visibility,
  archived_at
)
values
  ('00000000-0000-0000-0000-00000000f821', '00000000-0000-0000-0000-00000000f811', 'stats-pattern-a1', '00000000-0000-0000-0000-00000000f801', 'PUBLISHED', 'PUBLIC', null),
  ('00000000-0000-0000-0000-00000000f822', '00000000-0000-0000-0000-00000000f812', 'stats-pattern-a2-archived', '00000000-0000-0000-0000-00000000f801', 'PUBLISHED', 'PUBLIC', '2026-12-10 00:00:00+00'),
  ('00000000-0000-0000-0000-00000000f823', '00000000-0000-0000-0000-00000000f813', 'stats-pattern-b1', '00000000-0000-0000-0000-00000000f802', 'PUBLISHED', 'PUBLIC', null);

insert into public.tutorials (
  id,
  project_type_id,
  name,
  created_by,
  publication_status,
  visibility,
  archived_at
)
values
  ('00000000-0000-0000-0000-00000000f831', '00000000-0000-0000-0000-00000000f811', 'stats-tutorial-a1', '00000000-0000-0000-0000-00000000f801', 'PUBLISHED', 'PUBLIC', null),
  ('00000000-0000-0000-0000-00000000f832', '00000000-0000-0000-0000-00000000f813', 'stats-tutorial-a2-archived', '00000000-0000-0000-0000-00000000f801', 'PUBLISHED', 'PUBLIC', '2026-12-11 00:00:00+00'),
  ('00000000-0000-0000-0000-00000000f833', '00000000-0000-0000-0000-00000000f813', 'stats-tutorial-b1', '00000000-0000-0000-0000-00000000f802', 'PUBLISHED', 'PUBLIC', null);

insert into public.reviews (id, user_id, pattern_id, rating)
values
  ('00000000-0000-0000-0000-00000000f841', '00000000-0000-0000-0000-00000000f801', '00000000-0000-0000-0000-00000000f821', 5),
  ('00000000-0000-0000-0000-00000000f842', '00000000-0000-0000-0000-00000000f801', '00000000-0000-0000-0000-00000000f822', 4),
  ('00000000-0000-0000-0000-00000000f843', '00000000-0000-0000-0000-00000000f802', '00000000-0000-0000-0000-00000000f823', 4);

insert into public.inventory_items (id, user_id, name)
values
  ('00000000-0000-0000-0000-00000000f851', '00000000-0000-0000-0000-00000000f801', 'stats-material-a1'),
  ('00000000-0000-0000-0000-00000000f852', '00000000-0000-0000-0000-00000000f801', 'stats-material-a2'),
  ('00000000-0000-0000-0000-00000000f853', '00000000-0000-0000-0000-00000000f802', 'stats-material-b1');

insert into public.history_items (
  id,
  user_id,
  pattern_id,
  tutorial_id,
  status,
  started_at,
  ended_at,
  completed_at
)
values
  ('00000000-0000-0000-0000-00000000f861', '00000000-0000-0000-0000-00000000f801', '00000000-0000-0000-0000-00000000f821', null, 'COMPLETED', '2026-12-01 10:00:00+00', '2026-12-01 11:00:00+00', '2026-12-01 11:00:00+00'),
  ('00000000-0000-0000-0000-00000000f862', '00000000-0000-0000-0000-00000000f801', '00000000-0000-0000-0000-00000000f822', null, 'COMPLETED', '2026-12-02 10:00:00+00', '2026-12-02 11:00:00+00', '2026-12-02 11:00:00+00'),
  ('00000000-0000-0000-0000-00000000f863', '00000000-0000-0000-0000-00000000f801', null, '00000000-0000-0000-0000-00000000f831', 'COMPLETED', '2026-12-03 10:00:00+00', '2026-12-03 11:00:00+00', '2026-12-03 11:00:00+00'),
  ('00000000-0000-0000-0000-00000000f864', '00000000-0000-0000-0000-00000000f801', null, '00000000-0000-0000-0000-00000000f832', 'COMPLETED', '2026-12-04 10:00:00+00', '2026-12-04 11:00:00+00', '2026-12-04 11:00:00+00'),
  ('00000000-0000-0000-0000-00000000f865', '00000000-0000-0000-0000-00000000f801', '00000000-0000-0000-0000-00000000f821', null, 'ABANDONED', '2026-12-05 10:00:00+00', '2026-12-05 10:30:00+00', null),
  ('00000000-0000-0000-0000-00000000f866', '00000000-0000-0000-0000-00000000f801', null, '00000000-0000-0000-0000-00000000f831', 'IN_PROGRESS', '2026-12-06 10:00:00+00', null, null),
  ('00000000-0000-0000-0000-00000000f867', '00000000-0000-0000-0000-00000000f802', '00000000-0000-0000-0000-00000000f823', null, 'COMPLETED', '2026-12-01 10:00:00+00', '2026-12-01 11:00:00+00', '2026-12-01 11:00:00+00'),
  ('00000000-0000-0000-0000-00000000f868', '00000000-0000-0000-0000-00000000f801', '00000000-0000-0000-0000-00000000f821', null, 'COMPLETED', '2026-12-07 10:00:00+00', '2026-12-07 11:00:00+00', '2026-12-07 11:00:00+00');

select extensions.ok(
  has_function_privilege('authenticated', 'public.get_user_statistics()', 'execute')
    and has_function_privilege('authenticated', 'public.record_daily_activity(text)', 'execute')
    and not has_function_privilege('anon', 'public.get_user_statistics()', 'execute')
    and not has_function_privilege('anon', 'public.record_daily_activity(text)', 'execute'),
  'statistics RPCs are executable by authenticated users and blocked for anon'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000f801', true);

select extensions.is(
  (public.get_user_statistics() ->> 'projects_completed')::integer,
  3,
  'Patterns Completed counts only completed pattern occurrences, including archived and repeated completions'
);

select extensions.is(
  (public.get_user_statistics() ->> 'patterns_created')::integer,
  2,
  'Patterns Created counts content rows owned by the authenticated user'
);

select extensions.is(
  (public.get_user_statistics() ->> 'tutorials_created')::integer,
  2,
  'Tutorials Created counts content rows owned by the authenticated user'
);

select extensions.is(
  (public.get_user_statistics() ->> 'tutorials_completed')::integer,
  2,
  'Tutorials Completed counts only completed tutorial occurrences'
);

select extensions.ok(
  (public.get_user_statistics() ->> 'projects_completed')::integer = 3
    and (public.get_user_statistics() ->> 'tutorials_completed')::integer = 2,
  'completed tutorials do not increase Patterns Completed and remain counted in Tutorials Completed'
);

select extensions.is(
  (public.get_user_statistics() ->> 'reviews_created')::integer,
  2,
  'Reviews Created counts authored reviews'
);

select extensions.is(
  (public.get_user_statistics() ->> 'materials_logged')::integer,
  2,
  'Materials Logged counts owned inventory items'
);

select extensions.is(
  (public.get_user_statistics() ->> 'project_types_completed')::integer,
  3,
  'Project Types Completed counts distinct top-level project types across completed Pattern and Tutorial history'
);

select extensions.ok(
  (public.get_user_statistics() ->> 'daily_streak')::integer = 3
    and (public.get_user_statistics() ->> 'longest_streak')::integer = 5,
  'statistics payload includes current streak values from user_stats'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000f802', true);

select extensions.is(
  (public.get_user_statistics() ->> 'projects_completed')::integer,
  1,
  'statistics are isolated by authenticated user'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000f803', true);

select public.record_daily_activity('UTC');

select extensions.ok(
  (
    select daily_streak = 1
      and longest_streak = 3
      and last_activity_date = (current_timestamp at time zone 'UTC')::date
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-00000000f803'
  ),
  'first activity initializes daily_streak to 1 without decreasing longest_streak'
);

select public.record_daily_activity('UTC');

select extensions.ok(
  (
    select daily_streak = 1
      and longest_streak = 3
      and last_activity_date = (current_timestamp at time zone 'UTC')::date
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-00000000f803'
  ),
  'same-day activity does not increment streak again'
);

reset role;
set local role postgres;

update public.user_stats
set
  daily_streak = 4,
  longest_streak = 6,
  last_activity_date = (current_timestamp at time zone 'UTC')::date - 1
where user_id = '00000000-0000-0000-0000-00000000f803';

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000f803', true);

select public.record_daily_activity('UTC');

select extensions.ok(
  (
    select daily_streak = 5
      and longest_streak = 6
      and last_activity_date = (current_timestamp at time zone 'UTC')::date
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-00000000f803'
  ),
  'yesterday activity increments the current streak by one'
);

reset role;
set local role postgres;

update public.user_stats
set
  daily_streak = 9,
  longest_streak = 10,
  last_activity_date = (current_timestamp at time zone 'UTC')::date - 3
where user_id = '00000000-0000-0000-0000-00000000f803';

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000f803', true);

select public.record_daily_activity('UTC');

select extensions.ok(
  (
    select daily_streak = 1
      and longest_streak = 10
      and last_activity_date = (current_timestamp at time zone 'UTC')::date
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-00000000f803'
  ),
  'a missed day resets current streak while preserving longest streak'
);

reset role;
set local role postgres;

update public.user_stats
set
  daily_streak = 2,
  longest_streak = 2,
  last_activity_date = (current_timestamp at time zone 'UTC')::date - 1
where user_id = '00000000-0000-0000-0000-00000000f803';

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000f803', true);

select public.record_daily_activity('UTC');
select public.record_daily_activity('UTC');

select extensions.ok(
  (
    select daily_streak = 3
      and longest_streak = 3
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-00000000f803'
  ),
  'repeated same-day calls cannot double-increment daily streak'
);

select extensions.throws_ok(
  $$select public.record_daily_activity('Not/A_Real_Time_Zone')$$,
  '22023',
  'A valid IANA time zone is required',
  'invalid time zones are rejected'
);

select extensions.is(
  (timestamptz '2026-03-08 06:30:00+00' at time zone 'America/New_York')::date,
  '2026-03-08'::date,
  'deterministic daylight-saving boundary conversion yields the expected local date'
);

select extensions.is(
  (timestamptz '2026-01-01 23:30:00+00' at time zone 'Asia/Tokyo')::date,
  '2026-01-02'::date,
  'deterministic midnight boundary conversion yields the expected next-day local date'
);

reset role;
set local role anon;

select extensions.throws_ok(
  $$select public.get_user_statistics()$$,
  '42501',
  'permission denied for function get_user_statistics',
  'unauthenticated callers cannot load statistics'
);

select extensions.throws_ok(
  $$select public.record_daily_activity('UTC')$$,
  '42501',
  'permission denied for function record_daily_activity',
  'unauthenticated callers cannot record activity'
);

select * from extensions.finish();

rollback;
