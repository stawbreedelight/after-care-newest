/* MID VANILLA DASHBOARD V2 — authentication, relationship display, saved avatar */
import {auth} from '../date-planner/firebase-config.js';
import {onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
const $=id=>document.getElementById(id);
const dashboard=$('dashboardV2'),loadingMessage=$('loadingMessage'),dashboardMessage=$('dashboardMessage');
const logoutButton=$('logoutButton'),notificationButton=$('notificationButton');
const demoRelationship={level:1,levelName:'The New Adventurers',xp:0,xpNeeded:100,games:0,dates:0,badges:0};
const demoSkills={time:{level:1,progress:0},connection:{level:1,progress:0},communication:{level:1,progress:0},intimacy:{level:1,progress:0},support:{level:1,progress:0},trust:{level:1,progress:0},playfulness:{level:1,progress:0}};
function setText(id,value){const el=$(id);if(el)el.textContent=value;}
function initializeIcons(){if(window.lucide)window.lucide.createIcons();else window.addEventListener('load',()=>window.lucide?.createIcons(),{once:true});}
function displayUsername(user){let uid='',name='';try{uid=sessionStorage.getItem('midVanillaUID');name=sessionStorage.getItem('midVanillaUsername');}catch(e){console.warn('Username storage unavailable',e);}setText('playerOneName',uid===user.uid&&name?name:'You');}
async function loadPartnerConnection(user){try{const token=await user.getIdToken();const response=await fetch('https://auth.midvanilla.com/partner/status',{method:'GET',headers:{Authorization:'Bearer '+token}});if(!response.ok)throw new Error('Partner connection unavailable');const data=await response.json();setText('playerTwoName',data.connected?(data.partnerUsername||'Partner'):'Not Connected');}catch(e){console.error('Partner connection failed:',e);setText('playerTwoName','Partner Unavailable');}}
function displayRelationshipProgress(){const d=demoRelationship;setText('relationshipLevel',d.level);setText('relationshipLevelName',d.levelName);const progress=d.xpNeeded>0?Math.min(100,Math.max(0,d.xp/d.xpNeeded*100)):0;const fill=$('xpProgressFill');if(fill)fill.style.width=progress+'%';setText('xpProgressText',`${d.xp} / ${d.xpNeeded} XP`);setText('gamesCompleted',d.games);setText('datesCompleted',d.dates);setText('badgesEarned',d.badges);}
function displayRelationshipSkills(){document.querySelectorAll('.skill-item').forEach(el=>{const data=demoSkills[el.dataset.skill];if(!data)return;const bar=el.querySelector('.skill-bar > div'),label=el.querySelector('.skill-level');if(bar)bar.style.width=data.progress+'%';if(label)label.textContent='Lv. '+data.level;});}
if(notificationButton)notificationButton.addEventListener('click',()=>{if(dashboardMessage)dashboardMessage.textContent='Notifications are coming soon ♡';});
function loadDashboardAvatar(){const container=$('playerOneAvatar');if(!container)return;let saved=null;try{saved=JSON.parse(localStorage.getItem('midVanillaAvatarV1')||'null');}catch(e){console.warn('Avatar storage unavailable:',e);}container.replaceChildren();if(!saved){container.textContent='Create your avatar ✦';return;}
  const avatarType=saved.currentAvatar==='female'?'female':'male',equipped=saved.equipped||{},face=saved.faceSelections||{},folder='/avatar/images/';
  const add=(filename,z,opacity=1)=>{if(!filename)return;const image=document.createElement('img');image.src=folder+filename;image.alt='';image.style.zIndex=String(z);image.style.opacity=String(opacity);image.onerror=()=>image.remove();container.appendChild(image);};
  const ids=new Set(Object.values(equipped));
  if(ids.has('fairy_wings'))add('fairy_wings.png',1);
  add(`${avatarType}-base.png`,2);
  const raw=Number(saved.skinTones?.[avatarType]??0),tone=Number.isFinite(raw)?Math.min(100,Math.max(0,raw)):0;
  add(`${avatarType}-dark-skin.png`,3,tone/100);
  add(face.eyes||'eyes-brown.png',4);add(face.lips||'Closed-lips.png',5);
  if(ids.has('fantasy_boots'))add('fantasy_boots.png',6);
  if(ids.has('belt_pouch'))add('belt_pouch.png',7);
  if(ids.has('short_cape'))add('short_cape.png',8);
  add(face.hair||'blonde-short-hair.png',9);
  if(ids.has('elf_ears'))add('elf_ears.png',10);
  const hat=equipped.hat;if(['cowboy_hat','flower_crown','leaf_circlet'].includes(hat))add(`${hat}.png`,11);
  if(ids.has('wand'))add('wand.png',12);
}
onAuthStateChanged(auth,async user=>{if(!user||user.isAnonymous){window.location.replace('../login.html');return;}
  try{displayUsername(user);displayRelationshipProgress();displayRelationshipSkills();initializeIcons();try{loadDashboardAvatar();}catch(error){console.error('Avatar preview failed:',error);}if(dashboard)dashboard.hidden=false;if(loadingMessage)loadingMessage.hidden=true;}catch(e){console.error('Dashboard initialisation error:',e);if(loadingMessage)loadingMessage.textContent='Unable to open your world. Please refresh.';return;}
  await loadPartnerConnection(user);
},error=>{console.error('Dashboard auth failed:',error);if(loadingMessage)loadingMessage.textContent='Unable to open your world. Please refresh.';});
if(logoutButton)logoutButton.addEventListener('click',async()=>{logoutButton.disabled=true;if(dashboardMessage)dashboardMessage.textContent='Logging out...';try{await signOut(auth);try{sessionStorage.removeItem('midVanillaUID');sessionStorage.removeItem('midVanillaUsername');}catch(e){}window.location.replace('../login.html');}catch(e){console.error('Logout failed:',e);if(dashboardMessage)dashboardMessage.textContent='Unable to log out. Please try again.';logoutButton.disabled=false;}});
