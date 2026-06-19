// ══════════════════════════════════════════════════
//  BDO COMBO BUILDER — main.js
//  Estado global
// ══════════════════════════════════════════════════
let currentClass = 'witch';
let currentSpec  = 'succession';
let activeFilter = 'all';
let combo        = [];
let savedCombos  = [];
let addonModalIndex = -1;
let pendingAddons   = [];
let inputModalSkillIndex = -1;
let inputOverrides = {};

try {
  inputOverrides = JSON.parse(localStorage.getItem('bdo_input_overrides') || '{}');
} catch(e) { inputOverrides = {}; }
let inputModalSkill  = null;
let customInputs     = {};

try {
  customInputs = JSON.parse(localStorage.getItem('bdo_custom_inputs') || '{}');
} catch(e) { customInputs = {}; }

// Cargar guardados desde localStorage de forma segura
try {
  savedCombos = JSON.parse(localStorage.getItem('bdo_combos') || '[]');
} catch(e) { savedCombos = []; }



// ══════════════════════════════════════════════════
//  EDITOR DE BOTONES XBOX POR HABILIDAD
// ══════════════════════════════════════════════════
const XBOX_BUTTONS = ['LT','LB','RT','RB','A','B','X','Y','LS↑','LS↓','LS←','LS→','RS↑','RS↓','RS←','RS→','Después de skill'];
const QUICK_INPUTS = ['LT + X','LT + B','LT + A','LT + Y','LB + X','LB + B','RB + X','RB + B','RT','RB','LT + RB','LT + LB','RB después de skill','LT + X después de skill'];

function skillKey(className, specName, skillName) {
  return `${className}::${specName}::${skillName}`;
}

function saveInputOverrides() {
  try { localStorage.setItem('bdo_input_overrides', JSON.stringify(inputOverrides)); } catch(e) {}
}

function getSkillInput(skill, className = currentClass, specName = currentSpec) {
  const key = skillKey(className, specName, skill.nombre);
  return inputOverrides[key] || skill.input_xbox || '';
}

function applyInputOverridesToData() {
  if (typeof D === 'undefined') return;
  Object.keys(D).forEach(cls => {
    ['succession','awakening'].forEach(spec => {
      const arr = D[cls]?.[spec];
      if (!Array.isArray(arr)) return;
      arr.forEach(skill => {
        if (!skill.original_input_xbox) skill.original_input_xbox = skill.input_xbox || '';
        const key = skillKey(cls, spec, skill.nombre);
        if (inputOverrides[key]) skill.input_xbox = inputOverrides[key];
      });
    });
  });
}

function openInputModal(skillIndex) {
  inputModalSkillIndex = skillIndex;
  const skill = D[currentClass]?.[currentSpec]?.[skillIndex];
  if (!skill) return;
  document.getElementById('input-skill-name').textContent = `${skill.nombre} · ${currentClass.toUpperCase()} ${currentSpec === 'succession' ? 'Sucesión' : 'Despertar'}`;
  document.getElementById('input-editor-value').value = getSkillInput(skill);

  const grid = document.getElementById('button-chip-grid');
  grid.innerHTML = '';
  XBOX_BUTTONS.forEach(btn => {
    const el = document.createElement('button');
    el.className = 'button-chip';
    el.textContent = btn;
    el.onclick = () => appendInputToken(btn);
    grid.appendChild(el);
  });

  const quick = document.getElementById('quick-combos');
  quick.innerHTML = '';
  QUICK_INPUTS.forEach(q => {
    const el = document.createElement('button');
    el.className = 'btn quick-combo';
    el.textContent = q;
    el.onclick = () => { document.getElementById('input-editor-value').value = q; };
    quick.appendChild(el);
  });

  document.getElementById('input-modal').classList.add('active');
}

function appendInputToken(token) {
  const input = document.getElementById('input-editor-value');
  const current = input.value.trim();
  if (!current) input.value = token;
  else if (token.toLowerCase().includes('después')) input.value = `${current} ${token}`;
  else input.value = `${current} + ${token}`;
  input.focus();
}

function clearInputEditor() {
  document.getElementById('input-editor-value').value = '';
}

function applyInputEdit() {
  const skill = D[currentClass]?.[currentSpec]?.[inputModalSkillIndex];
  if (!skill) return;
  const value = document.getElementById('input-editor-value').value.trim();
  if (!value) { alert('Escribe o selecciona una combinación de botones.'); return; }
  const key = skillKey(currentClass, currentSpec, skill.nombre);
  inputOverrides[key] = value;
  skill.input_xbox = value;
  saveInputOverrides();

  // Actualiza habilidades ya agregadas al combo si coinciden con la misma clase/spec/nombre
  combo.forEach(s => { if (s.nombre === skill.nombre) s.input_xbox = value; });
  filterSkills();
  renderCombo();
  closeInputModal();
}

function resetInputEdit() {
  const skill = D[currentClass]?.[currentSpec]?.[inputModalSkillIndex];
  if (!skill) return;
  const key = skillKey(currentClass, currentSpec, skill.nombre);
  delete inputOverrides[key];
  skill.input_xbox = skill.original_input_xbox || '';
  saveInputOverrides();
  combo.forEach(s => { if (s.nombre === skill.nombre) s.input_xbox = skill.input_xbox; });
  filterSkills();
  renderCombo();
  closeInputModal();
}

function closeInputModal() {
  document.getElementById('input-modal').classList.remove('active');
  inputModalSkillIndex = -1;
}

// ══════════════════════════════════════════════════
//  ADDONS LIMPIOS Y ACTUALIZADOS v1.2
// ══════════════════════════════════════════════════
// Addons actualizados y limpiados.
// Fuentes actuales: Patch Notes 24 jul 2025 / GM Notes 15 jul 2025.
// Retirados: Extra AP Against Monsters, Extra Damage to Humans Increase, Extra Damage to Humans Decrease.
// Se mantienen grupos vigentes: Offensive A/B, Defensive, Debuff A/B y Other Effects.
const BDO_ADDONS = [
  // Offensive A · Stat Buffs
  { group:'Offensive A · Stat Buffs', type:'buff', status:'confirmed-2026', pve:true,  pvp:true,  name:'💥 Critical Hit Rate +', note:'Confirmado vigente. Buff ofensivo A.' },
  { group:'Offensive A · Stat Buffs', type:'buff', status:'confirmed-2026', pve:true,  pvp:true,  name:'⚡ Attack/Casting Speed +', note:'Confirmado vigente. Buff ofensivo A.' },
  { group:'Offensive A · Stat Buffs', type:'buff', status:'confirmed-2026', pve:true,  pvp:true,  name:'🏃 Movement Speed +', note:'Confirmado vigente. Buff ofensivo A.' },
  { group:'Offensive A · Stat Buffs', type:'buff', status:'confirmed-2026', pve:true,  pvp:true,  name:'🎯 All Accuracy Rate +', note:'Confirmado vigente. Buff ofensivo A.' },

  // Offensive B · Damage Buffs
  { group:'Offensive B · Damage Buffs', type:'buff', status:'confirmed-2026', pve:true,  pvp:true,  name:'🔥 Critical Hit Damage +', note:'Confirmado vigente. Buff ofensivo B.' },
  { group:'Offensive B · Damage Buffs', type:'buff', status:'confirmed-2026', pve:true,  pvp:true,  name:'🔪 Back Attack Damage +', note:'Confirmado vigente. Buff ofensivo B.' },
  { group:'Offensive B · Damage Buffs', type:'buff', status:'confirmed-2026', pve:true,  pvp:true,  name:'🔨 Down Attack Damage +', note:'Confirmado vigente. Buff ofensivo B.' },
  { group:'Offensive B · Damage Buffs', type:'buff', status:'confirmed-2026', pve:true,  pvp:true,  name:'🌪️ Air Attack Damage +', note:'Confirmado vigente. Buff ofensivo B.' },

  // Defensive
  { group:'Defensive · Stat Buffs', type:'buff', status:'confirmed-2026', pve:true,  pvp:true,  name:'🛡️ All DP +', note:'Confirmado vigente. Buff defensivo.' },
  { group:'Defensive · Stat Buffs', type:'buff', status:'confirmed-2026', pve:true,  pvp:true,  name:'💨 All Evasion Rate +', note:'Confirmado vigente. Buff defensivo.' },

  // Debuff A · Stat Debuffs
  { group:'Debuff A · Stat Debuffs', type:'debuff', status:'confirmed-2026', pve:true,  pvp:true,  name:'🩸 Enemy All DP -', note:'Confirmado vigente. Debuff A.' },
  { group:'Debuff A · Stat Debuffs', type:'debuff', status:'confirmed-2026', pve:true,  pvp:true,  name:'📉 Enemy All Evasion Rate -', note:'Confirmado vigente. Debuff A.' },
  { group:'Debuff A · Stat Debuffs', type:'debuff', status:'confirmed-2026', pve:true,  pvp:true,  name:'🎯 Enemy All Accuracy Rate -', note:'Confirmado vigente. Debuff A.' },

  // Debuff B · Speed Debuffs
  { group:'Debuff B · Speed Debuffs', type:'debuff', status:'confirmed-2026', pve:false, pvp:true,  name:'🛑 Enemy Attack/Casting Speed -', note:'Confirmado vigente. Debuff B.' },
  { group:'Debuff B · Speed Debuffs', type:'debuff', status:'confirmed-2026', pve:false, pvp:true,  name:'🐢 Enemy Movement Speed -', note:'Confirmado vigente. Debuff B.' },

  // Other Effects
  { group:'Other Effects', type:'utility', status:'confirmed-2026', pve:true,  pvp:true,  name:'❤️ HP Recovery on Hit', note:'Confirmado vigente. Efecto de sustain.' },
  { group:'Other Effects', type:'utility', status:'confirmed-2026', pve:true,  pvp:true,  name:'💙 MP/WP/SP Recovery on Hit', note:'Confirmado vigente. Efecto de sustain.' },
  { group:'Other Effects', type:'dot',     status:'confirmed-2026', pve:false, pvp:true,  name:'🩸 Bleeding', note:'Confirmado vigente. Daño periódico.' },
  { group:'Other Effects', type:'dot',     status:'confirmed-2026', pve:false, pvp:true,  name:'🔥 Burn', note:'Confirmado vigente. Daño periódico.' },
  { group:'Other Effects', type:'dot',     status:'confirmed-2026', pve:false, pvp:true,  name:'☠️ Poison', note:'Confirmado vigente. Daño periódico.' },
  { group:'Other Effects', type:'dot',     status:'confirmed-2026', pve:false, pvp:true,  name:'🤕 Pain', note:'Confirmado vigente. Daño periódico.' },
  { group:'Other Effects', type:'utility', status:'confirmed-2026', pve:false, pvp:true,  name:'🌀 Down Smash', note:'Confirmado vigente. Probabilidad uniforme tras rework.' },
  { group:'Other Effects', type:'utility', status:'confirmed-2026', pve:false, pvp:true,  name:'🌬️ Air Smash', note:'Confirmado vigente. Probabilidad uniforme tras rework.' }
];

const REMOVED_ADDONS = [
  '[REMOVED 2025] Extra AP Against Monsters',
  '[REMOVED 2025] Extra Damage to Humans Increase',
  '[REMOVED 2025] Extra Damage to Humans Decrease',
  'REMOVED_MONSTER_AP_REFERENCE +',
  'Human Damage +',
  'Human Damage Reduction -'
];

function addonText(addon) {
  return typeof addon === 'string' ? addon : addon.name;
}

function addonKind(addon) {
  if (typeof addon === 'string') {
    if (/enemy|enemig|DP -|evasion -|accuracy -|speed -/i.test(addon)) return 'debuff';
    if (/recovery|HP|MP|WP|SP|smash/i.test(addon)) return 'utility';
    return 'buff';
  }
  return addon.type || 'buff';
}

function addonRecommendedFor(addon, mode) {
  if (typeof addon === 'string') return true;
  return mode === 'pve' ? !!addon.pve : !!addon.pvp;
}

function recommendedAddonsForSkill(skill, mode='pve') {
  const cc = (skill.cc || '').toLowerCase();
  const prot = (skill.proteccion || '').toLowerCase();
  const tier = Number(skill.addonTier || 1);

  if (mode === 'pve') {
    if (tier >= 3) return ['💥 Critical Hit Rate +', '⚡ Attack/Casting Speed +'];
    if (skill.debuffs && skill.debuffs !== 'Ninguno') return ['🩸 Enemy All DP -', '🎯 All Accuracy Rate +'];
    if (cc.includes('knock') || cc.includes('bound')) return ['🔨 Down Attack Damage +', '🔥 Critical Hit Damage +'];
    return ['🔥 Critical Hit Damage +', '❤️ HP Recovery on Hit'];
  }

  if (cc && !cc.includes('ninguno')) return ['🎯 All Accuracy Rate +', '🩸 Enemy All DP -'];
  if (prot.includes('sa') || prot.includes('fg') || prot.includes('frame')) return ['🛡️ All DP +', '📉 Enemy All Evasion Rate -'];
  return ['🎯 All Accuracy Rate +', '🛑 Enemy Attack/Casting Speed -'];
}

function resolveAddonByName(name) {
  return BDO_ADDONS.find(a => addonText(a) === name)?.name || name;
}

function isRemovedAddon(addonName) {
  const t = String(addonName || '').toLowerCase();
  return REMOVED_ADDONS.some(r => t.includes(r.toLowerCase().replace(' +','').replace(' -','')));
}


// ══════════════════════════════════════════════════
//  CAMBIO DE CLASE / SPEC
// ══════════════════════════════════════════════════
function changeClass() {
  currentClass = document.getElementById('class-select').value;
  clearCombo(true);
  applyInputOverridesToData();
  filterSkills();
  renderRecommendedCombos();
  if (document.getElementById('skill-tree-panel')?.classList.contains('active')) renderSkillTree();
}

function setSpec(spec) {
  currentSpec = spec;
  document.getElementById('btn-suc').classList.toggle('active', spec === 'succession');
  document.getElementById('btn-awk').classList.toggle('active', spec === 'awakening');
  clearCombo(true);
  applyInputOverridesToData();
  filterSkills();
  renderRecommendedCombos();
  if (document.getElementById('skill-tree-panel')?.classList.contains('active')) renderSkillTree();
}

// ══════════════════════════════════════════════════
//  FILTROS Y BÚSQUEDA
// ══════════════════════════════════════════════════
function setFilter(filter) {
  activeFilter = filter;
  document.querySelectorAll('.tag').forEach(t => {
    t.classList.remove('active');
  });
  // Activar el tag correcto
  const tagMap = { all:'t-all', sa:'t-sa', fg:'t-fg', ifr:'t-ifr', cc:'t-cc', buff:'t-buff' };
  const el = document.querySelector(`.tag.${tagMap[filter]}`);
  if (el) el.classList.add('active');
  filterSkills();
}

function filterSkills() {
  const container = document.getElementById('skill-list');
  const badge     = document.getElementById('skill-count');
  container.innerHTML = '';

  // Verificar datos
  if (typeof D === 'undefined' || !D[currentClass]) {
    container.innerHTML = `<p style="color:#f87171;font-size:.82rem;padding:12px;">
      ⚠️ No se encontraron datos para <b>${currentClass}</b>.<br>
      Asegúrate de que el archivo <b>${currentClass}.js</b> esté cargado.
    </p>`;
    badge.textContent = 'E';
    return;
  }

  const skills = D[currentClass][currentSpec];
  if (!skills || skills.length === 0) {
    container.innerHTML = `<p style="color:#f87171;font-size:.82rem;padding:12px;">
      ⚠️ Sin habilidades para <b>${currentSpec}</b> en <b>${currentClass}</b>.
    </p>`;
    badge.textContent = '0';
    return;
  }

  const searchVal = document.getElementById('search-input').value.toLowerCase().trim();
  const fragment  = document.createDocumentFragment();
  let count = 0;

  skills.forEach((s, skillIndex) => {
    // Filtro de búsqueda
    if (searchVal && !s.nombre.toLowerCase().includes(searchVal)) return;

    // Filtro de tipo
    if (activeFilter === 'sa'   && !(s.proteccion?.includes('SA') || s.proteccion?.includes('Súper'))) return;
    if (activeFilter === 'fg'   && !(s.proteccion?.includes('FG') || s.proteccion?.includes('Guardia'))) return;
    if (activeFilter === 'ifr'  && !(s.proteccion?.includes('I-Frame') || s.proteccion?.includes('Invencibilidad'))) return;
    if (activeFilter === 'cc'   && (!s.cc || s.cc === 'Ninguno')) return;
    if (activeFilter === 'buff' && (!s.buffs || s.buffs === 'Ninguno')) return;

    count++;
    const card = document.createElement('div');
    card.className = 'scard';
    card.onclick = () => addSkill(s);

    // Badges
    let badges = '';
    if (s.proteccion && s.proteccion !== 'Ninguna') {
      const pClass = s.proteccion.includes('SA') ? 'b-sa' : s.proteccion.includes('FG') ? 'b-fg' : 'b-ifr';
      badges += `<span class="badge ${pClass}">${s.proteccion}</span>`;
    }
    if (s.cc && s.cc !== 'Ninguno') badges += `<span class="badge b-cc">CC</span>`;
    if (s.buffs && s.buffs !== 'Ninguno') badges += `<span class="badge b-buff">Buff</span>`;
    if (typeof s.cooldown === 'number') badges += `<span class="badge" style="background:#27272a;color:#e5e7eb">${s.cooldown}s</span>`;
    if (s.addonTier) badges += `<span class="badge" style="background:#312e81;color:#c7d2fe">T${s.addonTier}</span>`;
    if (s.inputStatus && s.inputStatus.includes('verificar')) badges += `<span class="badge" style="background:#3f3f46;color:#fde68a">VERIF</span>`;

    // Input Xbox formateado
    const xboxHtml = formatXbox(getSkillInput(s));

    card.innerHTML = `
      <div class="icon">${skillIconHtml(s)}</div>
      <div class="info">
        <div class="sname">${s.nombre}</div>
        <div class="smeta">${badges}</div>
      </div>
      <div class="xbox">
        <div class="xbox-row">
          <span>${xboxHtml}</span>
          <button class="input-edit-btn" title="Acomodar botones" onclick="openInputModal(${skillIndex}); event.stopPropagation();">🎮</button>
        </div>
      </div>
    `;
    fragment.appendChild(card);
  });

  container.appendChild(fragment);

  if (count === 0) {
    container.innerHTML = `<p style="color:var(--muted);font-size:.82rem;padding:12px;text-align:center;">
      Sin resultados${searchVal ? ` para "<b>${searchVal}</b>"` : ''}.
    </p>`;
  }
  badge.textContent = count;
}


function escapeJs(text) {
  return String(text || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}


function verificationBadge(s) {
  const v = s.verified || (s.inputStatus && String(s.inputStatus).toLowerCase().includes('verificar') ? 'pending-console' : 'community');
  if (v === true || v === 'verified' || v === 'xbox') return '<span class="vbadge v-ok">OK</span>';
  if (v === 'pending-console' || v === false || v === 'pending') return '<span class="vbadge v-pending">PEND</span>';
  return '<span class="vbadge v-community">COM</span>';
}

function skillIconHtml(s) {
  if (s.iconPath) {
    return `<img class="skill-img" src="${s.iconPath}" alt="${s.nombre || 'skill'}">`;
  }
  return s.icon || '⚔️';
}

// Colorea los botones Xbox en el texto
function formatXbox(text) {
  return text
    .replace(/\b(RB)\b/g, '<span style="color:#fbbf24;font-weight:700">RB</span>')
    .replace(/\b(LB)\b/g, '<span style="color:#60a5fa;font-weight:700">LB</span>')
    .replace(/\b(RT)\b/g, '<span style="color:#f472b6;font-weight:700">RT</span>')
    .replace(/\b(LT)\b/g, '<span style="color:#4ade80;font-weight:700">LT</span>')
    .replace(/\[A\]|\b(A)\b/g, '<span style="color:#4caf50;font-weight:700">A</span>')
    .replace(/\[B\]|\b(B)\b/g, '<span style="color:#f44336;font-weight:700">B</span>')
    .replace(/\[X\]|\b(X)\b/g, '<span style="color:#2196f3;font-weight:700">X</span>')
    .replace(/\[Y\]|\b(Y)\b/g, '<span style="color:#ffc107;font-weight:700">Y</span>')
    .replace(/\b(RS↑|RS↓|RS←|RS→|RS)\b/g, '<span style="color:#e2e8f0;font-weight:700">$1</span>')
    .replace(/\b(LS↑|LS↓|LS←|LS→|LS)\b/g, '<span style="color:#cbd5e1;font-weight:700">$1</span>');
}


function comboButtonSequence(skillsArr, className = currentClass, specName = currentSpec) {
  return (skillsArr || [])
    .map(s => getSkillInput(s, className, specName) || s.input_xbox || '—')
    .filter(Boolean);
}

function comboButtonSequenceHtml(skillsArr, className = currentClass, specName = currentSpec) {
  const seq = comboButtonSequence(skillsArr, className, specName);
  if (!seq.length) return '<span style="color:var(--muted)">Sin inputs</span>';
  return `<div class="seq-flow">${seq.map((input, i) => `
    ${i ? '<span class="seq-arrow">➜</span>' : ''}
    <span class="seq-chip">${formatXbox(input)}</span>
  `).join('')}</div>`;
}

function comboButtonSequencePlain(skillsArr, className = currentClass, specName = currentSpec) {
  return comboButtonSequence(skillsArr, className, specName).join(' > ');
}

function copyComboSequence() {
  if (!combo.length) return;
  const text = comboButtonSequencePlain(combo);
  navigator.clipboard?.writeText(text).then(() => {
    alert('Secuencia copiada:\\n' + text);
  }).catch(() => {
    prompt('Copia la secuencia:', text);
  });
}


// ══════════════════════════════════════════════════
//  COMBO — añadir / quitar / limpiar
// ══════════════════════════════════════════════════

// ══════════════════════════════════════════════════
//  COOLDOWN INTELIGENTE AL CREAR COMBO / v0.6.3
// ══════════════════════════════════════════════════
const COMBO_STEP_TIME = 1.25; // estimación base por habilidad; después se puede cambiar por animationTime por skill

function estimatedComboTimeAtNextSkill() {
  return combo.length * COMBO_STEP_TIME;
}

function cooldownStateForSkill(skill) {
  const now = estimatedComboTimeAtNextSkill();
  const cd = typeof skill.cooldown === 'number' ? skill.cooldown : 0;
  const lastIndex = [...combo].map(s => s.nombre).lastIndexOf(skill.nombre);

  if (lastIndex < 0 || cd <= 0) {
    return {
      ready: true,
      remaining: 0,
      elapsed: Infinity,
      cd,
      lastIndex,
      now
    };
  }

  const lastUsedAt = lastIndex * COMBO_STEP_TIME;
  const elapsed = now - lastUsedAt;
  const remaining = Math.max(0, cd - elapsed);

  return {
    ready: remaining <= 0.05,
    remaining,
    elapsed,
    cd,
    lastIndex,
    now
  };
}

function findFillerSuggestion(skill) {
  const skills = D[currentClass]?.[currentSpec] || [];
  const currentNames = new Set(combo.slice(-3).map(s => s.nombre));
  return skills.find(s => {
    if (!s || s.nombre === skill.nombre || currentNames.has(s.nombre)) return false;
    const st = cooldownStateForSkill(s);
    const protectedOk = s.proteccion && s.proteccion !== 'Ninguna';
    return st.ready && protectedOk;
  }) || skills.find(s => {
    if (!s || s.nombre === skill.nombre || currentNames.has(s.nombre)) return false;
    return cooldownStateForSkill(s).ready;
  });
}

function showLiveCooldownMessage(html, type='ok') {
  const panel = document.getElementById('live-cd-panel');
  const content = document.getElementById('live-cd-content');
  if (!panel || !content) return;
  panel.classList.add('active');
  content.className = type === 'warn' ? 'live-cd-warning' : 'live-cd-ok';
  content.innerHTML = html;
}

function buildCooldownWarning(skill, state, filler) {
  const fillerHtml = filler ? `
    <div class="live-cd-suggestion">
      💡 Sugerencia: mete primero <b>${filler.nombre}</b>
      <div class="live-cd-pill-row">
        <span class="live-cd-pill">🎮 ${formatXbox(getSkillInput(filler) || filler.input_xbox || '')}</span>
        <span class="live-cd-pill">⏱ ${typeof filler.cooldown === 'number' ? filler.cooldown + 's' : '—'}</span>
        <span class="live-cd-pill">🛡 ${filler.proteccion || '—'}</span>
      </div>
    </div>
  ` : '';

  return `
    ⚠️ <b>${skill.nombre}</b> todavía estaría en cooldown.<br>
    Restante estimado: <b>${state.remaining.toFixed(1)}s</b><br>
    Último uso: paso <b>${state.lastIndex + 1}</b> · CD: <b>${state.cd}s</b>
    ${fillerHtml}
  `;
}

function addSkill(skill) {
  const liveSkill = { ...skill, input_xbox: getSkillInput(skill), addons: [] };
  const state = cooldownStateForSkill(liveSkill);

  if (!state.ready) {
    const filler = findFillerSuggestion(liveSkill);
    showLiveCooldownMessage(buildCooldownWarning(liveSkill, state, filler), 'warn');

    const proceed = confirm(
      `${liveSkill.nombre} todavía estaría en cooldown.

` +
      `Restante estimado: ${state.remaining.toFixed(1)}s.

` +
      `¿Quieres agregarla de todos modos?`
    );

    if (!proceed) return;
  } else {
    showLiveCooldownMessage(
      `✅ <b>${liveSkill.nombre}</b> está lista para agregarse al combo.<br>
       <span style="color:var(--muted)">Tiempo estimado del combo: ${(estimatedComboTimeAtNextSkill()).toFixed(1)}s</span>`,
      'ok'
    );
  }

  combo.push(liveSkill);
  renderCombo();

  if (typeof simulateCooldowns === 'function') {
    // Mantiene el simulador sincronizado si ya estaba abierto.
    const sim = document.getElementById('cooldown-sim');
    if (sim && sim.classList.contains('active')) simulateCooldowns();
  }
}


function removeSkill(idx) {
  combo.splice(idx, 1);
  renderCombo();
}

function undoLast() {
  combo.pop();
  renderCombo();
}

function clearCombo(silent = false) {
  combo = [];
  renderCombo();
  if (!silent) document.getElementById('analysis').style.display = 'none';
  const livePanel = document.getElementById('live-cd-panel');
  if (livePanel && !silent) livePanel.classList.remove('active');
}


// ══════════════════════════════════════════════════
//  V0.5.3 HELPERS: Addons recomendados + análisis PRO
// ══════════════════════════════════════════════════
const RECOMMENDED_ADDON_PRESETS = {
  pve: {
    default: ['⚔️ REMOVED_MONSTER_AP_REFERENCE +30', '💥 Prob. Crítico +30%'],
    buff: ['⚔️ REMOVED_MONSTER_AP_REFERENCE +30', '⚡ Vel. Ataque/Casteo +7%'],
    debuff: ['🩸 Reducción DP Enemigo -20', '📉 Evasión Enemiga -4%'],
    sustain: ['❤️ Recuperación HP +30', '💙 Recuperación MP/WP/SP +20']
  },
  pvp: {
    default: ['🪓 PvP Damage +20', '🎯 Precisión +5%'],
    buff: ['⚡ Vel. Ataque/Casteo +10%', '🎯 Precisión +5%'],
    debuff: ['🩸 Reducción DP Enemigo -15', '🛑 Vel. Ataque Enemiga -7%'],
    sustain: ['❤️ Recuperación HP +30', '🛡️ DP +20']
  }
};

function classifySkillForAddon(skill) {
  const buff = skill.buffs && skill.buffs !== 'Ninguno';
  const debuff = skill.debuffs && skill.debuffs !== 'Ninguno';
  const protectedSkill = skill.proteccion && skill.proteccion !== 'Ninguna';
  if (debuff) return 'debuff';
  if (buff || (skill.addonTier || 0) >= 3) return 'buff';
  if (!protectedSkill) return 'sustain';
  return 'default';
}

function getRecommendedAddonsForSkill(skill, mode = 'pve') {
  const preset = RECOMMENDED_ADDON_PRESETS[mode] || RECOMMENDED_ADDON_PRESETS.pve;
  return [...(preset[classifySkillForAddon(skill)] || preset.default)].slice(0, 2);
}

function applyRecommendedAddons(mode = 'pve') {
  if (!combo.length) { alert('Primero arma o carga un combo.'); return; }
  combo = combo.map(skill => ({ ...skill, addons: getRecommendedAddonsForSkill(skill, mode) }));
  renderCombo();
  analyzeCombo(mode);
}

function normalizeEffectText(text) {
  return String(text || '').replace(/^Addon:\s*/i,'').trim();
}

function isMeaningful(text) {
  return text && text !== 'Ninguno' && text !== '—';
}

function countBy(items) {
  return items.reduce((acc, item) => {
    const key = normalizeEffectText(item);
    if (!isMeaningful(key)) return acc;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

function renderCountList(obj, empty = 'Ninguno') {
  const entries = Object.entries(obj || {});
  if (!entries.length) return `<div class="stat-line"><span style="color:var(--muted)">${empty}</span><span>—</span></div>`;
  return entries.map(([k,v]) => `<div class="stat-line"><span>${k}</span><b>${v > 1 ? 'x' + v : '✓'}</b></div>`).join('');
}

function starScore(n) {
  const full = Math.max(0, Math.min(5, Math.round(n)));
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}

function tierFromScore(score) {
  if (score >= 90) return 'S+';
  if (score >= 80) return 'S';
  if (score >= 70) return 'A';
  if (score >= 55) return 'B';
  return 'C';
}

function protectionClass(p) {
  p = p || 'Ninguna';
  if (p.includes('SA')) return 'p-sa';
  if (p.includes('FG')) return 'p-fg';
  if (p.includes('I-Frame') || p.includes('Inv')) return 'p-ifr';
  return 'p-none';
}

function protectionLabel(p) {
  p = p || 'Ninguna';
  if (p === 'Ninguna') return 'Sin protección';
  return p;
}

// ══════════════════════════════════════════════════
//  RENDER TIMELINE
// ══════════════════════════════════════════════════
function renderCombo() {
  const tl = document.getElementById('timeline');
  tl.innerHTML = '';
  document.getElementById('combo-count').textContent = combo.length;

  if (combo.length === 0) {
    tl.innerHTML = '<span class="tempty">Vacío — toca una habilidad para agregarla</span>';
    return;
  }

  combo.forEach((s, i) => {
    if (i > 0) {
      const arr = document.createElement('span');
      arr.className = 'arrow';
      arr.textContent = '➔';
      tl.appendChild(arr);
    }

    const item = document.createElement('div');
    item.className = 'titem pro';

    const liveInput = getSkillInput(s) || s.input_xbox || '';
    s.input_xbox = liveInput;

    const addonsHtml = s.addons && s.addons.length > 0
      ? s.addons.map(a => `<div>💜 ${addonText(a)}</div>`).join('')
      : '<span class="empty">Sin addons — toca “Editar addons” o carga PvE/PvP</span>';

    item.innerHTML = `
      <div class="titem-head">
        <span class="timeline-icon">${skillIconHtml(s)}</span>
        <div class="tname">${i + 1}. ${s.nombre}</div>
        <button class="tdel" onclick="removeSkill(${i}); event.stopPropagation();">×</button>
      </div>
      <div class="tdetail-grid">
        <div class="tdetail">🎮 Input<b>${formatXbox(liveInput)}</b></div>
        <div class="tdetail">⏱ Cooldown<b>${typeof s.cooldown === 'number' ? s.cooldown + 's' : '—'}</b></div>
        <div class="tdetail">🛡 Protección<b>${protectionLabel(s.proteccion)}</b></div>
        <div class="tdetail">💫 CC<b>${s.cc && s.cc !== 'Ninguno' ? s.cc : '—'}</b></div>
        <div class="tdetail">📈 Buff<b>${s.buffs && s.buffs !== 'Ninguno' ? s.buffs : '—'}</b></div>
        <div class="tdetail">📉 Debuff<b>${s.debuffs && s.debuffs !== 'Ninguno' ? s.debuffs : '—'}</b></div>
      </div>
      <div class="taddons-full">${addonsHtml}</div>
      <div class="titem-actions">
        <button class="tmini-btn" onclick="openAddonModal(${i}); event.stopPropagation();">💜 Editar addons</button>
        <button class="tmini-btn" onclick="openInputModalFromCombo(${i}); event.stopPropagation();">🎮 Editar botones</button>
      </div>
    `;
    tl.appendChild(item);
  });

  const seqBox = document.createElement('div');
  seqBox.className = 'timeline-sequence';
  seqBox.innerHTML = `
    <div class="timeline-sequence-title">Secuencia de botones actual</div>
    ${comboButtonSequenceHtml(combo)}
    <button class="btn copy-seq-btn" onclick="copyComboSequence()">📋 Copiar secuencia</button>
  `;
  tl.appendChild(seqBox);
}

function openInputModalFromCombo(comboIndex) {
  const skill = combo[comboIndex];
  if (!skill) return;
  const skills = D[currentClass]?.[currentSpec] || [];
  const idx = skills.findIndex(s => s.nombre === skill.nombre);
  if (idx >= 0) openInputModal(idx);
  else {
    inputModalSkillIndex = -1;
    document.getElementById('input-skill-name').textContent = `${skill.nombre} · Combo`;
    document.getElementById('input-editor-value').value = skill.input_xbox || '';
    document.getElementById('input-modal').classList.add('active');
  }
}

// ══════════════════════════════════════════════════
//  ANÁLISIS DEL COMBO
// ══════════════════════════════════════════════════
function analyzeCombo(mode = 'auto') {
  if (combo.length === 0) return;

  const div = document.getElementById('analysis');
  const content = document.getElementById('analysis-content');
  div.style.display = 'block';

  const buffs = [];
  const debuffs = [];
  const ccList = [];
  const protections = [];
  const cooldownWarnings = [];
  const cooldownTracker = {};
  let protectedCount = 0;
  let saCount = 0;
  let fgCount = 0;
  let iframeCount = 0;
  let unprotCC = false;
  let timelineTime = 0;
  const assumedStep = 1.35; // estimación simple por habilidad para detectar rotaciones demasiado cortas

  combo.forEach((s, idx) => {
    if (isMeaningful(s.buffs)) buffs.push(s.buffs);
    if (isMeaningful(s.debuffs)) debuffs.push(s.debuffs);
    if (s.addons && s.addons.length) {
      s.addons.forEach(a => {
        const clean = normalizeEffectText(a);
        if (/enemig|DP|evasión enemiga|vel\. ataque enemiga|movimiento enemiga/i.test(clean)) debuffs.push(`Addon: ${clean}`);
        else buffs.push(`Addon: ${clean}`);
      });
    }
    if (s.cc && s.cc !== 'Ninguno') ccList.push(s.cc);

    const prot = s.proteccion || 'Ninguna';
    protections.push(prot);
    if (prot !== 'Ninguna') protectedCount++;
    if (prot.includes('SA')) saCount++;
    if (prot.includes('FG')) fgCount++;
    if (prot.includes('I-Frame') || prot.includes('Inv')) iframeCount++;
    if (s.cc && s.cc !== 'Ninguno' && prot === 'Ninguna') unprotCC = true;

    const lastUsed = cooldownTracker[s.nombre];
    if (typeof lastUsed === 'number' && typeof s.cooldown === 'number') {
      const elapsed = timelineTime - lastUsed;
      if (elapsed < s.cooldown) {
        cooldownWarnings.push(`${s.nombre}: faltan aprox. ${(s.cooldown - elapsed).toFixed(1)}s`);
      }
    }
    cooldownTracker[s.nombre] = timelineTime;
    timelineTime += assumedStep;
  });

  const total = Math.max(combo.length, 1);
  const protectedPct = Math.round((protectedCount / total) * 100);
  const saPct = Math.round((saCount / total) * 100);
  const fgPct = Math.round((fgCount / total) * 100);
  const iframePct = Math.round((iframeCount / total) * 100);
  const ccCounts = countBy(ccList);
  const pvpCC = ccList.slice(0, 2);
  const ignoredPvp = Math.max(0, ccList.length - 2);
  const buffScore = Math.min(5, Math.ceil((buffs.length + debuffs.length) / 2));
  const protScore = Math.ceil(protectedPct / 20);
  const ccScore = Math.min(5, ccList.length);
  const dmgScore = Math.min(5, Math.ceil((combo.length + buffs.length + debuffs.length) / 3));
  const pveScore = Math.min(100, Math.round((dmgScore*22) + (buffScore*18) + (protScore*12) + (ccScore*8)));
  const pvpScore = Math.min(100, Math.round((protScore*24) + (ccScore*18) + (buffScore*10) + (dmgScore*8) - (cooldownWarnings.length*5)));

  const protHtml = protections.map(p => `<span class="pblock ${protectionClass(p)}">${protectionLabel(p)}</span>`).join(' ➔ ');
  const pvpText = pvpCC.length
    ? pvpCC.map((c,i)=>`<div class="stat-line"><span>${i === 0 ? 'Primer CC' : 'Segundo CC'}</span><b>${c}</b></div>`).join('') + (ignoredPvp ? `<div class="warn">⚠️ ${ignoredPvp} CC extra podrían no contar por límite PvP.</div>` : '')
    : `<div class="stat-line"><span style="color:var(--muted)">Sin CC</span><span>—</span></div>`;

  content.innerHTML = `
    <div class="analysis-grid">
      <div class="analysis-card">
        <h4>🟢 Buffs activos</h4>
        ${renderCountList(countBy(buffs))}
      </div>
      <div class="analysis-card">
        <h4>🔴 Debuffs al enemigo</h4>
        ${renderCountList(countBy(debuffs))}
      </div>
      <div class="analysis-card">
        <h4>🟡 CC PvE</h4>
        ${renderCountList(ccCounts, 'Sin CC')}
      </div>
      <div class="analysis-card">
        <h4>🔵 CC PvP</h4>
        ${pvpText}
      </div>
      <div class="analysis-card">
        <h4>🛡 Protección</h4>
        <div class="stat-line"><span>Protegido</span><b>${protectedPct}%</b></div>
        <div class="meter"><span style="width:${protectedPct}%"></span></div>
        <div class="stat-line"><span>SA</span><b>${saPct}%</b></div>
        <div class="stat-line"><span>FG</span><b>${fgPct}%</b></div>
        <div class="stat-line"><span>I-Frame</span><b>${iframePct}%</b></div>
      </div>
      <div class="analysis-card">
        <h4>⭐ Calificación</h4>
        <div class="stat-line"><span>PvE</span><b><span class="tier-badge">${tierFromScore(pveScore)}</span></b></div>
        <div class="stat-line"><span>PvP</span><b><span class="tier-badge">${tierFromScore(pvpScore)}</span></b></div>
        <div class="stat-line"><span>Daño</span><b>${starScore(dmgScore)}</b></div>
        <div class="stat-line"><span>Protección</span><b>${starScore(protScore)}</b></div>
        <div class="stat-line"><span>CC</span><b>${starScore(ccScore)}</b></div>
        <div class="stat-line"><span>Buffs/Debuffs</span><b>${starScore(buffScore)}</b></div>
      </div>
    </div>
    <div class="ablock" style="margin-top:10px">
      <h4>Secuencia de protecciones</h4>
      <div class="prot-line">${protHtml}</div>
      ${unprotCC ? '<div class="warn">⚠️ Tienes CC sin protección; puedes ser interrumpido.</div>' : '<div class="ok">💪 Rotación de CC protegida o estable.</div>'}
      ${cooldownWarnings.length ? `<div class="warn">⏱ Cooldowns a revisar:<br>${cooldownWarnings.map(w=>'• '+w).join('<br>')}</div>` : '<div class="ok">✅ No se detectaron repeticiones obvias antes del cooldown.</div>'}
      <div class="ok">Modo análisis: ${mode === 'pvp' ? 'PvP' : mode === 'pve' ? 'PvE' : 'General'} · Duración estimada: ${timelineTime.toFixed(1)}s</div>
    </div>
  `;

  div.scrollIntoView({ behavior:'smooth', block:'nearest' });
}

// ══════════════════════════════════════════════════
//  MODAL DE ADDONS
// ══════════════════════════════════════════════════
function openAddonModal(idx) {
  addonModalIndex = idx;
  pendingAddons = [...(combo[idx].addons || [])];

  document.getElementById('modal-skill-name').textContent = combo[idx].nombre;
  const search = document.getElementById('addon-search');
  if (search) search.value = '';
  renderAddonOptions();

  document.getElementById('addon-modal').classList.add('active');
}

function renderAddonOptions() {
  const grid = document.getElementById('addon-grid');
  if (!grid) return;
  const q = (document.getElementById('addon-search')?.value || '').toLowerCase().trim();
  const currentSkill = combo[addonModalIndex] || {};
  const pveNames = recommendedAddonsForSkill(currentSkill, 'pve');
  const pvpNames = recommendedAddonsForSkill(currentSkill, 'pvp');

  grid.innerHTML = '';
  let lastGroup = '';
  BDO_ADDONS
    .filter(addon => !q || addonText(addon).toLowerCase().includes(q) || (addon.group || '').toLowerCase().includes(q))
    .forEach(addon => {
      if ((addon.group || 'Otros') !== lastGroup) {
        lastGroup = addon.group || 'Otros';
        const h = document.createElement('div');
        h.className = 'addon-category';
        h.textContent = lastGroup;
        grid.appendChild(h);
      }

      const name = addonText(addon);
      const div = document.createElement('div');
      const isSelected = pendingAddons.map(addonText).includes(name);
      const isPve = pveNames.includes(name);
      const isPvp = pvpNames.includes(name);
      div.className = 'aopt' + (isSelected ? ' selected' : '') + (isPve ? ' recommended-pve' : '') + (isPvp ? ' recommended-pvp' : '');
      div.innerHTML = `
        <div class="addon-title">${name}</div>
        <div class="addon-sub">${addon.note || ''}</div>
        <div class="addon-pill-row">
          ${isPve ? '<span class="addon-pill">PvE sugerido</span>' : ''}
          ${isPvp ? '<span class="addon-pill">PvP sugerido</span>' : ''}
          <span class="addon-pill">${addon.type || 'efecto'}</span>
        </div>
      `;
      div.onclick = () => toggleAddon(addon, div);
      grid.appendChild(div);
    });
}

function toggleAddon(addon, el) {
  const name = addonText(addon);
  if (pendingAddons.map(addonText).includes(name)) {
    pendingAddons = pendingAddons.filter(a => addonText(a) !== name);
  } else {
    if (pendingAddons.length >= 2) {
      alert('⚠️ Máximo 2 addons por habilidad (regla del juego).');
      return;
    }
    pendingAddons.push(name);
  }
  renderAddonOptions();
}

function loadAddonPreset(mode) {
  if (addonModalIndex < 0) return;
  const skill = combo[addonModalIndex] || {};
  pendingAddons = recommendedAddonsForSkill(skill, mode).slice(0, 2).map(resolveAddonByName);
  renderAddonOptions();
}

function clearPendingAddons() {
  pendingAddons = [];
  renderAddonOptions();
}

function applyAddons() {
  if (addonModalIndex >= 0) {
    combo[addonModalIndex].addons = pendingAddons.map(a => addonText(a));
    renderCombo();
  }
  closeAddonModal();
}

function closeAddonModal() {
  document.getElementById('addon-modal').classList.remove('active');
  addonModalIndex = -1;
  pendingAddons = [];
}

// Cerrar modal al tocar el overlay
document.getElementById('addon-modal').addEventListener('click', function(e) {
  if (e.target === this) closeAddonModal();
});
document.getElementById('input-modal').addEventListener('click', function(e) {
  if (e.target === this) closeInputModal();
});

const inputModalEl = document.getElementById('input-modal');
if (inputModalEl) {
  inputModalEl.addEventListener('click', function(e) {
    if (e.target === this) closeInputModal();
  });
}

// ══════════════════════════════════════════════════
//  GUARDAR / CARGAR COMBOS
// ══════════════════════════════════════════════════
function saveCombo() {
  if (combo.length === 0) return;
  const name = prompt('Nombre para este combo:');
  if (!name || !name.trim()) return;

  savedCombos.push({
    name: name.trim(),
    class: currentClass,
    spec: currentSpec,
    skills: JSON.parse(JSON.stringify(combo)),
    date: new Date().toLocaleDateString('es-MX')
  });

  try { localStorage.setItem('bdo_combos', JSON.stringify(savedCombos)); } catch(e) {}
  renderSavedCombos();
}

function loadCombo(idx) {
  const c = savedCombos[idx];
  if (!c) return;
  currentClass = c.class;
  currentSpec  = c.spec;
  document.getElementById('class-select').value = currentClass;
  document.getElementById('btn-suc').classList.toggle('active', currentSpec === 'succession');
  document.getElementById('btn-awk').classList.toggle('active', currentSpec === 'awakening');
  combo = JSON.parse(JSON.stringify(c.skills));
  filterSkills();
  renderCombo();
  document.getElementById('analysis').style.display = 'none';
}

function deleteCombo(idx) {
  if (!confirm('¿Borrar este combo?')) return;
  savedCombos.splice(idx, 1);
  try { localStorage.setItem('bdo_combos', JSON.stringify(savedCombos)); } catch(e) {}
  renderSavedCombos();
}

function renderSavedCombos() {
  const section = document.getElementById('saved-section');
  const list    = document.getElementById('saved-list');
  if (!savedCombos.length) { section.style.display = 'none'; return; }
  section.style.display = 'block';
  list.innerHTML = savedCombos.map((c, i) => `
    <div class="saved-item">
      <span>${c.name} <span style="color:var(--muted);font-size:.72rem">(${c.class.toUpperCase()} · ${c.spec === 'succession' ? 'Suc' : 'Awk'} · ${c.date || ''})</span></span>
      <div class="sbtns">
        <button onclick="loadCombo(${i})">📂</button>
        <button onclick="deleteCombo(${i})">🗑️</button>
      </div>
    </div>
  `).join('');
}


// ══════════════════════════════════════════════════
//  IMPORTAR / EXPORTAR COMBOS JSON
// ══════════════════════════════════════════════════
function exportCurrentCombo() {
  if (combo.length === 0) { alert('Primero arma un combo para exportarlo.'); return; }
  const payload = {
    app: 'BDO Combo Builder Xbox',
    version: '2.1.0-github',
    exportedAt: new Date().toISOString(),
    class: currentClass,
    spec: currentSpec,
    skills: combo
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bdo-${currentClass}-${currentSpec}-combo.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function importComboFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const payload = JSON.parse(reader.result);
      if (!payload.skills || !Array.isArray(payload.skills)) throw new Error('JSON inválido');
      currentClass = payload.class || currentClass;
      currentSpec = payload.spec || currentSpec;
      combo = JSON.parse(JSON.stringify(payload.skills));
      document.getElementById('class-select').value = currentClass;
      document.getElementById('btn-suc').classList.toggle('active', currentSpec === 'succession');
      document.getElementById('btn-awk').classList.toggle('active', currentSpec === 'awakening');
      filterSkills();
      renderCombo();
      document.getElementById('analysis').style.display = 'none';
    } catch (err) {
      alert('No pude importar ese archivo. Asegúrate de que sea un combo JSON exportado desde esta app.');
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsText(file);
}


// ══════════════════════════════════════════════════
//  COMBOS RECOMENDADOS
// ══════════════════════════════════════════════════
function renderRecommendedCombos() {
  const list = document.getElementById('recommended-list');
  if (!list || typeof RECOMMENDED_COMBOS === 'undefined') return;
  const group = RECOMMENDED_COMBOS[currentClass]?.[currentSpec] || [];
  const skills = D[currentClass]?.[currentSpec] || [];
  if (!group.length) { list.innerHTML = '<div class="tip-item">Sin combos recomendados para esta clase/spec.</div>'; return; }
  list.innerHTML = group.map((c, idx) => {
    const recSkills = c.skills.map(i => skills[i]).filter(Boolean);
    const names = recSkills.map(s => s?.nombre || 'Skill').join(' ➜ ');
    const seqHtml = comboButtonSequenceHtml(recSkills);
    return `<div class="tip-item" style="display:block">
      <div><b>${c.name}</b></div>
      <div style="margin:4px 0;color:var(--text);font-size:.76rem">${names}</div>
      <div class="combo-button-sequence">
        <div class="seq-title">Secuencia de botones</div>
        ${seqHtml}
      </div>
      <div style="font-size:.72rem;margin-top:6px">${c.note || ''}</div>
      <button class="btn save" style="margin-top:6px;padding:4px 8px" onclick="loadRecommendedCombo(${idx})">Cargar combo</button>
    </div>`;
  }).join('');
}
function loadRecommendedCombo(idx) {
  const rec = RECOMMENDED_COMBOS[currentClass]?.[currentSpec]?.[idx];
  const skills = D[currentClass]?.[currentSpec] || [];
  if (!rec) return;
  combo = rec.skills.map(i => skills[i]).filter(Boolean).map(s => ({...s, input_xbox: getSkillInput(s), addons: []}));
  renderCombo();
  document.getElementById('analysis').style.display = 'none';
}


// ══════════════════════════════════════════════════
//  MODO ENTRENAMIENTO XBOX + SIMULADOR DE COOLDOWNS
// ══════════════════════════════════════════════════
let trainingIndex = 0;

function extractXboxButtons(inputText) {
  const text = String(inputText || '').toUpperCase();
  const buttons = [];
  ['LT','LB','RT','RB','A','B','X','Y','LS','RS'].forEach(b => {
    if (new RegExp('\\b' + b + '\\b').test(text)) buttons.push(b);
  });
  if (/LS[↑↓←→]/.test(text)) buttons.push('LS');
  if (/RS[↑↓←→]/.test(text)) buttons.push('RS');
  if (/[↑↓←→]|DPAD|D-PAD/.test(text)) buttons.push('DPAD');
  return [...new Set(buttons)];
}

function clearControllerHighlights() {
  document.querySelectorAll('.xb-btn').forEach(btn => btn.classList.remove('active'));
}

function highlightXboxInput(inputText) {
  clearControllerHighlights();
  extractXboxButtons(inputText).forEach(b => {
    const el = document.querySelector(`.xb-btn[data-btn="${b}"]`);
    if (el) el.classList.add('active');
  });
}

function startTraining() {
  if (!combo.length) {
    alert('Primero arma o carga un combo.');
    return;
  }
  trainingIndex = 0;
  const panel = document.getElementById('training-panel');
  if (panel) panel.classList.add('active');
  renderTrainingMode();
  setTimeout(() => panel?.scrollIntoView({behavior:'smooth', block:'start'}), 50);
}

function stopTraining() {
  const panel = document.getElementById('training-panel');
  if (panel) panel.classList.remove('active');
  clearControllerHighlights();
}

function nextTrainingStep() {
  if (!combo.length) return;
  trainingIndex = Math.min(combo.length - 1, trainingIndex + 1);
  renderTrainingMode();
}

function prevTrainingStep() {
  if (!combo.length) return;
  trainingIndex = Math.max(0, trainingIndex - 1);
  renderTrainingMode();
}

function renderTrainingMode() {
  const current = combo[trainingIndex];
  const currentBox = document.getElementById('training-current');
  const steps = document.getElementById('training-steps');
  if (!current || !currentBox || !steps) return;

  highlightXboxInput(current.input_xbox || '');

  currentBox.innerHTML = `
    <h3>${skillIconHtml(current)} ${current.nombre}</h3>
    <div class="training-input">${formatXbox(current.input_xbox || 'Sin input')}</div>
    <div class="training-meta">
      <span class="badge" style="background:#27272a;color:#e5e7eb">Paso ${trainingIndex + 1}/${combo.length}</span>
      <span class="badge" style="background:#27272a;color:#e5e7eb">CD ${typeof current.cooldown === 'number' ? current.cooldown + 's' : '—'}</span>
      ${current.proteccion && current.proteccion !== 'Ninguna' ? `<span class="badge ${current.proteccion.includes('SA') ? 'b-sa' : current.proteccion.includes('FG') ? 'b-fg' : 'b-ifr'}">${current.proteccion}</span>` : ''}
      ${current.cc && current.cc !== 'Ninguno' ? `<span class="badge b-cc">${current.cc}</span>` : ''}
    </div>
  `;

  steps.innerHTML = combo.map((s, i) => `
    <div class="training-step ${i === trainingIndex ? 'active' : ''} ${i < trainingIndex ? 'done' : ''}" onclick="trainingIndex=${i}; renderTrainingMode();">
      <div class="step-num">${i + 1}</div>
      <div>
        <div class="step-name">${skillIconHtml(s)} ${s.nombre}</div>
        <div class="step-input">${formatXbox(s.input_xbox || '')}</div>
      </div>
      <div style="font-size:.72rem;color:var(--muted)">${typeof s.cooldown === 'number' ? s.cooldown + 's' : '—'}</div>
    </div>
  `).join('');
}

function countByValue(arr) {
  return arr.reduce((acc, v) => {
    if (!v || v === 'Ninguno') return acc;
    acc[v] = (acc[v] || 0) + 1;
    return acc;
  }, {});
}

function ratingStars(score) {
  const full = Math.max(0, Math.min(5, Math.round(score)));
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}

function tierFromScore(score) {
  if (score >= 90) return 'S+';
  if (score >= 80) return 'S';
  if (score >= 70) return 'A';
  if (score >= 60) return 'B';
  return 'C';
}

function simulateCooldowns() {
  if (!combo.length) {
    alert('Primero arma o carga un combo.');
    return;
  }
  const sim = document.getElementById('cooldown-sim');
  const content = document.getElementById('cooldown-content');
  const stats = document.getElementById('combo-stats');
  if (!sim || !content || !stats) return;

  sim.classList.add('active');

  // Estimación simple: cada habilidad ocupa 1.25 segundos. Sirve para ver si repites una skill antes de su CD.
  const stepTime = 1.25;
  const lastUsed = {};
  const rows = [];
  let warnings = 0;

  combo.forEach((s, i) => {
    const t = i * stepTime;
    const cd = typeof s.cooldown === 'number' ? s.cooldown : 0;
    const key = s.nombre;
    let status = 'Lista';
    let cls = 'cd-ok';
    let pct = 100;

    if (lastUsed[key] !== undefined && cd > 0) {
      const elapsed = t - lastUsed[key];
      const remaining = Math.max(0, cd - elapsed);
      if (remaining > 0.05) {
        status = `CD ${remaining.toFixed(1)}s`;
        cls = 'cd-warn';
        pct = Math.max(8, Math.min(100, (elapsed / cd) * 100));
        warnings++;
      }
    }
    lastUsed[key] = t;
    rows.push({ skill:s, status, cls, pct, time:t });
  });

  content.innerHTML = rows.map((r, i) => `
    <div class="cd-row">
      <div>${i+1}. ${r.skill.nombre}</div>
      <div class="cd-bar"><div class="cd-fill" style="width:${r.pct}%"></div></div>
      <div class="${r.cls}">${r.status}</div>
    </div>
  `).join('');

  const protectedCount = combo.filter(s => s.proteccion && s.proteccion !== 'Ninguna').length;
  const ccCount = combo.filter(s => s.cc && s.cc !== 'Ninguno').length;
  const addonCount = combo.reduce((n, s) => n + ((s.addons || []).length), 0);
  const debuffCount = combo.filter(s => s.debuffs && s.debuffs !== 'Ninguno').length;
  const buffCount = combo.filter(s => s.buffs && s.buffs !== 'Ninguno').length + addonCount;

  const protectionScore = combo.length ? (protectedCount / combo.length) * 100 : 0;
  const ccScore = Math.min(100, ccCount * 22);
  const buffScore = Math.min(100, (buffCount + debuffCount) * 12);
  const cdScore = Math.max(0, 100 - warnings * 25);
  const pveScore = Math.round((protectionScore * .25) + (buffScore * .35) + (cdScore * .25) + (ccScore * .15));
  const pvpScore = Math.round((protectionScore * .40) + (ccScore * .30) + (cdScore * .20) + (buffScore * .10));

  stats.innerHTML = `
    <div class="stat-card"><div class="label">PvE</div><div class="value">${tierFromScore(pveScore)}</div><div class="star-rating">${ratingStars(pveScore/20)}</div></div>
    <div class="stat-card"><div class="label">PvP</div><div class="value">${tierFromScore(pvpScore)}</div><div class="star-rating">${ratingStars(pvpScore/20)}</div></div>
    <div class="stat-card"><div class="label">Protección</div><div class="value">${Math.round(protectionScore)}%</div><div class="star-rating">${ratingStars(protectionScore/20)}</div></div>
    <div class="stat-card"><div class="label">Cooldowns</div><div class="value">${warnings ? warnings + ' aviso(s)' : 'OK'}</div><div class="star-rating">${ratingStars(cdScore/20)}</div></div>
  `;

  setTimeout(() => sim.scrollIntoView({behavior:'smooth', block:'start'}), 50);
}

// Mejora: al renderizar combo, refresca entrenamiento si está abierto
const _oldRenderComboForTraining = renderCombo;
renderCombo = function() {
  _oldRenderComboForTraining();
  const panel = document.getElementById('training-panel');
  if (panel && panel.classList.contains('active') && combo.length) {
    trainingIndex = Math.min(trainingIndex, combo.length - 1);
    renderTrainingMode();
  }
};



// ══════════════════════════════════════════════════
//  ADDONS RECOMENDADOS POR COMBO / BUILD RÁPIDA
// ══════════════════════════════════════════════════
function applyRecommendedAddonsToCombo(mode='pve') {
  if (!combo.length) {
    alert('Primero arma o carga un combo.');
    return;
  }
  const maxSkillsWithAddons = 6;
  let applied = 0;
  combo.forEach((s) => {
    if (applied >= maxSkillsWithAddons) {
      s.addons = s.addons || [];
      return;
    }
    s.addons = recommendedAddonsForSkill(s, mode).slice(0, 2).map(resolveAddonByName);
    applied++;
  });
  renderCombo();
  showBuildPanel(mode);
  analyzeCombo();
}

function showBuildPanel(mode='pve') {
  const panel = document.getElementById('build-panel');
  if (!panel) return;
  panel.classList.add('active');
  setTimeout(() => panel.scrollIntoView({behavior:'smooth', block:'nearest'}), 50);
}



// ══════════════════════════════════════════════════
//  ENTRENADOR INTELIGENTE / v0.7
// ══════════════════════════════════════════════════
function normalizeAddonName(addon) {
  return addonText(addon)
    .replace(/[^\wÁÉÍÓÚÜÑáéíóúüñ /+-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function addonFamily(addon) {
  const t = normalizeAddonName(addon);
  if (t.includes('critical hit rate') || t.includes('prob')) return 'crit_rate';
  if (t.includes('critical') || t.includes('crítico')) return 'crit_damage';
  if (t.includes('attack/casting') || t.includes('ataque/casteo')) return 'atk_speed';
  if (t.includes('accuracy') || t.includes('precisión')) return t.includes('enemy') || t.includes('enemig') ? 'enemy_accuracy' : 'accuracy';
  if (t.includes('dp') || t.includes('defensa')) return t.includes('enemy') || t.includes('enemig') ? 'enemy_dp' : 'dp';
  if (t.includes('evasion') || t.includes('evasión')) return t.includes('enemy') || t.includes('enemig') ? 'enemy_evasion' : 'evasion';
  if (t.includes('movement') || t.includes('movimiento')) return t.includes('enemy') || t.includes('enemig') ? 'enemy_move_speed' : 'move_speed';
  if (t.includes('back attack') || t.includes('espalda')) return 'back_attack';
  if (t.includes('down attack') || t.includes('suelo')) return 'down_attack';
  if (t.includes('air attack') || t.includes('aéreo')) return 'air_attack';
  if (t.includes('hp')) return 'hp_recovery';
  if (t.includes('mp') || t.includes('wp') || t.includes('sp')) return 'resource_recovery';
  if (t.includes('down smash')) return 'down_smash';
  if (t.includes('air smash')) return 'air_smash';
  return t || 'unknown';
}

function comboMetrics() {
  const total = combo.length || 1;
  const protectedCount = combo.filter(s => s.proteccion && s.proteccion !== 'Ninguna').length;
  const unprotectedCC = combo.filter(s => s.cc && s.cc !== 'Ninguno' && (!s.proteccion || s.proteccion === 'Ninguna')).length;
  const ccList = combo.filter(s => s.cc && s.cc !== 'Ninguno').map(s => s.cc);
  const debuffs = [];
  const buffs = [];
  const addonFamilies = {};
  let cdWarnings = 0;

  combo.forEach((s, i) => {
    if (s.buffs && s.buffs !== 'Ninguno') buffs.push(s.buffs);
    if (s.debuffs && s.debuffs !== 'Ninguno') debuffs.push(s.debuffs);
    (s.addons || []).forEach(a => {
      const fam = addonFamily(a);
      addonFamilies[fam] = (addonFamilies[fam] || 0) + 1;
      if (addonKind(a) === 'debuff') debuffs.push(addonText(a));
      else buffs.push(addonText(a));
    });

    const priorIndex = combo.slice(0, i).map(x => x.nombre).lastIndexOf(s.nombre);
    if (priorIndex >= 0 && typeof s.cooldown === 'number') {
      const elapsed = (i - priorIndex) * COMBO_STEP_TIME;
      if (s.cooldown - elapsed > 0.05) cdWarnings++;
    }
  });

  const protectionPct = Math.round((protectedCount / total) * 100);
  const hasEnemyDP = debuffs.some(d => /DP|defensa/i.test(d));
  const hasEnemyEva = debuffs.some(d => /evas|evasion/i.test(d));
  const hasAccuracy = buffs.concat(debuffs).some(d => /accuracy|precisión/i.test(d));
  const hasCrit = buffs.some(d => /crit|crítico/i.test(d));
  const hasSpeed = buffs.some(d => /attack\/casting|ataque\/casteo|vel/i.test(d));
  const repeatedAddonFamilies = Object.entries(addonFamilies).filter(([k, v]) => v > 1 && k !== 'unknown');

  const pveScore = Math.max(0, Math.min(100,
    30 + protectionPct * 0.25 + (hasEnemyDP ? 15 : 0) + (hasCrit ? 12 : 0) +
    (hasSpeed ? 10 : 0) + (hasAccuracy ? 8 : 0) - cdWarnings * 12 - unprotectedCC * 8
  ));
  const pvpScore = Math.max(0, Math.min(100,
    25 + protectionPct * 0.35 + (ccList.length ? 12 : 0) + (hasAccuracy ? 12 : 0) +
    (hasEnemyDP ? 8 : 0) + (hasEnemyEva ? 6 : 0) - cdWarnings * 10 - Math.max(0, ccList.length - 2) * 10 - unprotectedCC * 10
  ));

  return {
    total, protectedCount, protectionPct, unprotectedCC, ccList, debuffs, buffs,
    hasEnemyDP, hasEnemyEva, hasAccuracy, hasCrit, hasSpeed,
    repeatedAddonFamilies, cdWarnings, pveScore: Math.round(pveScore), pvpScore: Math.round(pvpScore)
  };
}

function scoreTier(score) {
  if (score >= 90) return 'S+';
  if (score >= 82) return 'S';
  if (score >= 72) return 'A';
  if (score >= 62) return 'B';
  if (score >= 50) return 'C';
  return 'D';
}

function coachItem(type, title, body, mini='') {
  return `<div class="coach-item ${type}">
    <div class="coach-title">${title}</div>
    <div>${body}</div>
    ${mini ? `<div class="coach-mini">${mini}</div>` : ''}
  </div>`;
}

function findBetterSkillSuggestion(metrics) {
  const skills = D[currentClass]?.[currentSpec] || [];
  if (!skills.length) return null;

  if (!metrics.hasEnemyDP) {
    return skills.find(s => s.debuffs && s.debuffs !== 'Ninguno' && /DP|debuff|enemigo/i.test(s.debuffs));
  }
  if (metrics.protectionPct < 70) {
    return skills.find(s => s.proteccion && s.proteccion !== 'Ninguna' && !combo.some(c => c.nombre === s.nombre));
  }
  if (metrics.ccList.length === 0) {
    return skills.find(s => s.cc && s.cc !== 'Ninguno' && s.proteccion && s.proteccion !== 'Ninguna');
  }
  return skills.find(s => !combo.some(c => c.nombre === s.nombre) && cooldownStateForSkill(s).ready);
}

function runSmartCoach() {
  if (!combo.length) {
    alert('Primero arma o carga un combo.');
    return;
  }

  const panel = document.getElementById('smart-coach-panel');
  const content = document.getElementById('smart-coach-content');
  if (!panel || !content) return;

  const m = comboMetrics();
  const items = [];

  if (m.cdWarnings > 0) {
    items.push(coachItem('bad', '❌ Cooldowns mal usados', `Hay <b>${m.cdWarnings}</b> habilidad(es) que se repiten antes de estar listas.`, 'Usa un filler o cambia el orden del combo.'));
  } else {
    items.push(coachItem('good', '✅ Cooldowns correctos', 'No detecté repeticiones antes del cooldown con la estimación actual.'));
  }

  if (m.protectionPct < 60) {
    items.push(coachItem('bad', '🛡 Protección baja', `Solo <b>${m.protectionPct}%</b> del combo tiene SA/FG/I-Frame.`, 'En PvP esto te puede cortar el combo muy fácil.'));
  } else if (m.protectionPct < 80) {
    items.push(coachItem('warn', '⚠ Protección mejorable', `<b>${m.protectionPct}%</b> del combo está protegido.`, 'Intenta meter más SA/FG/I-Frame en entrada y salida.'));
  } else {
    items.push(coachItem('good', '✅ Buena protección', `<b>${m.protectionPct}%</b> del combo está protegido.`));
  }

  if (!m.hasEnemyDP) {
    items.push(coachItem('warn', '📉 Falta debuff de DP enemigo', 'No detecté Enemy DP / Defensa del enemigo en habilidades o addons.', 'Para PvE suele ser de los debuffs más valiosos.'));
  } else {
    items.push(coachItem('good', '✅ Debuff de defensa detectado', 'El combo incluye reducción de DP/defensa del enemigo.'));
  }

  if (!m.hasCrit) {
    items.push(coachItem('warn', '💥 Falta crítico', 'No detecté Critical Hit Rate / Critical Damage en addons.', 'Puede bajar el daño sostenido.'));
  }

  if (!m.hasSpeed) {
    items.push(coachItem('warn', '⚡ Falta velocidad', 'No detecté Attack/Casting Speed en addons.', 'Puede hacer el combo menos fluido.'));
  }

  if (!m.hasAccuracy) {
    items.push(coachItem('warn', '🎯 Falta precisión', 'No detecté Accuracy propia o reducción de Accuracy/Evasion enemiga.', 'Muy importante en PvP o contra objetivos evasivos.'));
  }

  if (m.unprotectedCC > 0) {
    items.push(coachItem('bad', '💫 CC sin protección', `Hay <b>${m.unprotectedCC}</b> CC sin SA/FG/I-Frame.`, 'Puede funcionar en PvE, pero en PvP es riesgoso.'));
  }

  if (m.ccList.length > 2) {
    items.push(coachItem('warn', '⚠ Límite práctico de CC PvP', `Detecté <b>${m.ccList.length}</b> CC en el combo.`, 'En PvP no todos van a contar; prioriza el primer y segundo CC.'));
  }

  if (m.repeatedAddonFamilies.length) {
    const repeated = m.repeatedAddonFamilies.map(([k,v]) => `${k} x${v}`).join(', ');
    items.push(coachItem('warn', '⚠ Addons repetidos', `Detecté posibles addons del mismo tipo: <b>${repeated}</b>.`, 'En BDO normalmente solo aplica el más fuerte o el de mayor duración.'));
  }

  const suggestion = findBetterSkillSuggestion(m);
  const suggestionHtml = suggestion ? `
    <div class="coach-suggestion-box">
      <h4>💡 Sugerencia rápida</h4>
      <div>Prueba meter o mover esta habilidad:</div>
      <div class="coach-suggestion-flow">
        <span class="coach-chip">${skillIconHtml(suggestion)} ${suggestion.nombre}</span>
        <span class="coach-chip">🎮 ${formatXbox(getSkillInput(suggestion) || suggestion.input_xbox || '')}</span>
        <span class="coach-chip">⏱ ${typeof suggestion.cooldown === 'number' ? suggestion.cooldown + 's' : '—'}</span>
        <span class="coach-chip">🛡 ${suggestion.proteccion || '—'}</span>
      </div>
    </div>
  ` : '';

  content.innerHTML = `
    <div class="coach-score-grid">
      <div class="coach-score-card"><div class="label">PvE</div><div class="score">${scoreTier(m.pveScore)}</div><div class="coach-mini">${m.pveScore}/100</div></div>
      <div class="coach-score-card"><div class="label">PvP</div><div class="score">${scoreTier(m.pvpScore)}</div><div class="coach-mini">${m.pvpScore}/100</div></div>
      <div class="coach-score-card"><div class="label">Protección</div><div class="score">${m.protectionPct}%</div><div class="coach-mini">${m.protectedCount}/${m.total} skills</div></div>
      <div class="coach-score-card"><div class="label">CC</div><div class="score">${m.ccList.length}</div><div class="coach-mini">${m.ccList.join(' / ') || 'Sin CC'}</div></div>
    </div>
    <div class="coach-list">${items.join('')}</div>
    ${suggestionHtml}
  `;

  panel.classList.add('active');
  setTimeout(() => panel.scrollIntoView({behavior:'smooth', block:'start'}), 50);
}



// ══════════════════════════════════════════════════
//  ÁRBOL DE HABILIDADES INTERACTIVO / v0.8
// ══════════════════════════════════════════════════
let treeSelectedIndex = -1;
let treeFilter = 'all';

function toggleSkillTree(show=true) {
  const panel = document.getElementById('skill-tree-panel');
  if (!panel) return;
  panel.classList.toggle('active', !!show);
  if (show) {
    renderSkillTree();
    setTimeout(() => panel.scrollIntoView({behavior:'smooth', block:'start'}), 50);
  }
}

function setTreeFilter(filter) {
  treeFilter = filter;
  renderSkillTree();
}

function skillTreeRows(skills) {
  const rows = [];
  for (let i = 0; i < skills.length; i += 4) {
    rows.push(skills.slice(i, i + 4).map((skill, j) => ({ skill, index: i + j })));
  }
  return rows;
}

function treeSkillVisible(s) {
  if (treeFilter === 'all') return true;
  if (treeFilter === 'protected') return s.proteccion && s.proteccion !== 'Ninguna';
  if (treeFilter === 'cc') return s.cc && s.cc !== 'Ninguno';
  if (treeFilter === 'buff') return s.buffs && s.buffs !== 'Ninguno';
  if (treeFilter === 'debuff') return s.debuffs && s.debuffs !== 'Ninguno';
  return true;
}

function renderTreeFilterRow() {
  const row = document.getElementById('tree-filter-row');
  if (!row) return;
  const filters = [
    ['all','Todas'],
    ['protected','Protegidas'],
    ['cc','CC'],
    ['buff','Buff'],
    ['debuff','Debuff']
  ];
  row.innerHTML = filters.map(([key, label]) =>
    `<button class="tree-small-btn ${treeFilter === key ? 'active' : ''}" onclick="setTreeFilter('${key}')">${label}</button>`
  ).join('');
}

function renderSkillTree() {
  const panel = document.getElementById('skill-tree-panel');
  const board = document.getElementById('tree-board');
  if (!panel || !board) return;

  renderTreeFilterRow();

  const skills = (D[currentClass]?.[currentSpec] || []).map((s, i) => ({...s, __index:i}));
  const visible = skills.filter(treeSkillVisible);

  if (!visible.length) {
    board.innerHTML = `<div style="color:var(--muted);font-size:.82rem">No hay habilidades para mostrar con este filtro.</div>`;
    return;
  }

  const rows = skillTreeRows(visible);
  board.innerHTML = rows.map(row => `
    <div class="tree-row">
      ${row.map((entry, pos) => {
        const s = entry.skill;
        const st = cooldownStateForSkill(s);
        const protClass = s.proteccion && s.proteccion !== 'Ninguna'
          ? (s.proteccion.includes('SA') ? 'b-sa' : s.proteccion.includes('FG') ? 'b-fg' : 'b-ifr')
          : '';
        const selected = treeSelectedIndex === s.__index ? 'selected' : '';
        const cdClass = st.ready ? 'ready' : 'cooldown-risk';
        return `
          ${pos ? '<div class="tree-link">➜</div>' : ''}
          <div class="tree-node ${selected} ${cdClass}" onclick="selectTreeSkill(${s.__index})">
            <div class="tree-node-head">
              <span class="tree-node-icon">${skillIconHtml(s)}</span>
              <div>
                <div class="tree-node-name">${s.nombre}</div>
                <div class="tree-node-input">${formatXbox(getSkillInput(s) || s.input_xbox || '')}</div>
              </div>
            </div>
            <div class="tree-node-badges">
              ${s.proteccion && s.proteccion !== 'Ninguna' ? `<span class="badge ${protClass}">${s.proteccion}</span>` : `<span class="badge" style="background:#27272a;color:#a1a1aa">Sin prot.</span>`}
              ${s.cc && s.cc !== 'Ninguno' ? `<span class="badge b-cc">${s.cc}</span>` : ''}
              ${typeof s.cooldown === 'number' ? `<span class="badge" style="background:#27272a;color:#e5e7eb">${s.cooldown}s</span>` : ''}
              ${st.ready ? `<span class="badge" style="background:#052e16;color:#86efac">Lista</span>` : `<span class="badge" style="background:#3b0a0a;color:#fecaca">CD ${st.remaining.toFixed(1)}s</span>`}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `).join('');

  if (treeSelectedIndex < 0 && visible[0]) {
    selectTreeSkill(visible[0].__index, false);
  } else if (treeSelectedIndex >= 0) {
    renderTreeDetail(treeSelectedIndex);
  }
}

function selectTreeSkill(index, rerender=true) {
  treeSelectedIndex = index;
  if (rerender) renderSkillTree();
  renderTreeDetail(index);
}

function recommendedChainForSkill(index) {
  const skills = D[currentClass]?.[currentSpec] || [];
  const chain = [];
  for (let i = index; i < Math.min(skills.length, index + 4); i++) {
    chain.push(skills[i]);
  }
  if (chain.length < 4) {
    for (let i = 0; chain.length < 4 && i < skills.length; i++) {
      if (!chain.includes(skills[i])) chain.push(skills[i]);
    }
  }
  return chain;
}

function renderTreeDetail(index) {
  const detail = document.getElementById('tree-detail');
  const skills = D[currentClass]?.[currentSpec] || [];
  const s = skills[index];
  if (!detail || !s) return;

  const pve = recommendedAddonsForSkill(s, 'pve').slice(0,2);
  const pvp = recommendedAddonsForSkill(s, 'pvp').slice(0,2);
  const st = cooldownStateForSkill(s);
  const chain = recommendedChainForSkill(index);

  detail.innerHTML = `
    <div class="tree-detail-title">
      ${skillIconHtml(s)}
      <div>
        <h3>${s.nombre}</h3>
        <div style="color:var(--muted);font-size:.76rem">${currentClass.toUpperCase()} · ${currentSpec === 'succession' ? 'Sucesión' : 'Despertar'}</div>
      </div>
    </div>

    <div class="tree-detail-grid">
      <div class="tree-detail-cell"><span>Input Xbox</span><b>${formatXbox(getSkillInput(s) || s.input_xbox || '')}</b></div>
      <div class="tree-detail-cell"><span>Cooldown</span><b>${typeof s.cooldown === 'number' ? s.cooldown + 's' : '—'} · ${st.ready ? 'Lista' : 'CD ' + st.remaining.toFixed(1) + 's'}</b></div>
      <div class="tree-detail-cell"><span>Protección</span><b>${protectionLabel(s.proteccion)}</b></div>
      <div class="tree-detail-cell"><span>CC</span><b>${s.cc && s.cc !== 'Ninguno' ? s.cc : '—'}</b></div>
      <div class="tree-detail-cell"><span>Buff</span><b>${s.buffs && s.buffs !== 'Ninguno' ? s.buffs : '—'}</b></div>
      <div class="tree-detail-cell"><span>Debuff</span><b>${s.debuffs && s.debuffs !== 'Ninguno' ? s.debuffs : '—'}</b></div>
    </div>

    <div class="tree-chain-box">
      <h4>💜 Addons recomendados</h4>
      <div class="tree-chain-flow">
        <span class="tree-chain-chip">PvE: ${pve.map(resolveAddonByName).join(' / ')}</span>
        <span class="tree-chain-chip">PvP: ${pvp.map(resolveAddonByName).join(' / ')}</span>
      </div>
    </div>

    <div class="tree-chain-box">
      <h4>🔗 Cadena sugerida</h4>
      <div class="tree-chain-flow">
        ${chain.map((x, i) => `${i ? '<span style="color:var(--muted)">➜</span>' : ''}<span class="tree-chain-chip">${skillIconHtml(x)} ${x.nombre}<br><small>${formatXbox(getSkillInput(x) || x.input_xbox || '')}</small></span>`).join('')}
      </div>
    </div>

    <div class="tree-detail-actions">
      <button class="btn primary" onclick="addSkill(D[currentClass][currentSpec][${index}]); renderSkillTree();">➕ Agregar al combo</button>
      <button class="btn" onclick="openInputModal(${index})">🎮 Editar botones</button>
      <button class="btn save" onclick="addTreeSkillWithPreset(${index}, 'pve')">⚔ Agregar con PvE</button>
      <button class="btn save" onclick="addTreeSkillWithPreset(${index}, 'pvp')">🛡 Agregar con PvP</button>
    </div>

    <div class="coach-mini" style="margin-top:8px">
      ${s.inputStatus ? 'Estado: ' + s.inputStatus : 'Estado: sin etiqueta'} · Verificación: ${s.verified || 'community'}
    </div>
  `;
}

function addTreeSkillWithPreset(index, mode='pve') {
  const skill = D[currentClass]?.[currentSpec]?.[index];
  if (!skill) return;
  const newSkill = {
    ...skill,
    input_xbox: getSkillInput(skill),
    addons: recommendedAddonsForSkill(skill, mode).slice(0,2).map(resolveAddonByName)
  };
  const state = cooldownStateForSkill(newSkill);
  if (!state.ready) {
    const proceed = confirm(`${newSkill.nombre} todavía estaría en cooldown (${state.remaining.toFixed(1)}s). ¿Agregar de todos modos?`);
    if (!proceed) return;
  }
  combo.push(newSkill);
  renderCombo();
  renderSkillTree();
}



// ══════════════════════════════════════════════════
//  SIMULADOR DE COMBATE + BUFF/DEBUFF UPTIME / v0.9
// ══════════════════════════════════════════════════
function addonDurationByFamily(addon, tier=1) {
  const fam = addonFamily(addon);
  // Duraciones aproximadas basadas en grupos modernos: se usan como estimación.
  const t = Math.max(1, Math.min(3, Number(tier || 1)));
  const tables = {
    // Offensive A
    crit_rate:[7,12,20], atk_speed:[7,12,20], move_speed:[7,12,20], accuracy:[7,12,20],
    // Offensive B
    crit_damage:[5,7,10], back_attack:[5,7,10], down_attack:[5,7,10], air_attack:[5,7,10],
    // Defensive
    dp:[10,15,25], evasion:[10,15,25],
    // Debuffs A/B
    enemy_dp:[7,10,12], enemy_evasion:[7,10,12], enemy_accuracy:[4,7,10],
    enemy_move_speed:[4,7,10], enemy_atk_speed:[4,7,10],
    // Other
    hp_recovery:[5,7,10], resource_recovery:[5,7,10], down_smash:[5,7,10], air_smash:[5,7,10]
  };
  return (tables[fam] || [7,10,12])[t-1];
}

function skillDuration(skill) {
  // Estimación segura: si luego agregamos animationTime por skill, se usará ese valor.
  return Number(skill.animationTime || skill.castTime || COMBO_STEP_TIME || 1.25);
}

function effectLabelFromAddon(addon) {
  const fam = addonFamily(addon);
  const labels = {
    crit_rate:'Critical Rate', crit_damage:'Critical Damage', atk_speed:'Attack/Casting Speed',
    move_speed:'Movement Speed', accuracy:'Accuracy', back_attack:'Back Attack',
    down_attack:'Down Attack', air_attack:'Air Attack', dp:'All DP', evasion:'All Evasion',
    enemy_dp:'Enemy DP', enemy_evasion:'Enemy Evasion', enemy_accuracy:'Enemy Accuracy',
    enemy_atk_speed:'Enemy Attack/Casting Speed', enemy_move_speed:'Enemy Movement Speed',
    hp_recovery:'HP Recovery', resource_recovery:'MP/WP/SP Recovery',
    down_smash:'Down Smash', air_smash:'Air Smash'
  };
  return labels[fam] || addonText(addon);
}

function inferBaseEffects(skill) {
  const effects = [];
  if (skill.buffs && skill.buffs !== 'Ninguno') {
    effects.push({name: skill.buffs, kind:'buff', duration: 8 + Number(skill.addonTier || 1) * 2});
  }
  if (skill.debuffs && skill.debuffs !== 'Ninguno') {
    effects.push({name: skill.debuffs, kind:'debuff', duration: 7 + Number(skill.addonTier || 1) * 2});
  }
  (skill.addons || []).forEach(a => {
    effects.push({
      name: effectLabelFromAddon(a),
      kind: addonKind(a) === 'debuff' ? 'debuff' : 'buff',
      duration: addonDurationByFamily(a, skill.addonTier)
    });
  });
  return effects;
}

function buildCombatTimeline() {
  let t = 0;
  return combo.map((skill, index) => {
    const duration = skillDuration(skill);
    const start = t;
    const end = t + duration;
    t = end;
    return {
      index, skill, start, end, duration,
      protection: skill.proteccion || 'Ninguna',
      effects: inferBaseEffects(skill)
    };
  });
}

function calculateEffectUptime(events, totalTime) {
  const map = {};
  events.forEach(ev => {
    ev.effects.forEach(effect => {
      if (!effect.name || effect.name === 'Ninguno') return;
      const key = effect.name;
      if (!map[key]) map[key] = { name:key, kind:effect.kind, windows:[] };
      map[key].windows.push([ev.start, Math.min(totalTime, ev.start + effect.duration)]);
    });
  });

  return Object.values(map).map(effect => {
    const windows = effect.windows.sort((a,b)=>a[0]-b[0]);
    const merged = [];
    windows.forEach(w => {
      if (!merged.length || w[0] > merged[merged.length-1][1]) merged.push([...w]);
      else merged[merged.length-1][1] = Math.max(merged[merged.length-1][1], w[1]);
    });
    const active = merged.reduce((sum, w) => sum + Math.max(0, w[1]-w[0]), 0);
    return {
      ...effect,
      active,
      uptime: totalTime > 0 ? Math.min(100, Math.round((active / totalTime) * 100)) : 0
    };
  }).sort((a,b)=>b.uptime-a.uptime);
}

function protectionUptime(events, totalTime) {
  const protectedTime = events
    .filter(ev => ev.protection && ev.protection !== 'Ninguna')
    .reduce((sum, ev) => sum + ev.duration, 0);
  return totalTime ? Math.round((protectedTime / totalTime) * 100) : 0;
}

function runCombatSimulator() {
  if (!combo.length) {
    alert('Primero arma o carga un combo.');
    return;
  }

  const panel = document.getElementById('combat-sim-panel');
  const content = document.getElementById('combat-sim-content');
  if (!panel || !content) return;

  const events = buildCombatTimeline();
  const totalTime = events.length ? events[events.length-1].end : 0;
  const uptimes = calculateEffectUptime(events, totalTime);
  const protPct = protectionUptime(events, totalTime);
  const debuffUptime = uptimes.filter(e => e.kind === 'debuff');
  const buffUptime = uptimes.filter(e => e.kind !== 'debuff');

  const enemyDP = uptimes.find(e => /enemy dp|dp enemigo|defensa/i.test(e.name));
  const crit = uptimes.find(e => /critical|crit/i.test(e.name));
  const speed = uptimes.find(e => /speed|vel/i.test(e.name));
  const warnings = [];

  if (!enemyDP || enemyDP.uptime < 70) {
    warnings.push({type:'bad', text:`📉 Enemy DP / defensa enemiga tiene bajo uptime${enemyDP ? `: ${enemyDP.uptime}%` : ' o no aparece'}.`});
  } else {
    warnings.push({type:'good', text:`✅ Enemy DP / defensa enemiga tiene buen uptime: ${enemyDP.uptime}%.`});
  }
  if (!crit || crit.uptime < 60) warnings.push({type:'warn', text:`💥 El uptime de crítico/daño crítico es bajo${crit ? `: ${crit.uptime}%` : ' o no aparece'}.`});
  if (!speed || speed.uptime < 60) warnings.push({type:'warn', text:`⚡ El uptime de velocidad es bajo${speed ? `: ${speed.uptime}%` : ' o no aparece'}.`});
  if (protPct < 65) warnings.push({type:'bad', text:`🛡 Protección baja durante la línea de tiempo: ${protPct}%.`});
  else if (protPct < 82) warnings.push({type:'warn', text:`🛡 Protección aceptable pero mejorable: ${protPct}%.`});
  else warnings.push({type:'good', text:`✅ Muy buena protección estimada: ${protPct}%.`});

  const maxDuration = Math.max(...events.map(e => e.duration), 1);
  const timelineHtml = events.map(ev => {
    const width = Math.max(8, (ev.duration / maxDuration) * 100);
    const risk = ev.protection && ev.protection !== 'Ninguna' ? '' : 'warn';
    return `
      <div class="combat-row">
        <div class="combat-time">${ev.start.toFixed(1)}s</div>
        <div class="combat-skill">${skillIconHtml(ev.skill)} ${ev.skill.nombre}<br><span style="color:var(--muted);font-size:.7rem">${formatXbox(ev.skill.input_xbox || '')}</span></div>
        <div>
          <div class="combat-bar-wrap"><div class="combat-bar ${risk}" style="width:${width}%"></div></div>
          <div class="combat-legend">
            <span>${ev.protection || 'Sin protección'}</span>
            <span>${ev.skill.cc && ev.skill.cc !== 'Ninguno' ? ev.skill.cc : 'Sin CC'}</span>
            <span>${ev.duration.toFixed(2)}s estimado</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  function uptimeHtml(list, emptyText) {
    if (!list.length) return `<div style="color:var(--muted);font-size:.82rem">${emptyText}</div>`;
    return `<div class="uptime-list">${list.map(e => {
      const cls = e.uptime >= 80 ? '' : e.uptime >= 55 ? 'mid' : 'low';
      return `
        <div class="uptime-item">
          <div class="uptime-name">${e.kind === 'debuff' ? '📉' : '📈'} ${e.name}</div>
          <div class="uptime-bar-wrap"><div class="uptime-bar ${cls}" style="width:${e.uptime}%"></div></div>
          <div>${e.uptime}%</div>
        </div>
      `;
    }).join('')}</div>`;
  }

  const estimatedScore = Math.round(
    Math.min(100, (protPct * .35) + ((enemyDP?.uptime || 0) * .25) + ((crit?.uptime || 0) * .20) + ((speed?.uptime || 0) * .20))
  );

  content.innerHTML = `
    <div class="combat-summary-grid">
      <div class="combat-summary-card"><div class="label">Duración combo</div><div class="value">${totalTime.toFixed(1)}s</div></div>
      <div class="combat-summary-card"><div class="label">Protección</div><div class="value">${protPct}%</div></div>
      <div class="combat-summary-card"><div class="label">Buffs/Debuffs</div><div class="value">${uptimes.length}</div></div>
      <div class="combat-summary-card"><div class="label">Resultado PvE</div><div class="value">${scoreTier(estimatedScore)}</div></div>
    </div>

    <div class="combat-timeline">
      <div class="section-title">Línea de tiempo del combo</div>
      ${timelineHtml}
    </div>

    <div class="uptime-section">
      <div class="section-title">📈 Buff uptime</div>
      ${uptimeHtml(buffUptime, 'No se detectaron buffs activos.')}
    </div>

    <div class="uptime-section">
      <div class="section-title">📉 Debuff uptime</div>
      ${uptimeHtml(debuffUptime, 'No se detectaron debuffs activos.')}
    </div>

    <div class="combat-warnings">
      ${warnings.map(w => `<div class="combat-warning ${w.type}">${w.text}</div>`).join('')}
    </div>

    <div class="coach-mini" style="margin-top:10px">
      Nota: esta simulación usa tiempos estimados. Cuando agreguemos animationTime/cancelTime por habilidad será más exacta.
    </div>
  `;

  panel.classList.add('active');
  setTimeout(() => panel.scrollIntoView({behavior:'smooth', block:'start'}), 50);
}



// ══════════════════════════════════════════════════
//  OPTIMIZADOR AUTOMÁTICO + PVP AVANZADO / v1.0
// ══════════════════════════════════════════════════
function estimateComboQuality(skillsArr) {
  if (!skillsArr.length) return {score:0, prot:0, cc:0, hasDebuff:false, hasCrit:false, hasSpeed:false, cdWarnings:0};
  const total = skillsArr.length;
  const prot = Math.round((skillsArr.filter(s => s.proteccion && s.proteccion !== 'Ninguna').length / total) * 100);
  const cc = skillsArr.filter(s => s.cc && s.cc !== 'Ninguno').length;
  const hasDebuff = skillsArr.some(s => (s.debuffs && s.debuffs !== 'Ninguno') || (s.addons || []).some(a => addonKind(a)==='debuff'));
  const hasCrit = skillsArr.some(s => (s.addons || []).some(a => /crit|crítico/i.test(addonText(a))));
  const hasSpeed = skillsArr.some(s => (s.addons || []).some(a => /speed|vel|ataque\/casteo/i.test(addonText(a))));
  let cdWarnings = 0;
  skillsArr.forEach((s, i) => {
    const prior = skillsArr.slice(0, i).map(x => x.nombre).lastIndexOf(s.nombre);
    if (prior >= 0 && typeof s.cooldown === 'number') {
      const elapsed = (i - prior) * COMBO_STEP_TIME;
      if (s.cooldown - elapsed > 0.05) cdWarnings++;
    }
  });
  const score = Math.max(0, Math.min(100,
    25 + prot * .35 + Math.min(cc,2)*8 + (hasDebuff?14:0) + (hasCrit?8:0) + (hasSpeed?8:0) - cdWarnings*14
  ));
  return {score:Math.round(score), prot, cc, hasDebuff, hasCrit, hasSpeed, cdWarnings};
}

function optimizedSkillPool() {
  const skills = D[currentClass]?.[currentSpec] || [];
  const protectedSkills = skills.filter(s => s.proteccion && s.proteccion !== 'Ninguna');
  const debuffSkills = skills.filter(s => s.debuffs && s.debuffs !== 'Ninguno');
  const ccSkills = skills.filter(s => s.cc && s.cc !== 'Ninguno');
  const damageSkills = skills.filter(s => Number(s.addonTier || 1) >= 2);
  const result = [];
  function add(s) {
    if (s && !result.some(x => x.nombre === s.nombre)) result.push({...s, input_xbox:getSkillInput(s), addons:[]});
  }

  add(debuffSkills.find(s => s.proteccion && s.proteccion !== 'Ninguna') || debuffSkills[0]);
  add(protectedSkills.find(s => Number(s.addonTier || 1) >= 3) || protectedSkills[0]);
  add(ccSkills.find(s => s.proteccion && s.proteccion !== 'Ninguna') || ccSkills[0]);
  damageSkills.slice(0, 3).forEach(add);
  protectedSkills.slice(0, 3).forEach(add);

  // Limitar a 8 skills, añadir addons recomendados PvE
  return result.slice(0, 8).map((s, i) => {
    const mode = i < 6 ? 'pve' : 'pvp';
    return {...s, addons: recommendedAddonsForSkill(s, mode).slice(0,2).map(resolveAddonByName)};
  });
}

function runComboOptimizer() {
  if (!combo.length) {
    alert('Primero arma o carga un combo.');
    return;
  }
  const panel = document.getElementById('optimizer-panel');
  const content = document.getElementById('optimizer-content');
  if (!panel || !content) return;

  const current = estimateComboQuality(combo);
  const optimized = optimizedSkillPool();
  const opt = estimateComboQuality(optimized);

  const issues = [];
  if (current.cdWarnings) issues.push(`<div class="optimizer-issue bad">❌ Tienes ${current.cdWarnings} problema(s) de cooldown.</div>`);
  if (current.prot < 70) issues.push(`<div class="optimizer-issue bad">🛡 Protección baja: ${current.prot}%.</div>`);
  if (!current.hasDebuff) issues.push(`<div class="optimizer-issue">📉 Falta un debuff importante como Enemy DP / defensa enemiga.</div>`);
  if (!current.hasCrit) issues.push(`<div class="optimizer-issue">💥 Falta crítico/daño crítico en addons.</div>`);
  if (!current.hasSpeed) issues.push(`<div class="optimizer-issue">⚡ Falta Attack/Casting Speed en addons.</div>`);
  if (!issues.length) issues.push(`<div class="optimizer-issue good">✅ Tu combo actual está bastante bien; la optimización solo intenta ordenar mejor seguridad y uptime.</div>`);

  const gain = opt.score - current.score;
  content.innerHTML = `
    <div class="optimizer-grid">
      <div class="optimizer-card"><div class="label">Combo actual</div><div class="value">${scoreTier(current.score)}</div><div class="coach-mini">${current.score}/100</div></div>
      <div class="optimizer-card"><div class="label">Sugerido</div><div class="value">${scoreTier(opt.score)}</div><div class="coach-mini">${opt.score}/100</div></div>
      <div class="optimizer-card"><div class="label">Mejora estimada</div><div class="value">${gain >= 0 ? '+' : ''}${gain}</div><div class="coach-mini">puntos</div></div>
    </div>

    <div class="optimizer-issues">${issues.join('')}</div>

    <div class="optimizer-flow">
      <h4>💡 Combo sugerido</h4>
      <div class="optimizer-chip-row">
        ${optimized.map((s,i)=>`${i?'<span style="color:var(--muted)">➜</span>':''}<span class="optimizer-chip">${skillIconHtml(s)} ${s.nombre}<br><small>${formatXbox(s.input_xbox || '')}</small></span>`).join('')}
      </div>
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn primary" onclick="applyOptimizedCombo()">✅ Usar combo sugerido</button>
        <button class="btn" onclick="copyOptimizedCombo()">📋 Copiar secuencia</button>
      </div>
    </div>
  `;

  window.__optimizedCombo = optimized;
  panel.classList.add('active');
  setTimeout(()=>panel.scrollIntoView({behavior:'smooth', block:'start'}), 50);
}

function applyOptimizedCombo() {
  if (!window.__optimizedCombo) return;
  combo = JSON.parse(JSON.stringify(window.__optimizedCombo));
  renderCombo();
  runSmartCoach();
  runCombatSimulator();
}

function copyOptimizedCombo() {
  if (!window.__optimizedCombo) return;
  const txt = comboButtonSequencePlain(window.__optimizedCombo);
  navigator.clipboard?.writeText(txt).then(()=>alert('Secuencia sugerida copiada:\\n' + txt)).catch(()=>prompt('Copia la secuencia:', txt));
}

function pvpCcType(cc) {
  if (!cc || cc === 'Ninguno') return null;
  return cc;
}

function runAdvancedPvpAnalyzer() {
  if (!combo.length) {
    alert('Primero arma o carga un combo.');
    return;
  }

  const panel = document.getElementById('pvp-advanced-panel');
  const content = document.getElementById('pvp-advanced-content');
  if (!panel || !content) return;

  const ccEvents = [];
  combo.forEach((s, i) => {
    const cc = pvpCcType(s.cc);
    if (cc) ccEvents.push({skill:s, index:i, cc});
  });

  const validLimit = 2;
  const valid = ccEvents.slice(0, validLimit);
  const invalid = ccEvents.slice(validLimit);
  const protectedCount = combo.filter(s => s.proteccion && s.proteccion !== 'Ninguna').length;
  const protPct = Math.round((protectedCount / combo.length) * 100);
  const unprotectedCC = ccEvents.filter(e => !e.skill.proteccion || e.skill.proteccion === 'Ninguna').length;
  const riskScore = Math.max(0, Math.min(100, 100 - protPct + unprotectedCC*15 + invalid.length*10));
  const riskLabel = riskScore < 25 ? '<span class="pvp-risk-low">Bajo</span>' : riskScore < 55 ? '<span class="pvp-risk-mid">Medio</span>' : '<span class="pvp-risk-high">Alto</span>';

  const rows = ccEvents.length ? ccEvents.map((e, i) => `
    <div class="pvp-cc-item">
      <div>${i === 0 ? 'Primer CC' : i === 1 ? 'Segundo CC' : 'Extra CC'}</div>
      <div>${skillIconHtml(e.skill)} <b>${e.skill.nombre}</b><br><span style="color:var(--muted);font-size:.72rem">${formatXbox(e.skill.input_xbox || '')} · ${e.cc}</span></div>
      <div class="${i < validLimit ? 'pvp-cc-valid' : 'pvp-cc-invalid'}">${i < validLimit ? 'Cuenta' : 'No ideal'}</div>
    </div>
  `).join('') : '<div class="optimizer-issue bad">No detecté CC en este combo.</div>';

  const tips = [];
  if (!ccEvents.length) tips.push('<div class="optimizer-issue bad">❌ Falta CC para iniciar o confirmar daño en PvP.</div>');
  if (invalid.length) tips.push(`<div class="optimizer-issue">⚠ Hay ${invalid.length} CC extra(s). En PvP prioriza el primer y segundo CC.</div>`);
  if (unprotectedCC) tips.push(`<div class="optimizer-issue bad">❌ Hay ${unprotectedCC} CC sin protección.</div>`);
  if (protPct < 75) tips.push(`<div class="optimizer-issue">🛡 Protección mejorable: ${protPct}%.</div>`);
  if (!tips.length) tips.push('<div class="optimizer-issue good">✅ Buen perfil PvP: CC claro y protección sólida.</div>');

  content.innerHTML = `
    <div class="optimizer-grid">
      <div class="optimizer-card"><div class="label">Protección</div><div class="value">${protPct}%</div></div>
      <div class="optimizer-card"><div class="label">CC detectados</div><div class="value">${ccEvents.length}</div></div>
      <div class="optimizer-card"><div class="label">Riesgo PvP</div><div class="value">${riskLabel}</div></div>
    </div>

    <div class="pvp-cc-chain">${rows}</div>
    <div class="optimizer-issues">${tips.join('')}</div>
  `;

  panel.classList.add('active');
  setTimeout(()=>panel.scrollIntoView({behavior:'smooth', block:'start'}), 50);
}


// ══════════════════════════════════════════════════
//  INIT
// ══════════════════════════════════════════════════
window.addEventListener('DOMContentLoaded', () => {
  applyInputOverridesToData();
  filterSkills();
  renderSavedCombos();
  renderRecommendedCombos();
});
