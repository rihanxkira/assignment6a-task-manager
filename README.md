# Daymark Task Manager

A React task manager built with Vite and React Router. Tasks support priorities, categories, due dates, status changes, filtering, and local browser storage.

## Run locally

```sh
npm ci
npm run dev
```

## Deploy

Pushing to `main` builds and deploys the app to GitHub Pages using the workflow in `.github/workflows/deploy.yml`.

The sign-in screen is a basic assignment demo gate, not production authentication. Task data is stored in the browser's local storage.
