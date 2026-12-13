import json
import sqlite3
from pathlib import Path

BASE = Path(__file__).resolve().parent
DB = BASE / "ntub.db"
SCHEMA = """
CREATE TABLE IF NOT EXISTS dept_codes(
  code TEXT PRIMARY KEY, edu TEXT, dept TEXT, cls_prefix TEXT, years INTEGER);
CREATE TABLE IF NOT EXISTS courses(
  id TEXT PRIMARY KEY, term TEXT, edu TEXT, dept TEXT, grp TEXT, cls TEXT, seq TEXT,
  code TEXT, name TEXT, teachers TEXT, room TEXT, credit REAL, hours REAL,
  lim INTEGER, taken INTEGER, kind TEXT);
CREATE TABLE IF NOT EXISTS course_slots(
  course_id TEXT REFERENCES courses(id), day INTEGER, period INTEGER);
CREATE TABLE IF NOT EXISTS students(
  sid TEXT PRIMARY KEY, entry_year INTEGER, dept_code TEXT REFERENCES dept_codes(code),
  first_login TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS enrollments(
  sid TEXT REFERENCES students(sid), course_id TEXT REFERENCES courses(id),
  created TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(sid, course_id));
CREATE TABLE IF NOT EXISTS depts(edu TEXT, dept TEXT, ready INTEGER);
CREATE INDEX IF NOT EXISTS ix_course_term ON courses(term);
CREATE INDEX IF NOT EXISTS ix_slot ON course_slots(course_id);
"""
DEPT_CODES = [
    ("550", "五專日間部", "五專企業管理科", "五專企管", 5),
    ("560", "四技日間部", "四技資訊管理系", "四技資管", 4),
    ("570", "五專日間部", "五專應用外語科", "五專外語", 5),
]


def connect():
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys = ON")
    return con


def init(force=False):
    if force and DB.exists():
        DB.unlink()
    con = connect()
    con.executescript(SCHEMA)
    if con.execute("SELECT COUNT(*) FROM courses").fetchone()[0] == 0:
        data = json.loads((BASE / "static" / "courses.json").read_text(encoding="utf-8"))
        for c in data["courses"]:
            con.execute(
                "INSERT OR IGNORE INTO courses VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (c["id"], c["term"], c["edu"], c["dept"], c["group"], c["cls"], c["seq"], c["code"],
                 c["name"], "、".join(c["teachers"]), c["room"], c["credit"], c["hours"],
                 c["limit"], c["taken"], c["kind"]))
            con.executemany("INSERT INTO course_slots VALUES(?,?,?)", [(c["id"], d, p) for d, p in c["slots"]])
        con.executemany("INSERT INTO depts VALUES(?,?,?)", [(d["edu"], d["dept"], int(d["ready"])) for d in data["depts"]])
    con.executemany("INSERT OR REPLACE INTO dept_codes VALUES(?,?,?,?,?)", DEPT_CODES)
    con.commit()
    return con


if __name__ == "__main__":
    con = init(force=True)
    print(con.execute("SELECT COUNT(*) FROM courses").fetchone()[0], "courses ->", DB)
