# Flow45° · Storefront

[Open the bottle shop](https://isaacloke0913.github.io/sora-shop/)

GitHub Pages serves this project demo from the root of main. The hosted store reads the active catalog from Supabase. All payments and shipments are simulated.

A successful test checkout creates a shared order and deducts stock by size. The database checks current price and quantity and ignores duplicate requests with the same ID. The storefront refreshes when focused and periodically while visible.

Use only fictional data. The hosted catalog is managed through the seller dashboard. Local static previews use catalog.js.
