/* Events */
document.addEventListener('click', (e)=>{
  const el = e.target.closest('[data-tab],[data-nav],[data-edit-checklist],[data-delete-checklist],[data-add-section],[data-save-cl],[data-add-item],[data-delete-section],[data-delete-item],[data-start-audit],[data-open-audit],[data-open-item],[data-set-resp],[data-open-findings],[data-goto-audit-item],[data-create-action],[data-delete-action]');
  if(!el) return;
  if(el.dataset.tab){ setTab(el.dataset.tab); return; }
  if(el.dataset.nav){ setTab(el.dataset.nav); return; }
  
  // Handle breadcrumb navigation
  if(el.classList.contains('breadcrumb-item') && el.classList.contains('click')) {
    if(el.dataset.nav) {
      setTab(el.dataset.nav);
      return;
    }
  }

  if(el.id === 'btn-add-checklist' || el.id === 'btn-add-checklist-inline'){
    const name = $('#new-checklist-name').value.trim();
    if(!name) return;
    const cl = addChecklist(name);
    saveDB();
    $('#new-checklist-name').value='';
    renderChecklistEditor(cl.id);
    return;
  }
  if(el.dataset.editChecklist){ renderChecklistEditor(Number(el.dataset.editChecklist)); return; }
  if(el.dataset.deleteChecklist){
    const id = Number(el.dataset.deleteChecklist);
    if(!confirm('Delete checklist and its sections/items?')) return;
    DB.checklists = DB.checklists.filter(c=>c.id!==id);
    DB.sections = DB.sections.filter(s=>s.checklistId!==id);
    DB.checklistItems = DB.checklistItems.filter(i=>i.checklistId!==id);
    saveDB(); return;
  }
  if(el.dataset.addSection){
    const id = Number(el.dataset.addSection);
    const title = $('#new-section-title').value.trim();
    if(!title) return;
    addSection(id, title); $('#new-section-title').value='';
    saveDB(); renderChecklistEditor(id); return;
  }
  if(el.dataset.saveCl){
    const id = Number(el.dataset.saveCl);
    const cl = DB.checklists.find(c=>c.id===id);
    if(cl){
      cl.name = $('#cl-name').value.trim() || cl.name;
      cl.description = $('#cl-desc').value.trim();
      saveDB(); renderChecklists();
    }
    return;
  }
  if(el.dataset.addItem){
    const sid = Number(el.dataset.addItem);
    const s = DB.sections.find(x=>x.id===sid); if(!s) return;
    const text = document.querySelector(`[data-item-text="${sid}"]`).value.trim();
    if(!text) return;
    const help = document.querySelector(`[data-item-help="${sid}"]`).value.trim();
    const sev = document.querySelector(`[data-item-sev="${sid}"]`).value;
    const req = document.querySelector(`[data-item-req="${sid}"]`).value === 'true';
    addItem(s.checklistId, sid, text, help, sev, req);
    document.querySelector(`[data-item-text="${sid}"]`).value='';
    document.querySelector(`[data-item-help="${sid}"]`).value='';
    document.querySelector(`[data-item-sev="${sid}"]`).value='medium';
    document.querySelector(`[data-item-req="${sid}"]`).value='true';
    saveDB(); renderChecklistEditor(s.checklistId); return;
  }
  if(el.dataset.deleteSection){
    const sid = Number(el.dataset.deleteSection);
    const s = DB.sections.find(x=>x.id===sid); if(!s) return;
    if(!confirm('Delete section and its items?')) return;
    DB.sections = DB.sections.filter(x=>x.id!==sid);
    DB.checklistItems = DB.checklistItems.filter(i=>i.sectionId!==sid);
    saveDB(); renderChecklistEditor(s.checklistId); return;
  }
  if(el.dataset.deleteItem){
    const iid = Number(el.dataset.deleteItem);
    const i = DB.checklistItems.find(x=>x.id===iid); if(!i) return;
    DB.checklistItems = DB.checklistItems.filter(x=>x.id!==iid);
    DB.checklistItems.filter(x=>x.checklistId===i.checklistId).sort((a,b)=>a.position-b.position).forEach((x,idx)=>x.position=idx+1);
    saveDB(); renderChecklistEditor(i.checklistId); return;
  }
  if(el.dataset.startAudit){
    const cid = Number(el.dataset.startAudit);
    const title = prompt('Audit title?', `Audit — ${getChecklist(cid)?.name || ''} — ${new Date().toLocaleDateString()}`);
    if(!title) return;
    const a = startAudit(cid, { title, assigneeId: DB.users[1]?.id || null, status:'in_progress' });
    saveDB(); setTab('audits'); renderAuditDetail(a.id); renderAuditsList(); return;
  }
  if(el.dataset.openAudit){ 
    setTab('audits'); 
    renderAuditDetail(Number(el.dataset.openAudit)); 
    renderAuditsList(); // Re-render to highlight active audit
    return; 
  }
  if(el.dataset.openItem){
    const itemId = Number(el.dataset.openItem);
    const ai = DB.auditItems.find(x=>x.id===itemId); if(!ai) return;
    renderAuditDetail(ai.auditId, itemId);
    return;
  }
  if(el.dataset.setResp){
    const id = Number(el.dataset.setResp); const resp = el.dataset.resp;
    
    // Save any pending notes before setting response
    const notesElement = document.querySelector(`[data-notes="${id}"]`);
    if (notesElement) {
      const ai = DB.auditItems.find(x=>x.id===id);
      if (ai) {
        ai.notes = notesElement.value;
      }
    }
    
    setAuditItemResponse(id, resp); saveDB();
    const ai = DB.auditItems.find(x=>x.id===id);
    
    // Get all items in this audit, sorted by position
    const items = DB.auditItems.filter(item => item.auditId === ai.auditId).sort((a,b) => a.position - b.position);
    const currentIndex = items.findIndex(item => item.id === id);
    
    // Find the next pending item, or the next item if all are completed
    let nextItemId = null;
    if (currentIndex < items.length - 1) {
      // Look for next pending item
      for (let i = currentIndex + 1; i < items.length; i++) {
        if (items[i].response === 'pending') {
          nextItemId = items[i].id;
          break;
        }
      }
      // If no pending items found, go to next item
      if (!nextItemId) {
        nextItemId = items[currentIndex + 1].id;
      }
    }
    
    renderAuditDetail(ai.auditId, nextItemId);
    return;
  }
  if(el.dataset.openFindings){ setTab('findings'); return; }
  if(el.dataset.gotoAuditItem){
    const ai = DB.auditItems.find(x=>x.id===Number(el.dataset.gotoAuditItem)); if(!ai) return;
    setTab('audits'); renderAuditDetail(ai.auditId); renderAuditsList(); return;
  }
  if(el.dataset.createAction){
    const f = DB.findings.find(x=>x.id===Number(el.dataset.createAction)); if(!f) return;
    const id = nextId('action');
    DB.actions.push({ id, findingId: f.id, auditId: f.auditId, title:`Action for: ${f.title}`, description:'', status:'open', priority:'medium', ownerId:f.assigneeId||null, dueDate:f.dueDate||null });
    saveDB(); setTab('actions'); return;
  }
  if(el.dataset.deleteAction){
    DB.actions = DB.actions.filter(a=>a.id!==Number(el.dataset.deleteAction));
    saveDB(); renderActions(); return;
  }
});

document.addEventListener('change', (e)=>{
  const t = e.target;
  if(t.matches('[data-notes]')){
    const id = Number(t.dataset.notes); const ai = DB.auditItems.find(x=>x.id===id);
    if(ai){ ai.notes = t.value; saveDB(); }
  }
  if(t.matches('input[type="file"][id^="file-"]')){
    const id = Number(t.id.split('-')[1]);
    if(t.files && t.files[0]){ addEvidence(id, t.files[0]); saveDB(); const ai = DB.auditItems.find(x=>x.id===id); $('#audit-active').innerHTML = renderActiveAuditItem(ai); }
  }
  if(t.matches('[data-finding-status]')){
    const id = Number(t.dataset.findingStatus); const f = DB.findings.find(x=>x.id===id); if(f){ f.status = t.value; saveDB(); }
  }
  if(t.matches('[data-finding-assignee]')){
    const id = Number(t.dataset.findingAssignee); const f = DB.findings.find(x=>x.id===id); if(f){ f.assigneeId = t.value ? Number(t.value) : null; saveDB(); }
  }
  if(t.matches('[data-finding-due]')){
    const id = Number(t.dataset.findingDue); const f = DB.findings.find(x=>x.id===id); if(f){ f.dueDate = t.value || null; saveDB(); }
  }
  if(t.matches('[data-action-status]')){
    const id = Number(t.dataset.actionStatus); const a = DB.actions.find(x=>x.id===id); if(a){ a.status = t.value; saveDB(); }
  }
  if(t.matches('[data-action-owner]')){
    const id = Number(t.dataset.actionOwner); const a = DB.actions.find(x=>x.id===id); if(a){ a.ownerId = t.value ? Number(t.value) : null; saveDB(); }
  }
  if(t.matches('[data-action-priority]')){
    const id = Number(t.dataset.actionPriority); const a = DB.actions.find(x=>x.id===id); if(a){ a.priority = t.value; saveDB(); }
  }
  if(t.matches('[data-action-due]')){
    const id = Number(t.dataset.actionDue); const a = DB.actions.find(x=>x.id===id); if(a){ a.dueDate = t.value || null; saveDB(); }
  }
});

/* Settings buttons */
document.addEventListener('click', (e)=>{
  if(e.target.id==='btn-reset'){
    if(confirm('This will erase local data and reseed the demo. Continue?')){
      localStorage.removeItem(STORAGE_KEY);
      loadDB(); renderAll(); setTab('dash');
    }
  }
  if(e.target.id==='btn-export'){
    const blob = new Blob([JSON.stringify(DB, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href:url, download:'auditly-export.json' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 500);
  }
  if(e.target.id==='btn-import'){ $('#import-file').click(); }
  if(e.target.id==='btn-save-weights'){
    DB.weights.low = Number($('#w-low').value || 1);
    DB.weights.medium = Number($('#w-med').value || 3);
    DB.weights.high = Number($('#w-high').value || 5);
    saveDB(); alert('Weights saved.');
  }
});

$('#import-file').addEventListener('change', async (e)=>{
  const f = e.target.files?.[0]; if(!f) return;
  const text = await f.text();
  try{
    const data = JSON.parse(text);
    if(!data || !data.checklists || !data.audits) throw new Error('Invalid structure');
    DB = data; saveDB(); setTab('dash');
  }catch(err){
    alert('Could not import: ' + err.message);
  }finally{
    e.target.value = '';
  }
});
