/* UI helpers */
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

function setTab(tab){
  localStorage.setItem('auditly_tab', tab);
  $$('#tabs .tab').forEach(b => b.classList.toggle('active', b.dataset.tab===tab));
  $$('.page').forEach(p => p.classList.toggle('active', p.id===`page-${tab}`));
  updateBreadcrumb(tab);
  if(tab==='checklists') renderChecklists();
  if(tab==='audits') renderAuditsList();
  if(tab==='findings') renderFindings();
  if(tab==='actions') renderActions();
  if(tab==='dash') renderDash();
  if(tab==='settings') renderSettings();
}

function updateBreadcrumb(tab, context = null) {
  const breadcrumbs = document.querySelectorAll('.breadcrumb');
  breadcrumbs.forEach(breadcrumb => {
    if (context) {
      // Dynamic breadcrumb for specific items
      breadcrumb.innerHTML = generateContextBreadcrumb(tab, context);
    } else {
      // Standard breadcrumb for main sections
      breadcrumb.innerHTML = generateStandardBreadcrumb(tab);
    }
  });
}

function generateStandardBreadcrumb(tab) {
  const tabNames = {
    'dash': 'Dashboard',
    'checklists': 'Checklists',
    'audits': 'Audits',
    'findings': 'Findings',
    'actions': 'Action Items',
    'settings': 'Settings'
  };
  
  const currentName = tabNames[tab];
  
  if (tab === 'dash') {
    return `<span class="breadcrumb-item active">${currentName}</span>`;
  } else {
    return `
      <span class="breadcrumb-item click" data-nav="dash">Dashboard</span>
      <span class="breadcrumb-separator">/</span>
      <span class="breadcrumb-item active">${currentName}</span>
    `;
  }
}

function generateContextBreadcrumb(tab, context) {
  const tabNames = {
    'checklists': 'Checklists',
    'audits': 'Audits',
    'findings': 'Findings'
  };
  
  const tabName = tabNames[tab];
  
  return `
    <span class="breadcrumb-item click" data-nav="dash">Dashboard</span>
    <span class="breadcrumb-separator">/</span>
    <span class="breadcrumb-item click" data-nav="${tab}">${tabName}</span>
    <span class="breadcrumb-separator">/</span>
    <span class="breadcrumb-item active">${context}</span>
  `;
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
    
    <div class="stats-grid">
      <div class="stats-section">
        <div class="stats-card">
          <div class="stats-label">Total Audits</div>
          <div class="stats-value">${totalAudits}</div>
        </div>
      </div>
      
      <div class="stats-section">
        <div class="stats-section-title">Findings</div>
        <div class="stats-row">
          <div class="stats-card">
            <div class="stats-label">Open</div>
            <div class="stats-value error">${openFindings}</div>
          </div>
          <div class="stats-card">
            <div class="stats-label">In Progress</div>
            <div class="stats-value warning">${inProgFindings}</div>
          </div>
          <div class="stats-card">
            <div class="stats-label">Resolved</div>
            <div class="stats-value success">${resolved}</div>
          </div>
        </div>
      </div>
    </div>
    
    <h3 style="margin-top:24px">Recent Audits</h3>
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
  $('#checklist-list').innerHTML = `
    <div class="row" style="margin-bottom: 16px;">
      <button class="btn primary" id="btn-add-checklist">New Checklist</button>
    </div>
    ${list.map(cl=>`
      <div class="card row">
        <div class="grow">
          <b class="click" data-edit-checklist="${cl.id}">${cl.name}</b>
          <div class="muted">${cl.description || ''}</div>
        </div>
        <button class="btn" data-start-audit="${cl.id}">Start Audit</button>
        <button class="btn ghost" data-edit-checklist="${cl.id}">Edit</button>
        <button class="btn ghost" data-delete-checklist="${cl.id}">Delete</button>
      </div>
    `).join('') || `<div class="empty">Add your first checklist.</div>`}
  `;
}

function renderChecklistEditor(id){
  const cl = DB.checklists.find(c=>c.id===id);
  if(!cl){ $('#checklist-editor').innerHTML = `<div class="empty">Checklist not found.</div>`; return; }
  updateBreadcrumb('checklists', cl.name);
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
  $('#audit-list').innerHTML = `
    <div class="row" style="margin-bottom: 16px;">
      <button class="btn primary" data-nav="checklists">New Audit</button>
    </div>
    ${list.map(a=>{
      const isActive = window.activeAuditId === a.id;
      return `
        <div class="card row ${isActive ? 'active-audit' : ''}">
          <div class="grow">
            <b class="click" data-open-audit="${a.id}">${escapeHtml(a.title)}</b>
            <div class="muted">Checklist: ${escapeHtml(getChecklist(a.checklistId)?.name || '')}</div>
          </div>
          <span class="chip">Score ${getAuditScore(a.id)}%</span>
          <button class="btn" data-open-audit="${a.id}">Open</button>
        </div>
      `;
    }).join('') || `<div class="empty">No audits yet.</div>`}
  `;
}

function renderAuditDetail(id, selectedItemId = null){
  const a = DB.audits.find(x=>x.id===id);
  if(!a){ $('#audit-detail').innerHTML = `<div class="empty">Audit not found.</div>`; return; }
  
  // Set the active audit ID
  window.activeAuditId = id;
  
  updateBreadcrumb('audits', a.title);
  const items = DB.auditItems.filter(ai=>ai.auditId===id).sort((a,b)=>a.position-b.position);
  
  // Calculate progress
  const totalItems = items.length;
  const completedItems = items.filter(i => i.response !== 'pending').length;
  const progressPercent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
  
  // Determine which item to show as active
  let active = items.find(i=>i.response==='pending') || items[0];
  if (selectedItemId) {
    const selectedItem = items.find(i => i.id === selectedItemId);
    if (selectedItem) {
      active = selectedItem;
    }
  }
  
  const listHtml = items.map(ai=>{
    const isSelected = ai.id === active.id;
    const isRequired = ai.itemRequired;
    return `<div class="audit-item ${isSelected ? 'selected' : ''}" data-open-item="${ai.id}">
      <div class="audit-item-content">
        <div class="audit-item-title">
          ${ai.position}. ${escapeHtml(ai.itemText)}
          ${isRequired ? '<span class="required-indicator">*</span>' : ''}
        </div>
        ${ai.response !== 'pending' ? `<div class="audit-item-response">${ai.response.toUpperCase()}</div>` : ''}
      </div>
    </div>`;
  }).join('');
  
  $('#audit-detail').innerHTML = `
    <div class="audit-header">
      <div class="audit-title">
        <h2>${escapeHtml(a.title)}</h2>
        <div class="audit-meta">
          <span class="chip">Score: ${getAuditScore(a.id)}%</span>
          <span class="chip">Progress: ${completedItems}/${totalItems}</span>
        </div>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${progressPercent}%"></div>
      </div>
    </div>
    
    <div class="audit-layout">
      <aside class="audit-sidebar">
        <div class="audit-items-list">
          ${listHtml}
        </div>
      </aside>
      <div class="audit-workspace" id="audit-active">
        ${renderActiveAuditItem(active)}
      </div>
    </div>
  `;
}

function renderActiveAuditItem(ai){
  if(!ai) return `<div class="empty">No items.</div>`;
  const finding = DB.findings.find(f=>f.auditItemId===ai.id);
  const helpText = getChecklistItem(ai.checklistItemId)?.helpText || '';
  
  return `
    <div class="audit-item-detail">
      <div class="item-header">
        <h3>${ai.position}. ${escapeHtml(ai.itemText)}</h3>
        ${ai.itemRequired ? '<div class="required-badge">Required</div>' : ''}
      </div>
      
      ${helpText ? `
        <div class="item-help">
          <div class="help-content">${escapeHtml(helpText)}</div>
        </div>
      ` : ''}
      
      <div class="notes-section">
        <label>Notes</label>
        <textarea class="input" data-notes="${ai.id}" placeholder="Observations, measurements, context...">${escapeHtml(ai.notes||'')}</textarea>
      </div>
      
      <div class="evidence-section">
        <label>Evidence</label>
        <input type="file" id="file-${ai.id}" />
        <div class="evidence-list">
          ${ai.evidence.map(ev=>`
            <div class="evidence-item">
              <div class="evidence-name">${escapeHtml(ev.name)}</div>
              <div class="evidence-meta">${Math.round(ev.size/1024)} KB</div>
            </div>
          `).join('') || `<div class="empty">No evidence</div>`}
        </div>
      </div>
      
      ${finding ? `
        <div class="finding-section">
          <div class="finding-card">
            <div class="finding-title">Finding: ${escapeHtml(finding.title)}</div>
            <button class="btn ghost" data-open-findings>View in Findings</button>
          </div>
        </div>
      ` : ''}
      
      <div class="response-section">
        <div class="response-buttons">
          <button class="response-btn pass" data-set-resp="${ai.id}" data-resp="pass">
            <span class="resp-dot dot-pass"></span>
            <span class="response-label">Pass</span>
          </button>
          <button class="response-btn fail" data-set-resp="${ai.id}" data-resp="fail">
            <span class="resp-dot dot-fail"></span>
            <span class="response-label">Fail</span>
          </button>
          <button class="response-btn na" data-set-resp="${ai.id}" data-resp="na">
            <span class="resp-dot dot-na"></span>
            <span class="response-label">N/A</span>
          </button>
        </div>
      </div>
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
