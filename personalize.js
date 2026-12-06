/* Interface personalization: font, text size, density, corner style, animations and Berry.
   The choices are kept in this browser (localStorage "loadmind.personal") and applied as data-* attributes
   on <html>, so the page never flashes the default look. The look itself lives in personalize.css.
   The settings block is added to the Settings tab once the page has loaded. */
(function () {
    const KEY = "loadmind.personal";
    const DEFAULTS = { font: "default", size: "m", density: "cozy", corners: "soft", motion: "full", berry: "on" };
    const root = document.documentElement;

    let look = Object.assign({}, DEFAULTS);
    try { Object.assign(look, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}

    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(look)); } catch (e) {} };
    const apply = () => { for (const k in DEFAULTS) root.dataset["p" + k[0].toUpperCase() + k.slice(1)] = look[k]; };
    apply();

    const isRu = () => { try { return localStorage.getItem("loadmind.lang") === "ru"; } catch (e) { return false; } };
    const T = (en, ru) => (isRu() ? ru : en);

    /* [key, label en, label ru, [[value, en, ru], ...]] */
    const GROUPS = [
        ["font", "Font", "Шрифт", [["default", "Default", "Обычный"], ["serif", "Serif", "С засечками"], ["humanist", "Soft", "Мягкий"], ["system", "System", "Системный"]]],
        ["size", "Text size", "Размер текста", [["s", "Small", "Мелкий"], ["m", "Medium", "Средний"], ["l", "Large", "Крупный"]]],
        ["density", "Spacing", "Плотность", [["cozy", "Cozy", "Свободно"], ["compact", "Compact", "Компактно"]]],
        ["corners", "Corners", "Скругления", [["sharp", "Sharp", "Острые"], ["soft", "Soft", "Мягкие"], ["round", "Round", "Круглые"]]],
        ["motion", "Animations", "Анимации", [["full", "On", "Включены"], ["off", "Off", "Выключены"]]],
        ["berry", "Berry", "Berry", [["on", "Show", "Показывать"], ["off", "Hide", "Скрыть"]]]
    ];

    function build() {
        const accent = document.querySelector(".accent-controls");
        const settings = accent && accent.closest(".block");
        if (!settings || document.getElementById("lmPersonal")) return;

        const box = document.createElement("div");
        box.id = "lmPersonal";
        box.className = "lm-personal";
        box.setAttribute("data-notr", "");

        const head = document.createElement("h3");
        head.id = "lmPersonalHead";
        box.appendChild(head);

        const hint = document.createElement("p");
        hint.className = "hint";
        hint.id = "lmPersonalHint";
        box.appendChild(hint);

        GROUPS.forEach(([key]) => {
            const row = document.createElement("div");
            row.className = "setting lm-p-row";
            row.dataset.key = key;
            const label = document.createElement("span");
            const chips = document.createElement("div");
            chips.className = "lm-p-chips";
            chips.setAttribute("role", "group");
            row.append(label, chips);
            box.appendChild(row);
        });

        const reset = document.createElement("button");
        reset.type = "button";
        reset.className = "secondary-button";
        reset.id = "lmPersonalReset";
        box.appendChild(reset);

        const row = accent.closest(".setting");
        if (row && row.nextSibling) row.parentNode.insertBefore(box, row.nextSibling);
        else settings.appendChild(box);

        box.addEventListener("click", e => {
            const b = e.target.closest("button[data-value]");
            if (b) {
                look[b.closest(".lm-p-row").dataset.key] = b.dataset.value;
                save(); apply(); paint();
            } else if (e.target.id === "lmPersonalReset") {
                look = Object.assign({}, DEFAULTS);
                save(); apply(); paint();
            }
        });
        paint();
    }

    function paint() {
        const box = document.getElementById("lmPersonal");
        if (!box) return;
        document.getElementById("lmPersonalHead").textContent = T("Make it yours", "Настрой под себя");
        document.getElementById("lmPersonalHint").textContent = T("These choices are saved in this browser. The accent color and the background are above.", "Выбор сохраняется в этом браузере. Цвет акцента и фон настраиваются выше.");
        document.getElementById("lmPersonalReset").textContent = T("Reset the look", "Сбросить внешний вид");
        GROUPS.forEach(([key, en, ru, options]) => {
            const row = box.querySelector('.lm-p-row[data-key="' + key + '"]');
            row.firstChild.textContent = T(en, ru);
            const chips = row.lastChild;
            chips.setAttribute("aria-label", T(en, ru));
            if (!chips.childNodes.length) {
                options.forEach(([v]) => {
                    const b = document.createElement("button");
                    b.type = "button";
                    b.className = "chip";
                    b.dataset.value = v;
                    chips.appendChild(b);
                });
            }
            options.forEach(([v, oen, oru], i) => {
                const b = chips.childNodes[i];
                b.textContent = T(oen, oru);
                b.setAttribute("aria-pressed", String(look[key] === v));
            });
        });
    }

    document.addEventListener("click", e => { if (e.target.closest && e.target.closest("button[data-lang]")) setTimeout(paint, 0); });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
    else build();

    window.LoadMindPersonal = { get: () => Object.assign({}, look), set: (k, v) => { if (k in DEFAULTS) { look[k] = v; save(); apply(); paint(); } } };
})();
