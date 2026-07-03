/*
# Enhanced Learning Features Schema

1. New Tables
- `interview_questions` - Common interview questions with model answers
  - `id` (uuid, primary key)
  - `category` (text: general, behavioral, technical, situational)
  - `question` (text)
  - `model_answer` (text)
  - `tips` (text array)
  - `difficulty` (text: beginner, intermediate, advanced)
  - `created_at` (timestamp)

- `vocabulary_words` - Words for vocabulary building
  - `id` (uuid, primary key)
  - `word` (text)
  - `definition` (text)
  - `example_sentence` (text)
  - `phonetic` (text, IPA notation)
  - `part_of_speech` (text)
  - `difficulty` (text)
  - `category` (text)
  - `created_at` (timestamp)

- `saved_words` - User's saved vocabulary words
  - `id` (uuid, primary key)
  - `user_id` (uuid, references auth.users)
  - `word_id` (uuid, references vocabulary_words)
  - `mastery_level` (integer 0-5)
  - `notes` (text)
  - `created_at` (timestamp)

- `common_phrases` - Phrases and idioms
  - `id` (uuid, primary key)
  - `phrase` (text)
  - `meaning` (text)
  - `example` (text)
  - `category` (text: idiom, phrasal_verb, collocation, expression)
  - `usage_context` (text)
  - `created_at` (timestamp)

- `speaking_tips` - Educational content
  - `id` (uuid, primary key)
  - `title` (text)
  - `content` (text)
  - `category` (text: pronunciation, grammar, fluency, confidence, interview)
  - `video_url` (text, optional)
  - `order_index` (integer)
  - `created_at` (timestamp)

2. Security
- Enable RLS on all tables
- Public read for interview_questions, vocabulary_words, common_phrases, speaking_tips
- Owner-scoped policies for saved_words

3. Notes
- All learning content tables are publicly readable
- saved_words is user-specific for tracking progress
*/

-- Interview questions table
CREATE TABLE IF NOT EXISTS interview_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('general', 'behavioral', 'technical', 'situational', 'introduction')),
  question text NOT NULL,
  model_answer text NOT NULL,
  tips text[] DEFAULT '{}',
  difficulty text NOT NULL DEFAULT 'intermediate',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE interview_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_interview_questions" ON interview_questions;
CREATE POLICY "read_interview_questions" ON interview_questions FOR SELECT
  TO authenticated USING (true);

-- Vocabulary words table
CREATE TABLE IF NOT EXISTS vocabulary_words (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  word text NOT NULL UNIQUE,
  definition text NOT NULL,
  example_sentence text NOT NULL,
  phonetic text,
  part_of_speech text,
  difficulty text DEFAULT 'intermediate',
  category text DEFAULT 'general',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE vocabulary_words ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_vocabulary_words" ON vocabulary_words;
CREATE POLICY "read_vocabulary_words" ON vocabulary_words FOR SELECT
  TO authenticated USING (true);

-- Saved words table (user-specific)
CREATE TABLE IF NOT EXISTS saved_words (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  word_id uuid NOT NULL REFERENCES vocabulary_words(id) ON DELETE CASCADE,
  mastery_level integer DEFAULT 0 CHECK (mastery_level >= 0 AND mastery_level <= 5),
  notes text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, word_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_words_user_id ON saved_words(user_id);

ALTER TABLE saved_words ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_saved_words" ON saved_words;
CREATE POLICY "select_own_saved_words" ON saved_words FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_saved_words" ON saved_words;
CREATE POLICY "insert_own_saved_words" ON saved_words FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_saved_words" ON saved_words;
CREATE POLICY "update_own_saved_words" ON saved_words FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_saved_words" ON saved_words;
CREATE POLICY "delete_own_saved_words" ON saved_words FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Common phrases table
CREATE TABLE IF NOT EXISTS common_phrases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phrase text NOT NULL,
  meaning text NOT NULL,
  example text NOT NULL,
  category text NOT NULL CHECK (category IN ('idiom', 'phrasal_verb', 'collocation', 'expression', 'interview')),
  usage_context text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE common_phrases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_common_phrases" ON common_phrases;
CREATE POLICY "read_common_phrases" ON common_phrases FOR SELECT
  TO authenticated USING (true);

-- Speaking tips table
CREATE TABLE IF NOT EXISTS speaking_tips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  category text NOT NULL CHECK (category IN ('pronunciation', 'grammar', 'fluency', 'confidence', 'interview', 'vocabulary')),
  video_url text,
  order_index integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE speaking_tips ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_speaking_tips" ON speaking_tips;
CREATE POLICY "read_speaking_tips" ON speaking_tips FOR SELECT
  TO authenticated USING (true);

-- Insert sample interview questions
INSERT INTO interview_questions (category, question, model_answer, tips, difficulty) VALUES
('introduction', 'Tell me about yourself.', 
'I am a software developer with 5 years of experience in building web applications. I graduated from State University with a degree in Computer Science. In my current role, I lead a team of developers and we have successfully launched three major products. I am passionate about clean code and continuous learning.', 
ARRAY['Keep your answer to 1-2 minutes', 'Focus on professional highlights', 'Connect your background to the job you are applying for', 'Practice this answer until it feels natural'],
'beginner'),

('behavioral', 'Describe a challenging situation and how you handled it.',
'In my previous project, we faced a critical bug two days before launch. I organized an emergency meeting with the team, prioritized the issues, and assigned tasks based on each member strengths. I also communicated with stakeholders about the situation. We worked overtime and successfully resolved all issues. This experience taught me the importance of clear communication and staying calm under pressure.',
ARRAY['Use the STAR method: Situation, Task, Action, Result', 'Be specific about your role', 'Quantify results when possible', 'Show problem-solving skills'],
'intermediate'),

('behavioral', 'Tell me about a time you disagreed with a colleague. How did you resolve it?',
'A colleague and I had different approaches to implementing a feature. I believed a simple solution would be more maintainable, while he wanted a more complex but feature-rich approach. I scheduled a meeting to discuss our perspectives. We created prototypes of both approaches and evaluated them objectively. In the end, we chose my simpler approach but incorporated some of his ideas. This experience taught me that constructive disagreement often leads to better solutions.',
ARRAY['Show emotional intelligence', 'Demonstrate collaboration skills', 'Focus on resolution, not conflict', 'Highlight the positive outcome'],
'intermediate'),

('general', 'What are your greatest strengths?',
'My greatest strengths are attention to detail and problem-solving abilities. For example, in my current role, I developed a testing framework that reduced bug reports by 40%. I also excel at explaining complex technical concepts to non-technical stakeholders, which has improved cross-team collaboration.',
ARRAY['Choose 2-3 relevant strengths', 'Provide specific examples', 'Connect to job requirements', 'Be confident but not arrogant'],
'beginner'),

('general', 'Where do you see yourself in five years?',
'In five years, I see myself as a senior technical lead, mentoring junior developers and contributing to architectural decisions. I plan to deepen my expertise in cloud technologies and machine learning. I am particularly interested in joining your company because of its innovative projects and learning opportunities.',
ARRAY['Show ambition but realistic goals', 'Connect to the company', 'Demonstrate growth mindset', 'Show commitment to the field'],
'intermediate'),

('technical', 'How do you handle stress and pressure?',
'I handle stress by staying organized and breaking large tasks into smaller, manageable steps. I prioritize tasks based on urgency and importance. When working under tight deadlines, I communicate proactively with my team and stakeholders. I also maintain a healthy work-life balance through regular exercise and meditation, which helps me stay focused during challenging times.',
ARRAY['Show healthy coping mechanisms', 'Mention practical strategies', 'Demonstrate self-awareness', 'Show resilience'],
'beginner'),

('situational', 'How would you handle a project behind schedule?',
'First, I would analyze the reasons for the delay by reviewing the project timeline and consulting with team members. Then, I would identify critical path items and look for opportunities to parallelize work. I would communicate transparently with stakeholders about the situation and propose a revised timeline. If necessary, I would request additional resources or adjust scope to meet the most important deadlines.',
ARRAY['Show systematic thinking', 'Demonstrate communication skills', 'Show leadership qualities', 'Focus on solutions'],
'intermediate')
ON CONFLICT DO NOTHING;

-- Insert vocabulary words
INSERT INTO vocabulary_words (word, definition, example_sentence, phonetic, part_of_speech, difficulty, category) VALUES
('eloquent', 'Fluent or persuasive in speaking or writing', 'The candidate gave an eloquent speech about climate change.', '/ˈeləkwənt/', 'adjective', 'intermediate', 'interview'),
('meticulous', 'Showing great attention to detail; very careful and precise', 'She is meticulous about keeping records of all transactions.', '/məˈtikyələs/', 'adjective', 'intermediate', 'work'),
('proactive', 'Creating or controlling a situation by causing something to happen rather than responding to it', 'Being proactive about potential problems helps prevent crises.', '/proʊˈæktɪv/', 'adjective', 'beginner', 'work'),
('collaborate', 'Work jointly on an activity or project', 'We need to collaborate with other departments on this project.', '/kəˈlæbəreɪt/', 'verb', 'beginner', 'work'),
('innovative', 'Featuring new methods; advanced and original', 'The company is known for its innovative approach to technology.', '/ˈɪnəveɪtɪv/', 'adjective', 'intermediate', 'business'),
('articulate', 'Having or showing the ability to speak fluently and coherently', 'An articulate speaker can express complex ideas clearly.', '/ɑːrˈtɪkjələt/', 'adjective', 'intermediate', 'interview'),
('resilient', 'Able to recover quickly from difficulties', 'Resilient people view failures as learning opportunities.', '/rɪˈzɪliənt/', 'adjective', 'intermediate', 'personal'),
('comprehensive', 'Complete; including all aspects', 'The report provides a comprehensive analysis of the market.', '/ˌkɒmprɪˈhensɪv/', 'adjective', 'intermediate', 'business'),
('concise', 'Giving information clearly and in few words', 'A concise summary captures the main points effectively.', '/kənˈsaɪs/', 'adjective', 'beginner', 'communication'),
('demonstrate', 'Clearly show the existence or truth of something', 'Can you demonstrate how this software works?', '/ˈdemənstreɪt/', 'verb', 'beginner', 'work')
ON CONFLICT DO NOTHING;

-- Insert common phrases
INSERT INTO common_phrases (phrase, meaning, example, category, usage_context) VALUES
('Break the ice', 'To initiate social interaction or conversation', 'He told a joke to break the ice at the beginning of the meeting.', 'idiom', 'conversation'),
('Think outside the box', 'To think creatively or unconventionally', 'We need to think outside the box to solve this problem.', 'idiom', 'interview'),
('Hit the ground running', 'To start something quickly and with energy', 'The new employee hit the ground running on his first day.', 'idiom', 'interview'),
('On the same page', 'In agreement or understanding', 'Let me make sure we are on the same page before we proceed.', 'collocation', 'meeting'),
('Touch base', 'To briefly contact or communicate with someone', 'Let me touch base with my manager before making a decision.', 'phrasal_verb', 'business'),
('Get the ball rolling', 'To start an activity or process', 'Let me get the ball rolling by introducing myself.', 'idiom', 'meeting'),
('Keep in mind', 'To remember or consider something', 'Please keep in mind that the deadline is approaching.', 'collocation', 'general'),
('Step up to the plate', 'To take action or responsibility in a challenging situation', 'When the team leader left, she stepped up to the plate.', 'idiom', 'work'),
('In a nutshell', 'In summary; briefly stated', 'In a nutshell, the project was a great success.', 'idiom', 'communication'),
('Call it a day', 'To stop working for the day', 'We have made good progress. Let us call it a day.', 'idiom', 'work')
ON CONFLICT DO NOTHING;

-- Insert speaking tips
INSERT INTO speaking_tips (title, content, category, order_index) VALUES
('Pace Yourself', 'Speaking too fast makes it difficult for listeners to follow. Aim for about 130-150 words per minute. Take natural pauses between sentences and after important points. This gives listeners time to process information and shows confidence.', 'fluency', 1),

('Use Strategic Pauses', 'Pauses are powerful communication tools. Use them before important points to create anticipation, after questions to give the listener time to think, and when transitioning between topics. A short pause of 2-3 seconds can add emphasis to your message.', 'fluency', 2),

('Project Confidence Through Posture', 'Your body language affects how you sound. Stand or sit up straight with shoulders back. This opens your airway for better voice projection. Avoid crossing your arms, as this can make you sound defensive. Use open gestures to emphasize points.', 'confidence', 3),

('Master the Introduction', 'First impressions matter. Prepare a 30-second introduction that covers: who you are, what you do, and one interesting fact about yourself. Practice until it feels natural. This builds confidence for the rest of the conversation.', 'interview', 4),

('Expand Your Vocabulary Daily', 'Learn 3-5 new words each week and practice using them in sentences. Focus on words relevant to your field. Using precise vocabulary makes you sound more professional and articulate. However, avoid using words you are not comfortable with.', 'vocabulary', 5),

('Avoid Filler Words', 'Words like "um," "like," and "you know" can make you sound uncertain. Instead of fillers, simply pause. It feels awkward at first, but listeners perceive pauses as thoughtful, while fillers sound nervous. Record yourself to identify your filler word habits.', 'fluency', 6),

('Use the STAR Method for Interviews', 'When answering behavioral questions, use STAR: Situation (set the context), Task (describe your role), Action (explain what you did), Result (share the outcome). This keeps your answers structured and complete.', 'interview', 7),

('Practice Active Listening', 'Good speakers are also good listeners. Pay full attention to the speaker, acknowledge their points, and respond relevantly. This helps you ask better questions and build rapport. Active listening also reduces anxiety as you focus on others.', 'confidence', 8),

('Warm Up Your Voice', 'Like athletes warm up before games, warm up your voice before important conversations. Try humming, reading aloud, or doing tongue twisters. This improves clarity and reduces vocal fatigue during long speaking sessions.', 'pronunciation', 9),

('Record and Review', 'Record yourself speaking and listen back critically. Note areas for improvement: pace, clarity, filler words, and vocabulary. This self-awareness is crucial for improvement. Do this weekly to track your progress.', 'pronunciation', 10)
ON CONFLICT DO NOTHING;
