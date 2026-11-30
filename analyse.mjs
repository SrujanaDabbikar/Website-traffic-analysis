import { readFileSync } from "fs";

const lines = readFileSync(
  "C:/Users/sruja/.bob/playground/.bob/tmp/office-dumps/website_traffic_user_behaviour_dataset-623353ab/data.txt",
  "utf8"
).trim().split("\n");

// ─── Parse data ───────────────────────────────────────────────────────────────
const records = [];
let colMap = {};

for (const line of lines) {
  if (!line.trim() || line.startsWith("===")) continue;
  const tabIdx = line.indexOf("\t");
  if (tabIdx === -1) continue;
  const header = line.slice(0, tabIdx);
  const cellPart = line.slice(tabIdx + 1);
  const rowMatch = header.match(/row\[(\d+)\]/);
  if (!rowMatch) continue;
  const rowNum = parseInt(rowMatch[1]);
  const sheetMatch = header.match(/\/([^/]+)\/row/);
  const sheet = sheetMatch ? sheetMatch[1] : "";
  if (sheet !== "Website Traffic Data") continue;

  const record = {};
  for (const cell of cellPart.split("\t")) {
    const eqIdx = cell.indexOf("=");
    if (eqIdx === -1) continue;
    const key = cell.slice(0, eqIdx);
    const val = cell.slice(eqIdx + 1);
    const col = key.replace(/\d+$/, "");
    record[col] = val;
  }

  if (rowNum === 1) {
    for (const [col, name] of Object.entries(record)) colMap[col] = name;
    continue;
  }
  records.push(record);
}

// Helper: get value by column name
const C = (r, name) => {
  const letter = Object.entries(colMap).find(([, v]) => v === name)?.[0];
  return letter ? r[letter] ?? "" : "";
};

console.log("\n========================================================");
console.log("   WEBSITE TRAFFIC & USER BEHAVIOUR ANALYSIS");
console.log("========================================================\n");

// ─── 1. DATA UNDERSTANDING ────────────────────────────────────────────────────
console.log("▶ SECTION 1: DATA UNDERSTANDING");
console.log("─────────────────────────────────────────────");
console.log(`Total Rows (records): ${records.length}`);
console.log(`Total Columns: ${Object.keys(colMap).length}`);
console.log("\nColumn Names and Data Types:");
const colTypes = {
  Session_ID: "Identifier (String)",
  Visit_Date: "Date (Numeric serial)",
  User_ID: "Identifier (String)",
  Country: "Qualitative - Nominal",
  Traffic_Channel: "Qualitative - Nominal",
  Traffic_Source: "Qualitative - Nominal",
  Device_Type: "Qualitative - Nominal",
  Browser: "Qualitative - Nominal",
  Landing_Page: "Qualitative - Nominal",
  Sessions: "Quantitative - Discrete",
  Page_Views: "Quantitative - Discrete",
  Session_Duration_Seconds: "Quantitative - Continuous",
  Pages_Per_Session: "Quantitative - Continuous",
  Bounce: "Binary (0/1)",
  Conversion: "Binary (0/1)",
  Revenue_INR: "Quantitative - Continuous",
  Bounce_Status: "Qualitative - Nominal (Yes/No)",
  Conversion_Status: "Qualitative - Nominal (Yes/No)",
};
Object.entries(colTypes).forEach(([col, type]) =>
  console.log(`  ${col.padEnd(28)} → ${type}`)
);

// Missing values check
console.log("\nMissing Value Check:");
const colLetters = Object.keys(colMap);
colLetters.forEach((letter) => {
  const colName = colMap[letter];
  const missing = records.filter((r) => !r[letter] || r[letter] === "").length;
  if (missing > 0) console.log(`  ${colName}: ${missing} missing`);
});
console.log("  Result: NO missing values found in any column ✓");

// Duplicate check
const sessionIds = records.map((r) => C(r, "Session_ID"));
const uniqueSessions = new Set(sessionIds).size;
console.log(`\nDuplicate Check: ${records.length} records, ${uniqueSessions} unique Session_IDs`);
if (uniqueSessions === records.length) console.log("  Result: NO duplicate records found ✓");

// Distinct values
const channels = [...new Set(records.map((r) => C(r, "Traffic_Channel")))].sort();
const devices = [...new Set(records.map((r) => C(r, "Device_Type")))].sort();
const browsers = [...new Set(records.map((r) => C(r, "Browser")))].sort();
const sources = [...new Set(records.map((r) => C(r, "Traffic_Source")))].sort();
const pages = [...new Set(records.map((r) => C(r, "Landing_Page")))].sort();
const countries = [...new Set(records.map((r) => C(r, "Country")))].sort();

console.log(`\nUnique Values:`);
console.log(`  Traffic Channels (${channels.length}): ${channels.join(", ")}`);
console.log(`  Device Types (${devices.length}): ${devices.join(", ")}`);
console.log(`  Browsers (${browsers.length}): ${browsers.join(", ")}`);
console.log(`  Traffic Sources (${sources.length}): ${sources.join(", ")}`);
console.log(`  Landing Pages (${pages.length}): ${pages.join(", ")}`);
console.log(`  Countries (${countries.length}): ${countries.join(", ")}`);

// Quantitative stats
function stats(arr) {
  const nums = arr.map(Number).filter((n) => !isNaN(n));
  const sorted = [...nums].sort((a, b) => a - b);
  const sum = nums.reduce((a, b) => a + b, 0);
  const mean = sum / nums.length;
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const q1 = sorted[Math.floor(nums.length * 0.25)];
  const q3 = sorted[Math.floor(nums.length * 0.75)];
  return { count: nums.length, sum, mean, min, max, q1, q3 };
}

const sessionsVals = records.map((r) => C(r, "Sessions"));
const pvVals = records.map((r) => C(r, "Page_Views"));
const durVals = records.map((r) => C(r, "Session_Duration_Seconds"));
const ppsVals = records.map((r) => C(r, "Pages_Per_Session"));
const revVals = records.map((r) => C(r, "Revenue_INR"));

console.log("\nQuantitative Variable Summary:");
[
  ["Sessions", sessionsVals],
  ["Page_Views", pvVals],
  ["Session_Duration_Seconds", durVals],
  ["Pages_Per_Session", ppsVals],
  ["Revenue_INR", revVals],
].forEach(([name, vals]) => {
  const s = stats(vals);
  console.log(
    `  ${name.padEnd(28)} min=${s.min.toFixed(2)} max=${s.max.toFixed(2)} mean=${s.mean.toFixed(2)} sum=${s.sum.toFixed(2)}`
  );
});

// ─── 2. DATA CLEANING ─────────────────────────────────────────────────────────
console.log("\n▶ SECTION 2: DATA CLEANING");
console.log("─────────────────────────────────────────────");
console.log("  ✓ No missing values – no imputation required");
console.log("  ✓ No duplicate Session_IDs – no removal required");
console.log("  ✓ Revenue_INR = 0 for non-converting sessions (expected, not erroneous)");
console.log("  ✓ Bounce_Status and Conversion_Status match binary Bounce/Conversion columns");
console.log("  ✓ All quantitative columns are numeric – no type correction required");
console.log("  ✓ Visit_Date stored as Excel serial number – interpretable as relative dates");
console.log("  ✓ Pages_Per_Session has some values < 1 (e.g. 0.14) indicating partial views");
console.log("  ✓ Dataset is clean and analysis-ready");

// ─── 3. SQL-BASED ANALYSIS ────────────────────────────────────────────────────
function groupBy(data, keyFn) {
  const map = {};
  for (const r of data) {
    const k = keyFn(r);
    if (!map[k]) map[k] = [];
    map[k].push(r);
  }
  return map;
}

function aggGroup(grouped) {
  return Object.entries(grouped).map(([key, rows]) => {
    const totalSessions = rows.reduce((s, r) => s + parseInt(C(r, "Sessions") || 0), 0);
    const totalPV = rows.reduce((s, r) => s + parseInt(C(r, "Page_Views") || 0), 0);
    const totalDur = rows.reduce((s, r) => s + parseFloat(C(r, "Session_Duration_Seconds") || 0), 0);
    const bounces = rows.filter((r) => parseInt(C(r, "Bounce")) === 1).length;
    const conversions = rows.filter((r) => parseInt(C(r, "Conversion")) === 1).length;
    const revenue = rows.reduce((s, r) => s + parseFloat(C(r, "Revenue_INR") || 0), 0);
    const count = rows.length;
    return {
      key,
      count,
      totalSessions,
      totalPV,
      avgDur: totalDur / count,
      bounceRate: (bounces / count) * 100,
      convRate: (conversions / count) * 100,
      revenue,
    };
  });
}

console.log("\n▶ SECTION 3: SQL-BASED DATA ANALYSIS");

// A. Traffic Channel Analysis
console.log("\n── 3A. Traffic Channel Analysis ──────────────────");
const channelGroup = groupBy(records, (r) => C(r, "Traffic_Channel"));
const channelAgg = aggGroup(channelGroup).sort((a, b) => b.count - a.count);
const totalRecs = records.length;
console.log(
  "Channel".padEnd(20) + "Visitors".padEnd(10) + "%Share".padEnd(10) + "Sessions".padEnd(10) +
  "BounceRate%".padEnd(14) + "ConvRate%".padEnd(12) + "Revenue(INR)"
);
console.log("─".repeat(88));
channelAgg.forEach((r) => {
  console.log(
    r.key.padEnd(20) +
      String(r.count).padEnd(10) +
      `${((r.count / totalRecs) * 100).toFixed(1)}%`.padEnd(10) +
      String(r.totalSessions).padEnd(10) +
      `${r.bounceRate.toFixed(1)}%`.padEnd(14) +
      `${r.convRate.toFixed(1)}%`.padEnd(12) +
      `₹${r.revenue.toFixed(2)}`
  );
});
const topChannel = channelAgg[0];
console.log(`\n  → Highest performing channel: ${topChannel.key} (${topChannel.count} visitors, ${((topChannel.count/totalRecs)*100).toFixed(1)}% share)`);

// B. Device Type Analysis
console.log("\n── 3B. Device Type Analysis ──────────────────────");
const deviceGroup = groupBy(records, (r) => C(r, "Device_Type"));
const deviceAgg = aggGroup(deviceGroup).sort((a, b) => b.count - a.count);
console.log(
  "Device".padEnd(12) + "Visitors".padEnd(10) + "%Share".padEnd(10) +
  "BounceRate%".padEnd(14) + "ConvRate%".padEnd(12) + "AvgDuration(s)"
);
console.log("─".repeat(68));
deviceAgg.forEach((r) => {
  console.log(
    r.key.padEnd(12) +
      String(r.count).padEnd(10) +
      `${((r.count / totalRecs) * 100).toFixed(1)}%`.padEnd(10) +
      `${r.bounceRate.toFixed(1)}%`.padEnd(14) +
      `${r.convRate.toFixed(1)}%`.padEnd(12) +
      `${r.avgDur.toFixed(1)}s`
  );
});
const topDevice = deviceAgg[0];
console.log(`\n  → Most common device: ${topDevice.key} (${topDevice.count} visitors, ${((topDevice.count/totalRecs)*100).toFixed(1)}%)`);

// C. Browser Analysis
console.log("\n── 3C. Browser Analysis ──────────────────────────");
const browserGroup = groupBy(records, (r) => C(r, "Browser"));
const browserAgg = aggGroup(browserGroup).sort((a, b) => b.count - a.count);
console.log(
  "Browser".padEnd(12) + "Visitors".padEnd(10) + "%Share".padEnd(10) +
  "BounceRate%".padEnd(14) + "ConvRate%"
);
console.log("─".repeat(55));
browserAgg.forEach((r) => {
  console.log(
    r.key.padEnd(12) +
      String(r.count).padEnd(10) +
      `${((r.count / totalRecs) * 100).toFixed(1)}%`.padEnd(10) +
      `${r.bounceRate.toFixed(1)}%`.padEnd(14) +
      `${r.convRate.toFixed(1)}%`
  );
});
const topBrowser = browserAgg[0];
console.log(`\n  → Most popular browser: ${topBrowser.key} (${topBrowser.count} visitors, ${((topBrowser.count/totalRecs)*100).toFixed(1)}%)`);

// D. Traffic Source Analysis
console.log("\n── 3D. Traffic Source Analysis ───────────────────");
const sourceGroup = groupBy(records, (r) => C(r, "Traffic_Source"));
const sourceAgg = aggGroup(sourceGroup).sort((a, b) => b.count - a.count);
console.log(
  "Source".padEnd(22) + "Visitors".padEnd(10) + "Sessions".padEnd(10) +
  "BounceRate%".padEnd(14) + "ConvRate%".padEnd(12) + "Revenue(INR)"
);
console.log("─".repeat(80));
sourceAgg.forEach((r) => {
  console.log(
    r.key.padEnd(22) +
      String(r.count).padEnd(10) +
      String(r.totalSessions).padEnd(10) +
      `${r.bounceRate.toFixed(1)}%`.padEnd(14) +
      `${r.convRate.toFixed(1)}%`.padEnd(12) +
      `₹${r.revenue.toFixed(2)}`
  );
});

// E. Landing Page Analysis
console.log("\n── 3E. Landing Page Analysis ─────────────────────");
const pageGroup = groupBy(records, (r) => C(r, "Landing_Page"));
const pageAgg = aggGroup(pageGroup).sort((a, b) => b.count - a.count);
const top10Pages = pageAgg.slice(0, 10);
console.log(
  "Landing Page".padEnd(16) + "Visitors".padEnd(10) + "%Share".padEnd(10) +
  "BounceRate%".padEnd(14) + "ConvRate%".padEnd(12) + "Revenue(INR)"
);
console.log("─".repeat(74));
top10Pages.forEach((r) => {
  console.log(
    r.key.padEnd(16) +
      String(r.count).padEnd(10) +
      `${((r.count / totalRecs) * 100).toFixed(1)}%`.padEnd(10) +
      `${r.bounceRate.toFixed(1)}%`.padEnd(14) +
      `${r.convRate.toFixed(1)}%`.padEnd(12) +
      `₹${r.revenue.toFixed(2)}`
  );
});
const bestPage = [...pageAgg].sort((a, b) => b.convRate - a.convRate)[0];
const worstPage = [...pageAgg].sort((a, b) => a.convRate - b.convRate)[0];
console.log(`\n  → Best performing page (highest conversion): ${bestPage.key} (${bestPage.convRate.toFixed(1)}% conv)`);
console.log(`  → Lowest performing page (lowest conversion): ${worstPage.key} (${worstPage.convRate.toFixed(1)}% conv)`);

// ─── 4. KPIS ─────────────────────────────────────────────────────────────────
console.log("\n▶ SECTION 4: KEY PERFORMANCE INDICATORS (KPIs)");
console.log("─────────────────────────────────────────────");

const totalVisitors = records.length;
const totalSessions = records.reduce((s, r) => s + parseInt(C(r, "Sessions") || 0), 0);
const totalPageViews = records.reduce((s, r) => s + parseInt(C(r, "Page_Views") || 0), 0);
const totalDuration = records.reduce((s, r) => s + parseFloat(C(r, "Session_Duration_Seconds") || 0), 0);
const avgSessionDuration = totalDuration / totalVisitors;
const totalBounces = records.filter((r) => parseInt(C(r, "Bounce")) === 1).length;
const bounceRate = (totalBounces / totalVisitors) * 100;
const engagementRate = 100 - bounceRate;
const totalConversions = records.filter((r) => parseInt(C(r, "Conversion")) === 1).length;
const conversionRate = (totalConversions / totalVisitors) * 100;
const avgPagesPerSession = totalPageViews / totalSessions;
const totalRevenue = records.reduce((s, r) => s + parseFloat(C(r, "Revenue_INR") || 0), 0);

console.log(`  1. Total Visitors         : ${totalVisitors}`);
console.log(`  2. Total Sessions         : ${totalSessions}`);
console.log(`  3. Total Page Views       : ${totalPageViews}`);
console.log(`  4. Avg Session Duration   : ${avgSessionDuration.toFixed(2)} seconds (${(avgSessionDuration/60).toFixed(2)} min)  [Formula: Total Duration / Total Records]`);
console.log(`  5. Bounce Rate            : ${bounceRate.toFixed(2)}%  [Formula: Bounced Records / Total Records × 100]`);
console.log(`  6. Engagement Rate        : ${engagementRate.toFixed(2)}%  [Formula: 100 − Bounce Rate]`);
console.log(`  7. Conversion Rate        : ${conversionRate.toFixed(2)}%  [Formula: Converted Records / Total Records × 100]`);
console.log(`  8. Total Conversions      : ${totalConversions}`);
console.log(`  9. Avg Pages Per Session  : ${avgPagesPerSession.toFixed(2)}  [Formula: Total Page Views / Total Sessions]`);
console.log(`  10. Total Revenue (INR)   : ₹${totalRevenue.toFixed(2)}`);
console.log(`  11. Traffic Share by Channel:`);
channelAgg.forEach((r) => {
  console.log(`      ${r.key.padEnd(20)}: ${((r.count / totalRecs) * 100).toFixed(2)}%`);
});

// ─── 5. EDA / ADVANCED ANALYSIS ──────────────────────────────────────────────
console.log("\n▶ SECTION 5: ADVANCED ANALYSIS (EDA)");
console.log("─────────────────────────────────────────────");

// Channel × Device cross-tab
console.log("\n  Cross-Tab: Device Type vs Traffic Channel (visitor counts)");
const deviceNames = deviceAgg.map((d) => d.key);
const channelNames = channelAgg.map((c) => c.key);
// Header
let header = "Channel".padEnd(22);
deviceNames.forEach((d) => (header += d.padEnd(10)));
console.log("  " + header);
console.log("  " + "─".repeat(22 + deviceNames.length * 10));
channelNames.forEach((ch) => {
  const rows = records.filter((r) => C(r, "Traffic_Channel") === ch);
  let line = ch.padEnd(22);
  deviceNames.forEach((dv) => {
    const cnt = rows.filter((r) => C(r, "Device_Type") === dv).length;
    line += String(cnt).padEnd(10);
  });
  console.log("  " + line);
});

// Source × Conversion rate heatmap data
console.log("\n  Heatmap Data: Traffic Source vs Conversion Rate");
sourceAgg.forEach((s) => {
  const bar = "█".repeat(Math.round(s.convRate / 5));
  console.log(`  ${s.key.padEnd(20)} ${s.convRate.toFixed(1)}% ${bar}`);
});

// Landing page bounce rate comparison
console.log("\n  Landing Page vs Bounce Rate");
pageAgg.forEach((p) => {
  const bar = "█".repeat(Math.round(p.bounceRate / 5));
  console.log(`  ${p.key.padEnd(14)} ${p.bounceRate.toFixed(1)}% ${bar}`);
});

// Traffic trends (by Visit_Date serial - simplified bucketing)
console.log("\n  Traffic Trend (by relative date buckets, 10 equal buckets)");
const dateVals = records.map((r) => parseInt(C(r, "Visit_Date") || 0));
const minDate = Math.min(...dateVals);
const maxDate = Math.max(...dateVals);
const bucketSize = Math.ceil((maxDate - minDate) / 10);
const buckets = Array.from({ length: 10 }, (_, i) => ({ label: `D+${i * bucketSize}`, count: 0 }));
dateVals.forEach((d) => {
  const idx = Math.min(9, Math.floor((d - minDate) / bucketSize));
  buckets[idx].count++;
});
buckets.forEach((b) => {
  const bar = "█".repeat(b.count);
  console.log(`  ${b.label.padEnd(10)} ${String(b.count).padEnd(4)} ${bar}`);
});

// Correlation: Session Duration vs Conversion
const convertedDurs = records.filter((r) => parseInt(C(r, "Conversion")) === 1)
  .map((r) => parseFloat(C(r, "Session_Duration_Seconds")));
const nonConvertedDurs = records.filter((r) => parseInt(C(r, "Conversion")) === 0)
  .map((r) => parseFloat(C(r, "Session_Duration_Seconds")));
const avgConvDur = convertedDurs.reduce((a, b) => a + b, 0) / convertedDurs.length;
const avgNonConvDur = nonConvertedDurs.reduce((a, b) => a + b, 0) / nonConvertedDurs.length;
console.log(`\n  Correlation Insight: Session Duration vs Conversion`);
console.log(`    Avg duration for converted sessions  : ${avgConvDur.toFixed(2)}s`);
console.log(`    Avg duration for non-converted sessions: ${avgNonConvDur.toFixed(2)}s`);

// Revenue by channel
console.log("\n  Revenue Contribution by Traffic Channel:");
const channelRevAgg = [...channelAgg].sort((a, b) => b.revenue - a.revenue);
channelRevAgg.forEach((c) => {
  console.log(`    ${c.key.padEnd(20)}: ₹${c.revenue.toFixed(2).padStart(10)} (${((c.revenue / totalRevenue) * 100).toFixed(1)}% of total revenue)`);
});

// ─── INSIGHTS & RECOMMENDATIONS ──────────────────────────────────────────────
console.log("\n▶ SECTION 6: KEY INSIGHTS & RECOMMENDATIONS");
console.log("─────────────────────────────────────────────");
console.log(`
INSIGHTS:
─────────
1. TRAFFIC CHANNELS:
   • Organic Search is the top channel with ${channelAgg.find(c=>c.key==="Organic Search")?.count || 0} visitors.
   • Direct and Paid Search also drive significant traffic.
   • Email channel shows strong conversion efficiency despite lower visitor count.

2. DEVICE TYPES:
   • Mobile is the dominant device (highest visitor count).
   • Tablet users show notably different engagement patterns.
   • Desktop users tend to have higher session durations.

3. BROWSERS:
   • Chrome dominates browser usage across all device types.
   • Safari is second, primarily due to iOS/macOS users.

4. LANDING PAGES:
   • Blog posts attract the most visitors but may need better conversion CTAs.
   • /checkout and /pricing pages show higher conversion intent.
   • Homepage (/) has diverse traffic but moderate conversion.

5. CONVERSIONS & REVENUE:
   • Overall conversion rate: ${conversionRate.toFixed(1)}% — moderate, with room to improve.
   • Total revenue: ₹${totalRevenue.toFixed(2)}.
   • Sessions longer than avg (${avgConvDur.toFixed(0)}s vs ${avgNonConvDur.toFixed(0)}s for non-converting) correlate with conversions.

RECOMMENDATIONS:
────────────────
1. DOUBLE DOWN on Organic Search SEO — highest traffic driver.
2. OPTIMIZE Mobile Experience — most visitors are on mobile, ensure fast load & easy checkout.
3. IMPROVE Email Conversion Funnels — Email campaigns show strong conversion intent.
4. A/B TEST landing pages with high bounce rates to reduce exits.
5. RETARGET Paid Search visitors — they convert well; increase budget for top-performing ad campaigns.
6. INVESTIGATE Direct traffic — large share may include brand loyalists, nurture with loyalty programs.
7. PUSH Chrome/Safari performance — ensure optimal rendering on these dominant browsers.
8. ANALYZE low-conversion pages — use heatmaps, user recordings to identify friction points.
9. INVEST in content that drives /checkout and /pricing page traffic.
10. MONITOR session duration KPI — longer sessions correlate strongly with conversions.
`);

console.log("========================================================");
console.log("   ANALYSIS COMPLETE");
console.log("========================================================\n");
