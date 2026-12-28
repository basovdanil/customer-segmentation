-- Day 639 is 2025-10-01. The 90-day outcome window ends on Dec 29 inclusive.
CREATE VIEW rfm AS
WITH history AS (
    SELECT customer, home, 639-max(day_no) AS recency,
           count(*) AS frequency, sum(amount) AS monetary
    FROM orders WHERE day_no < 639 GROUP BY customer,home
)
SELECT *, CASE
    WHEN recency<=30 AND frequency>=5 AND monetary>=7000 THEN 'core'
    WHEN recency<=30 AND frequency=1 THEN 'new'
    WHEN recency<=60 THEN 'active'
    WHEN frequency>=3 AND monetary>=4000 THEN 'risk'
    ELSE 'sleep'
END AS segment
FROM history;

CREATE VIEW profiles AS
WITH outcomes AS (
    SELECT customer, sum(profit) AS next_profit
    FROM orders WHERE day_no>=639 AND day_no<729 GROUP BY customer
)
SELECT r.*, CASE WHEN o.customer IS NULL THEN 0 ELSE 1 END AS returned,
       coalesce(o.next_profit,0) AS next_profit
FROM rfm r LEFT JOIN outcomes o USING(customer);

CREATE VIEW segments AS
SELECT home,segment,count(*) AS n,sum(returned) AS returned,
       sum(next_profit) AS next_profit,sum(monetary) AS money,
       sum(frequency) AS purchases,sum(recency) AS days_since
FROM profiles GROUP BY home,segment;

-- Keep months without activity, but do not impute future observations.
CREATE VIEW cohorts AS
WITH RECURSIVE calendar(m) AS (
    SELECT 0 UNION ALL SELECT m+1 FROM calendar WHERE m<23
), first_order AS (
    SELECT customer,home,min(month_no) AS cohort FROM orders GROUP BY customer,home
), sizes AS (
    SELECT home,cohort,count(*) AS n FROM first_order GROUP BY home,cohort
), activity AS (
    SELECT f.home,f.cohort,o.month_no AS m,count(DISTINCT o.customer) AS active,
           sum(o.profit) AS gross
    FROM orders o JOIN first_order f ON f.customer=o.customer
    GROUP BY f.home,f.cohort,o.month_no
)
SELECT s.home,s.cohort,c.m-s.cohort AS age,s.n,coalesce(a.active,0) AS active,
       sum(coalesce(a.gross,0)) OVER (
           PARTITION BY s.home,s.cohort ORDER BY c.m ROWS UNBOUNDED PRECEDING
       ) AS cumulative
FROM sizes s JOIN calendar c ON c.m>=s.cohort
LEFT JOIN activity a ON a.home=s.home AND a.cohort=s.cohort AND a.m=c.m;
