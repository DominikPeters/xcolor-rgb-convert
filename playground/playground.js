import {
  hexToRgb,
  hslToRgb,
  hsvToRgb,
  parseColorInput,
  rgbToHex,
  rgbToXcolorExpression
} from "../dist/index.js";

const elements = {
  picker: /** @type {HTMLInputElement} */ (document.getElementById("picker")),
  run: /** @type {HTMLButtonElement} */ (document.getElementById("run")),
  copy: /** @type {HTMLButtonElement} */ (document.getElementById("copy")),
  status: /** @type {HTMLSpanElement} */ (document.getElementById("status")),
  maxMixes: /** @type {HTMLSelectElement} */ (document.getElementById("max-mixes")),
  releaseRefine: /** @type {HTMLInputElement} */ (document.getElementById("release-refine")),
  exactMode: /** @type {HTMLInputElement} */ (document.getElementById("exact-mode")),
  threeMixWhiteTail: /** @type {HTMLInputElement} */ (document.getElementById("three-mix-white-tail")),
  rRange: /** @type {HTMLInputElement} */ (document.getElementById("r-range")),
  gRange: /** @type {HTMLInputElement} */ (document.getElementById("g-range")),
  bRange: /** @type {HTMLInputElement} */ (document.getElementById("b-range")),
  rNumber: /** @type {HTMLInputElement} */ (document.getElementById("r-number")),
  gNumber: /** @type {HTMLInputElement} */ (document.getElementById("g-number")),
  bNumber: /** @type {HTMLInputElement} */ (document.getElementById("b-number")),
  targetSwatch: /** @type {HTMLDivElement} */ (document.getElementById("target-swatch")),
  resultSwatch: /** @type {HTMLDivElement} */ (document.getElementById("result-swatch")),
  targetMeta: /** @type {HTMLDivElement} */ (document.getElementById("target-meta")),
  resultMeta: /** @type {HTMLDivElement} */ (document.getElementById("result-meta")),
  expression: /** @type {HTMLElement} */ (document.getElementById("expression")),
  exact: /** @type {HTMLDivElement} */ (document.getElementById("exact")),
  error: /** @type {HTMLDivElement} */ (document.getElementById("error")),
  length: /** @type {HTMLDivElement} */ (document.getElementById("length")),
  mixes: /** @type {HTMLDivElement} */ (document.getElementById("mixes")),
  checked: /** @type {HTMLDivElement} */ (document.getElementById("checked")),
  mode: /** @type {HTMLDivElement} */ (document.getElementById("mode")),
  parseInput: /** @type {HTMLInputElement} */ (document.getElementById("parse-input")),
  parseRun: /** @type {HTMLButtonElement} */ (document.getElementById("parse-run")),
  parseStatus: /** @type {HTMLSpanElement} */ (document.getElementById("parse-status")),
  parseOutput: /** @type {HTMLDivElement} */ (document.getElementById("parse-output")),
  helpers: /** @type {HTMLDivElement} */ (document.getElementById("helpers"))
};

/** @type {ReturnType<typeof rgbToXcolorExpression> | null} */
let lastResult = null;
let animationScheduled = false;
/** @type {"drag" | "release"} */
let pendingMode = "drag";

function clampByte(value) {
  if (!Number.isFinite(value)) {
    return 0;
  }
  if (value <= 0) {
    return 0;
  }
  if (value >= 255) {
    return 255;
  }
  return Math.round(value);
}

function parseHex(hex) {
  const parsed = hexToRgb(hex);
  return parsed ? [parsed.r, parsed.g, parsed.b] : null;
}

function readRgbFromChannelInputs() {
  return [
    clampByte(Number(elements.rNumber.value)),
    clampByte(Number(elements.gNumber.value)),
    clampByte(Number(elements.bNumber.value))
  ];
}

function setChannelInputs(rgb) {
  const [r, g, b] = rgb;
  const channels = [
    [elements.rRange, elements.rNumber, r],
    [elements.gRange, elements.gNumber, g],
    [elements.bRange, elements.bNumber, b]
  ];
  for (const [range, number, value] of channels) {
    range.value = String(value);
    number.value = String(value);
  }
}

function setStatus(message) {
  elements.status.textContent = message;
}

function syncTargetSwatch() {
  const rgb = readRgbFromChannelInputs();
  const hex = rgbToHex({ r: rgb[0], g: rgb[1], b: rgb[2] });
  elements.picker.value = hex;
  elements.targetSwatch.style.backgroundColor = hex;
  elements.targetMeta.textContent = `Target ${hex} (${rgb.join(",")})`;
}

function applyResult(result, mode) {
  lastResult = result;
  const renderedHex = rgbToHex(result.renderedRgb);
  elements.expression.textContent = result.expression;
  elements.resultSwatch.style.backgroundColor = renderedHex;
  elements.resultMeta.textContent =
    `Rendered ${renderedHex} (${result.renderedRgb.r},${result.renderedRgb.g},${result.renderedRgb.b})`;
  elements.exact.textContent = `Exact: ${result.exact ? "yes" : "no"}`;
  elements.error.textContent = `Error^2: ${result.error2}`;
  elements.length.textContent = `Expression length: ${result.length}`;
  elements.mixes.textContent = `Mixes: ${result.mixes}`;
  elements.checked.textContent = `Candidates checked: ${result.checked.toLocaleString("en-US")}`;
  elements.mode.textContent = `Mode: ${mode}`;
}

function runSearch(mode) {
  const target = readRgbFromChannelInputs();
  const threeMixWhiteTail = elements.threeMixWhiteTail.checked;
  const maxMixes = threeMixWhiteTail
    ? 3
    : Math.max(0, Math.min(2, Number(elements.maxMixes.value) || 2));
  const exact = elements.exactMode.checked || threeMixWhiteTail;

  const result = rgbToXcolorExpression(
    { r: target[0], g: target[1], b: target[2] },
    {
      mode,
      maxMixes,
      exact,
      threeMixWhiteTail
    }
  );

  applyResult(result, mode);
  setStatus(`Done (${mode}).`);
}

function scheduleSearch(mode) {
  if (mode === "release") {
    pendingMode = "release";
  } else if (pendingMode !== "release") {
    pendingMode = "drag";
  }

  if (animationScheduled) {
    return;
  }

  animationScheduled = true;
  requestAnimationFrame(() => {
    animationScheduled = false;
    const modeToRun = pendingMode;
    pendingMode = "drag";
    runSearch(modeToRun);
  });
}

function scheduleReleaseRefine() {
  if (!elements.releaseRefine.checked) {
    return;
  }
  scheduleSearch("release");
}

async function copyExpression() {
  if (!lastResult) {
    return;
  }
  try {
    await navigator.clipboard.writeText(lastResult.expression);
    setStatus("Expression copied.");
  } catch {
    setStatus("Copy failed (clipboard unavailable).");
  }
}

function onPickerInput() {
  const rgb = parseHex(elements.picker.value);
  if (!rgb) {
    return;
  }
  setChannelInputs(rgb);
  syncTargetSwatch();
  scheduleSearch("drag");
}

function onNumberInput(channel) {
  const inputs =
    channel === "r"
      ? [elements.rNumber, elements.rRange]
      : channel === "g"
        ? [elements.gNumber, elements.gRange]
        : [elements.bNumber, elements.bRange];

  const value = clampByte(Number(inputs[0].value));
  inputs[0].value = String(value);
  inputs[1].value = String(value);
  syncTargetSwatch();
  scheduleSearch("drag");
}

function onRangeInput(channel) {
  const inputs =
    channel === "r"
      ? [elements.rRange, elements.rNumber]
      : channel === "g"
        ? [elements.gRange, elements.gNumber]
        : [elements.bRange, elements.bNumber];

  const value = clampByte(Number(inputs[0].value));
  inputs[0].value = String(value);
  inputs[1].value = String(value);
  syncTargetSwatch();
  scheduleSearch("drag");
}

function renderParseOutput() {
  const raw = elements.parseInput.value;
  const parsed = parseColorInput(raw);
  if (!parsed) {
    elements.parseOutput.innerHTML = "<div>Result: invalid input</div>";
    elements.parseStatus.textContent = "Invalid";
    return;
  }

  const warningLine = parsed.warning ? `<div>Warning: ${parsed.warning}</div>` : "";
  elements.parseOutput.innerHTML = [
    "<div>Result: valid</div>",
    `<div>RGB: ${parsed.rgb.r}, ${parsed.rgb.g}, ${parsed.rgb.b}</div>`,
    `<div>Hex: ${parsed.hex}</div>`,
    warningLine
  ].join("");
  elements.parseStatus.textContent = "Parsed";
}

function renderHelpers() {
  const demoHex = rgbToHex({ r: 255, g: 127, b: 0 });
  const demoRgb = hexToRgb("#336699");
  const demoHsl = hslToRgb(120, 1, 0.5);
  const demoHsv = hsvToRgb(240, 1, 1);

  elements.helpers.innerHTML = [
    `<div><code>rgbToHex({255,127,0})</code> -> <code>${demoHex}</code></div>`,
    `<div><code>hexToRgb('#336699')</code> -> <code>${JSON.stringify(demoRgb)}</code></div>`,
    `<div><code>hslToRgb(120,1,0.5)</code> -> <code>${JSON.stringify(demoHsl)}</code></div>`,
    `<div><code>hsvToRgb(240,1,1)</code> -> <code>${JSON.stringify(demoHsv)}</code></div>`
  ].join("");
}

function wireCommitEvents() {
  const commitTargets = [
    elements.picker,
    elements.rRange,
    elements.gRange,
    elements.bRange,
    elements.rNumber,
    elements.gNumber,
    elements.bNumber
  ];

  for (const target of commitTargets) {
    target.addEventListener("change", scheduleReleaseRefine);
  }
}

function wireEvents() {
  elements.picker.addEventListener("input", onPickerInput);
  elements.rNumber.addEventListener("input", () => onNumberInput("r"));
  elements.gNumber.addEventListener("input", () => onNumberInput("g"));
  elements.bNumber.addEventListener("input", () => onNumberInput("b"));
  elements.rRange.addEventListener("input", () => onRangeInput("r"));
  elements.gRange.addEventListener("input", () => onRangeInput("g"));
  elements.bRange.addEventListener("input", () => onRangeInput("b"));
  elements.maxMixes.addEventListener("change", () => scheduleSearch("release"));
  elements.releaseRefine.addEventListener("change", () => scheduleSearch("release"));
  elements.exactMode.addEventListener("change", () => scheduleSearch("release"));
  elements.threeMixWhiteTail.addEventListener("change", () => scheduleSearch("release"));
  elements.run.addEventListener("click", () => scheduleSearch("release"));
  elements.copy.addEventListener("click", () => {
    void copyExpression();
  });
  elements.parseRun.addEventListener("click", renderParseOutput);
  elements.parseInput.addEventListener("input", renderParseOutput);

  wireCommitEvents();
}

function init() {
  syncTargetSwatch();
  renderHelpers();
  renderParseOutput();
  wireEvents();
  setStatus("Ready.");
  scheduleSearch("release");
}

init();
