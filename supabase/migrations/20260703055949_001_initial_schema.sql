/*
# English Learning App Schema

1. New Tables
- `profiles` - User profiles extending auth.users
  - `id` (uuid, primary key, references auth.users)
  - `full_name` (text)
  - `avatar_url` (text)
  - `created_at` (timestamp)
  - `updated_at` (timestamp)

- `reading_passages` - Pre-loaded reading passages for reading aloud exercises
  - `id` (uuid, primary key)
  - `title` (text)
  - `content` (text, the passage text)
  - `difficulty` (text: beginner, intermediate, advanced)
  - `category` (text, e.g., news, story, conversation)
  - `created_at` (timestamp)

- `sessions` - Practice sessions (conversation or reading)
  - `id` (uuid, primary key)
  - `user_id` (uuid, references auth.users, defaults to auth.uid())
  - `type` (text: conversation or reading)
  - `topic` (text, conversation topic or passage id)
  - `duration` (integer, seconds)
  - `transcript` (text, full transcript of session)
  - `audio_url` (text, optional stored audio)
  - `created_at` (timestamp)

- `feedback` - AI-generated feedback for sessions
  - `id` (uuid, primary key)
  - `session_id` (uuid, references sessions)
  - `user_id` (uuid, references auth.users, defaults to auth.uid())
  - `type` (text: pronunciation, grammar, vocabulary, fluency)
  - `text_segment` (text, the specific text being analyzed)
  - `issue` (text, description of the issue)
  - `suggestion` (text, improvement suggestion)
  - `severity` (text: low, medium, high)
  - `created_at` (timestamp)

- `progress_metrics` - Daily/hourly aggregated metrics for trend tracking
  - `id` (uuid, primary key)
  - `user_id` (uuid, references auth.users, defaults to auth.uid())
  - `metric_type` (text: pronunciation, grammar, vocabulary, fluency, overall)
  - `value` (numeric, score 0-100)
  - `recorded_at` (timestamp)

2. Security
- Enable RLS on all tables
- Owner-scoped policies for profiles, sessions, feedback, progress_metrics
- Public read for reading_passages (all users can access passages)

3. Notes
- user_id columns default to auth.uid() to support client inserts
- CASCADE deletes ensure data cleanup when users are deleted
*/

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Reading passages (public data)
CREATE TABLE IF NOT EXISTS reading_passages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  difficulty text NOT NULL DEFAULT 'intermediate',
  category text NOT NULL DEFAULT 'general',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE reading_passages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_passages" ON reading_passages;
CREATE POLICY "read_passages" ON reading_passages FOR SELECT
  TO authenticated USING (true);

-- Sessions table
CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('conversation', 'reading')),
  topic text,
  passage_id uuid REFERENCES reading_passages(id) ON DELETE SET NULL,
  duration integer DEFAULT 0,
  transcript text,
  audio_url text,
  overall_score numeric DEFAULT 0,
  pronunciation_score numeric DEFAULT 0,
  grammar_score numeric DEFAULT 0,
  vocabulary_score numeric DEFAULT 0,
  fluency_score numeric DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_created_at ON sessions(created_at DESC);

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_sessions" ON sessions;
CREATE POLICY "select_own_sessions" ON sessions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_sessions" ON sessions;
CREATE POLICY "insert_own_sessions" ON sessions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_sessions" ON sessions;
CREATE POLICY "update_own_sessions" ON sessions FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_sessions" ON sessions;
CREATE POLICY "delete_own_sessions" ON sessions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Feedback table
CREATE TABLE IF NOT EXISTS feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('pronunciation', 'grammar', 'vocabulary', 'fluency')),
  text_segment text,
  issue text,
  suggestion text,
  severity text DEFAULT 'low' CHECK (severity IN ('low', 'medium', 'high')),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_feedback_session_id ON feedback(session_id);
CREATE INDEX IF NOT EXISTS idx_feedback_user_id ON feedback(user_id);

ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_feedback" ON feedback;
CREATE POLICY "select_own_feedback" ON feedback FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_feedback" ON feedback;
CREATE POLICY "insert_own_feedback" ON feedback FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_feedback" ON feedback;
CREATE POLICY "delete_own_feedback" ON feedback FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Progress metrics table
CREATE TABLE IF NOT EXISTS progress_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  metric_type text NOT NULL CHECK (metric_type IN ('pronunciation', 'grammar', 'vocabulary', 'fluency', 'overall')),
  value numeric NOT NULL CHECK (value >= 0 AND value <= 100),
  recorded_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_progress_user_id ON progress_metrics(user_id);
CREATE INDEX IF NOT EXISTS idx_progress_recorded_at ON progress_metrics(recorded_at DESC);

ALTER TABLE progress_metrics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_metrics" ON progress_metrics;
CREATE POLICY "select_own_metrics" ON progress_metrics FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_metrics" ON progress_metrics;
CREATE POLICY "insert_own_metrics" ON progress_metrics FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

-- Insert some sample reading passages
INSERT INTO reading_passages (title, content, difficulty, category) VALUES
('A Morning Walk', 'The sun was just beginning to rise as Sarah stepped outside. The air was crisp and fresh, filled with the scent of dew-covered grass. She walked along the familiar path through the park, enjoying the peaceful atmosphere of the early morning.', 'beginner', 'story'),
('The Importance of Communication', 'Effective communication is essential in both personal and professional relationships. It involves not only speaking clearly but also listening actively. When we communicate well, we build stronger connections and avoid misunderstandings that can lead to conflict.', 'intermediate', 'conversation'),
('Technology and Society', 'The rapid advancement of technology has fundamentally transformed the way we live, work, and interact with one another. From smartphones to artificial intelligence, these innovations have created unprecedented opportunities while also raising important questions about privacy, employment, and human connection.', 'advanced', 'news'),
('Exploring New Places', 'Travel opens our minds to new perspectives. When we visit different cities and countries, we experience unique cultures, try unfamiliar foods, and meet people whose lives are vastly different from our own. These experiences help us grow and understand the world better.', 'intermediate', 'story'),
('Healthy Living', 'Maintaining a healthy lifestyle requires balance between exercise, nutrition, and rest. Regular physical activity strengthens our bodies and improves our mood. Eating nutritious foods provides the energy we need to function throughout the day.', 'beginner', 'conversation')
ON CONFLICT DO NOTHING;