// The calculator and history share receipts across pages in the same browser.
const receiptStorageKey = "honest-gorilla-receipts";
const inches = (value) => value + " in";
const roundInches = (value) => Math.round(value * 10) / 10;

function readReceipts() {
    const entries = JSON.parse(localStorage.getItem(receiptStorageKey) || "[]");
    return Array.isArray(entries) ? entries : [];
}

function setUpCalculator(form) {
    const result = document.querySelector("#jump-result");
    const status = document.querySelector("#jump-status");
    const save = document.querySelector("#save-receipt");
    let receipt;

    form.addEventListener("input", () => {
        receipt = null;
        result.hidden = true;
        status.textContent = "";
    });

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const fields = new FormData(form);
        const reach = Number(fields.get("reach"));
        const touch = Math.max(Number(fields.get("first")), Number(fields.get("second")), Number(fields.get("third")));
        if (touch < reach) {
            status.textContent = "Your best touch must be at least as high as your standing reach.";
            return;
        }

        receipt = { reach, touch, vertical: roundInches(touch - reach), date: new Date().toISOString() };
        document.querySelector("#receipt-reach").textContent = inches(receipt.reach);
        document.querySelector("#receipt-touch").textContent = inches(receipt.touch);
        document.querySelector("#receipt-vertical").textContent = inches(receipt.vertical);
        result.hidden = false;
        save.disabled = false;
        status.textContent = "Jump receipt calculated. Your approach vertical is " + inches(receipt.vertical) + ".";
    });

    save.addEventListener("click", () => {
        if (!receipt) return;
        try {
            const saved = readReceipts();
            saved.push(receipt);
            localStorage.setItem(receiptStorageKey, JSON.stringify(saved));
            status.textContent = "Receipt saved to this browser.";
            save.disabled = true;
        } catch (error) {
            status.textContent = "Receipt storage is unavailable in this browser.";
        }
    });
}

function showHistory(table) {
    const status = document.querySelector("#history-status");
    let receipts;
    try {
        receipts = readReceipts();
    } catch (error) {
        status.textContent = "Saved receipt storage is unavailable in this browser.";
        return;
    }
    if (!receipts.length) {
        status.textContent = "Your saved receipts will appear here.";
        return;
    }

    const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
    const body = table.querySelector("tbody");
    for (const receipt of receipts.slice().reverse()) {
        const row = body.insertRow();
        const values = [dateFormat.format(new Date(receipt.date)), inches(receipt.reach), inches(receipt.touch), inches(receipt.vertical)];
        for (const value of values) row.insertCell().textContent = value;
    }
    table.hidden = false;
    if (receipts.length === 1) {
        status.textContent = "Save another receipt to compare it with your first.";
        return;
    }

    const change = roundInches(receipts[receipts.length - 1].vertical - receipts[0].vertical);
    if (change === 0) {
        status.textContent = "Your latest vertical matches your first saved receipt.";
    } else {
        const direction = change > 0 ? "higher" : "lower";
        status.textContent = "Your latest vertical is " + inches(Math.abs(change)) + " " + direction + " than your first saved receipt.";
    }
}

function setUpSessionFilter(select) {
    const sessions = document.querySelectorAll("#session-list li");
    const status = document.querySelector("#session-status");
    const filter = () => {
        let visible = 0;
        for (const session of sessions) {
            session.hidden = select.value !== "all" && session.dataset.visit !== select.value;
            if (!session.hidden) visible += 1;
        }
        status.textContent = visible + (visible === 1 ? " sample session shown." : " sample sessions shown.");
    };
    select.addEventListener("change", filter);
    filter();
}

const jumpForm = document.querySelector("#jump-form");
const receiptHistory = document.querySelector("#receipt-history");
const visitType = document.querySelector("#visit-type");
if (jumpForm) setUpCalculator(jumpForm);
if (receiptHistory) showHistory(receiptHistory);
if (visitType) setUpSessionFilter(visitType);
