# Change navigation icons

The new Forces & Torques icon is:

```text
src/assets/icons/forces-torques.svg
```

To change it, replace that file with your own SVG using the same filename. The header will pick it up when the app reloads. The supplied icon has a transparent background, white strokes and a 32×32 viewBox.

For PNG or WebP, put the new image in src/assets/icons and change this import near the top of src/components/Navbar.jsx:

```jsx
import forcesTorquesIcon from '../assets/icons/forces-torques.svg';
```

For example:

```jsx
import forcesTorquesIcon from '../assets/icons/my-force-icon.png';
```

The Forces & Torques entry in the menus array already uses this import. Other icons can be changed in the same array. Preserve each entry's id, which identifies its page independently of display order.

Displayed icon sizing is controlled by .vola-menu-button img in src/components/Navbar.css (36px wide, 32px high on desktop). Use a square icon with some internal padding so it remains readable at this size.
