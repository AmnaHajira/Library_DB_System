# Library Management System
 
A web-based library management system built with [Next.js](https://nextjs.org) and PostgreSQL. It has two roles: **members** (students, faculty, staff) who browse the catalogue, reserve books and track their loans and fines, and **librarians** who manage the collection, members and circulation.
 
**Live site:** https://library-db-system.vercel.app/
 
## Features
 
### Members
- Log in with an ERP ID and password
- Browse the catalogue and view book details (authors, publisher, availability)
- Reserve a title when no copies are available
- View and cancel reservations
- View current loans, renew books, and see borrowing history
- View fines and the unpaid total
 
### Librarians
- Add new titles and individual copies
- Register new members
- Issue, return and renew books
- Report books as lost or damaged
- Mark fines as paid
 
## Tech Stack
 
- [Next.js](https://nextjs.org) (App Router) with TypeScript
- Tailwind CSS
- PostgreSQL
- Deployed on [Vercel](https://vercel.com)
 
## Getting Started (Local)
 
### 1. Install dependencies
 
```bash
npm install
```
 
### 2. Set up environment variables
 
Create a `.env.local` file in the project root and add your database connection string and any other secrets the app needs. The exact variable names are used in `lib/db.ts` and `lib/session.ts`.
 
### 3. Run the development server
 
```bash
npm run dev
```
 
Open [http://localhost:3000](http://localhost:3000). The home page redirects to the login page.
 
### 4. Test a production build (optional)
 
```bash
npm run build
npm start
```
 
The app is again available at [http://localhost:3000](http://localhost:3000). `npm run build` is only needed for this step, since `npm run dev` does not require a build.
 
## Deployment
 
The app is deployed on Vercel at https://library-db-system.vercel.app/. Every push to the main branch triggers a new deployment. Make sure the same environment variables used locally are also set in the Vercel project settings.
 
## Scripts
 
| Command         | Description                          |
| --------------- | ------------------------------------ |
| `npm run dev`   | Start the development server         |
| `npm run build` | Create a production build            |

 
