-- Run from project root with psql in a disposable database.
\set ON_ERROR_STOP on
BEGIN;
CREATE TEMP TABLE orders(
    customer integer, purchase integer, home text, purchased text,
    day_no integer, month_no integer, amount integer, profit integer,
    PRIMARY KEY(customer,purchase)
);
\copy orders FROM 'docs/orders.csv' CSV HEADER
\i analysis.sql
\copy (SELECT * FROM segments ORDER BY 1,2) TO 'pg_segments.csv' CSV HEADER
\copy (SELECT * FROM cohorts ORDER BY 1,2,3) TO 'pg_cohorts.csv' CSV HEADER
ROLLBACK;
