1. Supabase > SQL Editor: run setup.sql (only if never run before), then users.sql.
2. Authentication > Users > Add user > Create new user (tick Auto Confirm), one per person:
      ravi@dispatch.example.com   + that person's password
   They sign in on the website with username "ravi".
3. Delete old staff/admin users. Keep "Allow new users to sign up" OFF.
4. Put your Project URL and publishable key in site/config.js.
5. Upload the site folder to Netlify.
