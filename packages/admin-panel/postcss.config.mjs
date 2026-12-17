// The admin panel uses plain CSS (no Tailwind). This local config stops PostCSS
// from picking up the repository-root config, which needs @tailwindcss/postcss.
/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {},
};

export default config;
