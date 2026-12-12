/* captaincy.js - تبويب "كبتنة التيمات" (كل تبويب سكربت مستقل)
   الطريقة من سكربت Costa Fantasy: التيم يختار نفسه ويختار الكابتن ويكتب الباسورد ويأكد، ولوحة الكباتن بالمجموعات
   والتيمات اللي لسه ماكبتنتش. الإضافة هنا: الكبتنة جولة بجولة وبتتحسب تلقائي ×2/×3 في نقاط التيم.
   الباك إند: Captain.gs (?api=capInfo / capSave / capLock / capInit / capClear). الأدمن بيستخدم ADMIN_KEY. */
(function () {
  "use strict";
  var F = window.__fc, R = F.R, S = F.S, esc = F.esc;
  var ROOT = document.createElement("div"); ROOT.id = "capRoot";
  var ST = { info: null, err: "", loading: false, team: "", sel: {}, pwd: "", show: false, grp: "__all", sk: "team", sd: 1, admin: "", busy: false, off: 0, armed: false, bulkGw: 0, bulkDirty: false, bulkText: "", vg: 0, hp: false, hist: {}, hbusy: 0 };
  var wasCap = false, tmr = 0;
  /* بيفتكر آخر تيم وآخر مجموعة اتفتحت وآخر اختيارات كابتن (حتى لو لسه ماتأكدتش) */
  try {
    var _ui = JSON.parse(localStorage.getItem("fc_capui") || "null");
    if (_ui) { if (_ui.team) ST.team = _ui.team; if (_ui.grp) ST.grp = _ui.grp; if (_ui.sk) ST.sk = _ui.sk; if (_ui.sd) ST.sd = _ui.sd; }
  } catch (e) {}
  function persistUI() {
    try {
      localStorage.setItem("fc_capui", JSON.stringify({ team: ST.team, grp: ST.grp, sk: ST.sk, sd: ST.sd }));
      var gw = ST.info && ST.info.gw;
      if (ST.team && gw) localStorage.setItem("fc_capdraft", JSON.stringify({ gw: gw, team: ST.team, sel: ST.sel }));
    } catch (e) {}
  }
  /* أعمدة لوحة الكباتن: تشيك بوكس لكل عمود، واختيارك بيتحفظ في الجهاز */
  var COLS = [{ k: "team", l: "التيم" }, { k: "contest", l: "المسابقة" }, { k: "cap", l: "الكابتن" }, { k: "time", l: "التوقيت" }];
  var CV = { team: 1, contest: 1, cap: 1, time: 1 };
  try { var _cv = JSON.parse(localStorage.getItem("fc_capcols") || "null"); if (_cv) COLS.forEach(function (c) { if (_cv[c.k] != null) CV[c.k] = _cv[c.k] ? 1 : 0; }); } catch (e) {}
  function saveCols() { try { localStorage.setItem("fc_capcols", JSON.stringify(CV)); } catch (e) {} }
  function when(ts, fallback) { return (F.when && ts ? F.when(ts) : "") || fallback || ""; }

  (function () {
    var st = document.createElement("style"); st.id = "capCss";
    st.textContent =
      "#capRoot .cp-st{position:relative;overflow:hidden;padding:20px;border:0;color:#0B0F19;background:linear-gradient(135deg,color-mix(in srgb,var(--ac) 92%,#fff),color-mix(in srgb,var(--ac) 45%,#6D5BF0))}" +
      "#capRoot .cp-st:after{content:'';position:absolute;inset:auto -40px -60px auto;width:180px;height:180px;border-radius:50%;background:rgba(255,255,255,.22)}" +
      "#capRoot .cp-st .k{font-size:13px;font-weight:500;color:rgba(11,15,25,.72)}" +
      "#capRoot .cp-hr{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:6px;position:relative;z-index:1}" +
      "#capRoot .cp-hn{font-size:28px;font-weight:700}" +
      "#capRoot .cp-chip{display:inline-flex;align-items:center;padding:5px 12px;border-radius:99px;font-size:12.5px;font-weight:600}" +
      "#capRoot .cp-chip.ok{background:rgba(11,15,25,.85);color:#B8F34B}#capRoot .cp-chip.no{background:rgba(11,15,25,.85);color:#FF8A8A}" +
      "#capRoot .cp-chip.ac{background:color-mix(in srgb,var(--ac) 22%,transparent);color:var(--act)}" +
      "#capRoot .cp-cd{display:inline-block;margin-top:10px;padding:5px 12px;border-radius:99px;background:rgba(11,15,25,.14);font-size:13px;font-weight:500;position:relative;z-index:1}" +
      "#capRoot .cp-adm{position:absolute;top:14px;inset-inline-end:14px;z-index:2}" +
      "#capRoot .cp-step{font-size:13px;font-weight:600;color:var(--act);margin:16px 0 8px;display:flex;align-items:center;gap:8px}" +
      "#capRoot .cp-step i{width:22px;height:22px;border-radius:7px;background:var(--ac);color:#0B0F19;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:700}" +
      "#capRoot .cp-in{width:100%;height:48px;padding:0 14px;border-radius:14px;border:1.5px solid var(--ln);background:var(--s1);color:var(--tx);font:inherit;font-size:15px;outline:none}" +
      "#capRoot .cp-in:focus{border-color:var(--ac)}" +
      "#capRoot .cp-pw{position:relative}#capRoot .cp-pw .cp-in{padding-inline-end:48px}" +
      "#capRoot .cp-eye{position:absolute;top:50%;inset-inline-end:8px;transform:translateY(-50%);width:34px;height:34px;border:0;border-radius:10px;background:transparent;color:var(--mu);display:grid;place-items:center;cursor:pointer}" +
      "#capRoot .cp-blk{margin-top:12px;padding:12px;border-radius:16px;border:1px solid var(--ln);background:var(--s2)}" +
      "#capRoot .cp-bh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}" +
      "#capRoot .cp-note{font-size:12.5px;color:var(--mu);margin-bottom:8px}#capRoot .cp-note b{color:var(--tx)}" +
      "#capRoot .cp-mem{display:flex;flex-wrap:wrap;gap:8px}" +
      "#capRoot .cp-m{min-height:42px;padding:8px 14px;border-radius:12px;border:1.5px solid var(--ln);background:var(--s1);color:var(--tx);font:inherit;font-size:14px;cursor:pointer;transition:transform .15s,background-color .2s,border-color .2s}" +
      "#capRoot .cp-m:active{transform:scale(.96)}#capRoot .cp-m.on{background:var(--ac);border-color:var(--ac);color:#0B0F19;font-weight:600}" +
      "#capRoot .cp-msg{margin-top:14px;padding:11px 14px;border-radius:12px;font-size:13.5px;font-weight:500}" +
      "#capRoot .cp-msg.ok{background:color-mix(in srgb,#17d67e 16%,transparent);border:1px solid #17d67e}" +
      "#capRoot .cp-msg.no{background:color-mix(in srgb,#ff3b5c 14%,transparent);border:1px solid #ff3b5c}" +
      "#capRoot .cp-tabs{display:flex;gap:8px;overflow-x:auto;padding:2px 0 10px;scrollbar-width:none}#capRoot .cp-tabs::-webkit-scrollbar{display:none}" +
      "#capRoot .cp-tab{flex:none;padding:8px 16px;border-radius:99px;border:1.5px solid var(--ln);background:var(--s1);color:var(--tx);font:inherit;font-size:13px;font-weight:500;cursor:pointer}" +
      "#capRoot .cp-tab.on{background:var(--ac);border-color:var(--ac);color:#0B0F19;font-weight:600}" +
      "#capRoot .cp-tb th{cursor:pointer;white-space:nowrap}#capRoot .cp-tb td.cp-c{font-weight:600;color:var(--act)}" +
      "#capRoot .cp-hint{font-size:12px;color:var(--mu);margin-top:8px}" +
      "#capRoot .cp-past{margin:12px 2px 0}#capRoot .cp-past .cp-tabs{padding-top:8px}" +
      "#capRoot .cp-old{margin:0 0 10px;padding:9px 12px;border-radius:12px;background:color-mix(in srgb,var(--ac) 12%,transparent);border:1px solid color-mix(in srgb,var(--ac) 40%,transparent);font-size:12.5px}" +
      "#capRoot .cp-cols{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 2px 0;font-size:13px;color:var(--mu)}" +
      "#capRoot .cp-ck{display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border-radius:99px;border:1.5px solid var(--ln);background:var(--s1);color:var(--tx);font-size:13px;font-weight:500;cursor:pointer;user-select:none}" +
      "#capRoot .cp-ck input{width:17px;height:17px;margin:0;accent-color:var(--ac);cursor:pointer}" +
      "#capRoot .cp-ck:has(input:checked){border-color:var(--ac);background:color-mix(in srgb,var(--ac) 14%,var(--s1))}" +
      "#capAdm{position:fixed;inset:0;z-index:95;display:grid;place-items:center;padding:20px;background:rgba(4,6,12,.6);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}" +
      "#capAdm .tc{width:min(360px,100%);padding:22px;border-radius:24px;background:var(--s1);border:1px solid var(--ln);box-shadow:0 24px 60px rgba(0,0,0,.4)}" +
      "#capAdm h3{margin:0 0 12px;font-size:18px;font-weight:600}#capAdm .cp-in{margin-bottom:10px}" +
      "#capAdm .ab{display:grid;gap:8px;margin-top:6px}";
    document.head.appendChild(st);
  })();

  /* ---------- أدوات ---------- */
  function q(sel) { return ROOT.querySelector(sel); }
  function eyeSvg(off) {
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (off ? '<path d="M3 3l18 18M10.6 6.2A9.8 9.8 0 0 1 12 6c5 0 8.5 4.5 9.5 6a14 14 0 0 1-3 3.4M6.5 7.6C4.4 9 3 11 2.5 12c1 1.5 4.5 6 9.5 6 1.4 0 2.700-.3 3.800-.9"/>' : '<path d="M2.5 12C3.500 10.500 7 6 12 6s8.500 4.500 9.500 6c-1 1.500-4.500 6-9.500 6S3.500 13.500 2.500 12z"/><circle cx="12" cy="12" r="3"/>') + "</svg>";
  }
  function teamsList() {
    var seen = {}, out = [];
    ((ST.info && ST.info.teams) || []).forEach(function (e) { if (!seen[e.team]) { seen[e.team] = 1; out.push(e.team); } });
    return out.sort(function (a, b) { return a.localeCompare(b, "ar"); });
  }
  function teamEls() { return ((ST.info && ST.info.teams) || []).filter(function (e) { return e.team === ST.team; }); }
  function pickMap() { var m = {}; ((ST.info && ST.info.picks) || []).forEach(function (x) { m[x.team + "|" + x.contest] = x; }); return m; }
  function findTeam(txt) {
    txt = (txt || "").trim().toLowerCase(); if (!txt) return "";
    var L = teamsList(), hit = "", part = [];
    L.forEach(function (t) { var l = t.toLowerCase(); if (l === txt) hit = t; else if (l.indexOf(txt) > -1) part.push(t); });
    return hit || (part.length === 1 ? part[0] : "");
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function now() { return Date.now() + ST.off; }

  /* ---------- الرسم ---------- */
  function statusHtml() {
    var I = ST.info;
    var open = I.gw && !I.locked;
    return '<div class="cd cp-st"><div class="k">كبتنة التيمات</div><div class="cp-hr"><b class="cp-hn">' + (I.gw ? "الجولة " + I.gw : "مفيش جولة جاية") + '</b><span class="cp-chip ' + (open ? "ok" : "no") + '">' + (open ? "مفتوحة" : "مقفولة") + '</span></div><div class="cp-cd" id="capCd"></div><button class="chip cp-adm" data-capact="admin">إدارة</button></div>';
  }
  function formHtml() {
    var I = ST.info, dis = I.locked || !I.gw;
    return '<div class="cd" style="margin-top:12px"><div class="ct">اكبتن تيمك</div>' +
      (I.locked ? '<div class="cp-msg no" style="margin:0 0 6px">الكبتنة مقفولة حاليًا. هتتفتح لما الأدمن يفتحها للجولة الجاية.</div>' : "") +
      (I.autoFrom > 0 && I.gw >= I.autoFrom ? '<div class="cp-hint" style="margin:0 0 4px">التيم اللي مايكبتنش قبل الديدلاين، كابتنه بيبقى تلقائي أضعف عضو عنده في الجولة.</div>' : "") +
      '<div class="cp-step"><i>1</i>اختار تيمك</div>' + teamPicker() +
      '<div class="cp-step"><i>2</i>اختار الكابتن</div><div id="capBlocks">' + blocksHtml() + "</div>" +
      '<div class="cp-step"><i>3</i>باسورد التيم</div><div class="cp-pw"><input class="cp-in" id="capPwd" type="' + (ST.show ? "text" : "password") + '" placeholder="اكتب باسورد التيم" autocomplete="off"><button type="button" class="cp-eye" data-capeye aria-label="إظهار أو إخفاء الباسورد">' + eyeSvg(ST.show) + "</button></div>" +
      '<button class="btn b1" id="capSave" data-capsave style="width:100%;margin-top:16px"' + (dis ? " disabled" : "") + ">تأكيد الكبتنة</button>" +
      '<div id="capMsg"></div>' + (I.noPassword ? '<div class="cp-hint">فيه ' + I.noPassword + " تيم لسه ملوش باسورد (الأدمن يضغط إدارة ثم تجهيز الباسوردات).</div>" : "") + "</div>";
  }
  /* اختيار التيم: قايمة منسدلة فيها بحث (من welcome.js)، ولو مش موجودة بنرجع للحقل العادي */
  function teamPicker() {
    var SD = window.__sdrop;
    if (!SD) return '<input class="cp-in" id="capTeamIn" list="capTeams" placeholder="ابحث عن اسم التيم..." autocomplete="off"><datalist id="capTeams">' + teamsList().map(function (t) { return '<option value="' + esc(t) + '"></option>'; }).join("") + "</datalist>";
    return SD.html("capTeam", {
      ph: "ابحث واختار تيمك...", value: ST.team,
      options: function () {
        var seen = {}, L = [];
        ((ST.info && ST.info.teams) || []).forEach(function (e) { if (!seen[e.team]) { seen[e.team] = 1; L.push({ v: e.team, l: e.team, t: e.group || "" }); } });
        return L.sort(function (a, b) { return a.l.localeCompare(b.l, "ar"); });
      },
      onPick: function (v) { ST.team = v; seedSel(); drawBlocks(); msg("", true); }
    });
  }
  function blocksHtml() {
    if (!ST.team) return '<p class="mut" style="margin:0">اختار تيمك الأول.</p>';
    var els = teamEls(), P = pickMap();
    if (!els.length) return '<p class="mut" style="margin:0">التيم ده مفيهوش مسابقة فيها كابتن.</p>';
    return els.map(function (e) {
      var saved = P[e.team + "|" + e.contest], cur = ST.sel[e.contest];
      return '<div class="cp-blk"><div class="cp-bh"><b>' + esc(e.contest || "المسابقة") + '</b><span class="cp-chip ac">' + esc(e.capType) + " ×" + e.capMult + "</span></div>" +
        (saved ? '<div class="cp-note">الكابتن الحالي: <b>' + esc(saved.person) + "</b> · " + esc(when(saved.ts, saved.time)) + "</div>" : '<div class="cp-note">لسه ماكبتنتش في المسابقة دي.</div>') +
        '<div class="cp-mem">' + e.members.map(function (m) {
          return '<button type="button" class="cp-m' + (cur === m.entryId ? " on" : "") + '" data-capc="' + esc(e.contest) + '" data-cape="' + esc(m.entryId) + '">' + esc(m.person) + "</button>";
        }).join("") + "</div></div>";
    }).join("");
  }
  /* الجولة اللي اللوحة بتعرضها: الجاية (الافتراضي) أو أي جولة فاتت */
  function viewGw() { var I = ST.info || {}; return ST.vg && ST.vg !== I.gw ? ST.vg : I.gw; }
  function isPast() { var I = ST.info || {}; return !!(ST.vg && ST.vg !== I.gw); }
  function memberName(team, contest, entryId) {
    var hit = ((ST.info && ST.info.teams) || []).filter(function (e) { return e.team === team && (e.contest || "") === (contest || ""); })[0], nm = "";
    ((hit && hit.members) || []).forEach(function (m) { if (String(m.entryId) === String(entryId)) nm = m.person; });
    if (!nm) ((ST.info && ST.info.teams) || []).forEach(function (e) { if (e.team === team) (e.members || []).forEach(function (m) { if (!nm && String(m.entryId) === String(entryId)) nm = m.person; }); });
    return nm;
  }
  function normPicks(list) {
    return (list || []).map(function (x) {
      return { team: x.team, contest: x.contest || "", entryId: x.entryId, person: x.person || memberName(x.team, x.contest, x.entryId) || (x.entryId != null ? "#" + x.entryId : ""), time: x.time || "", ts: x.ts || 0 };
    });
  }
  /* كباتن جولة فاتت: من capGw، ولو السيرفر مش عارفه بنرجع لسجل الكباتن (capHistory) */
  function fetchHist(g) {
    return F.api({ api: "capGw", gw: g }).then(function (r) {
      if (r && r.success !== false && r.picks) return normPicks(r.picks);
      throw new Error("capGw");
    }).catch(function () {
      return F.api({ api: "capHistory" }).then(function (r) {
        if (!r || r.success === false) throw new Error("capHistory");
        var G = (r.caps || {})[g] || {}, out = [];
        ((ST.info && ST.info.teams) || []).forEach(function (e) {
          var id = G[e.team + "|" + (e.contest || "")];
          if (id === undefined) id = G[e.team + "|" + e.contest];
          if (id !== undefined && id !== null && id !== "") out.push({ team: e.team, contest: e.contest || "", entryId: id });
        });
        return normPicks(out);
      });
    });
  }
  function pickView(g) {
    var I = ST.info || {}; g = Math.floor(Number(g));
    if (!g || g === I.gw) { ST.vg = 0; ST.hbusy = 0; drawBoard(); return; }
    ST.vg = g;
    if (ST.hist[g]) { ST.hbusy = 0; drawBoard(); return; }
    ST.hbusy = g; drawBoard();
    fetchHist(g).then(function (picks) {
      ST.hist[g] = picks; if (ST.hbusy === g) ST.hbusy = 0; drawBoard();
    }).catch(function () {
      if (ST.hbusy === g) { ST.hbusy = 0; ST.vg = 0; }
      F.toast("تعذّر تحميل كباتن الجولة " + g); drawBoard();
    });
  }
  function viewMap() {
    if (!isPast()) return pickMap();
    var m = {}; (ST.hist[ST.vg] || []).forEach(function (x) { m[x.team + "|" + (x.contest || "")] = x; }); return m;
  }
  function boardRows() {
    var P = viewMap(), past = isPast();
    return ST.info.teams.map(function (e) {
      var p = past ? P[e.team + "|" + (e.contest || "")] : (P[e.team + "|" + e.contest] || P[e.team + "|" + (e.contest || "")]);
      return { team: e.team, group: e.group || "", contest: e.contest || "", cap: p ? p.person : "", time: p ? p.time : "", ts: p ? p.ts : 0 };
    });
  }
  function boardHtml() {
    var rows = boardRows(), groups = [], seen = {}, vgw = viewGw(), past = isPast(), I0 = ST.info || {};
    rows.forEach(function (r) { if (!seen[r.group]) { seen[r.group] = 1; groups.push(r.group); } });
    var left = rows.filter(function (r) { return !r.cap; }).length;
    var tabs = '<button class="cp-tab' + (ST.grp === "__all" ? " on" : "") + '" data-capg="__all">الكل</button>' +
      groups.map(function (g) { return '<button class="cp-tab' + (ST.grp === g ? " on" : "") + '" data-capg="' + esc(g) + '">' + esc(g || "بدون مجموعة") + "</button>"; }).join("") +
      '<button class="cp-tab' + (ST.grp === "__left" ? " on" : "") + '" data-capg="__left">لسه ماكبتنوش (' + left + ")</button>";
    var L = rows.filter(function (r) { return ST.grp === "__all" ? true : ST.grp === "__left" ? !r.cap : r.group === ST.grp; });
    L.sort(function (a, b) {
      var k = ST.sk, x = a[k], y = b[k];
      if (k === "ts") return (x - y) * ST.sd;
      return String(x).localeCompare(String(y), "ar") * ST.sd;
    });
    var arr = function (k) { return ST.sk === k ? (ST.sd > 0 ? " ▲" : " ▼") : ""; };
    var vis = COLS.filter(function (c) { return CV[c.k]; });
    var cell = {
      team: function (r) { return "<td><b>" + esc(r.team) + "</b></td>"; },
      contest: function (r) { return "<td>" + esc(r.contest) + "</td>"; },
      cap: function (r) { return '<td class="cp-c">' + (r.cap ? esc(r.cap) : '<span class="mut">–</span>') + "</td>"; },
      time: function (r) { return "<td>" + (r.ts ? esc(when(r.ts, r.time)) : '<span class="mut">–</span>') + "</td>"; }
    };
    var body = L.map(function (r, i) {
      return "<tr><td>" + (i + 1) + "</td>" + vis.map(function (c) { return cell[c.k](r); }).join("") + "</tr>";
    }).join("");
    var colsBar = '<div class="cp-cols"><span>الأعمدة:</span>' + COLS.map(function (c) {
      return '<label class="cp-ck"><input type="checkbox" data-capcol="' + c.k + '"' + (CV[c.k] ? " checked" : "") + "><span>" + c.l + "</span></label>";
    }).join("") + "</div>";
    var last = (I0.gw || S.cur || S.gw || 1) - 1, gwChips = "";
    if (I0.gw) gwChips += '<button class="cp-tab' + (past ? "" : " on") + '" data-capvg="' + I0.gw + '">الجولة ' + I0.gw + "" + "</button>";
    for (var gi = last; gi >= 1; gi--) gwChips += '<button class="cp-tab' + (past && ST.vg === gi ? " on" : "") + '" data-capvg="' + gi + '">الجولة ' + gi + "</button>";
    var pastBar = '<div class="cp-cols cp-past" style="margin-top:6px;display:block"><button type="button" class="chip" data-capvg="toggle">📅 كباتن الجولات السابقة' + (past ? " · الجولة " + vgw : "") + (ST.hp ? " ▲" : " ▼") + "</button>" +
      (ST.hp || past ? '<div class="cp-tabs">' + gwChips + "</div>" : "") + "</div>";
    var oldNote = past ? '<div class="cp-old">' + (ST.hbusy ? "بيجيب كباتن الجولة " + vgw + " ..." : "بتشوف كباتن الجولة " + vgw + " (جولة فاتت)." + (I0.autoFrom > 0 && vgw >= I0.autoFrom ? " التيم اللي ماكبتنش فيها اتحسب له أضعف عضو تلقائي." : "")) + "</div>" : "";
    return colsBar + '<div class="cp-cols" style="margin-top:6px"><button type="button" class="chip" data-capcopy>📋 نسخ اللوحة</button></div>' + pastBar + F.card("كباتن الجولة " + vgw,
      '<div class="ct">لوحة الكباتن - الجولة ' + (vgw || "–") + "</div>" + oldNote + '<div class="cp-tabs">' + tabs + "</div>" +
      '<div class="tbl-sc"><table class="mini-t cp-tb"><thead><tr><th>#</th>' + vis.map(function (c) { var sk = c.k === "time" ? "ts" : c.k; return '<th data-caps="' + sk + '">' + c.l + arr(sk) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      (body || '<tr><td colspan="' + (vis.length + 1) + '" class="mut">مفيش نتايج</td></tr>') + "</tbody></table></div>", "plus ov-full");
  }
  function draw() {
    if (ST.err) { ROOT.innerHTML = '<div class="empty">' + esc(ST.err) + '<br><button class="btn b2" data-capact="retry" style="margin-top:12px">حاول تاني</button></div>'; return; }
    if (!ST.info) { ROOT.innerHTML = '<div class="plz" style="min-height:160px"></div><div class="plz" style="min-height:260px"></div>'; return; }
    ROOT.innerHTML = '<div id="capStatus">' + statusHtml() + "</div>" + formHtml() + '<div id="capBoard" style="margin-top:12px">' + boardHtml() + "</div>";
    var ti = q("#capTeamIn"); if (ti) ti.value = ST.team;
    var pw = q("#capPwd"); if (pw) pw.value = ST.pwd;
    tick();
  }
  function drawBoard() { var b = q("#capBoard"); if (b) b.innerHTML = boardHtml(); }
  function drawBlocks() { var b = q("#capBlocks"); if (b) b.innerHTML = blocksHtml(); }
  function drawStatus() { var b = q("#capStatus"); if (b) { b.innerHTML = statusHtml(); tick(); } }
  function msg(text, ok) { var m = q("#capMsg"); if (m) m.innerHTML = text ? '<div class="cp-msg ' + (ok ? "ok" : "no") + '">' + esc(text) + "</div>" : ""; }

  function tick() {
    var el = q("#capCd"), I = ST.info; if (!el || !I) return;
    if (!I.deadline) { el.textContent = ""; return; }
    var left = I.deadline - now();
    if (left <= 0) { el.textContent = "الديدلاين عدّى"; if (!I.locked) { I.locked = true; drawStatus(); var s = q("#capSave"); if (s) s.disabled = true; } return; }
    var d = Math.floor(left / 864e5), h = Math.floor(left % 864e5 / 36e5), m = Math.floor(left % 36e5 / 6e4), s2 = Math.floor(left % 6e4 / 1e3);
    el.textContent = "باقي على الديدلاين " + (d ? d + " يوم " : "") + pad(h) + ":" + pad(m) + ":" + pad(s2);
  }

  /* ---------- بيانات ---------- */
  function load(silent) {
    if (!silent) { ST.loading = true; ST.err = ""; if (!ST.info) draw(); }
    return F.api({ api: "capInfo" }).then(function (r) {
      ST.loading = false;
      if (!r || r.success === false) { ST.err = (r && r.message) || "تعذّر تحميل الكبتنة"; if (!ST.info) draw(); return; }
      ST.err = ""; ST.info = r; ST.off = (r.now || Date.now()) - Date.now();
      if (ST.team && !teamsList().some(function (t) { return t === ST.team; })) ST.team = "";
      if (ST.team && !Object.keys(ST.sel).length) seedSel();
      draw();
    }).catch(function () { ST.loading = false; if (!ST.info) { ST.err = "تعذّر الاتصال بالسيرفر"; draw(); } });
  }
  function seedSel() {
    ST.sel = {}; var P = pickMap();
    teamEls().forEach(function (e) { var p = P[e.team + "|" + e.contest]; if (p) ST.sel[e.contest] = String(p.entryId); });
    try {
      var d = JSON.parse(localStorage.getItem("fc_capdraft") || "null"), gw = ST.info && ST.info.gw;
      if (d && gw && d.gw === gw && d.team === ST.team && d.sel) {
        teamEls().forEach(function (e) { var v = d.sel[e.contest]; if (v && !P[e.team + "|" + e.contest] && (e.members || []).some(function (m) { return String(m.entryId) === String(v); })) ST.sel[e.contest] = String(v); });
      }
    } catch (x) {}
  }
  function ping() {
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      var c = new C(), t0 = c.currentTime;
      [660, 880, 1320].forEach(function (f, i) {
        var o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.value = f;
        var t = t0 + i * 0.09; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.3);
      });
      setTimeout(function () { c.close(); }, 700);
    } catch (e) {}
  }
  function save() {
    if (ST.busy) return;
    if (!ST.team) { msg("اختار تيمك الأول", false); return; }
    var picks = teamEls().filter(function (e) { return ST.sel[e.contest]; }).map(function (e) { return { contest: e.contest, entryId: ST.sel[e.contest] }; });
    if (!picks.length) { msg("اختار الكابتن", false); return; }
    if (!ST.pwd) { msg("اكتب باسورد التيم", false); return; }
    ST.busy = true; var b = q("#capSave"); if (b) { b.disabled = true; b.textContent = "جاري التأكيد..."; }
    F.api({ api: "capSave", team: ST.team, password: ST.pwd, picks: JSON.stringify(picks) }).then(function (r) {
      ST.busy = false;
      if (r && r.success) {
        ST.pwd = ""; ping(); if (window.__capPicks) window.__capPicks.fresh(); F.toast(r.message);
        if (F.load && r.gw === S.gw) F.load();
        return load(true).then(function () { seedSel(); drawBlocks(); drawBoard(); var pw = q("#capPwd"); if (pw) pw.value = ""; var bb = q("#capSave"); if (bb) { bb.disabled = !!(ST.info && ST.info.locked); bb.textContent = "تأكيد الكبتنة"; } msg(r.message, true); });
      }
      var bb = q("#capSave"); if (bb) { bb.disabled = false; bb.textContent = "تأكيد الكبتنة"; }
      msg((r && r.message) || "تعذّر التأكيد", false);
    }).catch(function () { ST.busy = false; var bb = q("#capSave"); if (bb) { bb.disabled = false; bb.textContent = "تأكيد الكبتنة"; } msg("فشل الاتصال بالسيرفر", false); });
  }

  /* ---------- الكابتن التلقائي ----------
     التيم اللي ماكبتنش في الجولة بيبقى كابتنه أضعف عضو عنده (أقل صافي نقاط، ولو اتساووا بالأقل في الأيدي).
     السيرفر بيعلّم الأعضاء (capAuto) والتطبيق بيختار الأضعف بعد حساب النقاط اللايف، فبيتحدّث مع اللايف. */
  R.afterDerive = function () {
    var D = S.D; if (!D || !D.members) return;
    var G = {};
    D.members.forEach(function (m) {
      if (!m.capAuto) return;
      (G[m.team + "|" + m.contest] = G[m.team + "|" + m.contest] || []).push(m);
      m.isCaptain = false;
    });
    Object.keys(G).forEach(function (k) {
      var L = G[k].filter(function (m) { return m.ok !== false; });
      if (!L.length) L = G[k];
      var low = L[0];
      L.forEach(function (m) {
        var a = Number(m.d && m.d.net) || 0, b = Number(low.d && low.d.net) || 0;
        if (a < b || (a === b && String(m.entryId) < String(low.entryId))) low = m;
      });
      low.isCaptain = true;
    });
  };

  /* ---------- الأدمن ---------- */
  function adminOpen() {
    var d = document.getElementById("capAdm");
    if (!d) { d = document.createElement("div"); d.id = "capAdm"; document.body.appendChild(d); }
    var I = ST.info || {};
    d.innerHTML = '<div class="tc"><h3>إدارة الكبتنة</h3><input class="cp-in" id="capKey" type="password" placeholder="مفتاح الأدمن (ADMIN_KEY)" value="' + esc(ST.admin) + '" autocomplete="off">' +
      '<div class="ab"><button class="btn b1" data-capadm="lock">' + (I.locked ? "فتح الكبتنة" : "قفل الكبتنة") + '</button><button class="btn b2" data-capadm="auto">' + (I.autoFrom > 0 ? "الكابتن التلقائي: شغال من الجولة " + I.autoFrom + " (اضغط للإيقاف)" : "الكابتن التلقائي: موقوف (اضغط للتشغيل)") + '</button><button class="btn b2" data-capadm="init">تجهيز الباسوردات (يملى الفاضي بأرقام عشوائية)</button>' +
      '<button class="btn b2" data-capadm="clear" id="capClr">تصفير كباتن الجولة ' + (I.gw || "") + '</button><button class="btn b1" data-capadm="bulk">📋 كباتن أي جولة (لصق / تعديل / تسجيل)</button><button class="btn b2" data-capadm="copy">نسخ لوحة الكباتن</button><button class="btn b2" data-capadm="close">إغلاق</button></div><div id="capAdmMsg" class="cp-hint"></div></div>';
    ST.armed = false;
  }

  /* ---------- نسخ ولصق الكباتن (الأدمن) ---------- */
  function boardText(tsv) {
    var rows = boardRows();
    return (tsv ? ["التيم\tالمسابقة\tالكابتن\tالوقت"] : []).concat(rows.map(function (r) {
      return tsv ? [r.team, r.contest, r.cap || "", r.ts ? when(r.ts, r.time) : ""].join("\t") : r.team + (r.contest ? " (" + r.contest + ")" : "") + " - " + (r.cap || "لسه");
    })).join("\n");
  }
  function copyText(txt, okMsg) {
    var done = function () { F.toast(okMsg || "اتنسخ"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { legacyCopy(txt); done(); });
    else { legacyCopy(txt); done(); }
  }
  function legacyCopy(txt) { var a = document.createElement("textarea"); a.value = txt; a.style.cssText = "position:fixed;left:-9999px"; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); } catch (e) {} a.remove(); }
  function copyBoard() { if (!ST.info) return; copyText(boardText(true), "اتنسخت لوحة الكباتن (تلصقها في إكسيل/واتساب)"); }

  function nz(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, " ").replace(/\s+/g, " ").trim();
  }
  function pickOne(list, txt, key) {
    var n = nz(txt); if (!n) return null;
    var ex = list.filter(function (x) { return nz(key(x)) === n; });
    if (ex.length === 1) return ex[0];
    if (ex.length > 1) return null;
    var part = list.filter(function (x) { var k = nz(key(x)); return k.indexOf(n) > -1 || (k && n.indexOf(k) > -1); });
    return part.length === 1 ? part[0] : null;
  }
  function parseBulk(text) {
    var info = ST.info || { teams: [] }, byTeam = {}, out = [];
    (info.teams || []).forEach(function (e) { (byTeam[e.team] = byTeam[e.team] || []).push(e); });
    var teamsL = Object.keys(byTeam);
    String(text || "").split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim(); if (!line) return;
      var parts = line.split(/\t+|\s*[|=:؛;→]+\s*|\s*->\s*|\s*[،,]\s*|\s+[-–—]+\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (parts.length < 2) { out.push({ raw: line, err: "السطر محتاج: اسم التيم ثم اسم الكابتن" }); return; }
      var team = pickOne(teamsL, parts[0], function (x) { return x; });
      if (!team) { out.push({ raw: line, err: "التيم \"" + parts[0] + "\" مش لاقيه أو متكرر" }); return; }
      var els = byTeam[team];
      if (parts[2]) { var cf = els.filter(function (e) { return nz(e.contest).indexOf(nz(parts[2])) > -1; }); if (cf.length) els = cf; }
      var picks = [], names = [];
      els.forEach(function (e) {
        var mem = e.members || [], m = null, who = parts[1];
        if (/^\d+$/.test(who)) { m = mem.filter(function (x) { return String(x.entryId) === who; })[0] || (Number(who) >= 1 && Number(who) <= mem.length ? mem[Number(who) - 1] : null); }
        if (!m) m = pickOne(mem, who, function (x) { return x.person; });
        if (m) { picks.push({ contest: e.contest, entryId: String(m.entryId) }); names.push(m.person + (els.length > 1 && e.contest ? " (" + e.contest + ")" : "")); }
      });
      if (!picks.length) { out.push({ raw: line, team: team, err: "\"" + parts[1] + "\" مش عضو في " + team }); return; }
      out.push({ raw: line, team: team, picks: picks, names: names });
    });
    return out;
  }
  function bulkGwSel() { var I = ST.info || {}; var g = Number(ST.bulkGw) || I.gw || S.cur || S.gw || 1; return g; }
  function bulkOpen(keepText) {
    var d = document.getElementById("capAdm"); if (!d) return;
    var I = ST.info || {}, next = I.gw || 0, curG = S.cur || S.gw || 0, g = bulkGwSel();
    var opts = []; if (curG && curG !== next) opts.push([curG, "الجولة " + curG + " (الحالية)"]); if (next) opts.push([next, "الجولة " + next + " (الجاية)"]);
    if (!opts.some(function (o) { return o[0] === g; })) opts.push([g, "الجولة " + g]);
    var chips = opts.map(function (o) { return '<button type="button" class="cp-tab' + (o[0] === g ? " on" : "") + '" data-capadm="bgw" data-gw="' + o[0] + '">' + o[1] + "</button>"; }).join("");
    d.innerHTML = '<div class="tc"><h3>كباتن الجولة ' + g + '</h3><div class="cp-hint" style="margin:0 0 8px">اختار الجولة، والكباتن المسجلين فيها هيظهروا تحت تقدر تعدّلهم، أو الصق كباتن من عندك. التسجيل بيكتب فوق اختيار نفس التيم في نفس الجولة.</div>' +
      '<div class="cp-tabs" style="padding-bottom:6px">' + chips + '</div>' +
      '<input class="cp-in" id="capBGw" type="number" inputmode="numeric" min="1" max="60" placeholder="أو اكتب رقم جولة تانية" value="' + (g === next || g === curG ? "" : g) + '" style="margin-bottom:8px">' +
      '<div class="cp-hint" style="margin:0 0 6px">سطر لكل تيم: <b>اسم التيم - اسم الكابتن</b> (الفاصل: - أو : أو | أو تاب من إكسيل). لو التيم عنده أكتر من مسابقة اكتب اسم المسابقة كعمود تالت. الاسم ممكن يبقى جزء منه أو رقم الـ entry.</div>' +
      '<textarea class="cp-in" id="capBulkTx" rows="8" placeholder="ذئاب الجبل - محمد أحمد&#10;النسور : علي" style="min-height:150px;resize:vertical;direction:rtl">' + esc(keepText ? (ST.bulkText || "") : "") + '</textarea>' +
      '<input class="cp-in" id="capKey" type="password" placeholder="مفتاح الأدمن (ADMIN_KEY)" value="' + esc(ST.admin) + '" autocomplete="off" style="margin-top:8px">' +
      '<div class="ab"><button class="btn b2" data-capadm="bload">📥 هات الكباتن المسجلين في الجولة دي</button><button class="btn b2" data-capadm="bpreview">معاينة</button><button class="btn b1" data-capadm="bsave" id="capBSave" disabled>تسجيل الكل</button><button class="btn b2" data-capadm="bclear" id="capBClr">🗑 تصفير كباتن الجولة ' + g + '</button><button class="btn b2" data-capadm="bback">رجوع</button></div><div id="capBulkOut"></div><div id="capAdmMsg" class="cp-hint"></div></div>';
    ST.bulkRows = null; ST.armed = false;
    if (!keepText) { ST.bulkDirty = false; ST.bulkText = ""; bulkLoad(true); }
  }
  /* تحميل الكباتن المسجلين فعلًا في الجولة المختارة جوه الصندوق عشان تعدّل عليهم */
  function bulkLoad(auto) {
    var g = bulkGwSel(), msgEl = document.getElementById("capAdmMsg"), tx = document.getElementById("capBulkTx");
    if (!tx) return;
    if (auto && ST.bulkDirty) return;
    if (msgEl) msgEl.textContent = "بيجيب كباتن الجولة " + g + " ...";
    F.api({ api: "capGw", gw: g }).then(function (r) {
      var tx2 = document.getElementById("capBulkTx"), m2 = document.getElementById("capAdmMsg"); if (!tx2 || bulkGwSel() !== g) return;
      if (!r || r.success === false) { var em = r && r.message; if (m2) m2.textContent = em && em.indexOf("غير معروف") > -1 ? "السيرفر لسه على نسخة قديمة: اعمل Deploy ← New version في Apps Script" : (em || "تعذّر تحميل الكباتن"); return; }
      var cnt = {}; ((ST.info && ST.info.teams) || []).forEach(function (e) { cnt[e.team] = (cnt[e.team] || 0) + 1; });
      var picks = (r.picks || []).slice().sort(function (a, b) { return String(a.team).localeCompare(String(b.team), "ar"); });
      tx2.value = picks.map(function (p) { return p.team + " - " + p.person + (cnt[p.team] > 1 && p.contest ? " - " + p.contest : ""); }).join("\n");
      ST.bulkText = tx2.value; ST.bulkDirty = false;
      if (m2) m2.textContent = picks.length ? "اتحمّل " + picks.length + " كابتن مسجلين في الجولة " + g + " - عدّل اللي عايزه وبعدين معاينة ثم تسجيل" : "مفيش كباتن مسجلين في الجولة " + g + " لسه - الصق كباتنك";
      if (picks.length) bulkPreview();
    }).catch(function () { var m3 = document.getElementById("capAdmMsg"); if (m3) m3.textContent = "فشل الاتصال بالسيرفر"; });
  }
  function bulkPickGw(g) {
    g = Math.floor(Number(g)); if (!(g >= 1 && g <= 60)) return;
    var tx = document.getElementById("capBulkTx"); if (tx) ST.bulkText = tx.value;
    var kk = document.getElementById("capKey"); if (kk && kk.value) ST.admin = kk.value;
    ST.bulkGw = g; bulkOpen(ST.bulkDirty);
  }
  function bulkPreview() {
    var tx = document.getElementById("capBulkTx"), out = document.getElementById("capBulkOut"), sv = document.getElementById("capBSave");
    if (!tx || !out) return;
    ST.bulkText = tx.value; var rows = parseBulk(tx.value); ST.bulkRows = rows;
    var ok = rows.filter(function (r) { return r.picks; }).length;
    out.innerHTML = rows.length ? '<div style="margin-top:10px;max-height:240px;overflow:auto;display:grid;gap:6px">' + rows.map(function (r) {
      return '<div class="cp-msg ' + (r.picks ? "ok" : "no") + '" style="margin:0">' + (r.picks ? "✓ <b>" + esc(r.team) + "</b> ← " + esc(r.names.join("، ")) : "✗ " + esc(r.err) + "<br><small>" + esc(r.raw) + "</small>") + "</div>";
    }).join("") + "</div>" : '<div class="cp-hint">مفيش سطور.</div>';
    if (sv) { sv.disabled = !ok; sv.textContent = ok ? "تسجيل " + ok + " تيم" : "تسجيل الكل"; }
  }
  function bulkSave() {
    var rows = (ST.bulkRows || []).filter(function (r) { return r.picks; }), key = (document.getElementById("capKey") || {}).value || ST.admin;
    var msgEl = document.getElementById("capAdmMsg"), sv = document.getElementById("capBSave");
    if (!rows.length) return;
    if (!key) { if (msgEl) msgEl.textContent = "اكتب مفتاح الأدمن الأول"; return; }
    ST.admin = key; if (sv) sv.disabled = true;
    var i = 0, okN = 0, bad = [];
    (function next() {
      if (i >= rows.length) {
        if (msgEl) msgEl.innerHTML = "اتسجّل " + okN + " من " + rows.length + " للجولة " + bulkGwSel() + (bad.length ? "<br>" + bad.map(function (b) { return "✗ " + esc(b); }).join("<br>") : "");
        ST.hist = {}; load(true).then(function () { drawBoard(); }); if (okN) { ping(); if (window.__capPicks) window.__capPicks.fresh(); if (F.load && bulkGwSel() === S.gw) F.load(); } return;
      }
      var r = rows[i++]; if (msgEl) msgEl.textContent = "بيسجّل " + i + " / " + rows.length + " ...";
      F.api({ api: "capBulk", key: key, team: r.team, picks: JSON.stringify(r.picks), gw: bulkGwSel() }).then(function (res) {
        if (res && res.success) okN++; else bad.push(r.team + ": " + ((res && res.message) || "فشل"));
      }).catch(function () { bad.push(r.team + ": فشل الاتصال"); }).then(next);
    })();
  }

  function adminRun(what, el) {
    var key = (document.getElementById("capKey") || {}).value || ST.admin; ST.admin = key;
    var out = document.getElementById("capAdmMsg"), I = ST.info || {};
    if (what === "close") { var d = document.getElementById("capAdm"); if (d) d.remove(); return; }
    if (what === "copy") { copyBoard(); return; }
    if (what === "bulk") { ST.bulkGw = 0; ST.bulkDirty = false; bulkOpen(false); return; }
    if (what === "bgw") { bulkPickGw(el && el.getAttribute("data-gw")); return; }
    if (what === "bload") { bulkLoad(false); return; }
    if (what === "bclear") {
      var gk = (document.getElementById("capKey") || {}).value || ST.admin, gg = bulkGwSel(), mo = document.getElementById("capAdmMsg"), cb = document.getElementById("capBClr");
      if (!gk) { if (mo) mo.textContent = "اكتب مفتاح الأدمن الأول"; return; }
      if (!ST.armed) { ST.armed = true; if (cb) cb.textContent = "اضغط تاني للتأكيد - هيتمسح كل كباتن الجولة " + gg; return; }
      ST.armed = false; ST.admin = gk; if (mo) mo.textContent = "جاري التصفير...";
      F.api({ api: "capClear", key: gk, gw: gg }).then(function (r) {
        if (mo) mo.textContent = (r && r.message) || "تم";
        var tx0 = document.getElementById("capBulkTx"); if (tx0) tx0.value = ""; ST.bulkText = ""; ST.bulkDirty = false;
        ST.hist = {}; load(true).then(function () { drawBoard(); if (F.load && gg === S.gw) F.load(); });
      }).catch(function () { if (mo) mo.textContent = "فشل الاتصال بالسيرفر"; });
      return;
    }
    if (what === "bpreview") { bulkPreview(); return; }
    if (what === "bsave") { bulkSave(); return; }
    if (what === "bback") { adminOpen(); return; }
    if (!key) { if (out) out.textContent = "اكتب مفتاح الأدمن الأول"; return; }
    if (what === "clear" && !ST.armed) { ST.armed = true; var c = document.getElementById("capClr"); if (c) c.textContent = "اضغط تاني للتأكيد"; return; }
    var p = { key: key };
    if (what === "lock") { p.api = "capLock"; p.locked = I.locked ? 0 : 1; }
    else if (what === "auto") { p.api = "capAuto"; p.from = I.autoFrom > 0 ? "off" : ""; }
    else if (what === "init") p.api = "capInit";
    else { p.api = "capClear"; p.gw = I.gw; }
    if (out) out.textContent = "جاري التنفيذ...";
    F.api(p).then(function (r) {
      if (out) out.textContent = (r && r.message) || "تم";
      ST.armed = false;
      return load(true).then(function () { var d = document.getElementById("capAdm"); if (d) adminOpen(); var o2 = document.getElementById("capAdmMsg"); if (o2 && r) o2.textContent = r.message || "تم"; });
    }).catch(function () { if (out) out.textContent = "فشل الاتصال بالسيرفر"; });
  }

  /* ---------- الأحداث ---------- */
  ROOT.addEventListener("click", function (e) {
    var t = e.target, b;
    if ((b = t.closest("[data-capc]"))) { ST.sel[b.getAttribute("data-capc")] = b.getAttribute("data-cape"); persistUI(); drawBlocks(); return; }
    if ((b = t.closest("[data-capvg]"))) { var vv = b.getAttribute("data-capvg"); if (vv === "toggle") { ST.hp = !ST.hp; drawBoard(); } else pickView(vv); return; }
    if ((b = t.closest("[data-capg]"))) { ST.grp = b.getAttribute("data-capg"); persistUI(); drawBoard(); return; }
    if ((b = t.closest("[data-caps]"))) { var k = b.getAttribute("data-caps"); if (ST.sk === k) ST.sd = -ST.sd; else { ST.sk = k; ST.sd = 1; } persistUI(); drawBoard(); return; }
    if (t.closest("[data-capcopy]")) { copyBoard(); return; }
    if (t.closest("[data-capeye]")) { ST.show = !ST.show; var pw = q("#capPwd"); if (pw) pw.type = ST.show ? "text" : "password"; var ey = t.closest("[data-capeye]"); ey.innerHTML = eyeSvg(ST.show); return; }
    if (t.closest("[data-capsave]")) { save(); return; }
    if ((b = t.closest("[data-capact]"))) { var a = b.getAttribute("data-capact"); if (a === "admin") adminOpen(); else if (a === "retry") { ST.err = ""; ST.info = null; load(); } return; }
  });
  ROOT.addEventListener("change", function (e) {
    var t = e.target, k = t.getAttribute && t.getAttribute("data-capcol");
    if (!k) return;
    var left = COLS.filter(function (c) { return c.k !== k && CV[c.k]; }).length;
    if (!t.checked && !left) { t.checked = true; F.toast("لازم يفضل عمود واحد على الأقل ظاهر"); return; }
    CV[k] = t.checked ? 1 : 0; saveCols(); drawBoard();
  });
  ROOT.addEventListener("input", function (e) {
    var t = e.target;
    if (t.id === "capPwd") ST.pwd = t.value;
    else if (t.id === "capTeamIn") {
      var f = findTeam(t.value);
      if (f && f !== ST.team) { ST.team = f; seedSel(); persistUI(); drawBlocks(); msg("", true); }
      else if (!f && ST.team && !t.value.trim()) { ST.team = ""; ST.sel = {}; persistUI(); drawBlocks(); }
    }
  });
  ROOT.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.id === "capPwd") save(); });
  document.addEventListener("input", function (e) { if (e.target && e.target.id === "capBulkTx") { ST.bulkDirty = true; ST.bulkText = e.target.value; } });
  document.addEventListener("change", function (e) { if (e.target && e.target.id === "capBGw" && e.target.value) bulkPickGw(e.target.value); });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-capadm]");
    if (b) { adminRun(b.getAttribute("data-capadm"), b); return; }
    var d = document.getElementById("capAdm");
    if (d && e.target === d) d.remove();
  });

  /* ---------- اختيارات الكباتن لباقي التطبيق ----------
     window.__capPicks.get(gw) -> Promise<{ "اسم التيم": [{ entryId, mult, contest }] }>
     بتستخدمها المقارنة في البطولات علشان الكابتن يبقى اللي التيم اختاره فعلًا (مش أقل لاعب). */
  var PK = { t: 0, caps: null, p: null }, PI = { t: 0, info: null, p: null };
  function pkCaps() {
    if (PK.caps && Date.now() - PK.t < 40000) return Promise.resolve(PK.caps);
    if (PK.p) return PK.p;
    PK.p = F.api({ api: "capHistory" }).then(function (r) { PK.p = null; if (r && r.success) { PK.caps = r.caps || {}; PK.t = Date.now(); } return PK.caps || {}; }).catch(function () { PK.p = null; return PK.caps || {}; });
    return PK.p;
  }
  function pkInfo() {
    if (ST.info) return Promise.resolve(ST.info);
    if (PI.info && Date.now() - PI.t < 120000) return Promise.resolve(PI.info);
    if (PI.p) return PI.p;
    PI.p = F.api({ api: "capInfo" }).then(function (r) { PI.p = null; if (r && r.success !== false) { PI.info = r; PI.t = Date.now(); } return PI.info || { teams: [] }; }).catch(function () { PI.p = null; return PI.info || { teams: [] }; });
    return PI.p;
  }
  window.__capPicks = {
    get: function (gw) {
      return Promise.all([pkCaps(), pkInfo()]).then(function (a) {
        var G = a[0][gw] || {}, info = a[1] || {}, out = {}, seen = {};
        (info.teams || []).forEach(function (e) {
          var k1 = e.team + "|" + (e.contest || ""), id = G[k1];
          if (id === undefined) id = G[e.team + "|" + e.contest];
          if (id === undefined || id === null || id === "") return;
          seen[k1] = 1; (out[e.team] = out[e.team] || []).push({ entryId: String(id), mult: Number(e.capMult) === 3 ? 3 : 2, contest: e.contest || "" });
        });
        Object.keys(G).forEach(function (k) {
          if (seen[k] || G[k] === "" || G[k] == null) return;
          var i = k.lastIndexOf("|"), team = i > -1 ? k.slice(0, i) : k;
          (out[team] = out[team] || []).push({ entryId: String(G[k]), mult: 2, contest: i > -1 ? k.slice(i + 1) : "" });
        });
        return out;
      });
    },
    fresh: function () { PK.t = 0; PI.t = 0; }
  };

  /* ---------- ربطها بالتطبيق ---------- */
  R.tabs.push({ id: "captain", name: "كبتنة التيمات" });
  var _title = R.title;
  R.title = function (t) { return t === "captain" ? "كبتنة التيمات" : (_title ? _title(t) : null); };
  R.views.captain = function () { return '<div id="capHost"></div>'; };
  var _ra = R.afterRender;
  R.afterRender = function () {
    if (_ra) _ra();
    var on = S.tab === "captain";
    if (on) {
      var host = F.$("#capHost");
      if (host) { host.appendChild(ROOT); if (!wasCap) { if (ST.info) { draw(); load(true); } else load(); } }
      if (!tmr) tmr = setInterval(function () { if (S.tab === "captain") tick(); }, 1000);
    }
    wasCap = on;
  };
})();
