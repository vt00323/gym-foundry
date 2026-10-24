<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

# Project rules

- Exercise catalogue is a static file `public/exercises.json` (generated from openGym's ExerciseDB entries + pt-BR i18n) loaded via `exercisesQuery`; it is read-only reference data, so it does not live in the database.
- The in-progress workout lives in localStorage (`src/lib/active-workout.ts`) and is written to the `workouts` table only on finish, so training works offline and never leaves half-saved rows.
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate); user data is read with the browser client and RLS scopes every table to `auth.uid()`.
- Pure training rules (1RM, progression, streak, plate math) live in `src/lib/stats.ts` with tests next to it, so they stay testable without the UI.
- Shared visual components live in `src/components/gym/` and use only design tokens from `src/styles.css`.
