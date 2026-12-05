# IdleNode website

This package keeps the live homepage structure, welcome screen, and styling, with its visible Greek text translated to English. It adds separate Marketplace and Developer pages.

## Pages

- `index.html` — original homepage and welcome screen
- `marketplace.html` — points rewards with an Activity tab
- `developers.html` — developer project and contact form

The pages share `styles.css` and `site.js`. Forms and point redemptions are local preview interactions; they do not contact a production service.

To publish the site, deploy the contents of this folder as the Netlify site root so all three pages and shared assets stay together.
