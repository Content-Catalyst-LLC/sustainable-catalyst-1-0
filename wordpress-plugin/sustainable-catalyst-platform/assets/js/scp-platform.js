(function () {
  "use strict";

  const $ = (root, selector) => root.querySelector(selector);
  const $$ = (root, selector) => Array.from(root.querySelectorAll(selector));

  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
  const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function asNumber(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function getComplexityPenalty(complexity) {
    const map = { "Low": 2, "Medium": 8, "High": 15, "Very high": 24 };
    return map[complexity] || 8;
  }

  function safeText(value) {
    return String(value || "").replace(/[&<>'"]/g, function (char) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#039;", '"': "&quot;" })[char];
    });
  }

  function collectState(root) {
    const q = (id) => $(root, "#" + id);
    const state = {
      projectName: q("scp-project-name").value.trim(),
      orgType: q("scp-org-type").value.trim(),
      sector: q("scp-sector").value,
      location: q("scp-location").value.trim(),
      horizon: q("scp-horizon").value,
      primaryGoal: q("scp-primary-goal").value,
      decisionQuestion: q("scp-decision-question").value.trim(),
      constraints: q("scp-constraints").value.trim(),
      baselineEmissions: asNumber(q("scp-baseline-emissions").value, 0),
      reductionRate: asNumber(q("scp-reduction-rate").value, 0),
      adoptionRate: asNumber(q("scp-adoption-rate").value, 0),
      capex: asNumber(q("scp-capex").value, 0),
      annualSavings: asNumber(q("scp-annual-savings").value, 0),
      discountRate: asNumber(q("scp-discount-rate").value, 0),
      modelYears: asNumber(q("scp-model-years").value, 5),
      savingsVolatility: asNumber(q("scp-savings-volatility").value, 0),
      capexVolatility: asNumber(q("scp-capex-volatility").value, 0),
      complexity: q("scp-complexity").value,
      weightEnv: asNumber(q("scp-weight-env").value, 25),
      weightSocial: asNumber(q("scp-weight-social").value, 25),
      weightEconomic: asNumber(q("scp-weight-economic").value, 25),
      weightGovernance: asNumber(q("scp-weight-governance").value, 25),
      generatedAt: new Date().toISOString()
    };
    return state;
  }

  function npv(capex, annualSavings, discountRate, years) {
    const r = discountRate / 100;
    let total = -capex;
    for (let t = 1; t <= years; t += 1) {
      total += annualSavings / Math.pow(1 + r, t);
    }
    return total;
  }

  function percentile(values, p) {
    if (!values.length) return 0;
    const sorted = values.slice().sort((a, b) => a - b);
    const idx = clamp(Math.floor((p / 100) * (sorted.length - 1)), 0, sorted.length - 1);
    return sorted[idx];
  }

  function uniformAround(base, pct) {
    const span = pct / 100;
    return base * (1 - span + Math.random() * 2 * span);
  }

  function calculate(state) {
    const years = Math.max(1, Math.round(state.modelYears));
    const complexityPenalty = getComplexityPenalty(state.complexity);
    const annualAvoided = state.baselineEmissions * (state.reductionRate / 100) * (state.adoptionRate / 100);
    const totalAvoided = annualAvoided * years;
    const npvValue = npv(state.capex, state.annualSavings, state.discountRate, years);
    const payback = state.annualSavings > 0 ? state.capex / state.annualSavings : Infinity;
    const roi = state.capex > 0 ? ((state.annualSavings * years - state.capex) / state.capex) * 100 : 0;

    const goal = state.primaryGoal.toLowerCase();
    const sector = state.sector.toLowerCase();

    const envScore = clamp(30 + state.reductionRate * 0.45 + state.adoptionRate * 0.22 - complexityPenalty * 0.35, 0, 100);
    const socialBoost = goal.includes("social") || goal.includes("resilience") ? 8 : 0;
    const socialSectorBoost = sector.includes("transport") || sector.includes("public") || sector.includes("education") ? 5 : 0;
    const socialScore = clamp(56 + state.adoptionRate * 0.12 + socialBoost + socialSectorBoost - complexityPenalty * 0.42, 0, 100);
    const econScore = clamp(48 + (npvValue / Math.max(state.capex, 1)) * 34 + Math.min(20, roi / 6) - complexityPenalty * 0.48, 0, 100);
    const governanceScore = clamp(68 - complexityPenalty + (state.constraints.length > 80 ? 7 : 0) + (state.horizon.includes("5") || state.horizon.includes("10") ? 3 : 0), 0, 100);

    const weightTotal = Math.max(1, state.weightEnv + state.weightSocial + state.weightEconomic + state.weightGovernance);
    const weightedScore = (
      envScore * state.weightEnv +
      socialScore * state.weightSocial +
      econScore * state.weightEconomic +
      governanceScore * state.weightGovernance
    ) / weightTotal;

    const scenarios = buildScenarios(state, years);
    const mc = monteCarlo(state, years, 1200);
    const sdgs = inferSDGs(state);
    const riskMatrix = buildRiskMatrix(state, { envScore, socialScore, econScore, governanceScore, npvValue, payback, annualAvoided });

    return {
      years,
      annualAvoided,
      totalAvoided,
      npvValue,
      payback,
      roi,
      envScore,
      socialScore,
      econScore,
      governanceScore,
      weightedScore,
      scenarios,
      monteCarlo: mc,
      sdgs,
      riskMatrix,
      status: interpretStatus(weightedScore, npvValue, payback)
    };
  }

  function buildScenarios(state, years) {
    const variants = [
      { label: "Baseline", adoption: 0, reduction: 0, savings: 0, capex: 0 },
      { label: "Conservative", adoption: state.adoptionRate * 0.75, reduction: state.reductionRate * 0.75, savings: state.annualSavings * 0.8, capex: state.capex * 1.15 },
      { label: "Expected", adoption: state.adoptionRate, reduction: state.reductionRate, savings: state.annualSavings, capex: state.capex },
      { label: "Ambitious", adoption: Math.min(100, state.adoptionRate * 1.25), reduction: Math.min(100, state.reductionRate * 1.15), savings: state.annualSavings * 1.1, capex: state.capex * 1.05 }
    ];

    return variants.map(function (v) {
      const annualAvoided = state.baselineEmissions * (v.reduction / 100) * (v.adoption / 100);
      const npvValue = npv(v.capex, v.savings, state.discountRate, years);
      return {
        label: v.label,
        annualAvoided,
        totalAvoided: annualAvoided * years,
        npvValue,
        payback: v.savings > 0 ? v.capex / v.savings : Infinity
      };
    });
  }

  function monteCarlo(state, years, iterations) {
    const npvs = [];
    const avoided = [];
    for (let i = 0; i < iterations; i += 1) {
      const capex = Math.max(0, uniformAround(state.capex, state.capexVolatility));
      const savings = Math.max(0, uniformAround(state.annualSavings, state.savingsVolatility));
      const reduction = clamp(uniformAround(state.reductionRate, 12), 0, 100);
      const adoption = clamp(uniformAround(state.adoptionRate, 10), 0, 100);
      npvs.push(npv(capex, savings, state.discountRate, years));
      avoided.push(state.baselineEmissions * (reduction / 100) * (adoption / 100));
    }
    return {
      npvs,
      avoided,
      p10: percentile(npvs, 10),
      p50: percentile(npvs, 50),
      p90: percentile(npvs, 90),
      positiveProbability: npvs.filter((x) => x > 0).length / iterations,
      avoidedP50: percentile(avoided, 50)
    };
  }

  function inferSDGs(state) {
    const text = [state.projectName, state.decisionQuestion, state.primaryGoal, state.sector, state.constraints].join(" ").toLowerCase();
    const sdgs = new Map();
    function add(key, why) { sdgs.set(key, why); }

    add("SDG 12 — Responsible Consumption and Production", "Resource efficiency, lifecycle thinking, procurement, and operational impacts are common to most corporate sustainability decisions.");
    add("SDG 13 — Climate Action", "The project includes emissions, resilience, or transition-risk considerations.");

    if (/fleet|transport|logistics|bus|vehicle|delivery|mobility/.test(text)) add("SDG 11 — Sustainable Cities and Communities", "Transport systems shape access, air quality, infrastructure, and community well-being.");
    if (/energy|electric|building|retrofit|efficiency|power|utility/.test(text)) add("SDG 7 — Affordable and Clean Energy", "Energy source, efficiency, electrification, and operating costs affect the decision.");
    if (/labor|worker|safety|health|community|equity|access/.test(text)) add("SDG 3 — Good Health and Well-Being", "Air quality, safety, access, and occupational impacts may affect health outcomes.");
    if (/supplier|procurement|manufacturing|labor|human rights|governance/.test(text)) add("SDG 8 — Decent Work and Economic Growth", "Supplier, labor, productivity, and implementation conditions matter.");
    if (/infrastructure|manufacturing|innovation|systems|technology|charging/.test(text)) add("SDG 9 — Industry, Innovation and Infrastructure", "The decision depends on infrastructure, technical capacity, and scalable systems.");
    if (/equity|access|community|public|education|inclusion/.test(text)) add("SDG 10 — Reduced Inequalities", "Distributional effects and access conditions may create unequal impacts.");

    return Array.from(sdgs.entries()).slice(0, 7).map(([label, why]) => ({ label, why }));
  }

  function buildRiskMatrix(state, results) {
    const complexity = state.complexity;
    const highComplexity = complexity === "High" || complexity === "Very high";
    const npvRisk = results.npvValue < 0 ? "High" : results.payback > results.years ? "Medium" : "Low";
    return [
      {
        pillar: "Environmental",
        risk: "Modeled emissions reductions may be overstated if baseline data, electricity source, utilization, or lifecycle assumptions are weak.",
        likelihood: state.reductionRate > 45 ? "Medium" : "Low",
        impact: "High",
        control: "Validate baseline emissions, energy source assumptions, and operational data before making public claims."
      },
      {
        pillar: "Social",
        risk: "Operational change may affect workers, customers, communities, accessibility, safety, or service reliability.",
        likelihood: highComplexity ? "Medium" : "Low",
        impact: "Medium",
        control: "Add stakeholder review, labor planning, training, and community impact checks."
      },
      {
        pillar: "Economic",
        risk: "Savings, incentives, maintenance costs, or implementation costs may differ from estimates.",
        likelihood: npvRisk,
        impact: "High",
        control: "Use sensitivity analysis, vendor quotes, incentive verification, and staged deployment."
      },
      {
        pillar: "Governance",
        risk: "Procurement, accountability, reporting, ownership, or implementation controls may be underdeveloped.",
        likelihood: highComplexity ? "High" : "Medium",
        impact: "Medium",
        control: "Create accountable owners, milestones, procurement review, data controls, and escalation paths."
      }
    ];
  }

  function interpretStatus(score, npvValue, payback) {
    if (score >= 72 && npvValue >= 0) return "Strong candidate for staged implementation, subject to validation of assumptions and stakeholder review.";
    if (score >= 60) return "Promising but requires additional evidence, sensitivity testing, and implementation controls before approval.";
    if (npvValue < 0 && payback > 7) return "Strategically relevant but financially weak under current assumptions; consider incentives, phased rollout, or alternative design.";
    return "Needs refinement before moving forward; clarify data, governance, economic assumptions, and distributional impacts.";
  }

  function setMetrics(root, results) {
    const set = (name, value) => {
      const el = $(root, '[data-scp-metric="' + name + '"]');
      if (el) el.textContent = value;
    };
    set("annualAvoided", integer.format(results.annualAvoided));
    set("npv", money.format(results.npvValue));
    set("payback", Number.isFinite(results.payback) ? number.format(results.payback) : "—");
    set("weightedScore", number.format(results.weightedScore));
  }

  function drawScenarioChart(root, scenarios) {
    const canvas = $(root, "#scp-scenario-chart");
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    const pad = 54;
    const maxAvoided = Math.max(1, ...scenarios.map(s => s.totalAvoided));
    const maxNpv = Math.max(1, ...scenarios.map(s => Math.abs(s.npvValue)));
    const barW = (w - pad * 2) / scenarios.length * 0.34;
    const groupW = (w - pad * 2) / scenarios.length;
    const baseY = h - pad;

    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, pad / 2);
    ctx.lineTo(pad, baseY);
    ctx.lineTo(w - pad / 2, baseY);
    ctx.stroke();

    ctx.font = "700 15px Montserrat, Arial, sans-serif";
    ctx.fillStyle = "#000000";
    ctx.fillText("Total avoided emissions and NPV by scenario", pad, 28);

    scenarios.forEach((s, i) => {
      const x = pad + groupW * i + groupW * 0.22;
      const avoidedH = (s.totalAvoided / maxAvoided) * (h - pad * 2);
      const npvH = (Math.abs(s.npvValue) / maxNpv) * (h - pad * 2) * 0.9;

      ctx.fillStyle = "#000000";
      ctx.fillRect(x, baseY - avoidedH, barW, avoidedH);
      ctx.fillStyle = s.npvValue >= 0 ? "#555555" : "#b00000";
      ctx.fillRect(x + barW + 8, baseY - npvH, barW, npvH);

      ctx.fillStyle = "#302a26";
      ctx.font = "600 12px Montserrat, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(s.label, x + barW + 4, baseY + 22);
      ctx.fillText(integer.format(s.totalAvoided) + " t", x + barW / 2, baseY - avoidedH - 8);
      ctx.fillText(shortMoney(s.npvValue), x + barW * 1.5 + 8, baseY - npvH - 8);
    });

    ctx.textAlign = "left";
    ctx.font = "600 12px Montserrat, Arial, sans-serif";
    ctx.fillStyle = "#000";
    ctx.fillRect(w - 245, 22, 12, 12);
    ctx.fillText("Total avoided emissions", w - 226, 33);
    ctx.fillStyle = "#555";
    ctx.fillRect(w - 245, 42, 12, 12);
    ctx.fillStyle = "#000";
    ctx.fillText("NPV", w - 226, 53);
  }

  function drawMonteCarloChart(root, mc) {
    const canvas = $(root, "#scp-monte-carlo-chart");
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const values = mc.npvs.slice();
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    const pad = 54;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const bins = 24;
    const counts = Array(bins).fill(0);
    values.forEach(v => {
      const idx = clamp(Math.floor(((v - min) / Math.max(1, max - min)) * bins), 0, bins - 1);
      counts[idx] += 1;
    });
    const maxCount = Math.max(1, ...counts);
    const barW = (w - pad * 2) / bins;
    const baseY = h - pad;

    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.moveTo(pad, pad / 2);
    ctx.lineTo(pad, baseY);
    ctx.lineTo(w - pad / 2, baseY);
    ctx.stroke();

    ctx.font = "700 15px Montserrat, Arial, sans-serif";
    ctx.fillStyle = "#000000";
    ctx.fillText("NPV uncertainty distribution", pad, 28);

    counts.forEach((c, i) => {
      const barH = (c / maxCount) * (h - pad * 2);
      const x = pad + i * barW;
      const binMid = min + (i + 0.5) * ((max - min) / bins);
      ctx.fillStyle = binMid >= 0 ? "#1f1f1f" : "#b00000";
      ctx.fillRect(x + 2, baseY - barH, Math.max(1, barW - 4), barH);
    });

    ctx.fillStyle = "#302a26";
    ctx.font = "600 12px Montserrat, Arial, sans-serif";
    ctx.fillText("P10 " + shortMoney(mc.p10), pad, baseY + 24);
    ctx.fillText("Median " + shortMoney(mc.p50), pad + 140, baseY + 24);
    ctx.fillText("P90 " + shortMoney(mc.p90), pad + 315, baseY + 24);
    ctx.fillText("Positive NPV probability: " + integer.format(mc.positiveProbability * 100) + "%", pad + 455, baseY + 24);
  }

  function shortMoney(value) {
    const sign = value < 0 ? "-" : "";
    const abs = Math.abs(value);
    if (abs >= 1000000) return sign + "$" + (abs / 1000000).toFixed(1) + "M";
    if (abs >= 1000) return sign + "$" + (abs / 1000).toFixed(0) + "K";
    return money.format(value);
  }

  function markdownForBrief(state, results) {
    const riskLines = results.riskMatrix.map(r => `- **${r.pillar}:** ${r.risk} Likelihood: ${r.likelihood}. Impact: ${r.impact}. Control: ${r.control}`).join("\n");
    const sdgLines = results.sdgs.map(s => `- **${s.label}:** ${s.why}`).join("\n");
    const scenarioLines = results.scenarios.map(s => `- **${s.label}:** ${integer.format(s.totalAvoided)} tCO₂e avoided over ${results.years} years; NPV ${money.format(s.npvValue)}; payback ${Number.isFinite(s.payback) ? number.format(s.payback) + " years" : "not applicable"}.`).join("\n");

    return `## Sustainable Catalyst Decision Brief: ${state.projectName}

### Executive summary
${state.orgType} is evaluating: **${state.decisionQuestion}**

The prototype assessment classifies this as: **${results.status}**

Under the expected case, the project produces an estimated **${integer.format(results.annualAvoided)} tCO₂e** in annual avoided emissions and **${integer.format(results.totalAvoided)} tCO₂e** over ${results.years} years. The simplified economic model estimates an NPV of **${money.format(results.npvValue)}**, a simple payback period of **${Number.isFinite(results.payback) ? number.format(results.payback) + " years" : "not available"}**, and a prototype four-pillar score of **${number.format(results.weightedScore)}/100**.

### Decision context
- **Organization type:** ${state.orgType}
- **Sector:** ${state.sector}
- **Location:** ${state.location}
- **Time horizon:** ${state.horizon}
- **Primary goal:** ${state.primaryGoal}
- **Known constraints / data gaps:** ${state.constraints}

### Four-pillar analysis

#### Environmental
The project has meaningful environmental potential because it targets operational emissions reduction. The estimated annual avoided emissions are **${integer.format(results.annualAvoided)} tCO₂e/year**, based on a baseline of **${integer.format(state.baselineEmissions)} tCO₂e/year**, an expected reduction rate of **${number.format(state.reductionRate)}%**, and implementation/adoption of **${number.format(state.adoptionRate)}%**. Before public claims are made, baseline data, boundary definitions, electricity source, lifecycle effects, and operational utilization should be validated.

#### Social
The social pillar depends on how the project affects workers, customers, communities, service access, health, safety, and reliability. The decision should include stakeholder review, workforce training, operational continuity planning, and an equity/access check. The current social score is **${number.format(results.socialScore)}/100**.

#### Economic
The simplified financial model estimates capex of **${money.format(state.capex)}**, annual savings or avoided cost of **${money.format(state.annualSavings)}**, a discount rate of **${number.format(state.discountRate)}%**, and an NPV of **${money.format(results.npvValue)}** over ${results.years} years. The economic score is **${number.format(results.econScore)}/100**. This model should be replaced with detailed vendor quotes, incentives, maintenance assumptions, and lifecycle cost data before investment approval.

#### Governance / Institutional
Governance feasibility depends on procurement discipline, internal ownership, data controls, compliance review, implementation milestones, and accountability for outcomes. The current governance score is **${number.format(results.governanceScore)}/100**. A credible implementation plan should identify decision owners, reporting boundaries, validation routines, and escalation paths.

### Scenario comparison
${scenarioLines}

### Uncertainty analysis
A prototype uncertainty simulation estimates a median NPV of **${money.format(results.monteCarlo.p50)}**, with a P10/P90 range of **${money.format(results.monteCarlo.p10)}** to **${money.format(results.monteCarlo.p90)}**. The simulated probability of positive NPV is approximately **${integer.format(results.monteCarlo.positiveProbability * 100)}%**. This should be treated as directional only because the input distributions are simple bounded variations rather than fully validated probability models.

### SDG and ESG relevance
${sdgLines}

### Risk matrix
${riskLines}

### Recommended next steps
1. Validate baseline data, emissions boundaries, cost estimates, and operational assumptions.
2. Run a phased pilot rather than a full-scale rollout if uncertainty remains material.
3. Build a stakeholder and workforce transition plan before implementation.
4. Create a governance checklist covering procurement, ownership, controls, and reporting claims.
5. Replace prototype assumptions with source-backed data and rerun the model.

### Human judgment required
This brief is a decision-support draft. It is not legal, financial, engineering, accounting, sustainability assurance, or investment advice. Qualified professionals and affected stakeholders should review the underlying data and assumptions before decisions are made.`;
  }

  function markdownToHtml(markdown) {
    const lines = String(markdown || "").split(/\r?\n/);
    let html = "";
    let inUl = false;
    let inOl = false;

    function closeLists() {
      if (inUl) { html += "</ul>"; inUl = false; }
      if (inOl) { html += "</ol>"; inOl = false; }
    }

    lines.forEach((raw) => {
      const line = raw.trim();
      if (!line) { closeLists(); return; }
      if (line.startsWith("### ")) { closeLists(); html += "<h3>" + inlineMarkdown(line.slice(4)) + "</h3>"; return; }
      if (line.startsWith("## ")) { closeLists(); html += "<h2>" + inlineMarkdown(line.slice(3)) + "</h2>"; return; }
      if (line.startsWith("#### ")) { closeLists(); html += "<h4>" + inlineMarkdown(line.slice(5)) + "</h4>"; return; }
      if (/^\d+\.\s+/.test(line)) {
        if (inUl) { html += "</ul>"; inUl = false; }
        if (!inOl) { html += "<ol>"; inOl = true; }
        html += "<li>" + inlineMarkdown(line.replace(/^\d+\.\s+/, "")) + "</li>";
        return;
      }
      if (line.startsWith("- ")) {
        if (inOl) { html += "</ol>"; inOl = false; }
        if (!inUl) { html += "<ul>"; inUl = true; }
        html += "<li>" + inlineMarkdown(line.slice(2)) + "</li>";
        return;
      }
      closeLists();
      html += "<p>" + inlineMarkdown(line) + "</p>";
    });
    closeLists();
    return html;
  }

  function inlineMarkdown(text) {
    return safeText(text)
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");
  }

  function renderAudit(root, state) {
    const ul = $(root, "#scp-audit-inputs");
    if (!ul) return;
    const items = [
      ["Project", state.projectName],
      ["Organization", state.orgType],
      ["Sector", state.sector],
      ["Location", state.location],
      ["Time horizon", state.horizon],
      ["Primary goal", state.primaryGoal],
      ["Baseline emissions", integer.format(state.baselineEmissions) + " tCO₂e/year"],
      ["Reduction assumption", number.format(state.reductionRate) + "%"],
      ["Adoption assumption", number.format(state.adoptionRate) + "%"],
      ["Capex", money.format(state.capex)],
      ["Annual savings", money.format(state.annualSavings)],
      ["Discount rate", number.format(state.discountRate) + "%"]
    ];
    ul.innerHTML = items.map(([k, v]) => "<li><strong>" + safeText(k) + ":</strong> " + safeText(v) + "</li>").join("");
  }

  function runLocal(root, shouldSwitch) {
    const state = collectState(root);
    const results = calculate(state);
    root._scpState = state;
    root._scpResults = results;
    root._scpMarkdown = markdownForBrief(state, results);

    setMetrics(root, results);
    drawScenarioChart(root, results.scenarios);
    drawMonteCarloChart(root, results.monteCarlo);
    renderAudit(root, state);

    const output = $(root, "#scp-brief-output");
    if (output) output.innerHTML = markdownToHtml(root._scpMarkdown);
    if (shouldSwitch) activateTab(root, "brief");
  }

  function activateTab(root, tabName) {
    $$(root, ".scp-tab").forEach(btn => btn.classList.toggle("is-active", btn.dataset.scpTab === tabName));
    $$(root, ".scp-tab-panel").forEach(panel => panel.classList.toggle("is-active", panel.dataset.scpPanel === tabName));
  }

  function buildAiPayload(root) {
    if (!root._scpState || !root._scpResults) {
      runLocal(root, false);
    }
    return {
      state: root._scpState,
      calculator_results: {
        annual_avoided_tco2e: root._scpResults.annualAvoided,
        total_avoided_tco2e: root._scpResults.totalAvoided,
        npv_usd: root._scpResults.npvValue,
        payback_years: root._scpResults.payback,
        roi_percent: root._scpResults.roi,
        pillar_scores: {
          environmental: root._scpResults.envScore,
          social: root._scpResults.socialScore,
          economic: root._scpResults.econScore,
          governance: root._scpResults.governanceScore,
          weighted: root._scpResults.weightedScore
        },
        monte_carlo: {
          npv_p10: root._scpResults.monteCarlo.p10,
          npv_p50: root._scpResults.monteCarlo.p50,
          npv_p90: root._scpResults.monteCarlo.p90,
          positive_npv_probability: root._scpResults.monteCarlo.positiveProbability,
          avoided_emissions_median: root._scpResults.monteCarlo.avoidedP50
        },
        scenarios: root._scpResults.scenarios,
        risk_matrix: root._scpResults.riskMatrix,
        sdg_mapping: root._scpResults.sdgs,
        local_brief: root._scpMarkdown
      }
    };
  }

  async function enhanceWithAi(root) {
    const output = $(root, "#scp-brief-output");
    if (!window.SCPPlatform || !SCPPlatform.aiEnabled) {
      if (output) output.innerHTML = markdownToHtml("## AI enhancement is disabled\n\nLocal analysis works now. Add an API key under **Settings → Sustainable Catalyst Platform** to enable AI enhancement.");
      activateTab(root, "brief");
      return;
    }

    runLocal(root, false);
    activateTab(root, "brief");
    if (output) output.classList.add("scp-loading");

    try {
      const response = await fetch(SCPPlatform.restUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-WP-Nonce": SCPPlatform.nonce
        },
        body: JSON.stringify(buildAiPayload(root))
      });
      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error || "AI request failed.");
      }
      root._scpMarkdown = data.brief;
      if (output) output.innerHTML = markdownToHtml(data.brief + "\n\n### AI model note\nEnhanced with configured model: `" + (data.model || "unknown") + "`.");
    } catch (error) {
      if (output) {
        output.innerHTML = markdownToHtml(root._scpMarkdown + "\n\n### AI enhancement error\n" + error.message + "\n\nThe local model-backed brief above remains available.");
      }
    } finally {
      if (output) output.classList.remove("scp-loading");
    }
  }

  function resetDemo(root) {
    const values = {
      "scp-project-name": "Fleet electrification decision",
      "scp-org-type": "Mid-sized logistics company",
      "scp-sector": "Transportation and logistics",
      "scp-location": "United States / Midwest",
      "scp-horizon": "5 years",
      "scp-primary-goal": "Reduce emissions",
      "scp-decision-question": "Should the company electrify part of its delivery fleet over the next five years while maintaining service reliability and controlling total cost of ownership?",
      "scp-constraints": "Upfront vehicle and charging infrastructure cost; electricity source uncertainty; driver training; route variability; maintenance capacity; possible grant funding; customer pressure for lower-carbon delivery.",
      "scp-baseline-emissions": 1200,
      "scp-reduction-rate": 32,
      "scp-adoption-rate": 40,
      "scp-capex": 850000,
      "scp-annual-savings": 185000,
      "scp-discount-rate": 7,
      "scp-model-years": 5,
      "scp-savings-volatility": 20,
      "scp-capex-volatility": 15,
      "scp-complexity": "Medium",
      "scp-weight-env": 30,
      "scp-weight-social": 20,
      "scp-weight-economic": 30,
      "scp-weight-governance": 20
    };
    Object.entries(values).forEach(([id, val]) => {
      const el = $(root, "#" + id);
      if (el) el.value = val;
    });
    syncRangeLabels(root);
    runLocal(root, true);
  }

  function syncRangeLabels(root) {
    $$(root, "input[type='range']").forEach(input => {
      const el = $(root, '[data-scp-range-value="' + input.id + '"]');
      if (!el) return;
      const percentIds = ["scp-reduction-rate", "scp-adoption-rate", "scp-savings-volatility", "scp-capex-volatility"];
      el.textContent = input.value + (percentIds.includes(input.id) ? "%" : "");
    });
  }

  function downloadMarkdown(root) {
    if (!root._scpMarkdown) runLocal(root, false);
    const blob = new Blob([root._scpMarkdown], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    const name = (root._scpState && root._scpState.projectName ? root._scpState.projectName : "sustainable-catalyst-brief").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    a.download = name + ".md";
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(a.href);
    a.remove();
  }

  async function copyBrief(root) {
    if (!root._scpMarkdown) runLocal(root, false);
    try {
      await navigator.clipboard.writeText(root._scpMarkdown);
      const output = $(root, "#scp-brief-output");
      if (output) {
        const note = document.createElement("p");
        note.innerHTML = "<strong>Copied to clipboard.</strong>";
        output.prepend(note);
        setTimeout(() => note.remove(), 2200);
      }
    } catch (e) {
      window.prompt("Copy the brief:", root._scpMarkdown);
    }
  }

  function init(root) {
    $$(root, ".scp-tab").forEach(button => {
      button.addEventListener("click", () => activateTab(root, button.dataset.scpTab));
    });
    $$(root, "input[type='range']").forEach(input => {
      input.addEventListener("input", () => syncRangeLabels(root));
    });
    $$(root, "[data-scp-generate-local]").forEach(btn => btn.addEventListener("click", () => runLocal(root, true)));
    const runCalc = $(root, "[data-scp-run-calculators]");
    if (runCalc) runCalc.addEventListener("click", () => { runLocal(root, false); activateTab(root, "scenarios"); });
    $$(root, "[data-scp-ai]").forEach(btn => btn.addEventListener("click", () => enhanceWithAi(root)));
    const fillDemo = $(root, "[data-scp-fill-demo]");
    if (fillDemo) fillDemo.addEventListener("click", () => resetDemo(root));
    const copy = $(root, "[data-scp-copy]");
    if (copy) copy.addEventListener("click", () => copyBrief(root));
    const download = $(root, "[data-scp-download]");
    if (download) download.addEventListener("click", () => downloadMarkdown(root));
    syncRangeLabels(root);
    runLocal(root, false);
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-scp-app]").forEach(init);
  });
})();
