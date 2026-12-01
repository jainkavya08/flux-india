---
title: Dev Workflow — Task Dashboard
description: Live kanban board, delivery metrics and the canonical upcoming-task list for FLUX India development.
tags: [development, workflow, tasks, dashboard]
type: dashboard
status: active
---

# Dev Workflow — Task Dashboard

> [!NOTE]
> This board is **live**: add tasks, drag cards between stages, filter, edit and export. The preview runs in a sandboxed iframe, so its changes are session-local (and browser-local if the host allows storage). The markdown task list at the bottom is the durable source of truth — ask me in chat to add, move or close a task and I will update both.

## How to use it

1. **Add a task** — open **+ Add a task** in the dashboard, fill the fields and press **Add task**.
2. **Move work** — drag a card into another column, or use the arrow buttons on the card.
3. **Inspect** — the stat cards, stage chart, priority mix, workload and due-soon list recalculate on every change.
4. **Save it back** — press **Copy board as markdown**, then paste the table into chat and ask me to write it into this doc. The canonical table below is what survives a reload and what the team reviews in git.

## Live dashboard

```html preview
<div style="font-family:system-ui,-apple-system,sans-serif;color:var(--foreground);padding:18px;max-width:1240px">
  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px">
    <div>
      <div style="font-size:19px;font-weight:700;letter-spacing:-0.01em">FLUX India · Delivery dashboard</div>
      <div id="persistNote" style="font-size:12px;color:var(--muted-foreground);margin-top:3px"></div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button id="exportBtn" style="font-size:12px;font-weight:600;padding:7px 11px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--foreground);cursor:pointer">Copy board as markdown</button>
      <button id="resetBtn" style="font-size:12px;font-weight:600;padding:7px 11px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--muted-foreground);cursor:pointer">Reset board</button>
    </div>
  </div>

  <div id="stats" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px"></div>

  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin-bottom:18px">
    <div style="padding:14px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">
      <div style="font-size:12px;font-weight:600;color:var(--muted-foreground);margin-bottom:10px">Tasks by stage</div>
      <div id="statusChart" style="display:flex;align-items:flex-end;gap:8px;height:132px"></div>
    </div>
    <div style="padding:14px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">
      <div style="font-size:12px;font-weight:600;color:var(--muted-foreground);margin-bottom:10px">Priority mix</div>
      <div style="display:flex;align-items:center;gap:14px">
        <div id="donut" style="width:104px;height:104px;border-radius:50%;flex:none;position:relative"></div>
        <div id="donutLegend" style="font-size:12px;display:flex;flex-direction:column;gap:6px"></div>
      </div>
    </div>
    <div style="padding:14px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">
      <div style="font-size:12px;font-weight:600;color:var(--muted-foreground);margin-bottom:10px">Workload by owner</div>
      <div id="workChart" style="display:flex;flex-direction:column;gap:8px"></div>
    </div>
    <div style="padding:14px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">
      <div style="font-size:12px;font-weight:600;color:var(--muted-foreground);margin-bottom:10px">Due soon and overdue</div>
      <div id="dueList" style="font-size:12px;display:flex;flex-direction:column;gap:7px"></div>
    </div>
  </div>

  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:4px 0 10px">
    <div style="font-size:14px;font-weight:700">Kanban board</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <input id="search" placeholder="Search tasks" style="font-size:12px;padding:6px 9px;width:150px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--foreground)">
      <select id="prioFilter" style="font-size:12px;padding:6px 8px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--foreground)">
        <option value="">All priorities</option><option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option>
      </select>
      <select id="ownerFilter" style="font-size:12px;padding:6px 8px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--foreground)"><option value="">All owners</option></select>
      <span id="showing" style="font-size:12px;color:var(--muted-foreground)"></span>
    </div>
  </div>

  <div id="board" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(188px,1fr));gap:10px;align-items:start"></div>

  <details style="margin-top:16px">
    <summary style="cursor:pointer;font-size:13px;font-weight:600">+ Add a task</summary>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:8px;margin-top:12px">
      <input id="fTitle" placeholder="Task title" style="font-size:12px;padding:7px 9px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--foreground)">
      <select id="fStatus" style="font-size:12px;padding:7px 8px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--foreground)">
        <option>Backlog</option><option>Todo</option><option>In Progress</option><option>Review</option><option>Done</option>
      </select>
      <select id="fPrio" style="font-size:12px;padding:7px 8px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--foreground)">
        <option>High</option><option selected>Medium</option><option>Low</option>
      </select>
      <input id="fOwner" placeholder="Owner" style="font-size:12px;padding:7px 9px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--foreground)">
      <input id="fDue" type="date" style="font-size:12px;padding:7px 9px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--foreground)">
      <select id="fArea" style="font-size:12px;padding:7px 8px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--foreground)">
        <option>Frontend</option><option>Backend</option><option>DevOps</option><option>QA</option><option>Docs</option>
      </select>
    </div>
    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;align-items:center">
      <button id="addBtn" style="font-size:12px;font-weight:600;padding:7px 12px;border:1px solid var(--primary);border-radius:var(--radius);background:var(--primary);color:var(--primary-foreground);cursor:pointer">Add task</button>
      <button id="cancelEdit" style="display:none;font-size:12px;padding:7px 10px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--foreground);cursor:pointer">Cancel edit</button>
      <span id="formMsg" style="font-size:12px;color:var(--muted-foreground)"></span>
    </div>
  </details>

  <details id="exportPanel" style="margin-top:10px">
    <summary style="cursor:pointer;font-size:13px;font-weight:600">Export / persist changes</summary>
    <div style="font-size:12px;color:var(--muted-foreground);margin:10px 0">Select the table below, copy it, and paste it into chat with "add these to the dashboard" — I will write it into this doc so it survives a reload.</div>
    <textarea id="exportText" readonly rows="10" style="width:100%;box-sizing:border-box;font-family:ui-monospace,monospace;font-size:11px;padding:10px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--foreground)"></textarea>
  </details>

  <script>
  (function () {
    var COLS = ['Backlog', 'Todo', 'In Progress', 'Review', 'Done'];
    var COL_COLOR = ['var(--chart-1)', 'var(--chart-4)', 'var(--chart-3)', 'var(--chart-2)', 'var(--muted-foreground)'];
    var PRIOS = ['High', 'Medium', 'Low'];
    var PRIO_COLOR = { High: 'var(--chart-5)', Medium: 'var(--chart-3)', Low: 'var(--chart-2)' };
    var btn = 'font-size:10px;padding:3px 7px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--foreground);cursor:pointer';
    var seed = [
      { id: 'FLX-01', title: 'Audit onboarding email templates', status: 'Backlog', priority: 'Low', owner: 'Priya', due: '2026-12-12', area: 'Backend' },
      { id: 'FLX-02', title: 'Add rate limiting to public API', status: 'Backlog', priority: 'High', owner: 'Rahul', due: '2026-12-15', area: 'Backend' },
      { id: 'FLX-03', title: 'Document checkout flow', status: 'Backlog', priority: 'Low', owner: 'Unassigned', due: '', area: 'Docs' },
      { id: 'FLX-04', title: 'Fix OTP verification edge cases', status: 'Todo', priority: 'High', owner: 'Kavya', due: '2026-12-04', area: 'Backend' },
      { id: 'FLX-05', title: 'Refactor admin dashboard charts', status: 'Todo', priority: 'Medium', owner: 'Priya', due: '2026-12-08', area: 'Frontend' },
      { id: 'FLX-06', title: 'Write API regression tests', status: 'Todo', priority: 'Medium', owner: 'Rahul', due: '2026-12-10', area: 'QA' },
      { id: 'FLX-07', title: 'Migrate upload storage to new bucket', status: 'In Progress', priority: 'High', owner: 'Kavya', due: '2026-12-03', area: 'DevOps' },
      { id: 'FLX-08', title: 'Improve mobile navigation accessibility', status: 'In Progress', priority: 'Medium', owner: 'Priya', due: '2026-12-06', area: 'Frontend' },
      { id: 'FLX-09', title: 'Payment webhook idempotency fix', status: 'Review', priority: 'High', owner: 'Rahul', due: '2026-11-30', area: 'Backend' },
      { id: 'FLX-10', title: 'Set up staging deploy pipeline', status: 'Done', priority: 'Medium', owner: 'Kavya', due: '2026-11-25', area: 'DevOps' },
      { id: 'FLX-11', title: 'Add database indexes for clients table', status: 'Done', priority: 'Low', owner: 'Rahul', due: '2026-11-26', area: 'Backend' }
    ];
    var KEY = 'flux-task-board-v1';
    var tasks = null, persisted = false, editingId = null, dragId = null;
    var $ = function (id) { return document.getElementById(id); };
    var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); };
    var clone = function (t) { return Object.assign({}, t); };
    var byId = function (id) { for (var i = 0; i < tasks.length; i++) { if (tasks[i].id === id) return tasks[i]; } return null; };
    var daysUntil = function (t) { return Math.ceil((new Date(t.due + 'T23:59:59') - new Date()) / 86400000); };
    var isOverdue = function (t) { return t.status !== 'Done' && t.due && daysUntil(t) < 0; };

    function save() { try { localStorage.setItem(KEY, JSON.stringify(tasks)); persisted = true; } catch (e) { persisted = false; } }
    function nextId() { var n = 1; tasks.forEach(function (t) { var m = /^FLX-(\d+)$/.exec(t.id); if (m) n = Math.max(n, Number(m[1]) + 1); }); return 'FLX-' + String(n).padStart(2, '0'); }

    function statCard(label, value, sub, color) {
      return '<div style="flex:1;min-width:128px;padding:13px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">' +
        '<div style="font-size:12px;color:var(--muted-foreground)">' + esc(label) + '</div>' +
        '<div style="font-size:26px;font-weight:700;margin:3px 0;color:' + color + '">' + esc(value) + '</div>' +
        '<div style="font-size:11px;color:var(--muted-foreground)">' + esc(sub) + '</div></div>';
    }

    function cardHTML(t) {
      var idx = COLS.indexOf(t.status), late = isOverdue(t);
      var due = t.due ? '<span style="color:' + (late ? 'var(--destructive)' : 'var(--muted-foreground)') + '">' + (late ? 'overdue ' : 'due ') + esc(t.due.slice(5)) + '</span>' : '';
      return '<div draggable="true" data-id="' + esc(t.id) + '" class="taskcard" style="border:1px solid var(--border);border-left:3px solid ' + PRIO_COLOR[t.priority] + ';border-radius:var(--radius);padding:9px;background:var(--background);cursor:grab">' +
        '<div style="display:flex;justify-content:space-between;gap:6px;align-items:flex-start">' +
          '<span style="font-size:10px;color:var(--muted-foreground);font-weight:600">' + esc(t.id) + '</span>' +
          '<span style="font-size:10px;font-weight:700;color:' + PRIO_COLOR[t.priority] + '">' + esc(t.priority) + '</span></div>' +
        '<div style="font-size:12px;font-weight:600;line-height:1.35;margin:5px 0 7px">' + esc(t.title) + '</div>' +
        '<div style="font-size:10px;color:var(--muted-foreground);display:flex;gap:8px;flex-wrap:wrap"><span>' + esc(t.area) + '</span><span>' + esc(t.owner || 'Unassigned') + '</span>' + due + '</div>' +
        '<div style="display:flex;gap:5px;margin-top:9px">' +
          '<button data-act="move" data-id="' + esc(t.id) + '" data-dir="-1" title="Move back" ' + (idx <= 0 ? 'disabled' : '') + ' style="' + btn + '">&#8592;</button>' +
          '<button data-act="move" data-id="' + esc(t.id) + '" data-dir="1" title="Move forward" ' + (idx >= COLS.length - 1 ? 'disabled' : '') + ' style="' + btn + '">&#8594;</button>' +
          '<button data-act="edit" data-id="' + esc(t.id) + '" style="' + btn + '">Edit</button>' +
          '<button data-act="del" data-id="' + esc(t.id) + '" style="' + btn + '">Del</button>' +
        '</div></div>';
    }

    function render() {
      var total = tasks.length;
      var done = tasks.filter(function (t) { return t.status === 'Done'; }).length;
      var inflight = tasks.filter(function (t) { return t.status === 'In Progress' || t.status === 'Review'; }).length;
      var overdue = tasks.filter(isOverdue).length;
      var pct = total ? Math.round(done / total * 100) : 0;
      $('persistNote').textContent = persisted ? 'Changes saved in this browser. Export to save them into the doc.' : 'Session board — export changes into the doc so they survive a reload.';

      $('stats').innerHTML = statCard('Total tasks', total, 'across all stages', 'var(--foreground)') +
        statCard('In flight', inflight, 'in progress or review', 'var(--chart-4)') +
        statCard('Completed', done, pct + '% of all tasks', 'var(--chart-2)') +
        statCard('Overdue', overdue, 'past due and still open', overdue ? 'var(--destructive)' : 'var(--chart-2)');

      var counts = COLS.map(function (c) { return tasks.filter(function (t) { return t.status === c; }).length; });
      var mx = Math.max.apply(null, counts.concat([1]));
      $('statusChart').innerHTML = COLS.map(function (c, i) {
        return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:5px;height:100%;justify-content:flex-end">' +
          '<span style="font-size:12px;font-weight:700">' + counts[i] + '</span>' +
          '<div style="width:100%;min-height:4px;height:' + (counts[i] / mx * 100) + '%;background:' + COL_COLOR[i] + ';border-radius:var(--radius) var(--radius) 0 0"></div>' +
          '<span style="font-size:10px;color:var(--muted-foreground);text-align:center;line-height:1.15">' + esc(c) + '</span></div>';
      }).join('');

      var pc = { High: 0, Medium: 0, Low: 0 };
      tasks.forEach(function (t) { if (pc[t.priority] != null) pc[t.priority]++; });
      var segs = [], acc = 0;
      PRIOS.forEach(function (p) { var f = total ? pc[p] / total * 100 : 0; if (f > 0) { segs.push(PRIO_COLOR[p] + ' ' + acc + '% ' + (acc + f) + '%'); acc += f; } });
      if (!segs.length) segs.push('var(--border) 0% 100%');
      $('donut').style.background = 'conic-gradient(' + segs.join(',') + ')';
      $('donut').innerHTML = '<div style="position:absolute;top:22px;left:22px;width:60px;height:60px;border-radius:50%;background:var(--card);display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:700">' + total + '</div>';
      $('donutLegend').innerHTML = PRIOS.map(function (p) {
        return '<div><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + PRIO_COLOR[p] + ';margin-right:6px"></span>' + p + ' · ' + pc[p] + '</div>';
      }).join('');

      var owners = {};
      tasks.forEach(function (t) { var o = t.owner || 'Unassigned'; owners[o] = (owners[o] || 0) + 1; });
      var arr = Object.keys(owners).map(function (k) { return [k, owners[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
      var mxo = Math.max.apply(null, arr.map(function (a) { return a[1]; }).concat([1]));
      $('workChart').innerHTML = arr.map(function (a) {
        return '<div><div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px"><span>' + esc(a[0]) + '</span><span>' + a[1] + '</span></div>' +
          '<div style="height:7px;background:var(--border);border-radius:var(--radius)"><div style="height:7px;width:' + (a[1] / mxo * 100) + '%;background:var(--chart-1);border-radius:var(--radius)"></div></div></div>';
      }).join('');

      var curOwner = $('ownerFilter').value;
      $('ownerFilter').innerHTML = '<option value="">All owners</option>' + Object.keys(owners).sort().map(function (o) {
        return '<option value="' + esc(o) + '"' + (o === curOwner ? ' selected' : '') + '>' + esc(o) + '</option>';
      }).join('');

      var upcoming = tasks.filter(function (t) { return t.status !== 'Done' && t.due && daysUntil(t) <= 7; })
        .map(function (t) { return { t: t, d: daysUntil(t) }; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 5);
      $('dueList').innerHTML = upcoming.length ? upcoming.map(function (x) {
        var late = x.d < 0;
        return '<div style="display:flex;gap:7px;align-items:baseline"><span style="color:' + (late ? 'var(--destructive)' : 'var(--muted-foreground)') + ';font-size:11px;white-space:nowrap">' + (late ? 'overdue' : x.d === 0 ? 'today' : 'in ' + x.d + 'd') + '</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.t.title) + '</span></div>';
      }).join('') : '<div style="color:var(--muted-foreground)">Nothing due in the next 7 days.</div>';

      var q = $('search').value.toLowerCase().trim(), pf = $('prioFilter').value, of = $('ownerFilter').value;
      var shown = tasks.filter(function (t) {
        return (!q || t.title.toLowerCase().indexOf(q) >= 0) && (!pf || t.priority === pf) && (!of || (t.owner || 'Unassigned') === of);
      });
      $('showing').textContent = 'Showing ' + shown.length + ' of ' + total;
      $('board').innerHTML = COLS.map(function (c, i) {
        var cards = shown.filter(function (t) { return t.status === c; });
        return '<div data-col="' + esc(c) + '" style="background:var(--card);border:1px solid var(--border);border-radius:var(--radius);padding:10px;min-height:150px">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:9px">' +
            '<div style="font-size:12px;font-weight:700;display:flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:' + COL_COLOR[i] + '"></span>' + esc(c) + '</div>' +
            '<span style="font-size:11px;color:var(--muted-foreground)">' + cards.length + '</span></div>' +
          '<div class="cards" style="display:flex;flex-direction:column;gap:8px;min-height:90px">' + cards.map(cardHTML).join('') +
            (cards.length ? '' : '<div style="font-size:11px;color:var(--muted-foreground);border:1px dashed var(--border);border-radius:var(--radius);padding:12px;text-align:center">Drop a card here</div>') +
          '</div></div>';
      }).join('');
    }

    function clearForm() { $('fTitle').value = ''; $('fOwner').value = ''; $('fDue').value = ''; $('fStatus').value = 'Backlog'; $('fPrio').value = 'Medium'; $('fArea').value = 'Frontend'; }
    function exportTable() {
      var lines = ['| ID | Task | Stage | Priority | Owner | Due | Area |', '| --- | --- | --- | --- | --- | --- | --- |'];
      tasks.forEach(function (t) { lines.push('| ' + t.id + ' | ' + t.title + ' | ' + t.status + ' | ' + t.priority + ' | ' + (t.owner || 'Unassigned') + ' | ' + (t.due || '—') + ' | ' + t.area + ' |'); });
      return lines.join('\n');
    }

    document.addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!el) return;
      var act = el.getAttribute('data-act'), id = el.getAttribute('data-id'), t = byId(id);
      if (act === 'move' && t) {
        var i = COLS.indexOf(t.status) + Number(el.getAttribute('data-dir'));
        if (i >= 0 && i < COLS.length) { t.status = COLS[i]; save(); render(); }
      } else if (act === 'del' && t) {
        tasks = tasks.filter(function (x) { return x.id !== id; }); save(); render();
      } else if (act === 'edit' && t) {
        $('fTitle').value = t.title; $('fStatus').value = t.status; $('fPrio').value = t.priority;
        $('fOwner').value = t.owner || ''; $('fDue').value = t.due || ''; $('fArea').value = t.area;
        editingId = id; $('addBtn').textContent = 'Update task'; $('cancelEdit').style.display = 'inline-block';
        $('formMsg').textContent = 'Editing ' + t.id + '.'; $('fTitle').focus();
      }
    });

    $('addBtn').addEventListener('click', function () {
      var title = $('fTitle').value.trim();
      if (!title) { $('formMsg').textContent = 'Add a title first.'; $('fTitle').focus(); return; }
      var data = { title: title, status: $('fStatus').value, priority: $('fPrio').value, owner: $('fOwner').value.trim() || 'Unassigned', due: $('fDue').value, area: $('fArea').value };
      if (editingId) {
        var t = byId(editingId);
        if (t) Object.keys(data).forEach(function (k) { t[k] = data[k]; });
        editingId = null; $('addBtn').textContent = 'Add task'; $('cancelEdit').style.display = 'none'; $('formMsg').textContent = 'Task updated.';
      } else {
        data.id = nextId(); tasks.push(data); $('formMsg').textContent = 'Added ' + data.id + '.'; clearForm();
      }
      save(); render();
    });
    $('cancelEdit').addEventListener('click', function () { editingId = null; $('addBtn').textContent = 'Add task'; $('cancelEdit').style.display = 'none'; clearForm(); $('formMsg').textContent = ''; });
    $('search').addEventListener('input', render);
    $('prioFilter').addEventListener('change', render);
    $('ownerFilter').addEventListener('change', render);

    $('exportBtn').addEventListener('click', function () {
      $('exportText').value = exportTable(); $('exportPanel').open = true;
      try { var p = navigator.clipboard.writeText($('exportText').value); if (p && p.then) p.then(function () { $('exportBtn').textContent = 'Copied!'; }, function () { $('exportBtn').textContent = 'Select and copy below'; }); else $('exportBtn').textContent = 'Copied!'; }
      catch (err) { $('exportBtn').textContent = 'Select and copy below'; }
      $('exportText').select();
      setTimeout(function () { $('exportBtn').textContent = 'Copy board as markdown'; }, 1800);
    });
    $('resetBtn').addEventListener('click', function () {
      if (el_armed($('resetBtn'))) { tasks = seed.map(clone); editingId = null; save(); render(); $('resetBtn').textContent = 'Reset board'; $('resetBtn').dataset.armed = ''; $('formMsg').textContent = 'Board reset.'; }
      else { $('resetBtn').dataset.armed = '1'; $('resetBtn').textContent = 'Click again to confirm'; }
    });
    function el_armed(b) { return b.dataset.armed === '1'; }

    document.addEventListener('dragstart', function (e) {
      var card = e.target.closest ? e.target.closest('.taskcard') : null;
      if (card) { dragId = card.getAttribute('data-id'); try { e.dataTransfer.setData('text/plain', dragId); } catch (err) {} }
    });
    document.addEventListener('dragover', function (e) {
      var col = e.target.closest ? e.target.closest('[data-col]') : null;
      if (col && dragId) { e.preventDefault(); col.style.borderColor = 'var(--primary)'; }
    });
    document.addEventListener('dragleave', function (e) {
      var col = e.target.closest ? e.target.closest('[data-col]') : null;
      if (col) col.style.borderColor = 'var(--border)';
    });
    document.addEventListener('drop', function (e) {
      var col = e.target.closest ? e.target.closest('[data-col]') : null;
      if (col && dragId) {
        e.preventDefault(); var t = byId(dragId);
        if (t) { t.status = col.getAttribute('data-col'); save(); render(); }
        dragId = null;
      }
    });
    document.addEventListener('dragend', function () {
      dragId = null;
      Array.prototype.forEach.call(document.querySelectorAll('[data-col]'), function (c) { c.style.borderColor = 'var(--border)'; });
    });

    try { var raw = localStorage.getItem(KEY); if (raw) { var parsed = JSON.parse(raw); if (parsed && parsed.length) { tasks = parsed; persisted = true; } } } catch (e) {}
    if (!tasks) tasks = seed.map(clone);
    render();
  })();
  </script>
</div>
```

## Delivery flow

```mermaid
flowchart LR
  B["Backlog"] --> T["Todo"]
  T --> P["In Progress"]
  P --> R["Review"]
  R --> D["Done"]
  R -->|"changes requested"| P
```

## Canonical task list

This table is the durable source of truth. Ask me to add, move or close a task and I will update it here and in the dashboard seed.

| ID | Task | Stage | Priority | Owner | Due | Area |
| --- | --- | --- | --- | --- | --- | --- |
| FLX-01 | Audit onboarding email templates | Backlog | Low | Priya | 2026-12-12 | Backend |
| FLX-02 | Add rate limiting to public API | Backlog | High | Rahul | 2026-12-15 | Backend |
| FLX-03 | Document checkout flow | Backlog | Low | Unassigned | — | Docs |
| FLX-04 | Fix OTP verification edge cases | Todo | High | Kavya | 2026-12-04 | Backend |
| FLX-05 | Refactor admin dashboard charts | Todo | Medium | Priya | 2026-12-08 | Frontend |
| FLX-06 | Write API regression tests | Todo | Medium | Rahul | 2026-12-10 | QA |
| FLX-07 | Migrate upload storage to new bucket | In Progress | High | Kavya | 2026-12-03 | DevOps |
| FLX-08 | Improve mobile navigation accessibility | In Progress | Medium | Priya | 2026-12-06 | Frontend |
| FLX-09 | Payment webhook idempotency fix | Review | High | Rahul | 2026-11-30 | Backend |
| FLX-10 | Set up staging deploy pipeline | Done | Medium | Kavya | 2026-11-25 | DevOps |
| FLX-11 | Add database indexes for clients table | Done | Low | Rahul | 2026-11-26 | Backend |

> [!TIP]
> Related project docs: [README](./README.md), [backend API documentation](./API.md) and [database setup guide](./database/README.md).
