# SpeakWell - English Learning App

An AI-powered English speaking practice application that helps users improve their conversation skills, pronunciation, and interview readiness.

![SpeakWell Dashboard](https://bolt.new/static/og_default.png)

## Features

### Practice Modes
- **Conversation Practice** - Practice real conversations on various topics with live speech transcription
- **Reading Aloud** - Improve pronunciation by reading passages at different difficulty levels
- **Interview Practice** - Practice common interview questions with model answers and tips

### Learning Center
- **Vocabulary Builder** - Learn business and interview-relevant vocabulary with phonetics and examples
- **Phrases & Idioms** - Master common expressions, phrasal verbs, and idioms
- **Speaking Tips** - Professional tips for pronunciation, fluency, and confidence

### Progress Tracking
- Detailed analytics with score breakdowns (Pronunciation, Grammar, Vocabulary, Fluency)
- Session history with feedback
- Progress charts over time

## Tech Stack

- **Framework**: Next.js 13 (App Router)
- **Database**: Supabase (PostgreSQL with RLS)
- **Authentication**: Supabase Auth
- **Styling**: Tailwind CSS + shadcn/ui
- **Charts**: Recharts
- **Speech Recognition**: Web Speech API

## Getting Started

### Prerequisites

- Node.js 18+
- A Supabase account

### Installation

1. Clone the repository:
```bash
git clone https://github.com/YOUR_USERNAME/speakwell.git
cd speakwell
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Set up the database by running the migrations in Supabase SQL Editor:
   - Execute `supabase/migrations/001_initial_schema.sql`
   - Execute `supabase/migrations/002_enhanced_learning.sql`

5. Start the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Project Settings > API to get your URL and anon key
3. Enable Row Level Security (RLS) is handled by the migrations
4. Run the migration SQL files in the SQL Editor

## Project Structure

```
├── app/
│   ├── auth/              # Authentication pages
│   ├── dashboard/         # Main dashboard
│   ├── learn/             # Learning center
│   ├── practice/          # Practice modes
│   │   ├── conversation/
│   │   ├── interview/
│   │   └── reading/
│   └── sessions/          # Session history
├── components/
│   ├── ui/                # shadcn/ui components
│   ├── app-shell.tsx      # Main layout
│   ├── audio-recorder.tsx # Audio recording component
│   └── auth-provider.tsx  # Auth context
├── lib/
│   ├── supabase.ts        # Supabase client & types
│   └── utils.ts           # Utility functions
├── supabase/
│   └── migrations/        # Database migration files
└── types/
    └── global.d.ts        # TypeScript declarations
```

## Database Schema

### Tables
- `profiles` - User profiles
- `sessions` - Practice sessions with scores
- `feedback` - AI-generated feedback for sessions
- `progress_metrics` - Daily progress tracking
- `reading_passages` - Reading practice content
- `interview_questions` - Interview questions with model answers
- `vocabulary_words` - Vocabulary for learning
- `saved_words` - User's saved vocabulary
- `common_phrases` - Idioms and expressions
- `speaking_tips` - Educational content

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import the project in [Vercel](https://vercel.com)
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy!

### Netlify

The project includes a `netlify.toml` configuration. Simply:
1. Connect your GitHub repository
2. Add the environment variables
3. Deploy

## Environment Variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key |

**Note**: Never commit `.env` files to version control. The `.gitignore` file is configured to exclude them.

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## License

This project is open source and available under the [MIT License](LICENSE).

## Acknowledgments

- [shadcn/ui](https://ui.shadcn.com/) for the beautiful components
- [Supabase](https://supabase.com/) for the backend infrastructure
- [Recharts](https://recharts.org/) for the charts
