-- PERF-06: index listing price for the price-range filter (FUNC-06) and future
-- server-side sorting. Category, seller, and status are already indexed in
-- 20260909000300_create_core_tables.sql.
create index if not exists market_listings_price_idx on public.market_listings (price);
