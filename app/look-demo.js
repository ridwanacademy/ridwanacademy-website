// Invented sample data for the private design test only (newlook.* address). Never loaded on the live platform.
window.nlDemo = async api => {
  const P = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()).split(":").map(Number);
  const now = P[0] * 60 + P[1], hm = m => { m = Math.min(1435, Math.max(0, m)); return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0") };
  const day = n => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") };
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], pe = ["parent@demo.ridwan", "ibrahim@demo.ridwan"];
  const base = { teacherUid: "t3", teacherName: "Aboubacar Diallo", program: "Hifz", ctype: "group", days, schedule: "", tzId: "Asia/Riyadh", tz: "", link: "https://meet.google.com/", platform: "Google Meet", created: day(0), parentEmails: pe };
  const C = [["nlA", "Halaqa 3", hm(now - 180), ["s1", "s3"]], ["nlB", "Halaqa 5", hm(now - 75), ["s1", "s2", "s3"]], ["nlC", "Halaqa 8", hm(now + 100), ["s2", "s3"]]];
  for (const [id, name, time, studentIds] of C) {
    await api.set("classes", id, { ...base, name, time, studentIds });
    for (const sid of studentIds) await api.set("pub", "c_" + id + "_" + sid, { kind: "class", classId: id, refId: id, sid, teacherUid: "t3", parentEmails: pe, data: { ...base, name, time, n: studentIds.length } });
  }
  const st = await api.list("students");
  for (const s of st) if (["s1", "s2", "s3"].includes(s.id) && !(s.teacherUids || []).includes("t3")) await api.update("students", s.id, { teacherUids: [...(s.teacherUids || []), "t3"] });
  const nm = id => (st.find(s => s.id === id) || {}).name || "";
  const les = (cid, cn, sid, d, n, v, c) => api.set("lessons", cid + "_" + d + "_" + sid, { classId: cid, className: cn, teacherUid: "t3", sid, studentName: nm(sid), date: d, att: "P", n, v, c: c || "", parentEmails: pe });
  const R = ["ex", "vg", "gd", "ex", "vg"], AY = { 78: 40, 79: 46, 80: 42, 81: 29, 82: 19, 83: 36, 84: 25, 85: 22, 86: 17, 87: 19, 88: 26, 89: 30, 90: 20, 91: 15, 92: 21, 93: 11 };
  let k = 0;
  for (let s = 93; s >= 80; s--) { k++; const v = { s1: Math.min(s + 1, 93), a1: 1, s2: Math.min(s + 1, 93), a2: AY[Math.min(s + 1, 93)], r: R[(k + 1) % 5] }; if (s > 82) await les("nlC", "Halaqa 8", "s2", day(-34 + 2 * k), { s1: s, a1: 1, s2: s, a2: AY[s], r: R[k % 5] }, v, s === 83 ? "Good steady reading. Repeat the last ten ayahs at home." : ""); await les("nlA", "Halaqa 3", "s1", day(-29 + 2 * k), { s1: s, a1: 1, s2: s, a2: AY[s], r: R[k % 5] }, v) }
  for (const sid of ["s1", "s3"]) await les("nlA", "Halaqa 3", sid, day(0), sid === "s1" ? { s1: 79, a1: 1, s2: 79, a2: 14, r: "vg" } : { s1: 87, a1: 1, s2: 87, a2: 19, r: "ex" }, sid === "s1" ? { s1: 80, a1: 1, s2: 80, a2: 42, r: "ex" } : { s1: 88, a1: 1, s2: 88, a2: 26, r: "gd" }, sid === "s1" ? "Beautiful recitation. Read ayahs 10 to 14 again before the next class." : "");
  await api.set("pub", "h_nlH_s1", { kind: "hw", classId: "nlA", refId: "nlH", sid: "s1", teacherUid: "t3", parentEmails: pe, data: { title: "Recite An-Nazi'at 1–14 to a parent", className: "Halaqa 3", due: day(2), link: "", created: day(0) } });
};
