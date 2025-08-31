const STORAGE_KEY = 'auditly_db_v1';
const DEFAULT_WEIGHTS = { low: 1, medium: 3, high: 5 };
let DB = null;

function loadDB(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if(raw){ DB = JSON.parse(raw); return; }
  seedDB();
}

function saveDB(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DB));
  renderAll();
}

function nextId(type){
  DB.seq[type] = (DB.seq[type] || 0) + 1;
  return DB.seq[type];
}

/* ======= seed with EXTRA sample data ======= */
function seedDB(){
  DB = {
    meta: { teamName: 'Acme Safety' },
    weights: { ...DEFAULT_WEIGHTS },
    seq: {},
    users: [
      { id: 1, name: 'Alex Johnson', role: 'owner' },
      { id: 2, name: 'Pat Ramirez', role: 'auditor' },
      { id: 3, name: 'Sam Lee', role: 'viewer' },
    ],
    checklists: [], sections: [], checklistItems: [],
    audits: [], auditItems: [], findings: [], actions: []
  };

  // Checklist 1: Warehouse Safety
  const cl1 = addChecklist('Warehouse Safety', 'Daily walk-through of warehouse areas.');
  const s1 = addSection(cl1.id, 'Fire Safety');
  addItem(cl1.id, s1.id, 'Fire extinguishers accessible', 'Ensure units are visible and unobstructed.', 'high', true);
  addItem(cl1.id, s1.id, 'Exits clear of obstruction', 'Remove stored items from exit paths.', 'high', true);
  addItem(cl1.id, s1.id, 'Exit signs illuminated', 'Verify bulbs and battery backup.', 'medium', true);
  const s2 = addSection(cl1.id, 'PPE');
  addItem(cl1.id, s2.id, 'Gloves available at stations', 'Latex or nitrile, correct sizes.', 'low', false);

  // Checklist 2: Office Safety
  const cl2 = addChecklist('Office Safety', 'Weekly office checklist.');
  const s3 = addSection(cl2.id, 'Ergonomics');
  addItem(cl2.id, s3.id, 'Chairs in good condition', 'No broken parts.', 'medium', true);
  addItem(cl2.id, s3.id, 'Monitors at eye level', 'Adjust stands as needed.', 'low', false);
  const s4 = addSection(cl2.id, 'Electrical');
  addItem(cl2.id, s4.id, 'No daisy-chained power strips', 'Use approved power distribution.', 'high', true);
  addItem(cl2.id, s4.id, 'Cords intact and not frayed', 'Replace damaged cords immediately.', 'medium', true);

  // Checklist 3 (new): Manufacturing Line Safety
  const cl3 = addChecklist('Manufacturing Line Safety', 'Shift start checks for production line.');
  const s5 = addSection(cl3.id, 'Machine Guards');
  addItem(cl3.id, s5.id, 'All guards in place', 'Verify interlocks and physical guards.', 'high', true);
  addItem(cl3.id, s5.id, 'Emergency stops functional', 'Test e-stop at each station.', 'high', true);
  const s6 = addSection(cl3.id, 'Housekeeping');
  addItem(cl3.id, s6.id, 'Floors free of debris', 'Clear chips/spills promptly.', 'medium', true);
  addItem(cl3.id, s6.id, 'Materials stored safely', 'No top-heavy stacks.', 'low', false);

  // Checklist 4 (new): Data Center Safety & Ops
  const cl4 = addChecklist('Data Center Ops & Safety', 'Daily ops check for server rooms.');
  const s7 = addSection(cl4.id, 'Environment');
  addItem(cl4.id, s7.id, 'Temperature within range', 'Per rack sensors within limits.', 'high', true);
  addItem(cl4.id, s7.id, 'Humidity within range', 'Check RH sensors.', 'medium', true);
  const s8 = addSection(cl4.id, 'Power');
  addItem(cl4.id, s8.id, 'UPS alarms clear', 'Review UPS dashboard.', 'high', true);
  addItem(cl4.id, s8.id, 'No loose power cables', 'Secure PDUs and cords.', 'medium', true);

  // Seed Audits (more variety)
  const today = new Date().toISOString().slice(0,10);
  const a1 = startAudit(cl1.id, { title: `Warehouse Daily — ${today}`, assigneeId: 2, status: 'in_progress' });
  const a2 = startAudit(cl2.id, { title: `Office Weekly — ${today}`, assigneeId: 1, status: 'in_progress' });
  const a3 = startAudit(cl3.id, { title: `Manufacturing Shift A — ${today}`, assigneeId: 2, status: 'in_progress' });
  const a4 = startAudit(cl4.id, { title: `Data Center AM — ${today}`, assigneeId: 1, status: 'in_progress' });

  // Prefill some responses to showcase findings & scoring
  const mark = (aid, idx, resp) => {
    const list = DB.auditItems.filter(ai => ai.auditId === aid).sort((a,b)=>a.position-b.position);
    if(list[idx]) setAuditItemResponse(list[idx].id, resp);
  };
  // a1: pass, fail, na
  mark(a1.id, 0, 'pass'); mark(a1.id, 1, 'fail'); mark(a1.id, 2, 'na');
  // a2: a couple passes
  mark(a2.id, 0, 'pass'); mark(a2.id, 1, 'pass');
  // a3: one fail to create finding
  mark(a3.id, 0, 'fail');
  // a4: mix
  mark(a4.id, 0, 'pass'); mark(a4.id, 2, 'pass');

  saveDB();
}

/* CRUD helpers */
function addChecklist(name, description=''){
  const id = nextId('checklist');
  const cl = { id, name, description, version: 1, isActive: true };
  DB.checklists.push(cl); return cl;
}

function addSection(checklistId, title){
  const id = nextId('section');
  const position = DB.sections.filter(s=>s.checklistId===checklistId).length + 1;
  const s = { id, checklistId, title, position };
  DB.sections.push(s); return s;
}

function addItem(checklistId, sectionId, text, helpText='', severity='medium', required=true){
  const id = nextId('item');
  const position = DB.checklistItems.filter(i=>i.checklistId===checklistId).length + 1;
  const it = { id, checklistId, sectionId, text, helpText, severity, required, position };
  DB.checklistItems.push(it); return it;
}

function startAudit(checklistId, { title, scheduledFor=null, dueDate=null, assigneeId=null, status='draft' }={}){
  const id = nextId('audit');
  const audit = { id, checklistId, title: title || 'New Audit', scheduledFor, dueDate, status, assigneeId };
  DB.audits.push(audit);
  const items = DB.checklistItems.filter(i=>i.checklistId===checklistId).sort((a,b)=>a.position-b.position);
  items.forEach(i=>{
    const ai = {
      id: nextId('auditItem'), auditId: id, checklistItemId: i.id,
      itemText: i.text, itemSeverity: i.severity, itemRequired: !!i.required, position: i.position,
      response: 'pending', notes: '', evidence: []
    };
    DB.auditItems.push(ai);
  });
  return audit;
}

function getChecklist(id){ return DB.checklists.find(c=>c.id===id); }
function getChecklistItem(id){ return DB.checklistItems.find(i=>i.id===id); }

function setAuditItemResponse(auditItemId, response){
  const ai = DB.auditItems.find(x=>x.id===auditItemId); if(!ai) return;
  ai.response = response;
  const existing = DB.findings.find(f=>f.auditItemId===auditItemId);
  if(response==='fail'){
    if(!existing){
      DB.findings.push({
        id: nextId('finding'), auditId: ai.auditId, auditItemId: ai.id,
        severity: ai.itemSeverity, title: ai.itemText.slice(0,80),
        description: '', status: 'open',
        assigneeId: DB.audits.find(a=>a.id===ai.auditId)?.assigneeId || null,
        dueDate: null
      });
    } else if(existing.status==='resolved'){
      existing.status = 'open';
    }
  } else {
    if(existing && existing.status==='open'){ existing.status = 'in_progress'; }
  }
}

function addEvidence(auditItemId, file){
  const ai = DB.auditItems.find(x=>x.id===auditItemId);
  if(!ai) return;
  ai.evidence.push({ name:file.name, size:file.size, type:file.type, ts: Date.now() });
}

function getAuditScore(auditId){
  const w = DB.weights || DEFAULT_WEIGHTS;
  const items = DB.auditItems.filter(ai=>ai.auditId===auditId);
  const req = items.filter(i=>i.itemRequired);
  const den = Math.max(1, req.reduce((s,i)=> s + (w[i.itemSeverity]||0), 0));
  const num = items.reduce((s,i)=>{
    const add = (i.response==='pass' || i.response==='na') ? (w[i.itemSeverity]||0) : 0;
    return s + add;
  },0);
  return Math.round(1000 * (num/den))/10;
}
