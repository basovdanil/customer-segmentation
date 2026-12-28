# Customer Segmentation

[Interactive dashboard in Russian](https://basovdanil.github.io/customer-segmentation/) · [SQL](analysis.sql) · [Русский](README.md)

Should every inactive customer receive a coupon? This retail case study uses 27,784 synthetic purchases by 6,000 customers across four stores during 2024–2025. No campaign was run.

## Out-of-time evaluation

Freeze recency in days, order frequency and total revenue on October 1, 2025. Apply the first matching rule and measure repeat purchases from October 1 through December 29 inclusive. The 751 customers acquired after the cutoff are excluded from this evaluation.

| Segment | Rule | Customers | Returned within 90 days |
|---|---|---:|---:|
| Core | R ≤ 30, F ≥ 5, M ≥ RUB 7,000 | 322 | 71.7% |
| New | R ≤ 30, F = 1 | 166 | 65.1% |
| Active | R ≤ 60 | 1,026 | 52.4% |
| At risk | F ≥ 3, M ≥ RUB 4,000 | 1,439 | 11.9% |
| Dormant | Remaining customers | 2,296 | 8.5% |

Of 5,249 eligible customers, 1,244 returned. At-risk customers generated RUB 114 in gross profit per original customer versus RUB 59 for dormant customers. Test a coupon in a randomized at-risk pilot stratified by store. Compare 90-day gross profit after discounts and contact costs per assigned customer. Observed return rates do not measure campaign lift.

## Cohorts

M0 is the first purchase month. Count distinct buyers in each subsequent calendar month, allowing gaps. Observed gross-profit LTV is cumulative gross profit divided by original cohort size. It excludes acquisition costs and future value. At M11, 359 of 3,291 eligible customers purchased, with cumulative gross profit of RUB 2,261 per original customer. Unobserved months are excluded from pooled denominators.

## Reproduce

Run `python build.py`, `python -m unittest -v` and `node test_dashboard.js`. Open docs/index.html locally. Python 3.11 and Node 18+ require no extra packages. The generator assigns heterogeneous order intervals, basket sizes and stopping probabilities using seed 42. RFM thresholds are illustrative.

Run `psql -d your_database -f postgres.sql` from the project root in a disposable PostgreSQL 16 database. CI compares PostgreSQL output against SQLite and checks customer profiles and all cohort cells independently in Python.

[Orders](docs/orders.csv) · [Profiles](docs/profiles.csv) · [Segments](docs/segments.csv) · [Cohorts](docs/cohorts.csv)
