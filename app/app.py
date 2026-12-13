import re

from flask import Flask, g, jsonify, render_template, request, session

import db

MAX_CREDIT = 25
NUM = "一二三四五六七"

app = Flask(__name__)
app.secret_key = "ntub-course-demo"
db.init().close()


def con():
    if "con" not in g:
        g.con = db.connect()
    return g.con


@app.teardown_appcontext
def close(_):
    c = g.pop("con", None)
    if c:
        c.close()


def course_dict(row):
    c = dict(row)
    c["group"], c["limit"] = c.pop("grp"), c.pop("lim")
    c["teachers"] = c["teachers"].split("、") if c["teachers"] else []
    c["slots"] = [[r["day"], r["period"]] for r in con().execute(
        "SELECT day, period FROM course_slots WHERE course_id=? ORDER BY day, period", (c["id"],))]
    return c


def latest_year():
    return int(con().execute("SELECT MAX(term) FROM courses").fetchone()[0][:3])


def profile(sid):
    m = re.fullmatch(r"(\d{3})(\d{3})(\d{2})", sid)
    if not m:
        return None, "學號格式應為 8 碼數字"
    year, code, _ = m.groups()
    d = con().execute("SELECT * FROM dept_codes WHERE code=?", (code,)).fetchone()
    if not d:
        return None, f"系所代碼 {code} 尚未開放"
    grade = latest_year() - int(year) + 1
    if grade < 1:
        return None, "入學年度不正確"
    label = f"{NUM[grade - 1]}年" if grade <= d["years"] else "已畢業"
    return {
        "sid": sid, "entry": int(year), "code": code, "edu": d["edu"], "dept": d["dept"],
        "grade": grade, "label": f"{d['cls_prefix']}{label}",
        "cls": f"{d['cls_prefix']}{NUM[grade - 1]}年" if grade <= d["years"] else "",
    }, None


def user():
    sid = session.get("sid")
    return profile(sid)[0] if sid else None


def picked(sid, term):
    rows = con().execute(
        "SELECT c.* FROM enrollments e JOIN courses c ON c.id=e.course_id WHERE e.sid=? AND c.term=? ORDER BY e.created",
        (sid, term)).fetchall()
    return [course_dict(r) for r in rows]


@app.get("/")
def index():
    return render_template("index.html", mode="flask", base="/")


@app.get("/api/meta")
def meta():
    terms = [r[0] for r in con().execute("SELECT DISTINCT term FROM courses ORDER BY term DESC")]
    depts = [dict(r) | {"ready": bool(r["ready"])} for r in con().execute("SELECT * FROM depts ORDER BY edu, dept")]
    return jsonify(terms=terms, depts=depts, days="一二三四五六日", user=user(), max_credit=MAX_CREDIT)


@app.get("/api/courses")
def courses():
    a = request.args
    sql, args = ["SELECT * FROM courses WHERE 1=1"], []
    for key, col in (("term", "term"), ("group", "grp"), ("edu", "edu"), ("dept", "dept")):
        if a.get(key):
            sql.append(f"AND {col}=?")
            args.append(a[key])
    if a.get("kind"):
        sql.append("AND kind LIKE ?")
        args.append(f"%{a['kind']}%")
    if a.get("day"):
        sql.append("AND id IN (SELECT course_id FROM course_slots WHERE day=?)")
        args.append(int(a["day"]))
    if a.get("q", "").strip():
        q = f"%{a['q'].strip()}%"
        sql.append("AND (name LIKE ? OR code LIKE ? OR cls LIKE ? OR teachers LIKE ?)")
        args += [q] * 4
    sql.append("ORDER BY cls, CAST(seq AS INTEGER)")
    return jsonify([course_dict(r) for r in con().execute(" ".join(sql), args)])


@app.post("/api/login")
def login():
    body = request.get_json(force=True)
    sid, pw = (body.get("sid") or "").strip(), (body.get("pw") or "").strip()
    if pw != sid:
        return jsonify(error="學號或密碼錯誤"), 401
    p, err = profile(sid)
    if err:
        return jsonify(error=err), 401
    con().execute("INSERT OR IGNORE INTO students(sid, entry_year, dept_code) VALUES(?,?,?)", (sid, p["entry"], p["code"]))
    con().commit()
    session["sid"] = sid
    return jsonify(user=p)


@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify(ok=True)


@app.get("/api/picks/<term>")
def get_picks(term):
    u = user()
    if not u:
        return jsonify(error="請先登入"), 401
    return jsonify(picked(u["sid"], term))


@app.post("/api/picks/<term>/<path:cid>")
def add_pick(term, cid):
    u = user()
    if not u:
        return jsonify(error="請先登入"), 401
    row = con().execute("SELECT * FROM courses WHERE id=? AND term=?", (cid, term)).fetchone()
    if not row:
        return jsonify(error="找不到課程"), 404
    c, mine = course_dict(row), picked(u["sid"], term)
    err = None
    if any(m["id"] == cid for m in mine):
        err = "已在課表中"
    elif any(m["code"] == c["code"] for m in mine):
        err = "已選過相同科目"
    elif c["limit"] and c["taken"] >= c["limit"]:
        err = "人數已額滿"
    elif sum(m["credit"] for m in mine) + c["credit"] > MAX_CREDIT:
        err = f"超過學分上限 {MAX_CREDIT}"
    else:
        hit = con().execute(
            """SELECT c.name FROM enrollments e JOIN courses c ON c.id=e.course_id
               JOIN course_slots s ON s.course_id=c.id
               JOIN course_slots t ON t.day=s.day AND t.period=s.period AND t.course_id=?
               WHERE e.sid=? AND c.term=? LIMIT 1""", (cid, u["sid"], term)).fetchone()
        if hit:
            err = f"與「{hit['name']}」衝堂"
    if err:
        return jsonify(error=err), 409
    con().execute("INSERT INTO enrollments(sid, course_id) VALUES(?,?)", (u["sid"], cid))
    con().commit()
    return jsonify(picked(u["sid"], term))


@app.delete("/api/picks/<term>/<path:cid>")
def drop_pick(term, cid):
    u = user()
    if not u:
        return jsonify(error="請先登入"), 401
    con().execute("DELETE FROM enrollments WHERE sid=? AND course_id=?", (u["sid"], cid))
    con().commit()
    return jsonify(picked(u["sid"], term))


if __name__ == "__main__":
    app.run(debug=True)
