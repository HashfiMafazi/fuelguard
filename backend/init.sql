CREATE TABLE IF NOT EXISTS payments (
    id          SERIAL PRIMARY KEY,
    pump_id     TEXT NOT NULL,
    amount      NUMERIC(10, 2) NOT NULL,
    status      TEXT NOT NULL DEFAULT 'approved',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
