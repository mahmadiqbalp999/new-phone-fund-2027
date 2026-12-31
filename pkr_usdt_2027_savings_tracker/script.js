
const BOX_COUNT = 365;
const PKR_PER_USDT = 290;
const STORAGE_KEY = "pkr-usdt-savings-challenge-2027-v1";

const boxGrid = document.getElementById("boxGrid");
const savedAmountEl = document.getElementById("savedAmount");
const remainingAmountEl = document.getElementById("remainingAmount");
const progressFill = document.getElementById("progressFill");
const progressPercent = document.getElementById("progressPercent");
const boxCountEl = document.getElementById("boxCount");
const searchBox = document.getElementById("searchBox");
const filterBoxes = document.getElementById("filterBoxes");
const saveDialog = document.getElementById("saveDialog");
const resetDialog = document.getElementById("resetDialog");
const confirmSaved = document.getElementById("confirmSaved");
const confirmBtn = document.getElementById("confirmBtn");

let activeBox = null;
let saved = loadSaved();

// Box n = PKR 2.50 × n.
// Total = PKR 166,987.50.
// Fixed conversion rate = 290 PKR per USDT.
const pkrAmounts = Array.from(
  { length: BOX_COUNT },
  (_, index) => (index + 1) * 250
); // Amounts stored as integer paise.

const totalPkrPaise = pkrAmounts.reduce(
  (sum, paise) => sum + paise,
  0
);

// Exact target conversion, rounded up to 2 decimal places.
const targetUsdtCents = Math.ceil(
  (totalPkrPaise / 100 / PKR_PER_USDT) * 100
);

function loadSaved() {
  try {
    const raw = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    return new Set(
      raw.filter(
        n => Number.isInteger(n) && n >= 1 && n <= BOX_COUNT
      )
    );
  } catch {
    return new Set();
  }
}

function persist() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([...saved])
    );
  } catch (error) {
    console.error("Could not save progress:", error);
    alert("Progress could not be saved in this browser.");
  }
}

function pkr(paise) {
  return (
    "PKR " +
    (paise / 100).toLocaleString("en-PK", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  );
}

// Convert paise to USDT and round UP to 2 decimal places.
function usdtFromPaise(paise) {
  const usdtCents = Math.ceil(
    ((paise / 100) / PKR_PER_USDT) * 100
  );

  return (usdtCents / 100).toFixed(2) + " USDT";
}

// Target amount uses the same ceiling rule.
function targetUsdt() {
  return (targetUsdtCents / 100).toFixed(2) + " USDT";
}

function renderBoxes() {
  const query = searchBox.value.trim();
  const filter = filterBoxes.value;

  boxGrid.innerHTML = "";
  let visible = 0;

  for (let n = 1; n <= BOX_COUNT; n++) {
    const isSaved = saved.has(n);

    if (query && !String(n).includes(query)) continue;
    if (filter === "saved" && !isSaved) continue;
    if (filter === "pending" && isSaved) continue;

    visible++;

    const amountPaise = pkrAmounts[n - 1];
    const amountUsdt = usdtFromPaise(amountPaise);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "saving-box" + (isSaved ? " saved" : "");

    button.setAttribute(
      "aria-label",
      `Box ${n}: ${pkr(amountPaise)}, equivalent ${amountUsdt}, ${
        isSaved ? "saved" : "not saved"
      }`
    );

    button.innerHTML = `
      <span class="number">BOX ${n}</span>
      <span class="amount">${pkr(amountPaise)}</span>
      <span class="box-usdt">${amountUsdt}</span>
    `;

    button.addEventListener("click", () => openBox(n));
    boxGrid.appendChild(button);
  }

  if (!visible) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No boxes match that filter.";
    boxGrid.appendChild(empty);
  }

  updateStats();
}

function updateStats() {
  const savedPaise = [...saved].reduce(
    (sum, n) => sum + pkrAmounts[n - 1],
    0
  );

  const remainingPaise = totalPkrPaise - savedPaise;
  const percent = (savedPaise / totalPkrPaise) * 100;

  savedAmountEl.textContent = usdtFromPaise(savedPaise);
  remainingAmountEl.textContent = usdtFromPaise(remainingPaise);

  document.getElementById("targetAmount").innerHTML =
    `${targetUsdtCents / 100}` + " <small>USDT</small>";

  document.getElementById("pkrTotal").textContent =
    pkr(totalPkrPaise);

  progressFill.style.width = `${percent}%`;

  progressPercent.textContent =
    `${percent.toFixed(1).replace(".0", "")}% saved`;

  boxCountEl.textContent = `${saved.size} / ${BOX_COUNT} boxes`;

  if (saved.size === BOX_COUNT) {
    document.getElementById("finishTitle").textContent =
      "TARGET COMPLETE! 🎉";

    document.getElementById("finishMessage").textContent =
      `You saved ${pkr(totalPkrPaise)} — approximately ${targetUsdt()} at the fixed rate.`;
  } else {
    document.getElementById("finishTitle").textContent =
      "One box at a time. You’ve got this!";

    document.getElementById("finishMessage").textContent =
      "Keep going at your own pace and build your new phone fund.";
  }
}

function openBox(n) {
  if (saved.has(n)) {
    saved.delete(n);
    persist();
    renderBoxes();
    return;
  }

  activeBox = n;
  confirmSaved.checked = false;
  confirmBtn.disabled = true;

  document.getElementById("dialogTitle").textContent =
    `Box #${n}`;

  document.getElementById("dialogAmount").textContent =
    usdtFromPaise(pkrAmounts[n - 1]);

  document.getElementById("dialogPkrAmount").textContent =
    pkr(pkrAmounts[n - 1]);

  saveDialog.showModal();
}

confirmSaved.addEventListener("change", () => {
  confirmBtn.disabled = !confirmSaved.checked;
});

document.getElementById("saveForm").addEventListener(
  "submit",
  event => {
    if (event.submitter && event.submitter.id === "confirmBtn") {
      event.preventDefault();

      if (activeBox !== null && confirmSaved.checked) {
        saved.add(activeBox);
        persist();
        saveDialog.close();
        renderBoxes();
        activeBox = null;
      }
    }
  }
);

searchBox.addEventListener("input", renderBoxes);
filterBoxes.addEventListener("change", renderBoxes);

document.getElementById("resetBtn").addEventListener(
  "click",
  () => resetDialog.showModal()
);

document.getElementById("confirmReset").addEventListener(
  "click",
  event => {
    event.preventDefault();

    saved.clear();
    persist();
    resetDialog.close();
    renderBoxes();
  }
);

renderBoxes();
