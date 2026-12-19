# BusBuddy — Smart Bus Route Finder

A screen-based, responsive bus journey planner inspired by the BusBuddy pitch deck. The interface uses Midnight Black, Cream, and Lime, with reduced-motion and eye-comfort options.

## Project structure

- `index.html` — login and application entry point
- `src/app.js` — role selection, navigation, profile state, and shared actions
- `src/user.js` — passenger journey planner and saved trips
- `src/admin.js` — bus, route, and stop management
- `src/data.js` — sample network and browser storage
- `src/styles.css` — shared responsive interface styles

## Run

Open `index.html` directly in a modern browser. No package install or server is required. To use Vite locally, run `npm install` once and then `npm run dev`.

## Demo and security notes

Sign-in has separate role-selection and profile steps. Passenger profiles collect a name, email, traveller type, and optional city; administrator profiles collect a name, work email, organization-issued Admin ID, team, and optional work phone. Admin IDs are stored locally but are not verified. It is a front-end demonstration, not secure authentication: role choices are not verified and must not be used to protect real admin data. Profiles and route changes are stored only in the current browser using local storage. A production deployment needs a backend, verified accounts, authorization checks, and a shared database.

The included stops, buses, estimated journey times, and fares are illustrative only. They are not official or live service information.
