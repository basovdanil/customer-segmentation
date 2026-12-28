"""Build a synthetic purchase history and publish anonymous aggregates."""
import csv
import json
import sqlite3
from datetime import date, timedelta
from pathlib import Path
from random import Random

ROOT = Path(__file__).resolve().parent
START = date(2024, 1, 1)
END = date(2026, 1, 1)
DOCS = ROOT / 'docs'
STORES = ['Центр', 'Парк', 'Север', 'Вокзал']


def generate():
    rng = Random(42)
    for client in range(1, 6001):
        home = rng.choice(STORES)
        day = START + timedelta(days=rng.randrange((END-START).days))
        interval = rng.choice([12, 24, 40, 65, 95])
        basket = rng.randint(350, 2400)
        churn = rng.uniform(.03, .38)
        number = 0
        while day < END:
            number += 1
            amount = round(basket*rng.uniform(.55, 1.45))
            profit = round(amount*rng.uniform(.20, .45))
            yield (client, number, home, day.isoformat(), (day-START).days,
                   (day.year-2024)*12+day.month-1, amount, profit)
            if rng.random() < churn:
                break
            day += timedelta(days=max(1, round(rng.expovariate(1/interval))))


def build():
    db = sqlite3.connect(':memory:')
    db.execute("""CREATE TABLE orders(
        customer INTEGER, purchase INTEGER, home TEXT, purchased TEXT,
        day_no INTEGER, month_no INTEGER, amount INTEGER, profit INTEGER,
        PRIMARY KEY(customer,purchase))""")
    db.executemany('INSERT INTO orders VALUES(?,?,?,?,?,?,?,?)', generate())
    db.executescript((ROOT/'analysis.sql').read_text(encoding='utf8'))
    DOCS.mkdir(exist_ok=True)
    data = {}
    for view in ['orders', 'profiles', 'segments', 'cohorts']:
        cur = db.execute(f'SELECT * FROM {view} ORDER BY 1,2')
        names = [c[0] for c in cur.description]
        rows = cur.fetchall()
        with (DOCS/(view+'.csv')).open('w', encoding='utf-8-sig', newline='') as f:
            writer = csv.writer(f)
            writer.writerow(names)
            writer.writerows(rows)
        if view in ('segments', 'cohorts'):
            data[view] = [dict(zip(names, row)) for row in rows]
    (DOCS/'data.js').write_text('const data = '+json.dumps(data, ensure_ascii=False)+';',
                                encoding='utf8')
    return db


if __name__ == '__main__':
    db = build()
    print(db.execute('SELECT count(*),sum(amount) FROM orders').fetchone())
    for row in db.execute("""SELECT segment,sum(n),sum(returned),sum(next_profit),
                            sum(money) FROM segments GROUP BY segment"""):
        print(row)
    print(db.execute("""SELECT age,sum(n),sum(active),sum(cumulative)
                        FROM cohorts WHERE age IN (1,3,6,11) GROUP BY age""").fetchall())
