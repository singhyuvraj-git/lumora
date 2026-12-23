# Lumora — Performance & Accessibility Audit

## Performance
- **Live Playwright Load Times (`learnlumora.vercel.app`, networkidle):**
  - `/` (`1400–3088 ms` across viewports), `/courses` (`2038–2478 ms`), `/courses/data-structures-and-algorithms-year-2` (`1633–2006 ms`), `/privacy` (`1657–1891 ms`), `/login` (`1408–1704 ms`), `/register` (`1462–1716 ms`).
- **Production Bundle (`next build`):** Shared First Load JS `104 kB`; static prerendered pages (`/_not-found`, `/forgot-password`) and dynamic SSR routes compile cleanly.

## Accessibility (WCAG 2.2 AA)
- **Live Playwright Checks (24 viewport×route combinations):** `0` horizontal overflows, `0` missing `alt` attributes, `0` unlabeled form inputs, `0` console/page/HTTP errors.
- **Defects Found & Fixed:**
  1. **Missing Skip Link (WCAG 2.4.1):** Added `Skip to main content` link + `id="main-content"` on `<main>` in `src/app/(marketing)/layout.tsx`, `src/app/(auth)/layout.tsx`, and `src/components/layout/app-shell.tsx`.
  2. **Missing `<h1>` on `/login` & `/register` (WCAG 1.3.1 / 2.4.6):** Updated `login-form.tsx` and `register-form.tsx` primary titles to semantic `<h1>`.
  3. **Navigation Semantics (`app-shell.tsx`):** Added `aria-current="page"` on active nav links, `aria-expanded` + `aria-label` on mobile "More" button, and `role="dialog" aria-modal="true"` on the mobile navigation drawer.
