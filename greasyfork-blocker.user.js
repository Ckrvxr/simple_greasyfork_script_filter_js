// ==UserScript==
// @name         GreasyFork Blocker
// @description  Block unwanted scripts on GreasyFork. Built-in blacklist, custom keywords, Non-Latin filter, and per-script hiding.
// @match        https://greasyfork.org/*
// @run-at       document-end
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    /* ---- filter definitions ---- */
    var FILTERS = {
        nonLatin: /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/gu,
        rules: [
            /[^a-zA-Z](Aimbot|AntiGame|Agar|agar\.?io|agma\.?io|alis\.io|angel\.io|ExtencionRipXChetoMalo|AposBot|DFxLite|ZTx-Lite|AposFeedingBot|AposLoader|Balz|Blah Blah|Orc Clan Script|Astro\s*Empires|^\s*Attack|^\s*Battle|BiteFight|Blood\s*Wars|Bloble|Bonk|Bots|Bots4|Brawler|\bBvS\b|Business\s*Tycoon|Castle\s*Age|City\s*Ville|chopcoin\.io|Comunio|Conquer\s*Club|CosmoPulse|cursors\.io|Dark\s*Orbit|Dead\s*Frontier|Diep\.io|\bDOA\b|doblons\.io|DotD|Dossergame|Dragons\s*of\s*Atlantis|driftin\.io|Dugout|\bDS[a-z]+\n|elites\.io|Empire\s*Board|eRep(ublik)?|Epicmafia|Epic.*War|ExoPlanet|Falcon Tools|Feuerwache|Farming|FarmVille|Fightinfo|Frontier\s*Ville|Ghost\s*Trapper|Gladiatus|Goalline|Gondal|gota\.io|Grepolis|Hobopolis|\bhwm(\b|_)|Ikariam|\bIT2\b|Jellyneo|Kapi\s*Hospital|Kings\s*Age|Kingdoms?\s*of|knastv(o|oe)gel|Knight\s*Fight|\b(Power)?KoC(Atta?ck)?\b|\bKOL\b|Kongregate|Krunker|Last\s*Emperor|Legends?\s*of|Light\s*Rising|lite\.ext\.io|Lockerz|\bLoU\b|Mafia\s*(Wars|Mofo)|Menelgame|Mob\s*Wars|Mouse\s*Hunt|Molehill\s*Empire|MooMoo|MyFreeFarm|narwhale\.io|Neopets|NeoQuest|Nemexia|\bOGame\b|Ogar(io)?|Pardus|Pennergame|Pigskin\s*Empire|PlayerScripts|pokeradar\.io|Popmundo|Po?we?r\s*(Bot|Tools)|PsicoTSI|Ravenwood|Schulterglatze|Skribbl|slither\.io|slitherplus\.io|slitheriogameplay|SpaceWars|splix\.io|Survivio|\bSW_[a-z]+\n|\bSnP\b|The\s*Crims|The\s*West|torto\.io|Travian|Treasure\s*Isl(and|e)|Tribal\s*Wars|TW.?PRO|Vampire\s*Wars|vertix\.io|War\s*of\s*Ninja|World\s*of\s*Tanks|West\s*Wars|wings\.io|\bWoD\b|World\s*of\s*Dungeons|wtf\s*battles|Wurzelimperium|Yohoho|Zombs)[^a-zA-Z]/iu,
            /\bagar(\.?io)?\b|\bagma(\.?io)?\b|\baimbot\b|\barras(\.?io)?\b|\bbots?\b|\bbubble(\.?am)?\b|\bcheats?\b|\bdiep(\.?io)?\b|\bfreebitco(\.?in)?\b|\bgota(\.?io)?\b|\bhacks?\b|\bkrunker(\.?io)?\b|\blostworld(\.?io)?\b|\bmoomoo(\.?io)?\b|\broblox(\.com)?\b|\bshell\sshockers\b|\bshellshock(\.?io)?\b|\bshellshockers\b|\bskribbl(\.?io)?\b|\bslither(\.?io)?\b|\bsurviv(\.?io)?\b|\btaming(\.?io)?\b|\bvenge(\.?io)?\b|\bvertix(\.?io)?\b|\bzombs(\.?io)?\b/iu
        ]
    };

    /* ---- persistence ---- */
    var CFG = {
        nonLatins: false,
        blacklist: true,
        customBlacklist: '',
        hiddenList: []
    };

    function loadCfg() {
        try {
            CFG.nonLatins = JSON.parse(localStorage.getItem('gf-blocker-nonLatins') || 'false');
            CFG.blacklist = JSON.parse(localStorage.getItem('gf-blocker-blacklist') || 'true');
            CFG.customBlacklist = localStorage.getItem('gf-blocker-customBlacklist') || '';
            var hl = JSON.parse(localStorage.getItem('gf-blocker-hiddenList') || '[]');
            CFG.hiddenList = Array.isArray(hl) ? hl.filter(function (e) { return typeof e === 'number' && !isNaN(e); }) : [];
        } catch (e) {}
    }
    function saveCfg() {
        localStorage.setItem('gf-blocker-nonLatins', JSON.stringify(CFG.nonLatins));
        localStorage.setItem('gf-blocker-blacklist', JSON.stringify(CFG.blacklist));
        localStorage.setItem('gf-blocker-customBlacklist', CFG.customBlacklist);
        localStorage.setItem('gf-blocker-hiddenList', JSON.stringify(CFG.hiddenList));
    }
    loadCfg();

    /* ---- custom blacklist parser ---- */
    var customBlacklistFn = null;

    function buildCustomBlacklist(txt) {
        if (!txt) { customBlacklistFn = null; return; }
        var reArr = [];
        txt = txt.replace(/\uE084/g, '\uE084x');
        var c = 800;
        while (c--) {
            var i = txt.search(/\bre\//);
            if (i < 0) break;
            var s = txt.substring(i + 3);
            var j = -1;
            var g = /(.?)\//g, m;
            while (m = g.exec(s)) { if (m[1] !== '\\') { j = g.lastIndex + i + 3; break; } }
            if (j < 0) break;
            var o = (/^[a-z]+/.exec(txt.substring(j)) || [''])[0];
            var rc = txt.substring(i + 3, j - 1);
            txt = txt.substring(0, i) + '\uE084' + reArr.length + 'r' + txt.substring(j + o.length);
            reArr.push(new RegExp(rc, o));
        }
        var rules = txt.split(',').map(function (e) { return e.trim(); });
        customBlacklistFn = function (text) {
            var t0 = text.replace(/\uE084/g, '\uE084x');
            for (var k = 0; k < rules.length; k++) {
                var r = rules[k];
                var match = false;
                if (!r.includes('\uE084')) {
                    match = text.toLowerCase('en-US').includes(r.toLowerCase('en-US'));
                } else {
                    var parts = r.split(/\uE084(\d+)r/);
                    match = parts.every(function (p, idx) {
                        if (!p || !p.length) return true;
                        if (idx % 2) return reArr[+p].test(t0);
                        return t0.includes(p.trim());
                    });
                }
                if (match) return k;
            }
        };
    }
    buildCustomBlacklist(CFG.customBlacklist);

    /* ---- helpers ---- */
    function numArr(a) {
        if (!a || typeof a.length !== 'number') return [];
        return a.filter(function (e) { return typeof e === 'number' && !isNaN(e); });
    }
    function strToArr(s) {
        if (!s || typeof s !== 'string') return [];
        return [...new Set(numArr(s.split(',').map(function (e) { return parseInt(e); })))];
    }
    function isBL(text) {
        if (!text || typeof text !== 'string') return false;
        if (text.includes('hack') && (text.includes('EXPERIMENT_FLAGS') || text.includes('yt.'))) return false;
        var t = ' ' + text + ' ';
        for (var i = 0; i < FILTERS.rules.length; i++) { if (FILTERS.rules[i].test(t)) return true; }
        return false;
    }

    /* ---- CSS ---- */
    var CSS = '\
        .script-list li.bl-blacklisted,\
        .script-list li.bl-hidden { display:none }\
        .script-list li.bl-blacklisted { background:rgba(180,40,40,0.06); border-left:3px solid rgba(180,40,40,0.35) }\
        .script-list li.bl-hidden { background:rgba(70,70,200,0.06); border-left:3px solid rgba(70,70,200,0.35) }\
        .bl-btn {\
            cursor:pointer; font-size:0.75rem; white-space:nowrap; display:inline-flex; align-items:center;\
            padding:0.2em 0.65em; border-radius:4px; border:1px solid #ccc;\
            background:linear-gradient(180deg,#f0f0ff,#e0e0f0); color:#222;\
            margin-left:0.6em; user-select:none\
        }\
        .bl-btn:hover { border-color:#66f; background:linear-gradient(180deg,#e0e0ff,#d0d0f0) }\
        html { --bl-bl-display:none; --bl-hl-display:none }\
        [bl-bl-shown] { --bl-bl-display:list-item }\
        [bl-hl-shown] { --bl-hl-display:list-item }\
        .script-list li.bl-blacklisted { display:var(--bl-bl-display,none) !important }\
        .script-list li.bl-hidden { display:var(--bl-hl-display,none) !important }\
        #bl-bl-opt, #bl-hl-opt { border:none!important; outline:none!important; box-shadow:none!important; background:none!important; color:inherit!important; opacity:0.5 }\
        [bl-bl-shown] #bl-bl-opt { opacity:1 }\
        [bl-hl-shown] #bl-hl-opt { opacity:1 }\
    ';

    function injectCSS() {
        var s = document.createElement('style');
        s.textContent = CSS;
        (document.head || document.documentElement).appendChild(s);
    }

    /* ---- filtering ---- */
    function hideBL(element, list) {
        if (!element) return;
        var name = (element.querySelector('.script-link') || {}).textContent || '';
        var desc = (element.querySelector('.script-description') || {}).textContent || '';
        if (!name) return;
        switch (list) {
            case 'nl':
                if (FILTERS.nonLatin.test(name) || FILTERS.nonLatin.test(desc))
                    element.classList.add('bl-blacklisted', 'bl-nl');
                break;
            case 'bl':
                if (isBL(name) || isBL(desc))
                    element.classList.add('bl-blacklisted', 'bl-bl');
                break;
            case 'cbl':
                if (customBlacklistFn && (customBlacklistFn(name) >= 0 || customBlacklistFn(desc) >= 0))
                    element.classList.add('bl-blacklisted', 'bl-cbl');
                break;
        }
    }
    function hideOne(element, id) {
        id = +id;
        if (!(id >= 0)) return;
        var hidden = CFG.hiddenList.indexOf(id) !== -1;
        if (hidden) element.classList.add('bl-hidden');
        var btn = document.createElement('span');
        btn.className = 'bl-btn';
        btn.textContent = hidden ? 'Unhide' : 'Hide';
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            e.stopImmediatePropagation();
            var idx = CFG.hiddenList.indexOf(id);
            if (idx === -1) { CFG.hiddenList.push(id); element.classList.add('bl-hidden'); btn.textContent = 'Unhide'; }
            else { CFG.hiddenList.splice(idx, 1); element.classList.remove('bl-hidden'); btn.textContent = 'Hide'; }
            saveCfg();
        });
        var badge = element.querySelector('.badge-js, .badge-css');
        if (badge) badge.parentNode.insertBefore(btn, badge.nextSibling);
        else { var h2 = element.querySelector('h2'); if (h2) h2.appendChild(btn); }
    }
    function processList(list) {
        if (!list || !list.isConnected) return;
        var items = list.querySelectorAll('li[data-script-id]:not([bl-done])');
        for (var i = 0; i < items.length; i++) {
            var el = items[i];
            el.setAttribute('bl-done', '1');
            var sid = +el.getAttribute('data-script-id');
            if (!(sid > 0)) continue;
            if (CFG.nonLatins) hideBL(el, 'nl');
            if (CFG.blacklist) hideBL(el, 'bl');
            if (customBlacklistFn) hideBL(el, 'cbl');
            hideOne(el, sid);
        }
        updateSidebar();
    }
    function processDiscussions(list) {
        if (!list || !list.isConnected) return;
        var items = list.querySelectorAll('.discussion-list-item:not([bl-done])');
        for (var i = 0; i < items.length; i++) {
            var item = items[i];
            item.setAttribute('bl-done', '1');
            var link = item.querySelector('a.script-link');
            if (!link) continue;
            var m = /\/scripts\/(\d+)/.exec(link.getAttribute('href') || '');
            var id = m ? +m[1] : 0;
            if (id > 0 && CFG.hiddenList.indexOf(id) !== -1) {
                (item.closest('.discussion-list-container') || item).classList.add('bl-hidden');
            }
        }
    }

    /* ---- sidebar ---- */
    function addSidebar() {
        var g = document.querySelector('.list-option-groups');
        if (!g || document.getElementById('bl-group')) return;
        var d = document.createElement('div');
        d.className = 'list-option-group';
        d.id = 'bl-group';
        d.innerHTML = 'Blocker:<ul>\
<li class="list-option"><a href="#" id="bl-bl-opt">Blacklisted (0)</a></li>\
<li class="list-option"><a href="#" id="bl-hl-opt">Hidden (0)</a></li>\
<li class="list-option"><a href="#" id="bl-set">Filter Settings</a></li></ul>';
        var f = g.querySelector('div');
        (f || g).parentNode.insertBefore(d, f || null);
        var toggle = function (t) {
            var a = t === 'bl' ? 'bl-bl-shown' : 'bl-hl-shown';
            if (document.documentElement.hasAttribute(a)) document.documentElement.removeAttribute(a);
            else document.documentElement.setAttribute(a, '');
        };
        (document.getElementById('bl-bl-opt') || {}).addEventListener('click', function (e) { e.preventDefault(); toggle('bl'); });
        (document.getElementById('bl-hl-opt') || {}).addEventListener('click', function (e) { e.preventDefault(); toggle('hl'); });
        (document.getElementById('bl-set') || {}).addEventListener('click', function (e) { e.preventDefault(); openSettings(); });
    }
    function updateSidebar() {
        var bl = document.getElementById('bl-bl-opt');
        var hl = document.getElementById('bl-hl-opt');
        if (bl) bl.textContent = 'Blacklisted (' + document.querySelectorAll('.script-list li.bl-blacklisted').length + ')';
        if (hl) hl.textContent = 'Hidden (' + document.querySelectorAll('.script-list li.bl-hidden').length + ')';
    }

    /* ---- settings modal ---- */
    function openSettings() {
        if (document.getElementById('bl-modal')) return;
        var c = document.createElement('div');
        c.id = 'bl-modal';
        c.innerHTML = '\
<div style="position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center">\
<div style="background:#fff;max-width:460px;width:90%;border-radius:8px;padding:24px;box-shadow:0 20px 40px rgba(0,0,0,0.3);max-height:90vh;overflow-y:auto;color:#222;font-family:sans-serif;font-size:14px;line-height:1.5">\
<h2 style="margin:0 0 16px;font-size:18px">Filter Settings</h2>\
<div style="margin-bottom:12px"><label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="bl-f-nl"' + (CFG.nonLatins ? ' checked' : '') + '> Non-Latin Filter</label><span style="font-size:12px;color:#888">Blocks scripts with non-Latin characters</span></div>\
<div style="margin-bottom:12px"><label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="bl-f-bl"' + (CFG.blacklist ? ' checked' : '') + '> Built-in Blacklist</label><span style="font-size:12px;color:#888">Blocks gaming, bot, cheat scripts</span></div>\
<div style="margin-bottom:12px"><label style="display:block;margin-bottom:4px;font-weight:600">Custom Blacklist</label><input type="text" id="bl-f-cbl" value="' + (CFG.customBlacklist || '') + '" placeholder="Comma-separated keywords" style="width:100%;box-sizing:border-box;padding:6px 8px;border:1px solid #ccc;border-radius:4px;font:inherit"><span style="font-size:12px;color:#888">Separate keywords with a comma</span></div>\
<div style="margin-bottom:12px"><label style="display:block;margin-bottom:4px;font-weight:600">Hidden Scripts</label><textarea id="bl-f-hl" placeholder="Comma-separated script IDs" style="width:100%;box-sizing:border-box;padding:6px 8px;border:1px solid #ccc;border-radius:4px;font:inherit;min-height:60px">' + (CFG.hiddenList.join(', ') || '') + '</textarea><span style="font-size:12px;color:#888">Block individual scripts by their IDs</span></div>\
<div style="text-align:right;margin-top:16px">\
<button id="bl-cancel" style="padding:8px 16px;border:1px solid #ccc;background:#f5f5f5;border-radius:4px;cursor:pointer;margin-right:8px">Cancel</button>\
<button id="bl-save" style="padding:8px 16px;border:none;background:#4f46e5;color:#fff;border-radius:4px;cursor:pointer;font-weight:600">Save</button></div></div></div>';
        document.body.appendChild(c);

        var close = function () { c.remove(); };
        c.querySelector('div').addEventListener('click', function (e) { if (e.target === e.currentTarget) close(); });
        document.getElementById('bl-cancel').addEventListener('click', close);

        document.getElementById('bl-save').addEventListener('click', function () {
            CFG.nonLatins = document.getElementById('bl-f-nl').checked;
            CFG.blacklist = document.getElementById('bl-f-bl').checked;
            CFG.customBlacklist = document.getElementById('bl-f-cbl').value || '';
            CFG.hiddenList = strToArr(document.getElementById('bl-f-hl').value);
            saveCfg();
            buildCustomBlacklist(CFG.customBlacklist);
            close();
            window.location.reload();
        });
    }

    /* ---- init ---- */
    function init() {
        injectCSS();
        var sl = document.querySelector('.script-list');
        if (sl) {
            addSidebar();
            processList(sl);
            new MutationObserver(function () { processList(sl); }).observe(sl, { childList: true, subtree: true });
        }
        var dl = document.querySelector('.discussion-list');
        if (dl) {
            processDiscussions(dl);
            new MutationObserver(function () { processDiscussions(dl); }).observe(dl, { childList: true, subtree: true });
        }
    }
    if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
})();
