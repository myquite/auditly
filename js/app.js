/* Boot */
loadDB();
renderAll();
setTab(localStorage.getItem('auditly_tab') || 'dash');
