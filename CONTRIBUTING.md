# Contributing

Bug reports and focused pull requests are welcome.

## Development

1. Clone the repository.
2. Run `npm run check` (the project has no npm dependencies).
3. Copy or symlink the repository into a test vault at `.obsidian/plugins/bases-masonry-view`.
4. Enable the plugin and test a Base using the Masonry view.

Edit files under `src/`, then run `npm run build`. Do not edit the generated `main.js` directly.

Please test changes in a disposable vault. In particular, check standalone and embedded Bases, light and dark themes, narrow and wide layouts, missing images, grouped results, and plugin reloads.
