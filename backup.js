// Sauvegarde et restauration (utilise db, all, refresh, toast et $ de app.js)
let backupFile = null;
const toDataURL = blob => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ko(r.error); r.readAsDataURL(blob); });
const status = msg => { $("backupStatus").textContent = msg; };

$("prepareBackup").addEventListener("click", async () => {
  try {
    status("Préparation en cours…");
    const list = await all();
    if (!list.length) { status("Aucune recette à sauvegarder ici."); return; }
    const parts = ['{"app":"mon-carnet-recettes","version":1,"recipes":['];
    let photoCount = 0;
    for (let i = 0; i < list.length; i++) {
      const photos = [];
      for (const p of list[i].photos || []) photos.push(await toDataURL(p));
      photoCount += photos.length;
      parts.push((i ? "," : "") + JSON.stringify({ ...list[i], photos }));
    }
    parts.push("]}");
    const name = "carnet-recettes-" + new Date().toISOString().slice(0, 10) + ".json";
    backupFile = new File(parts, name, { type: "application/json" });
    $("saveBackup").classList.remove("hidden");
    status(`Prêt : ${list.length} recette(s), ${photoCount} photo(s). Touchez « Enregistrer le fichier ».`);
  } catch (e) { status("La sauvegarde a échoué : " + e.message); }
});

$("saveBackup").addEventListener("click", async () => {
  if (navigator.canShare && navigator.canShare({ files: [backupFile] })) {
    try { await navigator.share({ files: [backupFile] }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(backupFile);
  a.download = backupFile.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
});

$("restoreFile").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    status("Lecture du fichier…");
    const data = JSON.parse(await file.text());
    if (data.app !== "mon-carnet-recettes" || !Array.isArray(data.recipes)) throw new Error("ce n'est pas une sauvegarde de ce carnet");
    const current = new Map((await all()).map(r => [r.id, r]));
    const toWrite = [];
    for (const r of data.recipes) {
      if (!/^[\w.-]+$/.test(r.id) || typeof r.name !== "string") throw new Error("fichier abîmé");
      const old = current.get(r.id);
      if (old && old.updated >= r.updated) continue; // on garde la version de l'appareil
      const photos = [];
      for (const p of r.photos || []) {
        if (!String(p).startsWith("data:")) throw new Error("photo illisible");
        photos.push(await (await fetch(p)).blob());
      }
      toWrite.push({ ...r, photos });
    }
    // Une seule transaction : tout est écrit, ou rien
    await new Promise((ok, ko) => {
      const tx = db.transaction(STORE, "readwrite");
      toWrite.forEach(r => tx.objectStore(STORE).put(r));
      tx.oncomplete = ok; tx.onabort = () => ko(tx.error);
    });
    await refresh();
    status(`Restauration terminée : ${toWrite.length} recette(s) ajoutée(s) ou mise(s) à jour.`);
  } catch (err) { status("Rien n'a été modifié : " + err.message); }
  e.target.value = "";
});
