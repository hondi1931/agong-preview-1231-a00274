(() => {
  "use strict";

  const snapshot = window.environmentModel;
  const body = document.getElementById("environment-rows");
  const period = document.getElementById("environment-period");
  const lightNote = document.getElementById("environment-light");
  const options = document.getElementById("environment-options");
  const canvas = document.getElementById("environment-chart");
  if (!snapshot || !body || !period || !lightNote || !options || !canvas) return;

  const dates = snapshot.Title?.match(/\d{4}-\d{2}-\d{2}/g) ?? [];
  if (dates.length === 2) {
    period.textContent = `${dates[0].replaceAll("-", ".")} – ${dates[1].replaceAll("-", ".")}`;
  }

  for (const index of snapshot.IndexList ?? []) {
    const row = document.createElement("tr");
    const heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = index.TheName;
    row.append(heading);

    let average = index.Avg;
    if (index.TheName === "光照强度" && average) {
      const illuminance = average.match(/([\d.]+)\s*lx/i);
      lightNote.textContent = average.match(/平均日照时长[：:].*/)?.[0] ?? "";
      average = illuminance ? `${illuminance[1]} Lx` : "";
    }
    for (const value of [index.Min, average, index.Max]) {
      const cell = document.createElement("td");
      cell.textContent = value ?? "—";
      row.append(cell);
    }
    body.append(row);
  }
  lightNote.hidden = !lightNote.textContent;

  const measures = (snapshot.ChartList ?? []).filter((entry) => entry.EnvironmentDatas?.length);
  if (!measures.length || typeof window.Chart !== "function") return;

  const series = [
    { key: "min", label: "最小值", color: "#718176", width: 1 },
    { key: "avg", label: "平均值", color: getComputedStyle(document.documentElement).getPropertyValue("--agong-green").trim(), width: 1.35 },
    { key: "max", label: "最大值", color: "#9a714a", width: 1 },
  ];
  const buttons = [];
  const family = getComputedStyle(document.body).fontFamily;
  const labelStyle = { family, size: 11, weight: 400 };
  let unit = "";
  const chart = new window.Chart(canvas, {
    type: "line",
    data: { labels: [], datasets: [] },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            maxRotation: 0,
            maxTicksLimit: 5,
            font: labelStyle,
            callback(value) { return this.getLabelForValue(value)?.replace(/^\d{4}\//, "") ?? ""; },
          },
        },
        y: {
          grid: { color: "#ebe5d9" },
          ticks: { maxTicksLimit: 5, font: labelStyle, callback: (value) => `${value}${unit}` },
        },
      },
      plugins: {
        legend: { labels: { boxWidth: 12, boxHeight: 1, padding: 12, font: labelStyle } },
        tooltip: {
          titleFont: { family, size: 13, weight: 500 },
          bodyFont: { family, size: 13, weight: 400 },
          callbacks: { label: (context) => `${context.dataset.label}：${context.formattedValue}${unit}` },
        },
      },
    },
  });

  function render(measure, button) {
    unit = measure.Unit ?? "";
    const points = measure.EnvironmentDatas;
    chart.data.labels = points.map((point) => point.date);
    chart.data.datasets = series.map(({ key, label, color, width }) => ({
      label,
      data: points.map((point) => Number.isFinite(point[key]) ? point[key] : null),
      borderColor: color,
      backgroundColor: color,
      borderWidth: width,
      pointRadius: 0,
      pointHoverRadius: 2,
    }));
    chart.update("none");
    canvas.setAttribute("aria-label", `${measure.TheName}历史趋势`);
    for (const option of buttons) option.setAttribute("aria-pressed", String(option === button));
  }

  for (const measure of measures) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "h5-environment-option";
    button.textContent = measure.TheName;
    button.setAttribute("aria-controls", canvas.id);
    button.addEventListener("click", () => render(measure, button));
    buttons.push(button);
    options.append(button);
  }
  render(measures[0], buttons[0]);
  const panel = document.getElementById("environment");
  if (panel) {
    panel.addEventListener("toggle", () => {
      if (panel.open) requestAnimationFrame(() => chart.resize());
    });
  }
})();
