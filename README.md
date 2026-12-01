# ShaadiHub

ShaadiHub is a wedding vendor marketplace, starting with public vendor discovery in Hyderabad.

## Run locally

```sh
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To start the Android app, configure its public Supabase values and run Expo:

```sh
cp apps/android/.env.example apps/android/.env.local
cd apps/android
npm install
npx expo start --android
```

The Android target can also be opened in Expo Go by running `npx expo start` and scanning the QR code. A physical phone must use a Supabase URL reachable from the phone.

## Authentication foundation

The sign-in screen supports Google OAuth and passwordless email OTP. Apply the SQL migration in `supabase/migrations/` to create user profiles and the `end_user`, `vendor`, and `super_admin` roles. Public vendor browsing does not require an account; contacting a vendor prompts the user to sign in once Supabase is configured.

To connect a Supabase project:

1. Copy `.env.example` to `.env.local` and add the project's URL and publishable key.
2. Run `supabase/migrations/202612010001_profiles_and_roles.sql` in the Supabase SQL Editor.
3. Enable Google in Supabase Auth and configure its Google OAuth client and callback URL. Add `http://localhost:3000/auth/callback` to the allowed redirect URLs during local development.
4. Set the Supabase email template to contain `{{ .Token }}` for the email OTP, then configure custom SMTP before sending codes to real users.
5. To make the owner account a super admin, run a reviewed SQL update in the Supabase SQL Editor for that user's email. Do not add a public super admin registration flow:

   ```sql
   update public.profiles
   set role = 'super_admin'
   where email = lower('owner@example.com');
   ```

The application never stores Google OAuth secrets or Supabase service-role keys in the browser. Until project keys are configured, sign-in buttons stay disabled and the sample inquiry preview remains available.

## Current slice

- Landing page with Hyderabad-focused service and date search.
- Vendor directory with service filters and price/rating sorting.
- Vendor profiles backed by published Supabase listings, with sample data when no project is configured.
- Role-specific vendor workspace for profiles, services, media uploads, and inquiry responses.
- Super admin console for listing, media, and review moderation, plus advertising banners.
- Signed-in customer inquiries saved in Supabase.
- Expo Android app scaffold in `apps/android`.
- Responsive public screens, metadata, and visible keyboard focus styles.

The public sample vendor names, ratings, reviews, and prices are illustrative. Live role workflows require applying both Supabase migrations and configuring the project. Customer review submission, native Android authentication, bookings, messaging, and payments remain to be built.

## Next development steps

- Configure Supabase project keys, Google OAuth credentials, and production SMTP.
- Complete customer review submission after vendors mark inquiries completed.
- Connect Android email OTP and Google OAuth to the shared Supabase project.
- Build the vendor lead-response workflow, then bookings and payments.
