(() => {
  const root = document.createElement("section");
  root.id = "cb-report";
  root.setAttribute("aria-label", "個人成績單");
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.hidden = true;
  root.innerHTML = `
    <div class="book">
      <nav class="tabs" aria-label="成績分頁">
        <button class="back" aria-label="返回"><svg width="27" height="26" viewBox="0 0 28 28" aria-hidden="true">
          <path d="M13 5 4 14l9 9M5 14h20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.5"/></svg></button>
        <button>個人成績</button><button>歷史戰績</button>
      </nav>
      <div class="sheet">
        <header class="mast">
          <div class="brand"><svg viewBox="0 0 66 28" fill="none" stroke="currentColor" stroke-width="3.5" aria-hidden="true">
            <path d="M6 26a27 25 0 0 1 54 0M13 26a20 18 0 0 1 40 0M20 26a13 11 0 0 1 26 0"/>
            <path d="M33 18l1.7 3.5 3.9.5-2.8 2.7.7 3.8-3.5-1.8-3.5 1.8.7-3.8-2.8-2.7 3.9-.5Z" stroke="none" fill="currentColor"/></svg>Coinbow</div>
          <div class="heading"><h1>個人成績單</h1><small>PLAYER REPORT CARD</small></div>
        </header>
        <div class="profile">
          <div class="portrait"></div><div class="identity"><div class="name"></div><div class="level typed"></div></div>
          <div class="date">成績單日期<time class="typed"></time></div>
        </div>
        <nav class="modes" aria-label="遊戲模式"><button>多人總計</button><button>休閒</button><button>競技</button></nav>
        <div class="message" role="status" hidden></div>
        <div class="personal">
          <svg class="radar" viewBox="0 0 360 304" role="img"></svg>
          <section class="review"><h2>官方評語</h2><p></p></section>
          <div class="grade-row">
            <div class="grade-mark"></div>
            <div><div class="grade-title">綜合能力評等</div><div class="average">六維平均分數<b></b></div></div>
            <div class="grade-seal"></div>
          </div>
          <div class="stats"></div>
        </div>
        <div class="history" hidden></div>
        <div class="detail" hidden></div>
        <footer><div>COINBOW RECORD DEPT.<br><span></span></div><div class="barcode" aria-hidden="true"></div></footer>
      </div>
    </div>`;
  document.body.appendChild(root);
  const $ = selector => root.querySelector(selector);
  const tabs = [...root.querySelectorAll(".tabs button")].slice(1);
  const modes = [...root.querySelectorAll(".modes button")];
  const sheet = $(".sheet");
  const labels = ["準確度", "力度控制", "得分能力", "穩定性", "連擊能力", "競技表現"];
  const gradePaths = {
    S: "M55 12C47 3 10 12 14 26S61 33 52 49 17 69 6 56",
    A: "M6 59Q25 23 45 6Q41 28 49 61M13 42L58 36",
    B: "M18 13L11 61M8 17C40 -4 79 10 22 33 72 19 57 64 7 59",
    C: "M54 18C55 -8 9 14 9 46S43 59 55 45",
    D: "M18 15L12 60M7 14C36 -2 67 16 52 40Q40 59 8 61",
  };
  function seal(text) {
    return `<svg class="seal" viewBox="0 0 100 100" aria-label="${text}">
      <g stroke="currentColor" fill="none"><circle cx="50" cy="50" r="46" stroke-width="3"/>
      <circle cx="50" cy="50" r="41" stroke-width="1.5" stroke-dasharray="1.5 1.3"/>
      <path d="M14 39h72M14 62h72" stroke-width="1.7"/></g>
      <g fill="currentColor" text-anchor="middle" font-weight="900">
        <text x="50" y="33" font-family="Georgia,serif" font-size="13">COINBOW</text>
        <text x="50" y="57" font-size="18">${text}</text>
        <text x="50" y="78" font-size="14">★ ★ ★</text>
      </g></svg>`;
  }

  const point = (index, radius) => {
    const a = index * Math.PI / 3;
    return [180 + Math.sin(a) * radius, 152 - Math.cos(a) * radius];
  };
  const labelPositions = [[180,15],[309,93],[309,205],[180,281],[51,205],[51,93]];
  const chart = $(".radar");
  const rings = [20,40,60,80,100];
  const hex = values => values.map((v,i) => point(i, v * 1.065).join(",")).join(" ");
  chart.innerHTML = `
    <g fill="none" stroke="#c4c8bb">
      ${rings.map(v => `<polygon points="${hex(labels.map(() => v))}" stroke-width="${v === 100 ? 1.6 : 1}"/>`).join("")}
      ${labels.map((_,i) => `<path d="M180 152L${point(i,106.5).join(" ")}"/>`).join("")}
    </g>
    <g class="shape" fill="#477f91" stroke="#477f91">
      <polygon stroke-width="2.6" stroke-linejoin="round" fill-opacity=".29"/>
      ${labels.map(() => '<circle r="4.4" stroke="#fffdf3" stroke-width="1.6"/>').join("")}
    </g>
    ${rings.map(v => `<text class="tick" x="164" y="${155 - v * 1.065}">${v}</text>`).join("")}
    ${labelPositions.map(([x,y],i) => `<text x="${x}" y="${y}">${labels[i]}</text><text class="value" x="${x}" y="${y+21}"></text>`).join("")}
    <text class="waiting" x="180" y="169"></text>`;
  const dots = [...chart.querySelectorAll("circle")];
  const values = [...chart.querySelectorAll(".value")];
  const empty = () => labels.map(() => 0);
  let scores = empty(), animation, mode, tab, data, detail, callbacks, lastScroll, pending, requestedPage;
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  function radar(report, animate) {
    cancelAnimationFrame(animation);
    const from = scores.slice(), start = performance.now();
    const target = report.ready ? report.abilities : empty();
    const status = report.games ? "評量中" : "尚未評量";
    chart.setAttribute("aria-label", report.ready ? labels.map((label,i) => label + target[i]).join("，") : status);
    $(".waiting").textContent = report.ready ? "" : status;
    $(".shape").style.display = report.ready ? "" : "none";
    function draw(time) {
      const t = animate && !reduce() ? Math.max(0, Math.min(1,(time - start) / 420)) : 1;
      scores = target.map((v,i) => v + (from[i] - v) * (1 - t) ** 3);
      $(".shape polygon").setAttribute("points", hex(scores));
      scores.forEach((score,i) => {
        const [x,y] = point(i,score * 1.065);
        dots[i].setAttribute("cx", x);
        dots[i].setAttribute("cy", y);
        values[i].textContent = report.ready ? Math.round(score) : "—";
      });
      if (t < 1) animation = requestAnimationFrame(draw);
    }
    draw(start);
  }

  const number = n => n.toLocaleString("en-US",{maximumFractionDigits:1});
  const rate = (n,d) => d ? number(100*n/d) + "%" : "—";
  const pad = n => String(n).padStart(2,"0");
  function date(ms, time = false) {
    const d = new Date(ms);
    return `${d.getFullYear()}/${pad(d.getMonth()+1)}/${pad(d.getDate())}` +
      (time ? `\n${pad(d.getHours())}:${pad(d.getMinutes())}` : "");
  }
  const stat = (name,val) => `<div class="stat"><span>${name}</span><b>${val}</b></div>`;
  function personal(report, animate) {
    radar(report, animate);
    $(".review p").textContent = report.comment;
    const path = gradePaths[report.grade];
    $(".grade-mark").innerHTML = report.ready && path ?
      `<svg class="grade" viewBox="0 0 68 70" aria-label="${report.grade}">
        <path d="${path}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
       </svg>` : '<span class="first">' + (report.games ? "評量中" : "尚未評量") + '</span>';
    $(".average b").textContent = report.ready ? report.average.toFixed(1) : "—";
    $(".grade-seal").innerHTML = seal("能力評量");
    if (animate && report.ready) {
      $(".grade").classList.add("imprint");
      $(".grade-seal svg").classList.add("imprint");
    }
    const {games, wins, averageScore, high, shots, hits} = report;
    $(".stats").innerHTML = stat("歷史最高分", games ? number(high) : "—") +
      stat("平均得分", games ? number(averageScore) : "—") +
      stat("遊玩場次", number(games)) + stat("獲勝場次", number(wins)) +
      stat("勝率", rate(wins,games)) + stat("命中率", rate(hits,shots));
  }

  function history(report) {
    const list = $(".history");
    list.innerHTML = '<div class="row row-head"><span>排名</span><span>模式</span><span>日期及時間</span><span>得分</span><span>命中率</span></div>';
    if (!report.total) {
      list.innerHTML += '<div class="message">尚無戰績</div>';
      return;
    }
    for (const match of report.history) {
      const row = document.createElement("button");
      row.className = "row";
      const modeName = {casual:"休閒",competitive:"競技"}[match.mode] || "未記錄";
      row.innerHTML = `<span class="typed ${match.rank === 1 ? "first" : ""}">${match.rank ? "#" + match.rank : "—"}</span>
        <span>${modeName}</span><time>${date(match.finishedAt,true)}</time>
        <span class="typed">${number(match.score)}</span><span class="typed">${rate(match.hits,match.shots)}</span>`;
      row.onclick = () => {
        lastScroll = sheet.scrollTop;
        detail = match;
        render();
      };
      list.appendChild(row);
    }
    const pages = Math.ceil(report.total / data.size);
    if (pages > 1) {
      const pager = document.createElement("div");
      pager.className = "pager";
      pager.innerHTML = `<button>上一頁</button><span class="typed">${data.page+1} / ${pages}</span><button>下一頁</button>`;
      pager.firstChild.disabled = !data.page;
      pager.lastChild.disabled = data.page+1 >= pages;
      pager.firstChild.onclick = () => load(data.page-1);
      pager.lastChild.onclick = () => load(data.page+1);
      list.appendChild(pager);
    }
  }

  function render(animate = false) {
    tabs.forEach((button,i) => button.setAttribute("aria-pressed",i === tab));
    modes.forEach((button,i) => button.setAttribute("aria-pressed",i === mode));
    sheet.scrollTop = 0;
    $(".personal").hidden = !!tab || !data;
    $(".history").hidden = !tab || !!detail || !data;
    $(".detail").hidden = !detail;
    $(".message").hidden = !!data;
    $("footer").hidden = !data;
    if (!data) return;
    const report = data.reports[mode];
    $("footer span").textContent = "NO. CB-" + data.number + "-" + mode;
    if (!tab) personal(report, animate);
    else if (detail) {
      $(".detail").innerHTML = '<h2>單局成績單</h2>' +
        stat("本局排名", detail.rank ? "#" + detail.rank : "—") +
        stat("本局得分", number(detail.score)) +
        stat("投擲代幣數量", number(detail.shots)) + stat("成功命中數量", number(detail.hits)) +
        stat("命中率", rate(detail.hits, detail.shots)) + (detail.won ? seal("優勝") : "");
      if (detail.rank === 1) $(".detail .stat").classList.add("first");
    } else history(report);
  }

  function load(page) {
    requestedPage = page;
    pending = true;
    data = null;
    detail = null;
    $(".message").textContent = "讀取成績中…";
    render();
    callbacks.load(page);
  }
  function back() {
    if (detail) {
      detail = null;
      render();
      sheet.scrollTop = lastScroll;
    } else callbacks.close();
  }
  $(".back").onclick = back;
  tabs.forEach((button,i) => button.onclick = () => {
    tab = i;
    detail = null;
    render();
  });
  modes.forEach((button,i) => button.onclick = () => {
    const changed = mode !== i;
    mode = i;
    detail = null;
    if (data?.page || (!data && !pending)) load(0);
    else render(changed);
  });
  root.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); back(); }
  });
  window.CoinbowReport = {
    open(profile, actions) {
      callbacks = actions;
      mode = tab = 0;
      scores = empty();
      $(".name").textContent = profile.name || "玩家";
      $(".level").textContent = profile.level;
      $(".date time").textContent = date(Date.now());
      $(".portrait").textContent = "CB";
      root.hidden = false;
      sheet.classList.add("unfold");
      root.tabIndex = -1;
      root.focus({preventScroll:true});
      load(0);
    },
    portrait(base64) {
      const img = new Image();
      img.alt = "";
      img.src = "data:image/png;base64," + base64;
      $(".portrait").replaceChildren(img);
    },
    result(reply) {
      if (root.hidden || !pending) return;
      pending = false;
      if (!reply?.reports || reply.page !== requestedPage) {
        $(".message").innerHTML = '暫時無法讀取成績<button>再試一次</button>';
        $(".message button").onclick = () => load(requestedPage);
        return;
      }
      data = reply;
      if (data.page && data.page * data.size >= data.reports[mode].total) { load(0); return; }
      render(true);
    },
    close() {
      root.hidden = true;
      sheet.classList.remove("unfold");
      cancelAnimationFrame(animation);
      data = callbacks = detail = null;
      $(".portrait").replaceChildren();
      document.getElementById("unity-canvas").focus();
    }
  };
})();
