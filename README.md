# hammadashraf96.github.io

Personal portfolio of **Hammad Ashraf**, Test & Validation Engineer.
Live at **https://hammadashraf96.github.io**

Hand-built with plain HTML, CSS and JavaScript. No framework and no build step: the files in this repo *are* the site.

| File | What it is |
|---|---|
| `index.html` | All page content (about, skills, experience, projects, contact) |
| `styles.css` | Styling. Oscilloscope theme; channel colours are CSS variables at the top |
| `main.js` | Animated oscilloscope hero, scroll reveals, project filters, contact form |
| `favicon.svg` | Logo / tab icon |

## Editing
Change text in `index.html`, commit, push to `main`. GitHub Pages republishes in about a minute.
Preview locally with `python3 -m http.server` and open http://localhost:8000.

## Contact form
Sends through [EmailJS](https://www.emailjs.com/) with the subject `GITHUB-Portfolio: <subject the visitor typed>`.
Fill in `serviceId`, `templateId` and `publicKey` at the top of `main.js`. In the EmailJS template set **Subject** to `{{subject}}`
and use `{{from_name}}`, `{{from_email}}` and `{{message}}` in the body (Reply-To: `{{from_email}}`).
Until those are filled in, the form opens the visitor's email app with the same subject line.
