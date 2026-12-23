# Case Tracker

After signing in as Admin, open Settings and add clients and workflow statuses first.

## Supabase
1. SQL Editor: paste and run supabase/schema.sql (empty project only).
2. Authentication settings: turn off new user sign-ups.
3. Authentication > URL Configuration: set Site URL to http://localhost:5173 (later, your Vercel link).
4. Authentication > Users: invite yourself.
5. Make yourself Admin (replace the email and names):

   with t as (insert into teams (name) values ('My Team') returning id)
   insert into profiles (id, team_id, full_name, role)
   select u.id, t.id, 'Your Name', 'admin' from auth.users u, t where u.email = 'you@example.com';

## Run
1. Copy .env.example to .env.local and fill in the Project URL and anon (publishable) key.
2. npm install
3. npm run dev
4. Open the invite link from your email and set a password.

Never put the service role (secret) key in this project.

## Add a teammate
Invite them in Supabase > Authentication > Users, copy their User ID, then add them in Settings > Users.

## Deploy
Push to GitHub, import into Vercel, add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY as environment variables, deploy, then set that link as the Site URL in Supabase.
