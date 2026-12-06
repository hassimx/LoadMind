/* Quick focus lengths right on the Focus tab (25, 45, 60, 90 or your own number of minutes).
   It uses the same "Focus timer, minutes" field as Settings, so the value is saved and applied the usual way. */
(function () {
    const $ = id => document.getElementById(id);
    const isRu = () => { try { return localStorage.getItem("loadmind.lang") === "ru"; } catch (e) { return false; } };
    const T = (en, ru) => (isRu() ? ru : en);
    const PRESETS = [25, 45, 60, 90];

    const modes = document.querySelector(".pomo-modes");
    const field = $("setPomoWork");
    if (!modes || !field) return;

    const row = document.createElement("div");
    row.className = "pomo-len";
    row.setAttribute("data-notr", "");
    const label = document.createElement("span");
    label.className = "pomo-len-label";
    const chips = document.createElement("div");
    chips.className = "pomo-modes";
    chips.setAttribute("role", "group");
    PRESETS.forEach(m => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "chip"; b.dataset.min = m; b.textContent = m;
        chips.appendChild(b);
    });
    const own = document.createElement("input");
    own.type = "number"; own.min = "1"; own.max = "180"; own.inputMode = "numeric"; own.className = "pomo-len-own";
    const unit = document.createElement("em");
    row.append(label, chips, own, unit);
    modes.parentNode.insertBefore(row, modes.nextSibling);

    function set(v) {
        v = Math.max(1, Math.min(180, parseInt(v, 10) || 0));
        if (!v) { paint(); return; }
        field.value = v;
        field.dispatchEvent(new Event("change", { bubbles: true }));
        paint();
    }
    function paint() {
        const v = parseInt(field.value, 10) || 25;
        label.textContent = T("Focus length, minutes", "Длина фокуса, минут");
        unit.textContent = T("min", "мин");
        own.setAttribute("aria-label", T("Your own focus length in minutes", "Своя длина фокуса в минутах"));
        chips.querySelectorAll("[data-min]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.min === v)));
        if (document.activeElement !== own) own.value = PRESETS.includes(v) ? "" : v;
        own.placeholder = T("own", "своя");
    }

    chips.addEventListener("click", e => { const b = e.target.closest("[data-min]"); if (b) set(b.dataset.min); });
    own.addEventListener("change", () => set(own.value));
    own.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); set(own.value); } });
    field.addEventListener("change", paint);
    document.addEventListener("click", e => { if (e.target.closest && e.target.closest("button[data-lang]")) setTimeout(paint, 0); });
    paint();
    setTimeout(paint, 600); // the saved value is put into the field a moment after the page loads
})();
