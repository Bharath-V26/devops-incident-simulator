-- Make display names unique (case-insensitive) so two players can't share a
-- username — which otherwise shows duplicate names on the leaderboard.

-- 1) De-duplicate any existing collisions by suffixing the later ones.
WITH d AS (
  SELECT id,
         row_number() OVER (PARTITION BY lower(display_name) ORDER BY created_at, id) AS rn
  FROM users
)
UPDATE users u
SET display_name = left(u.display_name, 36) || '-' || d.rn
FROM d
WHERE u.id = d.id AND d.rn > 1;

-- 2) Enforce case-insensitive uniqueness going forward.
CREATE UNIQUE INDEX IF NOT EXISTS users_display_name_lower_uk
  ON users (lower(display_name));
