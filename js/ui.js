/* UI helpers */
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

function setTab(tab){
  localStorage.setItem('auditly_tab', tab);
  $$('#tabs .tab').forEach(b => b.classList.toggle('active', b.dataset.tab===tab));
  $$('.page').forEach(p => p.classList.toggle('active', p.id===`page-${tab}`));
  if(tab==='checklists') renderChecklists();
  if(tab==='audits') renderAuditsList();
  if(tab==='findings') renderFindings();
  if(tab==='actions') renderActions();
  if(tab==='dash') renderDash();
  if(tab==='settings') renderSettings();
}

function renderAll(){ 
  renderDash(); 
  renderChecklists(); 
  renderAuditsList(); 
  renderFindings(); 
  renderActions(); 
}

/* DASH */
function renderDash(){
  const totalAudits = DB.audits.length;
  const openFindings = DB.findings.filter(f=>f.status==='open').length;
  const inProgFindings = DB.findings.filter(f=>f.status==='in_progress').length;
  const resolved = DB.findings.filter(f=>f.status==='resolved').length;
  $('#dash-stats').innerHTML = `
    <h2>Team — ${DB.meta.teamName}</h2>
    <div class="row" style="margin-top:6px; gap:12px; flex-wrap:wrap">
      <div class="card"><div class="muted">Audits</div><div class="score">${totalAudits}</div></div>
      <div class="card"><div class="muted">Findings (Open)</div><div class="score" style="color:var(--bad)">${openFindings}</div></div>
      <div class="card"><div class="muted">Findings (In Progress)</div><div class="score" style="color:var(--warn)">${inProgFindings}</div></div>
      <div class="card"><div class="muted">Resolved</div><div class="score" style="color:var(--ok)">${resolved}</div></div>
    </div>
    <h3 style="margin-top:14px">Recent Audits</h3>
    <div class="list">
      ${DB.audits.slice(-5).reverse().map(a=>`
        <div class="card row">
          <div class="grow"><b>${a.title}</b><div class="muted">Checklist: ${getChecklist(a.checklistId)?.name || '—'}</div></div>
          <div class="chip">Score: ${getAuditScore(a.id)}%</div>
          <button class="btn" data-open-audit="${a.id}">Open</button>
        </div>
      `).join('') || `<div class="empty">No audits yet.</div>`}
    </div>
  `;
}

/* CHECKLISTS */
function renderChecklists(){
  const list = DB.checklists;
  $('#checklist-list').innerHTML = list.map(cl=>`
    <div class="card row">
      <div class="grow">
        <b class="click" data-edit-checklist="${cl.id}">${cl.name}</b>
        <div class="muted">${cl.description || ''}</div>
      </div>
      <button class="btn" data-start-audit="${cl.id}">Start Audit</button>
      <button class="btn ghost" data-edit-checklist="${cl.id}">Edit</button>
      <button class="btn ghost" data-delete-checklist="${cl.id}">Delete</button>
    </div>
  `).join('') || `<div class="empty">Add your first checklist.</div>`;
}

function renderChecklistEditor(id){
  const cl = DB.checklists.find(c=>c.id===id);
  if(!cl){ $('#checklist-editor').innerHTML = `<div class="empty">Checklist not found.</div>`; return; }
  const sections = DB.sections.filter(s=>s.checklistId===id).sort((a,b)=>a.position-b.position);
  const items = DB.checklistItems.filter(i=>i.checklistId===id);
  $('#checklist-editor').innerHTML = `
    <h2>Edit — ${cl.name}</h2>
    <div class="row-split">
      <div><label>Name</label><input class="input" id="cl-name" value="${escapeHtml(cl.name)}" /></div>
      <div><label>Description</label><input class="input" id="cl-desc" value="${escapeHtml(cl.description||'')}" /></div>
    </div>
    <div class="row" style="margin-top:10px">
      <button class="btn" data-save-cl="${cl.id}">Save</button>
      <span class="muted">Version: ${cl.version}</span>
    </div>
    <h3>Sections</h3>
    <div class="list">
      ${sections.map(s=>`
        <div class="card">
          <div class="row">
            <div class="grow"><b>${s.position}. ${s.title}</b></div>
            <button class="btn ghost" data-delete-section="${s.id}">Delete</button>
          </div>
          <div style="margin-top:8px">
            <label>Add Item to "${escapeHtml(s.title)}"</label>
            <div class="row"><input class="input" placeholder="Item text" data-item-text="${s.id}" /></div>
            <div class="row-split">
              <div><label>Help (optional)</label><input class="input" placeholder="Helpful guidance..." data-item-help="${s.id}" /></div>
              <div><label>Severity</label>
                <select class="input" data-item-sev="${s.id}">
                  <option value="low">Low</option><option value="medium" selected>Medium</option><option value="high">High</option>
                </select>
              </div>
              <div><label>Required?</label>
                <select class="input" data-item-req="${s.id}">
                  <option value="true" selected>Yes</option><option value="false">No</option>
                </select>
              </div>
            </div>
            <div class="row" style="margin-top:8px"><button class="btn" data-add-item="${s.id}">Add Item</button></div>
          </div>
          <table class="tbl" style="margin-top:8px">
            <thead><tr><th>#</th><th>Item</th><th>Severity</th><th>Req</th><th></th></tr></thead>
            <tbody>
              ${items.filter(i=>i.sectionId===s.id).sort((a,b)=>a.position-b.position).map(i=>`
                <tr>
                  <td>${i.position}</td>
                  <td>${escapeHtml(i.text)}<div class="help">${escapeHtml(i.helpText||'')}</div></td>
                  <td><span class="badge ${sevClass(i.severity)}">${i.severity}</span></td>
                  <td>${i.required ? 'Yes' : 'No'}</td>
                  <td><button class="btn ghost" data-delete-item="${i.id}">Delete</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `).join('') || `<div class="empty">Add a section to get started.</div>`}
    </div>
    <div class="card" style="margin-top:10px">
      <label>New Section Title</label>
      <div class="row">
        <input class="input" id="new-section-title" placeholder="e.g., Fire Safety" />
        <button class="btn" data-add-section="${cl.id}">Add Section</button>
      </div>
    </div>
  `;
}

/* AUDITS */
function renderAuditsList(){
  const list = DB.audits.slice().reverse();
  $('#audit-list').innerHTML = list.map(a=>`
    <div class="card row">
      <div class="grow">
        <b class="click" data-open-audit="${a.id}">${escapeHtml(a.title)}</b>
        <div class="muted">Checklist: ${escapeHtml(getChecklist(a.checklistId)?.name || '')}</div>
      </div>
      <span class="chip">Score ${getAuditScore(a.id)}%</span>
      <button class="btn" data-open-audit="${a.id}">Open</button>
    </div>
  `).join('') || `<div class="empty">No audits yet.</div>`;
}

function renderAuditDetail(id){
  const a = DB.audits.find(x=>x.id===id);
  if(!a){ $('#audit-detail').innerHTML = `<div class="empty">Audit not found.</div>`; return; }
  const items = DB.auditItems.filter(ai=>ai.auditId===id).sort((a,b)=>a.position-b.position);
  const listHtml = items.map(ai=>{
    const dot = ai.response==='pass' ? 'dot-pass' : ai.response==='fail' ? 'dot-fail' : ai.response==='na' ? 'dot-na' : 'dot-pending';
    return `<div class="card click" data-open-item="${ai.id}">
      <div class="row">
        <span class="resp-dot ${dot}"></span>
        <div class="grow">${ai.position}. ${escapeHtml(ai.itemText)}</div>
        <span class="badge ${sevClass(ai.itemSeverity)}">${ai.itemSeverity}</span>
      </div>
    </div>`;
  }).join('');
  const active = items.find(i=>i.response==='pending') || items[0];
  $('#audit-detail').innerHTML = `
    <div class="row" style="margin-bottom:8px">
      <div class="grow"><h2>Audit — ${escapeHtml(a.title)}</h2></div>
      <div><span class="score">Score ${getAuditScore(a.id)}%</span></div>
    </div>
    <div class="grid" style="grid-template-columns: 320px 1fr;">
      <aside class="panel">${listHtml}</aside>
      <div class="panel" id="audit-active">${renderActiveAuditItem(active)}</div>
    </div>
  `;
}

function renderActiveAuditItem(ai){
  if(!ai) return `<div class="empty">No items.</div>`;
  const finding = DB.findings.find(f=>f.auditItemId===ai.id);
  return `
    <h3>${ai.position}. ${escapeHtml(ai.itemText)}</h3>
    <div class="muted">Severity: <span class="badge ${sevClass(ai.itemSeverity)}">${ai.itemSeverity}</span> · Required: ${ai.itemRequired?'Yes':'No'}</div>
    <label style="margin-top:10px">Help</label>
    <div class="help">${escapeHtml(getChecklistItem(ai.checklistItemId)?.helpText || '—')}</div>
    <label>Response</label>
    <div class="row">
      <button class="btn" data-set-resp="${ai.id}" data-resp="pass"><span class="resp-dot dot-pass"></span> Pass</button>
      <button class="btn" data-set-resp="${ai.id}" data-resp="fail"><span class="resp-dot dot-fail"></span> Fail</button>
      <button class="btn" data-set-resp="${ai.id}" data-resp="na"><span class="resp-dot dot-na"></span> N/A</button>
    </div>
    <label>Notes</label>
    <textarea class="input" data-notes="${ai.id}" placeholder="Observations, context, measurements…">${escapeHtml(ai.notes||'')}</textarea>
    <label>Evidence (filenames only; stored locally)</label>
    <input type="file" id="file-${ai.id}" />
    <div class="list" style="margin-top:6px">
      ${ai.evidence.map(ev=>`<div class="card row"><div class="grow"><b>${escapeHtml(ev.name)}</b><div class="muted">${Math.round(ev.size/1024)} KB · ${ev.type}</div></div><span class="k">${new Date(ev.ts).toLocaleString()}</span></div>`).join('') || `<div class="empty">No evidence yet.</div>`}
    </div>
    <div style="margin-top:10px">
      ${finding ? `
        <div class="card">
          <div class="row">
            <span class="badge ${sevClass(finding.severity)}">${finding.severity}</span>
            <b class="grow">Finding: ${escapeHtml(finding.title)}</b>
            <span class="badge ${finding.status==='open'?'status-open':finding.status==='in_progress'?'status-prog':'status-res'}">${finding.status.replace('_',' ')}</span>
            <button class="btn ghost" data-open-findings>Open in Findings</button>
          </div>
          <div class="help">Auto-created when item failed.</div>
        </div>` : `<div class="help">Mark as <b>Fail</b> to create a finding.</div>`
      }
    </div>
  `;
}

/* FINDINGS */
function renderFindings(){
  const rows = DB.findings.slice().reverse().map(f=>{
    const a = DB.audits.find(x=>x.id===f.auditId);
    const ai = DB.auditItems.find(x=>x.id===f.auditItemId);
    return `
      <tr>
        <td><span class="badge ${sevClass(f.severity)}">${f.severity}</span></td>
        <td><b>${escapeHtml(f.title)}</b><div class="muted">${escapeHtml(a?.title || '')}</div></td>
        <td>
          <select class="input" data-finding-status="${f.id}">
            ${['open','in_progress','resolved','dismissed'].map(s=>`<option ${f.status===s?'selected':''} value="${s}">${s.replace('_',' ')}</option>`).join('')}
          </select>
        </td>
        <td>
          <select class="input" data-finding-assignee="${f.id}">
            <option value="">—</option>
            ${DB.users.map(u=>`<option value="${u.id}" ${String(f.assigneeId||'')===String(u.id)?'selected':''}>${escapeHtml(u.name)}</option>`).join('')}
          </select>
        </td>
        <td><input class="input" type="date" data-finding-due="${f.id}" value="${f.dueDate||''}"/></td>
        <td><button class="btn" data-goto-audit-item="${ai?.id||''}">Go to Item</button></td>
        <td><button class="btn ghost" data-create-action="${f.id}">+ Action</button></td>
      </tr>
    `;
  }).join('');
  $('#findings-table').innerHTML = `
    <table class="tbl">
      <thead><tr><th>Severity</th><th>Finding</th><th>Status</th><th>Assignee</th><th>Due</th><th>Item</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="7" class="empty">No findings yet.</td></tr>`}</tbody>
    </table>
  `;
}

/* ACTIONS */
function renderActions(){
  const rows = DB.actions.slice().reverse().map(ac=>{
    const f = DB.findings.find(x=>x.id===ac.findingId);
    return `
      <tr>
        <td><b>${escapeHtml(ac.title)}</b><div class="muted">${f?`Finding: ${escapeHtml(f.title)}`:''}</div></td>
        <td>
          <select class="input" data-action-status="${ac.id}">
            ${['open','blocked','in_progress','done'].map(s=>`<option ${ac.status===s?'selected':''} value="${s}">${s.replace('_',' ')}</option>`).join('')}
          </select>
        </td>
        <td>
          <select class="input" data-action-owner="${ac.id}">
            <option value="">—</option>
            ${DB.users.map(u=>`<option value="${u.id}" ${String(ac.ownerId||'')===String(u.id)?'selected':''}>${escapeHtml(u.name)}</option>`).join('')}
          </select>
        </td>
        <td>
          <select class="input" data-action-priority="${ac.id}">
            ${['low','medium','high'].map(p=>`<option ${ac.priority===p?'selected':''} value="${p}">${p}</option>`).join('')}
          </select>
        </td>
        <td><input class="input" type="date" data-action-due="${ac.id}" value="${ac.dueDate||''}" /></td>
        <td><button class="btn ghost" data-delete-action="${ac.id}">Delete</button></td>
      </tr>
    `;
  }).join('');
  $('#actions-table').innerHTML = `
    <table class="tbl">
      <thead><tr><th>Action</th><th>Status</th><th>Owner</th><th>Priority</th><th>Due</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="6" class="empty">No actions yet.</td></tr>`}</tbody>
    </table>
  `;
}

/* Settings */
function renderSettings(){
  $('#w-low').value = DB.weights.low;
  $('#w-med').value = DB.weights.medium;
  $('#w-high').value = DB.weights.high;
}

/* Utils */
function escapeHtml(s){ return (s??'').toString().replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }
function sevClass(sev){ return sev==='high'?'sev-high':sev==='low'?'sev-low':'sev-med'; }
