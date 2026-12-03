# Alma Estudio — Appointment Booking Website

Alma Estudio is a beauty studio specializing in manicure, pedicure, eyebrow and eyelash services, and other beauty treatments.

This project is a website designed to make appointment booking simple and convenient for clients, while providing the studio owner with an administration panel to manage the business. Appointments can be booked online without requiring payment.

## Features

### Client Booking
- Browse available beauty services and their categories.
- Check available dates and time slots.
- Book appointments online without requiring payment.
- Receive email notifications when an appointment is created, modified, or canceled.
- Manage appointments using a unique booking confirmation code.
- Real-time availability validation through Google Calendar integration.

### Admin Dashboard
- Secure, password-protected administration panel.
- Create, edit, and delete services.
- Manage service categories.
- Configure business hours and working days.
- Manage social media links, business location, and Google review links.
- Manage appointment settings.

### Notifications & Integrations
- Automated email notifications for appointment creation, modifications, and cancellations.
- Google Calendar integration to synchronize appointments and check availability.
- Supabase integration for database storage and management.

## Tech Stack

- **Framework:** Next.js
- **Language:** TypeScript
- **Database:** Supabase
- **Calendar:** Google Calendar API
- **Email:** Automated email notifications

## Getting Started

First, install the dependencies:

```bash
npm install
```

Create a `.env.local` file based on `.env.example` and configure the required environment variables.

Then, start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to access the website.

## Environment Configuration

The application requires the following environment variables:

- Supabase project URL and service role key.
- `ADMIN_PASSWORD` for admin authentication.
- Google Calendar service account credentials.
- Email service credentials and configuration.

Make sure all required environment variables are configured before running the application.

## Database Setup

For a new Supabase project, execute the following SQL scripts in order:

1. `supabase/createAppoinment.sql`
2. `supabase/appointmentSettings.sql`

These scripts create and configure the tables required to manage appointments, services, categories, and business hours.

If you already have an existing database, run `supabase/appointmentSettings.sql` to enable the latest appointment settings functionality.

## Admin Panel

The administration panel is available at:

`/admin`

The studio owner can log in using the password configured through `ADMIN_PASSWORD`.

The admin session is secured using an HTTP-only cookie and expires after 8 hours.

## Google Calendar Integration

The application uses Google Calendar to check availability and synchronize appointments.

To enable the integration:

1. Enable the Google Calendar API in Google Cloud.
2. Create a service account and generate a JSON key.
3. Share the studio's Google Calendar with the service account, granting permission to make changes to events.
4. Configure the following environment variables:

   - `GOOGLE_CALENDAR_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_CALENDAR_PRIVATE_KEY`

The application checks calendar availability before confirming appointments, creates calendar events for new bookings, and removes the corresponding events when appointments are canceled.

A 15-minute buffer is maintained between appointments.

---

Built with love for Alma Estudio.
