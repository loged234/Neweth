(function () {
  'use strict';

  // ---------- Constants ----------
  const MS_PER_DAY = 86400000;
  const UNIX_EPOCH_JDN = 2440588; // Julian Day Number of 1970-01-01
  const ETH_EPOCH_JDN = 1724221;  // Julian Day Number of Meskerem 1, year 1 E.C.

  const ETH_MONTHS_EN = ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit',
    'Miyazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'];
  const ETH_MONTHS_AM = ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታህሳስ', 'ጥር', 'የካቲት', 'መጋቢት',
    'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜን'];
  const GREG_MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const WEEKDAYS_AM = ['እሁድ', 'ሰኞ', 'ማክሰኞ', 'ረቡዕ', 'ሐሙስ', 'አርብ', 'ቅዳሜ'];

  // Fixed-date Ethiopian holidays (month number 1-13, day)
  const HOLIDAYS = [
    { m: 1, d: 1, en: 'Enkutatash (Ethiopian New Year)', am: 'እንቁጣጣሽ' },
    { m: 1, d: 17, en: 'Meskel (Finding of the True Cross)', am: 'መስቀል' },
    { m: 4, d: 29, en: 'Genna (Ethiopian Christmas)', am: 'ገና' },
    { m: 5, d: 11, en: 'Timket (Epiphany)', am: 'ጥምቀት' },
    { m: 6, d: 23, en: 'Adwa Victory Day', am: 'የአድዋ ድል በዓል' },
    { m: 9, d: 20, en: 'Downfall of the Derg Day', am: 'ግንቦት 20' }
  ];

  // ---------- Calendar maths ----------
  function gregToJdn(y, m, d) {
    return Math.round(Date.UTC(y, m - 1, d) / MS_PER_DAY) + UNIX_EPOCH_JDN;
  }

  function jdnToDate(jdn) {
    return new Date((jdn - UNIX_EPOCH_JDN) * MS_PER_DAY);
  }

  function jdnToGreg(jdn) {
    const dt = jdnToDate(jdn);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }

  function weekdayOf(jdn) {
    return jdnToDate(jdn).getUTCDay(); // 0 = Sunday
  }

  function isEthLeap(y) {
    return y % 4 === 3; // Pagume has 6 days in leap years
  }

  function ethYearOffset(y) {
    return 365 * (y - 1) + Math.floor(y / 4);
  }

  function daysInEthMonth(y, m) {
    if (m < 13) return 30;
    return isEthLeap(y) ? 6 : 5;
  }

  function ethToJdn(y, m, d) {
    return ETH_EPOCH_JDN + ethYearOffset(y) + 30 * (m - 1) + (d - 1);
  }

  function jdnToEth(jdn) {
    const n = jdn - ETH_EPOCH_JDN;
    let y = Math.floor(n / 365.25) + 1;
    while (ethYearOffset(y + 1) <= n) y++;
    while (ethYearOffset(y) > n) y--;
    const doy = n - ethYearOffset(y);
    return { y: y, m: Math.floor(doy / 30) + 1, d: (doy % 30) + 1 };
  }

  function holidaysOn(eth) {
    return HOLIDAYS.filter(function (h) { return h.m === eth.m && h.d === eth.d; });
  }

  // ---------- State ----------
  const $ = function (id) { return document.getElementById(id); };
  let todayJdn = 0;
  let selectedJdn = 0;
  let viewEth = { y: 0, m: 1 };

  function refreshToday() {
    const now = new Date();
    todayJdn = gregToJdn(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }

  // ---------- Rendering: calendar ----------
  function renderCalendar() {
    const y = viewEth.y;
    const m = viewEth.m;
    $('monthTitle').textContent = ETH_MONTHS_EN[m - 1] + ' / ' + ETH_MONTHS_AM[m - 1];
    $('yearSubTitle').textContent = y + ' ዓ.ም (' + y + ' E.C.)';

    const grid = $('monthGrid');
    grid.innerHTML = '';

    const firstJdn = ethToJdn(y, m, 1);
    const lead = weekdayOf(firstJdn);
    for (let i = 0; i < lead; i++) {
      const blank = document.createElement('div');
      blank.className = 'day-cell empty';
      grid.appendChild(blank);
    }

    const count = daysInEthMonth(y, m);
    for (let d = 1; d <= count; d++) {
      const jdn = firstJdn + d - 1;
      const greg = jdnToGreg(jdn);
      const wd = weekdayOf(jdn);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'day-cell';
      if (wd === 0 || wd === 6) btn.classList.add('weekend');
      if (jdn === todayJdn) btn.classList.add('today');
      if (jdn === selectedJdn) btn.classList.add('selected');
      if (holidaysOn({ m: m, d: d }).length) btn.classList.add('has-holiday');

      const ethSpan = document.createElement('span');
      ethSpan.className = 'eth-day';
      ethSpan.textContent = d;
      const gregSpan = document.createElement('span');
      gregSpan.className = 'greg-day';
      gregSpan.textContent = greg.d;
      btn.appendChild(ethSpan);
      btn.appendChild(gregSpan);
      btn.title = WEEKDAYS_EN[wd] + ', ' + GREG_MONTHS_EN[greg.m - 1] + ' ' + greg.d + ', ' + greg.y;

      btn.addEventListener('click', function () {
        selectedJdn = jdn;
        renderAll();
      });
      grid.appendChild(btn);
    }
  }

  function renderDetails() {
    const eth = jdnToEth(selectedJdn);
    const g = jdnToGreg(selectedJdn);
    const wd = weekdayOf(selectedJdn);

    $('detailEthDate').textContent = ETH_MONTHS_AM[eth.m - 1] + ' ' + eth.d + ', ' + eth.y + ' ዓ.ም';
    $('detailEthEnglish').textContent = ETH_MONTHS_EN[eth.m - 1] + ' ' + eth.d + ', ' + eth.y + ' E.C.';
    $('detailWeekday').textContent = WEEKDAYS_AM[wd] + ' (' + WEEKDAYS_EN[wd] + ')';
    $('detailGregDate').textContent = 'Gregorian: ' + WEEKDAYS_EN[wd] + ', ' +
      GREG_MONTHS_EN[g.m - 1] + ' ' + g.d + ', ' + g.y;

    const box = $('detailHolidays');
    box.innerHTML = '';
    holidaysOn(eth).forEach(function (h) {
      const tag = document.createElement('span');
      tag.className = 'holiday-tag';
      tag.textContent = h.am + ' · ' + h.en;
      box.appendChild(tag);
    });
  }

  function renderBanner() {
    const eth = jdnToEth(todayJdn);
    const g = jdnToGreg(todayJdn);
    const wd = weekdayOf(todayJdn);
    $('todayBanner').textContent = 'Today: ' + WEEKDAYS_EN[wd] + ', ' + ETH_MONTHS_EN[eth.m - 1] + ' ' +
      eth.d + ', ' + eth.y + ' E.C. · ' + GREG_MONTHS_EN[g.m - 1] + ' ' + g.d + ', ' + g.y;
  }

  function renderHolidays() {
    const y = viewEth.y;
    const list = $('holidaysList');
    list.innerHTML = '';
    HOLIDAYS.forEach(function (h) {
      const jdn = ethToJdn(y, h.m, h.d);
      const g = jdnToGreg(jdn);
      const wd = weekdayOf(jdn);

      const item = document.createElement('div');
      item.className = 'holiday-item';
      const name = document.createElement('div');
      name.className = 'holiday-name';
      name.textContent = h.am + ' · ' + h.en;
      const when = document.createElement('div');
      when.className = 'holiday-date';
      when.textContent = ETH_MONTHS_EN[h.m - 1] + ' ' + h.d + ', ' + y + ' E.C. — ' +
        WEEKDAYS_EN[wd] + ', ' + GREG_MONTHS_EN[g.m - 1] + ' ' + g.d + ', ' + g.y;
      item.appendChild(name);
      item.appendChild(when);
      list.appendChild(item);
    });
  }

  function renderAll() {
    renderBanner();
    renderCalendar();
    renderDetails();
    renderHolidays();
  }

  // ---------- Navigation ----------
  function shiftMonth(delta) {
    let y = viewEth.y;
    let m = viewEth.m + delta;
    while (m < 1) { m += 13; y--; }
    while (m > 13) { m -= 13; y++; }
    viewEth = { y: y, m: m };
    renderAll();
  }

  function shiftYear(delta) {
    viewEth = { y: viewEth.y + delta, m: viewEth.m };
    renderAll();
  }

  function goToday() {
    refreshToday();
    const t = jdnToEth(todayJdn);
    viewEth = { y: t.y, m: t.m };
    selectedJdn = todayJdn;
    renderAll();
  }

  // ---------- Converter ----------
  function fillSelect(sel, options, value) {
    sel.innerHTML = '';
    options.forEach(function (o) {
      const opt = document.createElement('option');
      opt.value = o.value;
      opt.textContent = o.label;
      sel.appendChild(opt);
    });
    if (value !== undefined) sel.value = String(value);
  }

  function range(from, to) {
    const out = [];
    for (let i = from; i <= to; i++) out.push(i);
    return out;
  }

  function ethYearOptions() {
    return range(1900, 2100).map(function (y) { return { value: y, label: y + ' E.C.' }; });
  }

  function gregYearOptions() {
    return range(1900, 2100).map(function (y) { return { value: y, label: String(y) }; });
  }

  function updateEthDays() {
    const y = +$('ethYearSelect').value;
    const m = +$('ethMonthSelect').value;
    const cur = +$('ethDaySelect').value || 1;
    const max = daysInEthMonth(y, m);
    const days = range(1, max).map(function (d) { return { value: d, label: String(d) }; });
    fillSelect($('ethDaySelect'), days, Math.min(cur, max));
  }

  function updateGregDays() {
    const y = +$('gregYearSelect').value;
    const m = +$('gregMonthSelect').value;
    const cur = +$('gregDaySelect').value || 1;
    const max = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const days = range(1, max).map(function (d) { return { value: d, label: String(d) }; });
    fillSelect($('gregDaySelect'), days, Math.min(cur, max));
  }

  function convertEthToGreg() {
    const y = +$('ethYearSelect').value;
    const m = +$('ethMonthSelect').value;
    const d = +$('ethDaySelect').value;
    const jdn = ethToJdn(y, m, d);
    const g = jdnToGreg(jdn);
    const wd = weekdayOf(jdn);
    $('resGregDate').textContent = WEEKDAYS_EN[wd] + ', ' + GREG_MONTHS_EN[g.m - 1] + ' ' + g.d + ', ' + g.y;
    $('resGregWeekday').textContent = 'Weekday: ' + WEEKDAYS_AM[wd] + ' (' + WEEKDAYS_EN[wd] + ')';
  }

  function convertGregToEth() {
    const y = +$('gregYearSelect').value;
    const m = +$('gregMonthSelect').value;
    const d = +$('gregDaySelect').value;
    const jdn = gregToJdn(y, m, d);
    const eth = jdnToEth(jdn);
    const wd = weekdayOf(jdn);
    $('resEthAmharic').textContent = ETH_MONTHS_AM[eth.m - 1] + ' ' + eth.d + ', ' + eth.y + ' ዓ.ም';
    $('resEthEnglish').textContent = ETH_MONTHS_EN[eth.m - 1] + ' ' + eth.d + ', ' + eth.y + ' E.C.';
    $('resEthWeekday').textContent = 'Weekday: ' + WEEKDAYS_AM[wd] + ' (' + WEEKDAYS_EN[wd] + ')';
  }

  function setMode(mode) {
    const isEthToGreg = mode === 'ethToGreg';
    $('modeEthToGreg').classList.toggle('active', isEthToGreg);
    $('modeGregToEth').classList.toggle('active', !isEthToGreg);
    $('sectionEthToGreg').classList.toggle('active', isEthToGreg);
    $('sectionGregToEth').classList.toggle('active', !isEthToGreg);
    if (isEthToGreg) convertEthToGreg(); else convertGregToEth();
  }

  function initConverter() {
    const monthOptions = range(1, 13).map(function (m) {
      return { value: m, label: m + '. ' + ETH_MONTHS_EN[m - 1] + ' / ' + ETH_MONTHS_AM[m - 1] };
    });
    const t = jdnToEth(todayJdn);
    const g = jdnToGreg(todayJdn);

    fillSelect($('ethMonthSelect'), monthOptions, t.m);
    fillSelect($('ethYearSelect'), ethYearOptions(), t.y);
    updateEthDays();
    $('ethDaySelect').value = String(t.d);

    fillSelect($('gregMonthSelect'), GREG_MONTHS_EN.map(function (name, i) {
      return { value: i + 1, label: name };
    }), g.m);
    fillSelect($('gregYearSelect'), gregYearOptions(), g.y);
    updateGregDays();
    $('gregDaySelect').value = String(g.d);

    ['ethMonthSelect', 'ethYearSelect', 'ethDaySelect'].forEach(function (id) {
      $(id).addEventListener('change', function () { updateEthDays(); convertEthToGreg(); });
    });
    ['gregMonthSelect', 'gregYearSelect', 'gregDaySelect'].forEach(function (id) {
      $(id).addEventListener('change', function () { updateGregDays(); convertGregToEth(); });
    });

    convertEthToGreg();
    convertGregToEth();
  }

  // ---------- Wire up ----------
  function init() {
    refreshToday();
    const t = jdnToEth(todayJdn);
    viewEth = { y: t.y, m: t.m };
    selectedJdn = todayJdn;

    $('prevMonthBtn').addEventListener('click', function () { shiftMonth(-1); });
    $('nextMonthBtn').addEventListener('click', function () { shiftMonth(1); });
    $('prevYearBtn').addEventListener('click', function () { shiftYear(-1); });
    $('nextYearBtn').addEventListener('click', function () { shiftYear(1); });
    $('todayBtn').addEventListener('click', goToday);

    $('modeEthToGreg').addEventListener('click', function () { setMode('ethToGreg'); });
    $('modeGregToEth').addEventListener('click', function () { setMode('gregToEth'); });

    document.querySelectorAll('.nav-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = btn.getAttribute('data-tab');
        document.querySelectorAll('.nav-tab').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        document.querySelectorAll('.tab-screen').forEach(function (s) {
          s.classList.toggle('active', s.id === target);
        });
        if (target === 'holidaysTab') renderHolidays();
      });
    });

    initConverter();
    renderAll();
  }

  init();
})();
