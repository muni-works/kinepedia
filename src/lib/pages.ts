// A store's product data (Shopify's /products/<handle>.js or .json) is what the research checks a
// price against, since it reads cleanly; a person following the link wants the product page, which
// is the same address without the suffix. Records are rewritten as the site loads them, so every
// citation, price chip and button links to the page; the files on disk keep the address checked.
const DATA_URL = /(https?:\/\/[^\s"'<>]*?\/products\/[^\s"'<>/?#.]+)\.js(?:on)?(?=[\s"'<>?#,)\]}]|$)/gm;

export const pageUrls = (raw: string) => raw.replace(DATA_URL, "$1");
