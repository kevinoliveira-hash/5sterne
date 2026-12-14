# 5 Sterne Brazilian Food Truck

Static, mobile-first menu and WhatsApp order preview built with HTML, CSS and vanilla JavaScript. No build step or runtime framework is required.

## Run locally

Use the VS Code Live Server extension, or run this from the project directory if Node.js/npm are installed:

```bash
npx --yes http-server . -p 5500
```

Open `http://localhost:5500`.

## Order preview and launch settings

The WhatsApp contact number is configured in `js/config.js` as `447885630479`. `ordersEnabled` and `menuConfirmed` are intentionally `false` until the business approves its commercial information. Prices and stock are marked as drafts. With ordering disabled, the cart and checkout summary can be reviewed, but the checkout button will not open a real order conversation.

After confirming the details in [LAUNCH_CHECKLIST.md](./LAUNCH_CHECKLIST.md), set `menuConfirmed` and `ordersEnabled` to `true` in `js/config.js`. The customer then reviews and manually sends the prefilled order in WhatsApp; the site does not process payments or send messages automatically.

Menu names, draft prices and availability are maintained in `js/menu-data.js`. Ten menu photos are in `public/images/menu/`; Fanta, Sprite and products without supplied photos use the brand logo placeholder. The website uses a reduced-size copy of the supplied logo to lower transfer size. Replace/confirm product photos with the business before public launch.

## Vercel preview deployment

Vercel CLI and authentication were not available during this review, so no deployment or preview URL has been created.

1. Sign in to Vercel and import this project folder as a static project (Framework Preset: **Other**).
2. Leave the build command empty; use the project root as the output directory.
3. Deploy a Preview build and share its actual URL with the business owner.
4. Do not deploy to Production or enable ordering until the launch checklist is approved.

Alternatively, after installing and authenticating the Vercel CLI, run `vercel` from this folder to create a Preview deployment. Use `vercel --prod` only after approval.

## Current known limitations

- The exact pickup address/instructions, delivery zones/fees, minimum order and opening hours have not been supplied.
- Prices, availability and allergen information are draft and must be confirmed.
- The final public domain is unknown; canonical URL and absolute social-preview image URL must be set after the domain is selected.
- `script.js` and `style.css` in the project root are empty legacy files; active code is under `js/` and `css/`.
