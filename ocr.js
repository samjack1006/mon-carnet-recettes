// Lecture du texte d'une photo, directement sur l'appareil (Tesseract.js)
let tesseractReady = null;
function loadTesseract() {
  if (!tesseractReady) tesseractReady = new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
    s.onload = ok;
    s.onerror = () => { tesseractReady = null; s.remove(); ko(new Error("connexion internet nécessaire")); };
    document.head.appendChild(s);
  });
  return tesseractReady;
}
async function shrink(file) {
  const img = new Image(), url = URL.createObjectURL(file);
  img.src = url; await img.decode();
  const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = img.naturalWidth * k; c.height = img.naturalHeight * k;
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return c;
}
let ocrRun = 0;
function resetOCR() { ocrRun++; $("ocrPhoto").value = ""; $("ocrText").value = ""; $("ocrStatus").textContent = ""; $("ocrResult").classList.add("hidden"); }
$("recipeDialog").addEventListener("close", resetOCR);
$("ocrPhoto").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  const run = ++ocrRun, say = m => { if (run === ocrRun) $("ocrStatus").textContent = m; };
  let worker;
  try {
    say("Préparation… (plus long la première fois)");
    await loadTesseract();
    worker = await Tesseract.createWorker("fra", 1, { logger: m => { if (m.status === "recognizing text") say(`Lecture : ${Math.round(m.progress * 100)} %`); } });
    const { data } = await worker.recognize(await shrink(file));
    if (run !== ocrRun) return;
    $("ocrText").value = data.text.trim();
    $("ocrResult").classList.remove("hidden");
    say(data.text.trim() ? "Corrigez le texte, gardez une partie, puis ajoutez-la." : "Aucun texte reconnu. Essayez une photo plus nette.");
  } catch (err) { say("Lecture impossible : " + (err.message || err)); }
  finally { if (worker) await worker.terminate(); }
});
function insertOCR(target) {
  const box = $("ocrText");
  const part = (box.value.slice(box.selectionStart, box.selectionEnd) || box.value).trim();
  if (!part) return;
  $(target).value = [$(target).value.trim(), part].filter(Boolean).join("\n");
  $("ocrStatus").textContent = target === "ingredients" ? "Ajouté aux ingrédients." : "Ajouté à la préparation.";
}
$("ocrToIngredients").addEventListener("click", () => insertOCR("ingredients"));
$("ocrToSteps").addEventListener("click", () => insertOCR("steps"));
