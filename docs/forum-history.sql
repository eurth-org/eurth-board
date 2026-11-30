-- Community Board: the forum, week by week (one row per Monday).
-- Run in Data Explorer: https://eurth.org/admin/plugins/explorer
--   members      accounts that existed before that Monday (people only: no bots, no staged users)
--   writers_90d  members with at least one post in the 13 weeks before that Monday
--   posts_7d     posts in the week before that Monday
--   signups_7d   new accounts in the week before that Monday
-- The last row should be close to the board's numbers for this week (1,073 members on 30 November 2026).
-- If the query runs too long, pick a later start date.

-- [params]
-- date :from = 2016-01-04

WITH weeks AS (
  SELECT generate_series(
    date_trunc('week', CAST(:from AS date)),
    date_trunc('week', CURRENT_DATE),
    interval '1 week'
  )::date AS monday
),
people AS (
  SELECT created_at FROM users WHERE id > 0 AND NOT staged
),
real_posts AS (
  SELECT p.user_id, date_trunc('week', p.created_at)::date AS wk
  FROM posts p
  JOIN topics t ON t.id = p.topic_id
  WHERE p.user_id > 0
    AND p.deleted_at IS NULL
    AND p.post_type = 1
    AND t.deleted_at IS NULL
    AND t.archetype = 'regular'
),
user_weeks AS (SELECT DISTINCT user_id, wk FROM real_posts),
post_weeks AS (SELECT wk, COUNT(*) AS n FROM real_posts GROUP BY wk)
SELECT
  w.monday,
  (SELECT COUNT(*) FROM people u WHERE u.created_at < w.monday) AS members,
  (SELECT COUNT(DISTINCT uw.user_id) FROM user_weeks uw WHERE uw.wk >= w.monday - 91 AND uw.wk < w.monday) AS writers_90d,
  COALESCE((SELECT pw.n FROM post_weeks pw WHERE pw.wk = w.monday - 7), 0) AS posts_7d,
  (SELECT COUNT(*) FROM people u WHERE u.created_at >= w.monday - 7 AND u.created_at < w.monday) AS signups_7d
FROM weeks w
ORDER BY w.monday
