# Coding notes (Mulanje CCAP site)

Brief conventions for whoever maintains this repository.

## Content

Parish-visible copy pulls from **`src/app/site.ts`**. Prefer editing that file rather than scattering the congregation name across many components.

Keep tone dignified and accurate; avoid exaggerated statistics unless you have numbers from the treasurer or session records.

## Front-end stack

React 18, React Router 7, Vite 6, Tailwind 4 via `@tailwindcss/vite`. UI pieces under `src/app/components/ui/` follow shadcn-style patterns.

Use existing layout components and utility classes (`cn` from `@/app/components/ui/utils` where imported) rather than introducing parallel design systems.

## Forms

Contact and prayer forms are markup-only unless you integrate an API or transactional email service. Confirm privacy expectations with church leadership before logging submissions anywhere.
