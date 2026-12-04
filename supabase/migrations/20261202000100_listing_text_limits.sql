-- FUNC-05: listing titles are capped at 100 characters and descriptions at 2,000.
-- The app form and ListingsRepository check the same limits first, so users see a
-- friendly message; these constraints stop any other client from storing longer text.
-- char_length counts characters, not bytes, matching JavaScript's string length for
-- ordinary text.
alter table public.market_listings
  add constraint market_listings_title_length check (char_length(title) <= 100),
  add constraint market_listings_description_length check (char_length(description) <= 2000);
