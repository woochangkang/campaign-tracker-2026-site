// 개요(index.qmd) — 각 페이지 카드에 현재 수치를 붙인다. 자료가 없으면 그 줄만 비운다.
(async function () {
  const {STATE_KO, esc, usd} = window.CT;
  const get = f => fetch("data/" + f).then(r => r.ok ? r.json() : null).catch(() => null);
  const [visits, party, ads, fec, cal] = await Promise.all(
    ["visits.json", "party_news.json", "ads.json", "ads_fec.json", "calendar.json"].map(get));
  const set = (id, html) => { document.getElementById(id).innerHTML = html; };
  document.getElementById("stamp").textContent = visits?.as_of ? `자료 기준일은 ${visits.as_of}입니다.` : "";
  // 선거가 끝난 뒤의 합계만 보여 준다(2026-12-27). 날짜에 따라 바뀌는 "최근 7일", "앞으로 2주"는 쓰지 않는다
  const kpi = (href, n, label, sub) => `<a class="kpi" href="${href}"><b>${n}</b><span>${label}</span><em>${sub}</em></a>`;
  const V = visits ? visits.visits : [], st = s => V.filter(x => x.status === s).length, held = V.filter(x => x.status === "held");
  const ko = (a, p = {R: "공화", D: "민주", I: "무소속"}) => Object.keys(p).map(c => [p[c], by(a, "party", c)]).filter(x => x[1]).map(x => x.join(" ")).join(", ");
  const by = (a, k, v) => a.filter(x => x[k] === v).length;
  const deb = cal ? cal.events.filter(e => e.kind === "debate" && e.status === "held").length : "—";
  const F = fec ? Object.values(fec.races) : [], pd = F.reduce((a, x) => a + x.pro_D, 0), pr = F.reduce((a, x) => a + x.pro_R, 0);
  document.getElementById("kpis").innerHTML =
    kpi("map.html", visits ? `${held.length}건` : "—", "주요 인물 현장 방문", visits ? ko(held) : "") +
    kpi("ads.html", fec ? usd(pd + pr) : "—", "양당 우호 외곽 지출 신고액", fec ? `공화 우호 ${usd(pr)}, 민주 우호 ${usd(pd)}` : "") +
    kpi("ads.html", ads ? `${ads.items.length}건` : "—", "보도된 광고 사건", ads ? `예약과 새 광고 ${ads.items.length - by(ads.items, "kind", "cancel")}, 취소 ${by(ads.items, "kind", "cancel")}` : "") +
    kpi("calendar.html", cal ? `${deb}건` : "—", "열린 후보 토론", "경합 선거만 추적") +
    kpi("party.html", party ? `${party.items.length}건` : "—", "양당 발표", party ? ko(party.items) : "");

  if (fec) {
    const top = Object.entries(fec.races).filter(([, x]) => x.race === "senate").sort((a, b) => b[1].pro_D + b[1].pro_R - a[1].pro_D - a[1].pro_R).slice(0, 8);
    const max = Math.max(...top.map(([, x]) => Math.max(x.pro_D, x.pro_R))), W = window.CT_WIN || {};
    const bar = (c, v) => `<div class="mb"><i class="${c}" style="width:${(v / max * 100).toFixed(1)}%"></i><span>${usd(v)}</span></div>`;
    document.getElementById("money-asof").textContent = `${fec.as_of} 조회`;
    set("money", `<p class="mk"><span><i class="D"></i>민주 우호</span><span><i class="R"></i>공화 우호</span></p>` + top.map(([k, x]) =>
      `<div class="mr"><b><a href="ads/${esc(k)}.html">${STATE_KO[x.state]}</a></b><div>${bar("D", x.pro_D)}${bar("R", x.pro_R)}</div><span class="${W[k] || ""}">${W[k] ? (W[k] === "D" ? "민주 당선" : "공화 당선") : ""}</span></div>`).join(""));
  }
  if (visits) set("n-map", `방문 기록 ${V.length}건. 진행 ${st("held")}, 예고 ${st("planned")}, 예고 후 미확인 ${st("unconfirmed")}, 취소 ${st("cancelled")}`);
  if (party) set("n-party", `${party.items.length}건. 공화 ${by(party.items, "party", "R")}, 민주 ${by(party.items, "party", "D")}`);
  if (fec) set("n-ads", `외곽 지출 민주 우호 ${usd(pd)}, 공화 우호 ${usd(pr)} (${fec.as_of} 조회)<br>일일 광고 사건 ${ads ? ads.items.length : 0}건`);
  if (cal) set("n-cal", `일정 ${cal.events.length}건, 그중 열린 토론 ${deb}건`);
  const first = document.querySelector("#listing-recent tbody tr");  // Quarto가 목록 id 앞에 listing-을 붙인다
  if (first) {
    const td = first.querySelectorAll("td");
    set("n-brief", `마지막 글 ${td[0]?.textContent.trim() || ""} ${esc(td[1]?.textContent.trim() || "")}`);
  }
})();
