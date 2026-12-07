# Heritage Vastra — Design System & Experience Direction

## 1. Design intent

Create a refined, editorial Indian ethnic-fashion storefront: contemporary luxury with visible respect for craft, textile, colour, and detail.

**Brand:** HERITAGE VASTRA  
**Brand line:** Tradition Woven Into Elegance.  
**Personality:** graceful, warm, authentic, premium, welcoming, confident.  
**Avoid:** generic marketplace layouts, excessive gradients, visual clutter, gimmicky animation, fake urgency, and overuse of decorative effects.

## 2. How the requested visual styles should be used

The project references these visual languages: Skeuomorphism, Neumorphism, Glassmorphism, Claymorphism, Brutalism, Minimalism, Maximalism, Liquid Glass, Bento Grid, and Spatial UI.

They should not all be applied equally to every component. Use a coherent hybrid system:

| Style         | Heritage Vastra use                                                                   | Guardrail                                                |
| ------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Minimalism    | Primary foundation: whitespace, hierarchy, restrained colour                          | Keep pages useful, not empty                             |
| Bento Grid    | Curated home-page collection/editorial modules                                        | Avoid making product browsing feel like a dashboard      |
| Glassmorphism | Small overlays: search panel, quick-view, floating utility panel                      | Maintain text contrast; avoid large frosted surfaces     |
| Liquid Glass  | Very limited premium interaction detail, e.g. subtle translucent navigation on scroll | Graceful fallback; no heavy blur everywhere              |
| Skeuomorphism | Tactile details for swatches, fabric/embroidery selectors, pressed states             | Do not imitate physical controls excessively             |
| Neumorphism   | Soft inset treatment for a few secondary controls only                                | Never use for essential buttons or low-contrast controls |
| Claymorphism  | Optional playful empty states or campaign illustration                                | Keep away from core luxury product presentation          |
| Brutalism     | Editorial typography or campaign accents, used sparingly                              | Do not undermine brand warmth or readability             |
| Maximalism    | Rich textile photography, festive campaign art, detailed craft storytelling           | Keep surrounding interface restrained                    |
| Spatial UI    | Layered product storytelling, image depth, optional 3D/360 product view               | Must remain usable on mobile and low-powered devices     |

**Visual hierarchy:** Minimalism is the system; maximalism lives in the photography and craft; Bento Grid organises selected editorial content; glass/liquid effects are accents.

## 3. Colour tokens

Starting palette (adjust after brand review):

| Token               | Hex       | Use                                |
| ------------------- | --------- | ---------------------------------- |
| `--hv-ivory`        | `#F6F0E6` | Main warm background               |
| `--hv-paper`        | `#FFFCF7` | Cards and surfaces                 |
| `--hv-maroon`       | `#641E2B` | Primary brand action               |
| `--hv-maroon-dark`  | `#43131D` | Hover/pressed brand action         |
| `--hv-antique-gold` | `#B89554` | Fine accents, dividers, highlights |
| `--hv-charcoal`     | `#25211F` | Main text                          |
| `--hv-muted`        | `#766D65` | Secondary text                     |
| `--hv-border`       | `#E5DCCF` | Borders and separators             |
| `--hv-success`      | `#356B4A` | Success feedback                   |
| `--hv-error`        | `#A33333` | Error feedback                     |

Do not use gold for long text. Check contrast for every text/background combination.

## 4. Typography

- Display/headlines: elegant editorial serif (e.g. Cormorant Garamond or a licensed equivalent).
- Body/UI: readable neutral sans-serif (e.g. Inter or a licensed equivalent).
- Use a restrained type scale and consistent line heights.
- Product names and prices must remain easy to scan.
- Avoid all-caps for long copy; reserve it for small navigation labels or eyebrow text.

## 5. Layout and spacing

- Mobile-first responsive breakpoints; test narrow phones, tablet, laptop, and wide desktop.
- Use a consistent spacing scale (4/8px base).
- Content max width around 1440px; editorial copy narrower.
- Product grid: 2 columns on small mobile where images remain legible, 2–3 on tablet, 3–4 on desktop depending on available width.
- Keep product imagery consistent in aspect ratio within a collection.
- Use generous margins, clean dividers, and clear section rhythm.
- Sticky header may become subtly translucent on scroll; preserve readable contrast.

## 6. Core components

- Announcement bar (optional and configurable; never fake scarcity).
- Header with wordmark, primary navigation, search, account, wishlist, cart.
- Mega menu or category drawer with clear labels.
- Editorial hero with image, headline, supporting copy, one primary CTA.
- Category/collection tiles.
- Product card with image, product name, price, available options, wishlist action, and genuine badges only.
- Product gallery with zoom and accessible thumbnails.
- Variant selector for size and colour.
- Customisation form with clear guidance and validation.
- Size guide and measurement guide.
- Cart drawer/page with editable quantities.
- Checkout steps and clear totals.
- Account/order history.
- Admin data tables and forms, prioritising clarity over decorative effects.
- Toasts, inline errors, skeletons, empty states, and confirmation dialogs.

## 7. Page design direction

### Home

1. Slim announcement strip.
2. Elegant header and navigation.
3. Large editorial hero featuring authentic Chaniya Choli photography.
4. Shop by collection: Chaniya Choli, Traditional Jackets, Traditional Jewellery.
5. Featured craft stories (mirror work, Bandhani, Ajrakh, Gota Patti).
6. New arrivals and best sellers.
7. Brand/craft story.
8. Newsletter signup (consent-aware).
9. Full footer with support, policies, and social links.

### Category / shop

- Breadcrumbs, title, concise description, product count.
- Filter by style, size, colour, price, availability, ready-made/made-to-order.
- Sort by featured, newest, price ascending/descending.
- Mobile filters in an accessible drawer.
- Preserve filters in URL query parameters where practical.

### Product detail

- Large gallery and thumbnails.
- Product name, price, availability, description.
- Size and colour selection.
- Size guide.
- Customisation and measurement fields only when relevant.
- Made-to-order lead time shown only when confirmed by the business.
- Delivery/returns information from approved policies.
- Add to bag and wishlist.
- Related products and craft/story details.

### Cart and checkout

- Clear item summary and editable options.
- Transparent subtotal, shipping, tax, discount, and total.
- Do not promise delivery dates unless calculated from real shipping rules.
- Show payment state and order confirmation clearly.

### Admin

- Calm, functional dashboard using the same tokens.
- Tables, filters, status labels, and forms.
- Destructive actions require confirmation.
- Role-protected routes and server endpoints.

## 8. Motion and interaction

Use motion to clarify hierarchy and feedback, not to decorate every element.

- Page transitions: subtle fade/short translate.
- Hero: restrained image reveal or text entrance once.
- Product cards: gentle image scale/alternate image on hover; disable hover-only affordances on touch.
- Buttons: clear hover, focus, pressed, and loading states.
- Cart: brief confirmation feedback.
- Scroll reveals: only for selected editorial sections; avoid hiding important content until scroll.
- Keep typical UI transitions around 150–300ms; larger editorial transitions can be longer when purposeful.
- Respect `prefers-reduced-motion`; provide static alternatives.
- Avoid autoplay audio, flashing effects, cursor hijacking, and heavy WebGL on shopping-critical screens.

## 9. React Bits and MotionSites reference workflow

Use these as inspiration and component discovery sources, not as permission to copy a complete site or blindly install effects.

- React Bits: https://www.reactbits.dev/
  - Use for selected text reveals, subtle interactions, image transitions, and background details.
  - Review each component's current source, dependencies, and licence before use.
  - Keep component source in the repository and adapt it to the brand design tokens.
- MotionSites: https://motionsites.ai/
  - Use for motion-first layout and interaction inspiration, especially fashion/e-commerce examples.
  - Study pacing, section transitions, image presentation, and interaction patterns.
  - Recreate the underlying design principles with original brand assets and content.

Do not invent React Bits APIs or props. Fetch the current official component documentation/source before implementation. Confirm third-party licence terms and attribution requirements.

## 10. Imagery and content rules

- Prioritise authentic, accurately labelled product photography.
- Use consistent lighting, background, crop, and garment presentation.
- Provide alt text that describes the visible product, not marketing claims.
- Do not use AI-generated imagery as a deceptive substitute for actual purchasable product photos.
- Clearly label editorial/inspiration imagery separately from products for sale.
- Do not invent artisan stories, fabric composition, origin, care instructions, or handmade claims; obtain verified details from the business.

## 11. Accessibility and responsive acceptance

- Keyboard-accessible navigation, dialogs, filters, galleries, and forms.
- Visible focus indicators.
- Semantic headings and landmarks.
- Accessible labels and error messages.
- Sufficient contrast and touch targets.
- No information conveyed by colour alone.
- Reduced-motion support.
- Responsive images and layouts without horizontal overflow.
