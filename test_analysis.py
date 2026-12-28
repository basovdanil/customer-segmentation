import unittest
from collections import defaultdict
from datetime import date
from build import build, generate


class Checks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = build()
        cls.clients = defaultdict(list)
        for row in generate():
            cls.clients[row[0]].append(row)

    def test_population(self):
        self.assertEqual(len(self.clients), 6000)
        self.assertEqual(self.db.execute('SELECT count(*),sum(amount) FROM orders').fetchone(),
                         (27784,38599464))

    def test_profiles(self):
        cutoff = date(2025,10,1)
        expected = {}
        for client, rows in self.clients.items():
            past = [r for r in rows if r[3] < '2025-10-01']
            future = [r for r in rows if '2025-10-01' <= r[3] <= '2025-12-29']
            if past:
                expected[client] = ((cutoff-date.fromisoformat(past[-1][3])).days,
                                    len(past),sum(r[6] for r in past),int(bool(future)),
                                    sum(r[7] for r in future))
        found = self.db.execute('''SELECT customer,recency,frequency,monetary,
                                   returned,next_profit FROM profiles''').fetchall()
        self.assertEqual(len(found), len(expected))
        self.assertEqual({r[0]:r[1:] for r in found},expected)

    def test_no_leakage(self):
        before = self.db.execute('SELECT * FROM rfm ORDER BY customer').fetchall()
        with self.db:
            self.db.execute("DELETE FROM orders WHERE purchased>='2025-10-01'")
            self.assertEqual(before,self.db.execute('SELECT * FROM rfm ORDER BY customer').fetchall())
            self.db.rollback()

    def test_cohorts(self):
        expected = defaultdict(lambda: [0,0,0])
        for rows in self.clients.values():
            home, start = rows[0][2],rows[0][5]
            months = {r[5] for r in rows}
            for m in range(start,24):
                cell = expected[home,start,m-start]
                cell[0] += 1
                cell[1] += int(m in months)
                cell[2] += sum(r[7] for r in rows if r[5]<=m)
        actual = {r[:3]:list(r[3:]) for r in self.db.execute('SELECT * FROM cohorts')}
        self.assertEqual(actual,expected)
