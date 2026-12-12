# Forge

Your life is the game. Log real work in the gym, in your habits, your mind, your social life and your skills, and watch your character become you.

**Open it:** https://crustyt0es.github.io/forge/ (on a phone, add it to your home screen).

Your progress lives in your own account and syncs to every device you sign in on. Other players only see what you choose to share on the Ranks board. Like any app, whoever runs this Forge can see what is stored in its database.

`app.js` contains this project's Supabase URL and *publishable* key. Those are meant to be public: what each person can read or change is enforced by the database's row-level security, not by keeping that key hidden.

`vendor/supabase.js` is [supabase-js](https://github.com/supabase/supabase-js) 2.119.2 (MIT, see `vendor/LICENSE-supabase-js.txt`).
