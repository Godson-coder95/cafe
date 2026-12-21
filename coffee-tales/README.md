# COFFEE TALES — Cakes & Brownies

A responsive café ordering and celebration-enquiry website built with React, Vite, Express, PostgreSQL and Resend.

## Included
- Product catalogue for brownies and cakes
- Shopping bag and order request form
- Birthday, anniversary and surprise-event enquiry form
- India-local date/time display
- Server-side input validation
- PostgreSQL persistence
- Resend email notifications to the café
- Helmet security headers, origin allow-list and API rate limiting
- Privacy note and mobile-responsive layout

## Run locally
1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env`.
3. Fill in `DATABASE_URL`, `APP_ORIGIN`, `RESEND_API_KEY`, `CAFE_NOTIFICATION_EMAIL`, and `EMAIL_FROM`.
4. Create a PostgreSQL database and run `server/schema.sql` in that database.
5. Run:
   ```bash
   npm install
   npm run dev
   ```
6. Open the Vite URL shown in the terminal (usually `http://localhost:5173`).

## Deploy to Render
Create a Render Web Service connected to this GitHub repository.
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Add the environment variables listed in `.env.example` in Render's Environment settings.
- Set `NODE_ENV=production`.
- Set `APP_ORIGIN` to your actual Render website URL (for example `https://your-service.onrender.com`).
- Add a managed PostgreSQL database and use its connection string for `DATABASE_URL`.
- Run `server/schema.sql` once against the database.
- Set `DATABASE_SSL=true` if required by your database provider.

## Resend setup
1. Verify a domain you own in Resend.
2. Create an API key.
3. Add it as `RESEND_API_KEY` in Render Environment.
4. Set `EMAIL_FROM` to an address on the verified domain.
5. Set `CAFE_NOTIFICATION_EMAIL` to the café inbox that should receive order and event notifications.

Do not put the Resend key in React, HTML, CSS, GitHub source, or any variable prefixed with `VITE_`.

## Important before launch
- Replace the sample product images and confirm all prices, ingredients, allergens and availability.
- Add the real café address, contact number and opening hours.
- Confirm event policies, order cancellation/refund terms, privacy contact and data-retention period.
- Restrict access to the database and hosting dashboard to trusted administrators; enable multi-factor authentication.
- Use a verified custom domain and HTTPS.
- Test form validation, email delivery, database backup/restore and mobile layout.
- This starter sends a notification email but does not include a staff login/admin dashboard or online payment gateway.
- The form currently stores customer details in PostgreSQL. Set an appropriate retention/deletion process and only allow authorised staff to access the database.
- No system can guarantee absolute security. Review the code and have the production configuration assessed before collecting real customer data.
