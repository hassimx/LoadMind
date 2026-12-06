/* Start block for visitors who are not signed in: what LoadMind does, a short sign-up form and a feedback button.
   It reuses the account window from auth.js (the form here fills in its fields and submits it), so sign-up,
   errors and e-mail confirmation work exactly as before. Signed-in users never see the block, and anyone can
   close it with "Continue without an account". A round Feedback button stays on every screen. */
(function () {
    const HIDE_KEY = "loadmind.hero";
    const $ = id => document.getElementById(id);
    const isRu = () => { try { return localStorage.getItem("loadmind.lang") === "ru"; } catch (e) { return false; } };
    const T = (en, ru) => (isRu() ? ru : en);

    const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';

    /* ---------- the round feedback button, on every screen ---------- */
    const float = document.createElement("button");
    float.type = "button";
    float.id = "lmFbFloat";
    float.className = "lm-fb-float";
    float.setAttribute("data-notr", "");
    document.body.appendChild(float);
    float.addEventListener("click", () => { const b = $("fbBtn"); if (b) b.click(); });

    /* ---------- the start block ---------- */
    const main = document.querySelector("main.main");
    const head = main && main.querySelector("header.header");
    const auth = window.LoadMindAuth;
    let hero = null;

    const hasSession = () => { try { return Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch (e) { return false; } };
    const dismissed = () => { try { return localStorage.getItem(HIDE_KEY) === "hide"; } catch (e) { return false; } };

    function build() {
        hero = document.createElement("section");
        hero.className = "block lm-hero";
        hero.id = "lmHero";
        hero.setAttribute("data-views", "dashboard");
        hero.setAttribute("data-notr", "");
        hero.innerHTML =
            '<div class="lm-hero-text">' +
                '<p class="lm-hero-eyebrow" id="lhEyebrow"></p>' +
                '<h2 id="lhTitle"></h2>' +
                '<p class="lm-hero-lead" id="lhLead"></p>' +
                '<ul class="lm-hero-points" id="lhPoints"></ul>' +
            '</div>' +
            '<div class="lm-hero-side">' +
                '<form class="auth-form lm-hero-form" id="lhForm" novalidate>' +
                    '<label class="field"><span id="lhEmailL"></span><input id="lhEmail" type="email" autocomplete="email" inputmode="email" required></label>' +
                    '<label class="field"><span id="lhPassL"></span><input id="lhPass" type="password" autocomplete="new-password" minlength="6" required></label>' +
                    '<button class="primary-button lm-hero-go" id="lhGo" type="submit"></button>' +
                    '<p class="auth-msg" id="lhMsg" aria-live="polite"></p>' +
                '</form>' +
                '<div class="lm-hero-links">' +
                    '<button class="link-btn" id="lhHave" type="button"></button>' +
                    '<button class="link-btn" id="lhSkip" type="button"></button>' +
                '</div>' +
                '<button class="secondary-button lm-hero-fb" id="lhFb" type="button"></button>' +
            '</div>';
        if (head) main.insertBefore(hero, head); else main.prepend(hero);

        $("lhForm").addEventListener("submit", e => {
            e.preventDefault();
            const email = $("lhEmail").value.trim(), pass = $("lhPass").value;
            if (!email || !pass) { msg(T("Type your email and a password.", "Введи почту и пароль."), true); return; }
            if (pass.length < 6) { msg(T("The password needs at least 6 characters.", "В пароле нужно минимум 6 символов."), true); return; }
            const form = $("authForm");
            if (!form || !$("tabUp")) return;
            $("tabUp").click();
            $("authEmail").value = email;
            $("authPass").value = pass;
            msg(T("One moment…", "Секунду…"));
            form.requestSubmit();
        });
        $("lhHave").addEventListener("click", () => { const t = $("tabIn"), b = $("accountBtn"); if (t) t.click(); if (b) b.click(); });
        $("lhSkip").addEventListener("click", () => { try { localStorage.setItem(HIDE_KEY, "hide"); } catch (e) {} refresh(); });
        $("lhFb").addEventListener("click", () => { const b = $("fbBtn"); if (b) b.click(); });

        /* show what the account window says (wrong password, "check your mail", ...) right under the form */
        const am = $("authMsg");
        if (am) new MutationObserver(() => { if (am.textContent) msg(am.textContent, am.classList.contains("bad")); }).observe(am, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class"] });
        paint();
    }

    function msg(text, bad) { const m = $("lhMsg"); if (!m) return; m.textContent = text; m.classList.toggle("bad", !!bad); }

    function paint() {
        float.innerHTML = ICON + '<span>' + T("Feedback", "Отзыв") + '</span>';
        float.title = T("Send feedback", "Оставить отзыв");
        float.setAttribute("aria-label", float.title);
        if (!hero) return;
        $("lhEyebrow").textContent = T("PLANNER FOR STUDENTS", "ПЛАНЕР ДЛЯ УЧЕНИКОВ");
        $("lhTitle").textContent = T("Find out when your day is too much", "Узнай, когда день слишком тяжёлый");
        $("lhLead").textContent = T(
            "Type your tasks in one line. LoadMind builds a realistic plan for the day and shows an Overload Index from 0 to 100, so you can lighten the day before you burn out.",
            "Напиши задачи одной строкой. LoadMind соберёт реалистичный план на день и покажет индекс перегрузки от 0 до 100, чтобы ты успела облегчить день до выгорания.");
        $("lhPoints").replaceChildren(...[
            [T("A plan built around your Google Calendar", "План с учётом твоего Google Календаря"), ""],
            [T("Focus timer, daily streak and achievements", "Таймер фокуса, серия дней и достижения"), ""],
            [T("Berry the blueberry reacts to how heavy your day is", "Черничка Berry реагирует на то, насколько тяжёл день"), ""]
        ].map(([t]) => { const li = document.createElement("li"); li.textContent = t; return li; }));
        $("lhEmailL").textContent = T("Email", "Почта");
        $("lhPassL").textContent = T("Password (6+ characters)", "Пароль (от 6 символов)");
        $("lhGo").textContent = T("Create an account", "Создать аккаунт");
        $("lhHave").textContent = T("I already have an account", "У меня уже есть аккаунт");
        $("lhSkip").textContent = T("Continue without an account", "Продолжить без аккаунта");
        $("lhFb").innerHTML = ICON + '<span>' + T("Tell us what you think", "Расскажи, что думаешь о LoadMind") + '</span>';
    }

    /* the block is there only for visitors without an account who have not closed it */
    function refresh() {
        const btn = $("accountBtn");
        const signedIn = (btn && btn.classList.contains("in")) || hasSession() || (window.LoadMindAuth && window.LoadMindAuth.user);
        const ready = window.LoadMindAuth && window.LoadMindAuth.configured;
        const show = ready && !signedIn && !dismissed();
        if (show && !hero) build();
        if (hero) hero.hidden = !show;
    }

    const btn = $("accountBtn");
    if (btn) new MutationObserver(refresh).observe(btn, { attributes: true, attributeFilter: ["class", "data-status"] });
    document.addEventListener("click", e => { if (e.target.closest && e.target.closest("button[data-lang]")) setTimeout(paint, 0); });
    paint();
    refresh();
    setTimeout(refresh, 800); // the session is restored a moment after the page loads
})();
