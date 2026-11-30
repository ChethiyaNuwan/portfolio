// Which layout a screen gets. A tablet held upright gets the phone layout.
// Keep in sync with the media queries and Tailwind variants in assets/css.
export const PHONE = "(max-width: 767px), (orientation: portrait) and (max-width: 1100px)";
export const WIDE = "(min-width: 1101px), (min-width: 1024px) and (orientation: landscape)";
/** wide and tall enough for the experience tree to lie on its side */
export const SIDEWAYS_TREE = "(orientation: landscape) and (min-width: 768px) and (min-height: 640px)";
