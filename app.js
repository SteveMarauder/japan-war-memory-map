'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const colors={'遺構':'#ad6148','紀念館':'#47728c','紀念地':'#67835c'};
const typeNames={'遺構':'戰爭遺構','紀念館':'資料館','紀念地':'紀念地'};
const typeClass={'遺構':'ruins','紀念館':'museum','紀念地':'memory'};
const icons={ruins:'<path d="M5 20V7l6-3 8 3v13M3 20h18M8 9h2m4 0h2M8 13h2m4 0h2M10 20v-4h4v4"/>',museum:'<path d="m3 8 9-5 9 5M4 10h16M6 10v9m6-9v9m6-9v9M3 21h18"/>',memory:'<path d="M12 3v18M7 8c0-3 5-5 5-5s5 2 5 5-5 6-5 6-5-3-5-6M5 21h14"/>',save:'<path d="M6 3h12v18l-6-4-6 4z"/>'};
const svg=key=>`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[key]||icons.ruins}</svg>`;
let sites=[],filtered=[],map,markers,land,streets,labels,selected=null,saveOnly=false,type='',timer;
let saved=new Set();try{saved=new Set(JSON.parse(localStorage.getItem('memory-atlas-saved')||'[]'));}catch{}
const isMobile=()=>matchMedia('(max-width:800px)').matches;
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('show'),2400);}
function updateSaveCount(){$('#saved-count').textContent=sites.filter(s=>saved.has(s.id)).length;}
function themes(s){const t=`${s.name} ${s.summary} ${(s.tags||[]).join(' ')}`;return [/[原被]爆|空襲|彈痕|戰災/.test(t)&&'原爆與空襲',/地下壕|掩體|防空|通信|無線|司令部/.test(t)&&'地下壕與防禦',/軍需|工廠|航空|特攻|動員|勞動|戰俘|研究所/.test(t)&&'軍需與動員',/紀念|慰靈|追悼|傳承|戰後|資料館|美術館/.test(t)&&'戰後記憶'].filter(Boolean);}
function persist(){try{localStorage.setItem('memory-atlas-saved',JSON.stringify([...saved]));}catch{toast('目前瀏覽器無法保存收藏；本次瀏覽仍可使用。');}}
function toggleSave(id){if(saved.has(id)){saved.delete(id);toast('已移除收藏');}else{saved.add(id);toast('已加入我的收藏');}persist();updateSaveCount();if(saveOnly)filter();else renderList();if(selected?.id===id){const b=$('#save-place');b.classList.toggle('saved',saved.has(id));b.setAttribute('aria-pressed',String(saved.has(id)));b.setAttribute('aria-label',saved.has(id)?'移除此地點收藏':'收藏此地點');}}
function featureVisibility(){$('#featured').hidden=!!selected||saveOnly||filtered.length!==sites.length||!sites.some(s=>s.id==='genbaku-dome');}
function filter(){const q=$('#search').value.trim().toLocaleLowerCase();const region=$('#region').value;const theme=$('#theme').value;
 filtered=sites.filter(s=>(!type||s.type===type)&&(!region||s.region===region)&&(!theme||themes(s).includes(theme))&&(!saveOnly||saved.has(s.id))&&(!q||`${s.name} ${s.ja} ${s.prefecture} ${s.city} ${s.summary} ${(s.tags||[]).join(' ')}`.toLocaleLowerCase().includes(q)));
 $('#results-count').textContent=`${saveOnly?'我的收藏':'探索地點'} · ${filtered.length} 處`;
 const active=!!(q||region||theme||type);$('#clear-filters').hidden=!active;$('#sort-label').hidden=active;
 renderList();renderMarkers();featureVisibility();
 if(selected&&!filtered.some(s=>s.id===selected.id))closeDetail();
 if(region){$('#map-title').textContent=region;fitFiltered();}else{$('#map-title').textContent='日本全景';}
}
function renderList(){const p=$('#places');if(!filtered.length){p.innerHTML=`<div class="empty"><strong>${saveOnly?'還沒有符合條件的收藏':'沒有符合的地點'}</strong>${saveOnly?'選取地點後，按照片上的書籤即可收藏。':'試著更換關鍵字，或清除地區與類型篩選。'}</div>`;return;}
 p.innerHTML=filtered.map(s=>`<button class="place-card${selected?.id===s.id?' selected':''}" data-id="${esc(s.id)}" aria-label="${esc(s.name)}，${esc(s.prefecture)}${esc(s.city)}，${esc(typeNames[s.type])}"><span class="card-photo"><img src="${esc(s.photo.src)}" alt="${esc(s.photo.alt||s.name)}" loading="lazy" width="76" height="70">${s.photo.kind&&s.photo.kind!=='現地照片'?`<small>${esc(s.photo.kind)}</small>`:''}</span><span class="text"><span class="location">${esc(s.prefecture)} · ${esc(s.city)}</span><h2>${esc(s.name)}</h2><span class="meta"><i class="dot ${typeClass[s.type]}"></i>${typeNames[s.type]}${s.status?` · ${esc(s.status)}`:''}</span></span>${saved.has(s.id)?'<span class="bookmark" aria-label="已收藏">▣</span>':''}</button>`).join('');
 p.querySelectorAll('[data-id]').forEach(b=>b.addEventListener('click',()=>selectSite(b.dataset.id)));
}
function renderMarkers(){if(!map||!markers)return;markers.clearLayers();const groups=new Map();const size=map.getZoom()<8?43:33;
 for(const s of filtered){const p=map.project([s.lat,s.lng]);const key=`${Math.round(p.x/size)}:${Math.round(p.y/size)}`;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(s);}
 for(const group of groups.values()){
  if(group.length>1&&!group.some(s=>s.id===selected?.id)){
   const lat=group.reduce((a,s)=>a+s.lat,0)/group.length,lng=group.reduce((a,s)=>a+s.lng,0)/group.length;
   L.marker([lat,lng],{icon:L.divIcon({className:'site-marker',html:`<span class="cluster">${group.length}</span>`,iconSize:[35,35],iconAnchor:[17,17]}),title:`${group.length} 個歷史地點，點選展開`,keyboard:true}).on('click',()=>map.fitBounds(L.latLngBounds(group.map(s=>[s.lat,s.lng])),{padding:[65,65],maxZoom:14})).addTo(markers);
  }else{for(const s of group){L.marker([s.lat,s.lng],{icon:L.divIcon({className:`site-marker${selected?.id===s.id?' is-selected':''}`,html:`<span class="pin" style="--pin:${colors[s.type]}">${svg(typeClass[s.type])}</span>`,iconSize:[25,25],iconAnchor:[12,12]}),title:`${s.name}（${typeNames[s.type]}）`,keyboard:true,zIndexOffset:selected?.id===s.id?1000:0}).bindTooltip(esc(s.name),{direction:'top',offset:[0,-12]}).on('click',()=>selectSite(s.id)).addTo(markers);}}
 }
}
function overview(){if(!map)return;closeDetail();map.fitBounds([[25.7,126.0],[45.6,146.0]],{paddingTopLeft:[50,85],paddingBottomRight:isMobile()?[45,115]:[70,80],animate:false});$('#map-title').textContent='日本全景';}
function fitFiltered(){if(filtered.length&&map)map.fitBounds(L.latLngBounds(filtered.map(s=>[s.lat,s.lng])),{paddingTopLeft:[60,95],paddingBottomRight:[60,90],maxZoom:10});}
function closeDetail(update=true){selected=null;$('#detail').hidden=true;featureVisibility();if(update)history.replaceState(null,'',location.pathname+location.search);renderList();renderMarkers();}
function selectSite(id,move=true){const s=sites.find(s=>s.id===id);if(!s)return;selected=s;const d=$('#detail');$('#featured').hidden=true;
 const alert=/休館|休壕|暫停|預約|施工|修復|非自由|限定|季節/.test(s.access);
 d.innerHTML=`<div class="detail-image"><img src="${esc(s.photo.src)}" alt="${esc(s.photo.alt||s.name)}" width="365" height="210"><div class="detail-controls"><button class="circle-button${saved.has(s.id)?' saved':''}" id="save-place" aria-label="${saved.has(s.id)?'移除此地點收藏':'收藏此地點'}" aria-pressed="${saved.has(s.id)}">${svg('save')}</button><button class="circle-button" id="close-detail" aria-label="關閉地點詳情">×</button></div></div><div class="detail-content"><div class="detail-location"><i class="dot ${typeClass[s.type]}"></i>${esc(s.prefecture)} · ${esc(s.city)}<span>／ ${typeNames[s.type]}</span></div><h2 tabindex="-1" id="detail-title">${esc(s.name)}</h2><p class="japanese" lang="ja">${esc(s.ja)}</p><div class="detail-tags">${(s.tags?.length?s.tags:themes(s)).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div><p class="detail-summary">${esc(s.summary)}</p><dl class="detail-facts"><div><dt>歷史時段</dt><dd>${esc(s.period)}</dd></div><div><dt>現存型態</dt><dd>${esc(s.remains)}</dd></div><div><dt>地圖定位</dt><dd>${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}<br>${esc(s.coordinateNote||'概略位置，非入口導航點')}</dd></div></dl><div class="access-note${alert?' alert':''}"><strong>參訪提醒</strong><br>${esc(s.access)}</div><h3>史料與查核依據</h3><ul class="source-list">${s.sources.map(r=>`<li><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)}</a></li>`).join('')}</ul><span class="checked">線上資料檢視：2026-12-05 · 非現地勘查</span><div class="detail-actions"><a class="primary-link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.ja+' '+s.city)}" target="_blank" rel="noopener">在 Google 地圖查看</a><button id="share-place" class="secondary-button">複製地點連結</button></div><p class="photo-credit">照片：${esc(s.photo.caption||s.photo.alt||s.name)}<br>${esc(s.photo.author)} · <a href="${esc(s.photo.licenseUrl||s.photo.page)}" target="_blank" rel="noopener">${esc(s.photo.license)}</a> · <a href="${esc(s.photo.page)}" target="_blank" rel="noopener">原始檔案</a>${s.photo.date?`<br>影像日期：${esc(s.photo.date)}`:''}<br>影像以版面比例裁切；不代表今日開放狀態。</p></div>`;
 d.querySelector('.detail-image').insertAdjacentHTML('beforeend',`<span class="photo-kind">${esc(s.photo.kind||'現地照片')}</span>`);
 if(s.photo.kind==='官方照片連結')d.querySelector('.detail-image').insertAdjacentHTML('beforeend',`<a class="official-photo" href="${esc(s.photo.page)}" target="_blank" rel="noopener">開啟官方實景照片</a>`);
 d.hidden=false;d.scrollTop=0;$('.sidebar').classList.remove('mobile-open');$('#mobile-list').textContent='查看地點清單';
 $('#close-detail').addEventListener('click',()=>{closeDetail();$('#reset-map').focus();});$('#save-place').addEventListener('click',()=>toggleSave(id));
 $('#share-place').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);toast('已複製這個地點的連結');}catch{toast('可複製瀏覽器網址，分享這個地點。');}});
 history.replaceState(null,'',`${location.pathname}${location.search}#site=${encodeURIComponent(id)}`);
 renderList();renderMarkers();
 if(move&&map){const z=Math.max(map.getZoom(),9);map.setView([s.lat,s.lng],z,{animate:false});if(!isMobile())map.panBy([Math.min(185,map.getSize().x*.25),0],{animate:false});}
 $('#detail-title').focus({preventScroll:true});
}
function setupMap(geo){map=L.map('map',{zoomControl:false,minZoom:4,maxZoom:18,attributionControl:true,zoomSnap:.25,scrollWheelZoom:true,preferCanvas:true});
 map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
 land=L.geoJSON(geo,{style:f=>({color:f.properties.name==='Japan'?'#b6c6af':'#c9d2c4',weight:.7,fillColor:f.properties.name==='Japan'?'#f2f4e9':'#e5eade',fillOpacity:1}),interactive:false}).addTo(map);
 land.getAttribution=()=>'<a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener">Natural Earth</a>';
 map.attributionControl.addAttribution(land.getAttribution());
 labels=L.layerGroup();const r=[['北海道',43.7,143],['東北',39.4,142],['關東',36.1,141.7],['中部',37.3,137.4],['近畿',35.9,135.8],['中國',35.3,132.0],['四國',33.7,133.5],['九州',32.4,130.1],['沖繩',26.7,128.2]];
 r.forEach(([t,lat,lng])=>L.marker([lat,lng],{icon:L.divIcon({className:'region-label',html:esc(t),iconSize:[55,20],iconAnchor:[20,10]}),interactive:false,keyboard:false}).addTo(labels));labels.addTo(map);
 markers=L.layerGroup().addTo(map);map.on('zoomend',renderMarkers);
 L.control.scale({imperial:false,position:'bottomleft'}).addTo(map);overview();
 streets=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'});
 let tileErrors=0;streets.on('tileerror',()=>{if(++tileErrors===3)toast('街道圖暫時無法載入，可切回地形圖。');});
 $('#street').addEventListener('click',()=>{const active=map.hasLayer(streets);if(active){map.removeLayer(streets);land.addTo(map);labels.addTo(map);}else{map.removeLayer(land);map.removeLayer(labels);streets.addTo(map);tileErrors=0;}$('#street').setAttribute('aria-pressed',String(!active));$('.ocean-label').style.display=active?'':'none';});
 $('#zoom-in').addEventListener('click',()=>map.zoomIn());$('#zoom-out').addEventListener('click',()=>map.zoomOut());$('#reset-map').addEventListener('click',overview);
}
function showAbout(){const d=$('#about');if(!d.open)d.showModal();}
document.querySelectorAll('[data-about]').forEach(b=>b.addEventListener('click',showAbout));$('#close-about').addEventListener('click',()=>$('#about').close());$('#about').addEventListener('click',e=>{if(e.target===$('#about')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
$('#search').addEventListener('input',filter);$('#region').addEventListener('change',filter);$('#theme').addEventListener('change',()=>{filter();fitFiltered();});
document.querySelectorAll('[data-type]').forEach(b=>b.addEventListener('click',()=>{type=b.dataset.type;document.querySelectorAll('[data-type]').forEach(x=>x.classList.toggle('active',x===b));filter();}));
$('#clear-filters').addEventListener('click',()=>{$('#search').value='';$('#region').value='';$('#theme').value='';type='';document.querySelectorAll('[data-type]').forEach(x=>x.classList.toggle('active',x.dataset.type===''));filter();overview();});
function mode(isSaved){saveOnly=isSaved;$('#saved').classList.toggle('active',isSaved);$('#explore').classList.toggle('active',!isSaved);filter();if(isMobile()){closeDetail();$('.sidebar').classList.add('mobile-open');$('#mobile-list').textContent='返回地圖';}}
$('#saved').addEventListener('click',()=>mode(true));$('#explore').addEventListener('click',()=>mode(false));$('#mobile-list').addEventListener('click',()=>{const open=$('.sidebar').classList.toggle('mobile-open');$('#mobile-list').textContent=open?'返回地圖':'查看地點清單';if(open)closeDetail();});
$('#featured').addEventListener('click',()=>selectSite('genbaku-dome'));
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&!$('#about').open){e.preventDefault();if(isMobile())$('.sidebar').classList.add('mobile-open');$('#search').focus();}if(e.key==='Escape'&&!$('#about').open){if(selected)closeDetail();$('.sidebar').classList.remove('mobile-open');$('#mobile-list').textContent='查看地點清單';}});
window.addEventListener('hashchange',()=>{const id=new URLSearchParams(location.hash.slice(1)).get('site');if(id)selectSite(id);else closeDetail(false);});
$('#download').addEventListener('click',()=>{const rows=[['ID','中文名稱','日文名稱','地區','都道府縣','市町村','類型','緯度','經度','簡介','歷史時段','現存型態','參訪提醒','座標說明','查核日期','史料來源','照片作者','照片授權','照片來源'],...sites.map(s=>[s.id,s.name,s.ja,s.region,s.prefecture,s.city,s.type,s.lat,s.lng,s.summary,s.period,s.remains,s.access,s.coordinateNote,'2026-12-05',s.sources.map(r=>r.url).join(' | '),s.photo.author,s.photo.license,s.photo.page])];const csv='\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='日本二戰歷史地景_2026-12-05.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});
async function init(){const targetId=new URLSearchParams(location.hash.slice(1)).get('site');try{const responses=await Promise.all([fetch('./data/sites.json'),fetch('./data/land.json')]);if(responses.some(r=>!r.ok))throw Error('Data unavailable');const [s,geo]=await Promise.all(responses.map(r=>r.json()));sites=s.sort((a,b)=>b.lat-a.lat);filtered=sites;
 const regions=['北海道','東北','關東','中部','近畿','中國','四國','九州','沖繩'];$('#region').insertAdjacentHTML('beforeend',regions.filter(r=>sites.some(s=>s.region===r)).map(r=>`<option>${r}</option>`).join(''));
 $('#inventory-label').textContent=`首批收錄 ${sites.length} 處 · 附查核來源`;
 const sourceCount=new Set(sites.flatMap(s=>s.sources.map(r=>r.url))).size;$('#about-stats').innerHTML=`<div><strong>${sites.length}</strong><span>查核地點</span></div><div><strong>${sourceCount}</strong><span>原始資料連結</span></div><div><strong>${new Set(sites.map(s=>s.prefecture)).size}</strong><span>都道府縣</span></div>`;
 $('#credits').innerHTML='<ul>'+sites.map(s=>`<li><strong>${esc(s.name)}</strong>：${esc(s.photo.author)} · <a href="${esc(s.photo.licenseUrl||s.photo.page)}" target="_blank" rel="noopener">${esc(s.photo.license)}</a> · <a href="${esc(s.photo.page)}" target="_blank" rel="noopener">照片來源與完整授權資訊</a></li>`).join('')+'</ul>';
 if(window.L)setupMap(geo);else{$('#map').innerHTML='<p class="empty">地圖程式未能載入，請重新整理。你仍可透過地點清單閱讀資料。</p>';}
 updateSaveCount();filter();const featured=sites.find(s=>s.id==='genbaku-dome');if(featured){$('#featured-image').src=featured.photo.src;$('#featured').hidden=false;}
 if(targetId&&sites.some(s=>s.id===targetId))selectSite(targetId);
 }catch(e){console.error(e);$('#results-count').textContent='資料載入失敗';$('#places').innerHTML='<p class="empty">無法載入地點資料，請檢查網路並重新整理。若由本機開啟，請使用專案隨附的本機伺服器。</p>';}}
init();
