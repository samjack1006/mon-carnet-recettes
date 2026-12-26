const DB="mon-carnet-recettes", STORE="recipes";
let db, recipes=[], activeCategory="Toutes", selected=new Set(), photosDraft=[];
const $=id=>document.getElementById(id);
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:"id"});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function all(){return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function save(item){return new Promise((resolve,reject)=>{const r=db.transaction(STORE,"readwrite").objectStore(STORE).put(item);r.onsuccess=resolve;r.onerror=()=>reject(r.error)})}
function remove(id){return new Promise((resolve,reject)=>{const r=db.transaction(STORE,"readwrite").objectStore(STORE).delete(id);r.onsuccess=resolve;r.onerror=()=>reject(r.error)})}
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now()+"-"+Math.random();
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2300)}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function imageURL(blob){return blob?URL.createObjectURL(blob):""}
function render(){
 const q=$("search").value.trim().toLocaleLowerCase("fr");
 const cats=["Toutes",...new Set(recipes.map(r=>r.category||"Autres"))];
 $("categories").innerHTML=cats.map(c=>`<button class="chip ${activeCategory===c?"active":""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
 const shown=recipes.filter(r=>(activeCategory==="Toutes"||r.category===activeCategory)&&(!q||[r.name,r.category,r.ingredients,r.steps,r.tags].join(" ").toLocaleLowerCase("fr").includes(q)));
 $("recipeCount").textContent=`${recipes.length} recette${recipes.length>1?"s":""}`;
 $("recipeGrid").innerHTML=shown.map(r=>`<article class="recipe-card" data-open="${r.id}"><div class="recipe-photo">${r.photos?.length?`<img src="${imageURL(r.photos[0])}" alt="">`:"✳"}</div><div class="recipe-info"><h3>${esc(r.name)}</h3><p>${esc(r.category||"Autres")}</p><div class="recipe-meta"><span>${Number(r.servings)||4} personnes</span><span>${r.photos?.length||0} photo(s)</span></div></div></article>`).join("");
 $("empty").classList.toggle("hidden",recipes.length>0);
 if(!recipes.length)$("recipeGrid").innerHTML="";
 $("cartCount").textContent=selected.size;
}
function resetForm(){ $("recipeForm").reset();$("recipeId").value="";$("servings").value=4;photosDraft=[];$("formTitle").textContent="Ajouter une recette"; }
function editRecipe(r){resetForm();$("formTitle").textContent="Modifier la recette";$("recipeId").value=r.id;$("name").value=r.name;$("category").value=r.category;$("servings").value=r.servings;$("ingredients").value=r.ingredients;$("steps").value=r.steps;$("tags").value=r.tags;photosDraft=r.photos||[];$("recipeDialog").showModal()}
function showDetail(r){
 const photo=r.photos?.[0]?`<img class="detail-photo" src="${imageURL(r.photos[0])}" alt="">`:"";
 $("detailContent").innerHTML=`<div class="dialog-head"><span class="eyebrow">${esc(r.category||"RECETTE")}</span><button class="close" data-close="detailDialog">×</button></div>${photo}<h2 class="detail-title">${esc(r.name)}</h2><p class="muted small">${Number(r.servings)||4} personnes · ${esc(r.tags||"")}</p><div class="detail-section"><h3>Ingrédients</h3><ul>${(r.ingredients||"").split("\n").filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join("")||"<li>À compléter</li>"}</ul></div><div class="detail-section"><h3>Préparation</h3><p>${esc(r.steps||"Aucune préparation renseignée.").replace(/\n/g,"<br>")}</p></div><div class="detail-buttons"><button class="primary" id="addShopping" data-id="${r.id}">Ajouter aux courses</button><button class="secondary" id="editCurrent" data-id="${r.id}">Modifier</button><button class="secondary" id="deleteCurrent" data-id="${r.id}">Supprimer</button></div>`;
 $("detailDialog").showModal();
}
function parseIngredients(){let rows=[];for(const id of selected){const r=recipes.find(x=>x.id===id);if(r)(r.ingredients||"").split("\n").map(s=>s.trim()).filter(Boolean).forEach(s=>rows.push(s))}const n=new Map();rows.forEach(x=>n.set(x,(n.get(x)||0)+1));return [...n].map(([x,c])=>c>1?`${x} (×${c})`:x)}
const atHome=new Set();
function toBuy(){return parseIngredients().filter(x=>!atHome.has(x))}
function renderShopping(){
 const choices=recipes.map(r=>`<label class="shopping-recipe"><input type="checkbox" data-select="${r.id}" ${selected.has(r.id)?"checked":""}><span>${esc(r.name)}</span></label>`).join("");
 const list=parseIngredients();
 $("shoppingContent").innerHTML=`<h3 class="detail-section">Choisir les recettes</h3>${choices||'<p class="muted">Ajoutez d’abord des recettes à votre carnet.</p>'}<div class="detail-buttons"><button class="primary" id="sendReminders" ${list.length?"":"disabled"}>Envoyer dans Rappels</button><button class="secondary" id="shareList" ${list.length?"":"disabled"}>Partager la liste</button><button class="secondary" id="copyList" ${list.length?"":"disabled"}>Copier la liste</button><button class="secondary" id="downloadList" ${list.length?"":"disabled"}>Exporter en .txt</button></div><div class="shopping-list"><h3>Ingrédients à acheter</h3>${list.length?`<p class="muted small">Décochez ce que vous avez déjà.</p>${list.map(x=>`<label class="shopping-recipe"><input type="checkbox" data-item="${esc(x)}" ${atHome.has(x)?"":"checked"}><span>${esc(x)}</span></label>`).join("")}`:'<p class="muted">Sélectionnez une ou plusieurs recettes.</p>'}</div>`;
}
async function refresh(){recipes=await all();recipes.sort((a,b)=>b.updated-a.updated);render();if(!$("shoppingView").classList.contains("hidden"))renderShopping()}
function shoppingText(){return toBuy().join("\n")}
function sendReminders(){const t=shoppingText();if(!t){toast("Rien à envoyer");return}location.href="shortcuts://run-shortcut?name="+encodeURIComponent("Courses")+"&input=text&text="+encodeURIComponent(t)}
async function shareList(){const text=shoppingText();if(navigator.share){try{await navigator.share({title:"Ma liste de courses",text})}catch(e){}}else{await navigator.clipboard.writeText(text);toast("Liste copiée. Collez-la dans Rappels.")}}
document.addEventListener("click",async e=>{
 const t=e.target.closest("button,[data-open],[data-cat]");
 if(!t)return;
 if(t.dataset.close){$(t.dataset.close).close();return}
 if(t.id==="addTop"||t.id==="fab"||t.id==="emptyAdd"){resetForm();$("recipeDialog").showModal()}
 if(t.dataset.cat){activeCategory=t.dataset.cat;render()}
 if(t.dataset.open){const r=recipes.find(x=>x.id===t.dataset.open);if(r)showDetail(r)}
 if(t.id==="addShopping"){selected.add(t.dataset.id);$("detailDialog").close();render();renderShopping();$("recipesView").classList.add("hidden");$("shoppingView").classList.remove("hidden");document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x.dataset.view==="shopping"))}
 if(t.id==="editCurrent"){const r=recipes.find(x=>x.id===t.dataset.id);$("detailDialog").close();editRecipe(r)}
 if(t.id==="deleteCurrent"){if(confirm("Supprimer cette recette ?")){await remove(t.dataset.id);selected.delete(t.dataset.id);$("detailDialog").close();await refresh();toast("Recette supprimée")}}
 if(t.id==="sendReminders")sendReminders();
 if(t.id==="shareList")shareList();
 if(t.id==="copyList"){await navigator.clipboard.writeText(shoppingText());toast("Liste copiée")}
 if(t.id==="downloadList"){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([shoppingText()],{type:"text/plain"}));a.download="liste-de-courses.txt";a.click();URL.revokeObjectURL(a.href)}
});
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));$("recipesView").classList.toggle("hidden",b.dataset.view!=="recipes");$("shoppingView").classList.toggle("hidden",b.dataset.view!=="shopping");if(b.dataset.view==="shopping")renderShopping()}));
$("search").addEventListener("input",render);
$("shoppingContent").addEventListener("change",e=>{if(e.target.dataset.item){e.target.checked?atHome.delete(e.target.dataset.item):atHome.add(e.target.dataset.item)}if(e.target.dataset.select){e.target.checked?selected.add(e.target.dataset.select):selected.delete(e.target.dataset.select);renderShopping();$("cartCount").textContent=selected.size}});
$("recipeForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const id=$("recipeId").value||uid(), old=recipes.find(r=>r.id===id);
 const chosen=[...$("photo").files].filter(f=>f.type.startsWith("image/"));
 const photos=[...photosDraft,...chosen.map(f=>f.slice(0,f.size,f.type))];
 await save({id,name:$("name").value.trim(),category:$("category").value,servings:Number($("servings").value)||4,ingredients:$("ingredients").value,steps:$("steps").value,tags:$("tags").value,photos,updated:Date.now()});
 $("recipeDialog").close();await refresh();toast(old?"Recette modifiée":"Recette enregistrée");
});
$("photo").addEventListener("change",e=>{$("photoNote").textContent=`${e.target.files.length} photo(s) sélectionnée(s).`});
document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("search").focus()}});
(async()=>{db=await openDB();await refresh();if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});})();
