(function () {
  var STORAGE_KEY = 'auto3d_completed_pages_v1';

  function getCompleted() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch (e) {
      return {};
    }
  }

  function setCompleted(map) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch (e) {}
  }

  function initShell() {
    var pages = window.Auto3D.PAGES;
    var pageId = document.body.getAttribute('data-page-id') || 'home';
    var isHome = pageId === 'home';
    var prefix = isHome ? '' : '../';

    var currentIdx = 0;
    for (var i = 0; i < pages.length; i++) {
      if (pages[i].id === pageId) {
        currentIdx = i;
        break;
      }
    }
    var page = pages[currentIdx];
    var completed = getCompleted();

    function countDone() {
      return Object.keys(completed).filter(function (k) { return completed[k]; }).length;
    }

    // Build Header
    var header = document.createElement('header');
    header.className = 'top-header';
    header.innerHTML =
      '<div class="brand-area">' +
        '<button class="menu-btn" id="menu-toggle" aria-label="Toggle Menu">☰</button>' +
        '<a class="brand-logo" href="' + prefix + 'index.html">' +
          '<span class="brand-badge">3D LAB</span>' +
          '<span>How Cars Really Work</span>' +
        '</a>' +
      '</div>' +
      '<div class="header-actions">' +
        '<div class="progress-pill">' +
          '<span id="prog-text">0 / ' + pages.length + ' Pages</span>' +
          '<div class="progress-bar-mini"><span id="prog-fill"></span></div>' +
        '</div>' +
      '</div>';
    document.body.prepend(header);

    // Build Sidebar
    var sidebar = document.createElement('aside');
    sidebar.className = 'sidebar';
    sidebar.id = 'app-sidebar';

    var searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.className = 'sidebar-search';
    searchInput.placeholder = 'Filter 24 pages / topics...';
    sidebar.appendChild(searchInput);

    var navList = document.createElement('div');
    sidebar.appendChild(navList);

    function renderNav(filterText) {
      navList.innerHTML = '';
      var q = (filterText || '').trim().toLowerCase();
      var lastGroup = '';
      pages.forEach(function (p) {
        var hay = (p.title + ' ' + p.topics + ' ' + p.group + ' ' + p.num).toLowerCase();
        if (q && hay.indexOf(q) === -1) return;
        if (p.group !== lastGroup) {
          lastGroup = p.group;
          var gl = document.createElement('div');
          gl.className = 'nav-group-label';
          gl.textContent = p.group;
          navList.appendChild(gl);
        }
        var a = document.createElement('a');
        a.className = 'nav-item' + (p.id === pageId ? ' active' : '');
        a.href = prefix + p.path;
        a.innerHTML =
          '<span class="nav-num">' + p.num + '</span>' +
          '<span>' + p.shortTitle + '</span>' +
          (completed[p.id] ? '<span class="nav-done-dot" title="Completed"></span>' : '');
        navList.appendChild(a);
      });
    }

    searchInput.addEventListener('input', function () {
      renderNav(searchInput.value);
    });

    // Shell wrapper around main content
    var mainContent = document.querySelector('.main-content');
    var shell = document.createElement('div');
    shell.className = 'app-shell';
    document.body.insertBefore(shell, mainContent);
    shell.appendChild(sidebar);
    shell.appendChild(mainContent);

    // Mobile drawer toggle
    document.getElementById('menu-toggle').addEventListener('click', function () {
      sidebar.classList.toggle('open');
    });

    // Update progress UI
    function refreshProgress() {
      var doneCount = countDone();
      var pct = Math.round((doneCount / pages.length) * 100);
      document.getElementById('prog-text').textContent = doneCount + ' / ' + pages.length + ' Done';
      document.getElementById('prog-fill').style.width = pct + '%';
      renderNav(searchInput.value);
    }

    // Complete button in Hero
    var hero = document.querySelector('.page-hero');
    if (hero) {
      var doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'btn btn-done' + (completed[pageId] ? ' completed' : '');
      doneBtn.textContent = completed[pageId] ? '✓ Completed' : 'Mark Page Complete';
      doneBtn.addEventListener('click', function () {
        completed[pageId] = !completed[pageId];
        setCompleted(completed);
        doneBtn.className = 'btn btn-done' + (completed[pageId] ? ' completed' : '');
        doneBtn.textContent = completed[pageId] ? '✓ Completed' : 'Mark Page Complete';
        refreshProgress();
      });
      hero.appendChild(doneBtn);
    }

    // Footer Prev / Next navigation
    var prev = currentIdx > 0 ? pages[currentIdx - 1] : null;
    var next = currentIdx < pages.length - 1 ? pages[currentIdx + 1] : null;
    var footer = document.createElement('nav');
    footer.className = 'page-footer-nav';
    footer.innerHTML =
      (prev
        ? '<a class="nav-card-btn" href="' + prefix + prev.path + '"><small>← Previous (Page ' + prev.num + ')</small><strong>' + prev.shortTitle + '</strong></a>'
        : '<div></div>') +
      (next
        ? '<a class="nav-card-btn" style="text-align:right" href="' + prefix + next.path + '"><small>Next (Page ' + next.num + ') →</small><strong>' + next.shortTitle + '</strong></a>'
        : '<div></div>');
    mainContent.appendChild(footer);

    // Home page catalog grid if present
    var catalogEl = document.getElementById('pages-catalog');
    if (catalogEl) {
      pages.slice(1).forEach(function (p) {
        var card = document.createElement('a');
        card.className = 'page-card';
        card.href = prefix + p.path;
        card.innerHTML =
          '<div class="page-card-top">' +
            '<span class="page-card-num">Page ' + p.num + ' · ' + p.part.split('·')[0].trim() + '</span>' +
            (completed[p.id] ? '<span style="color:#10b981;font-size:0.78rem;font-weight:700;">✓ Done</span>' : '') +
          '</div>' +
          '<h3>' + p.title + '</h3>' +
          '<p>' + p.desc + '</p>' +
          '<div class="page-card-topics">' + p.topics + '</div>';
        catalogEl.appendChild(card);
      });
    }

    refreshProgress();

    // Initialize 3D Scene if #three-stage exists
    var stage = document.getElementById('three-stage');
    var controlsEl = document.getElementById('scene-controls');
    var hudEl = document.getElementById('scene-hud');
    if (stage && controlsEl && window.Auto3D.Engine && window.Auto3D.Scenes[page.scene]) {
      var mgr = new window.Auto3D.Engine.SceneManager(stage, controlsEl, hudEl);
      window.Auto3D.Scenes[page.scene](mgr);

      var resetBtn = document.getElementById('btn-reset-cam');
      if (resetBtn) resetBtn.addEventListener('click', function () { mgr.resetCamera(); });

      var rotBtn = document.getElementById('btn-auto-rot');
      if (rotBtn) {
        rotBtn.addEventListener('click', function () {
          var on = mgr.toggleAutoRotate();
          rotBtn.textContent = on ? 'Auto-Rotate: ON' : 'Auto-Rotate: OFF';
          rotBtn.classList.toggle('btn-primary', on);
        });
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initShell);
  } else {
    initShell();
  }
})();
