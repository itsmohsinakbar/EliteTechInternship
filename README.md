# Muhammad Mohsin

Personal portfolio for business intelligence, analytics and human-centered AI research. The site runs as static HTML, CSS and JavaScript. It uses no build step, environment variables, hosted APIs or third-party tracking.

## Preview locally

Open `index.html` directly, or run `python -m http.server 8000` in the project directory and visit [localhost](http://localhost:8000/). For a static Vercel deployment, use the project root and no build command.

## Features

- Drag the 3D sculpture or focus it and use the arrow keys. Use the buttons to pause motion and switch between three forms. Browsers with reduced motion enabled start paused. A static render appears when WebGL 2 is unavailable.
- Open a project to try its sample data. The sales dashboard compares quarters and targets. The résumé demo performs local keyword matching. The planner keeps tasks in the open dialog. The data explorer flags outliers using the interquartile range. No inputs are transmitted.
- Expand each research entry to read its summary. The CV download uses the same content as the printable page.

## Editing

- Edit the profile, contact links, project summaries and research in `index.html`. The contact links point directly to GitHub, LinkedIn, WhatsApp and the phone dialer.
- Edit `portfolio.css` for layout and typography, `portfolio.js` for navigation and demos, and `sculpture.js` for curves, lighting and animation.
- If the CV changes, update `cv.html` and the text copy. Print the HTML page to `Muhammad_Mohsin_CV.pdf` with browser headers and footers disabled.
- The Manrope font files in `assets/` are distributed under the included SIL Open Font License.
