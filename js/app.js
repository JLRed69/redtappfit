// app.js — GymCode main controller

const App = (() => {

  // ── State ────────────────────────────────────────────────────────────────
  let S = {
    view: 'loading',          // loading | onboarding | home | workout | guide | history | profile
    onboardingStep: 1,
    profile: null,
    todayWorkout: null,
    selectedDay: new Date().getDay(), // which day is shown in home (default = today)
    // Active session
    session: null,            // { workout, exerciseIdx, setIdx, sets:[], startTime }
    repCount: 0,
    restTimer: null,          // { seconds, interval }
    // UI detail
    guideExerciseId: null,
    historyExerciseId: null,
    logs: [],
    goals: [],
  };

  // ── DOM helpers ──────────────────────────────────────────────────────────
  const $ = id => document.getElementById(id);
  const main = () => $('main-content');

  function setView(v, opts = {}) {
    S = { ...S, view: v, ...opts };
    render();
  }

  // ── BLE wiring ───────────────────────────────────────────────────────────
  GymBLE.onStatusChange(status => {
    updateBLEStatus(status);
    if (S.view === 'workout') updateRepCounterBLEHint();
  });

  GymBLE.onRep(count => {
    S.repCount = count;
    GymAudio.playRep();
    updateRepDisplay(count);
    pulseRepCounter();
  });

  GymBLE.onSetComplete(count => {
    S.repCount = count;
    GymAudio.playSetComplete();
    updateRepDisplay(count);
    pulseRepCounter();
    // Brief delay then mark set done
    setTimeout(() => handleSetComplete(true), 700);
  });

  GymBLE.onDisconnect(() => updateBLEStatus('disconnected'));

  // ── BLE status bar ───────────────────────────────────────────────────────
  function updateBLEStatus(status) {
    const bar = $('ble-status-bar');
    if (!bar) return;
    const dot = bar.querySelector('.ble-dot');
    const txt = bar.querySelector('.ble-text');
    const btn = bar.querySelector('.ble-btn');
    const labels = {
      disconnected: 'Dispositivo desconectado',
      connecting:   'Conectando…',
      connected:    `Conectado · ${GymBLE.getDeviceName() || 'GymCode'}`,
      error:        'BLE no disponible',
    };
    dot.className   = 'ble-dot ble-' + status;
    txt.textContent = labels[status] || status;
    btn.textContent = status === 'connected' ? 'Desconectar' : 'Conectar';
    btn.disabled    = status === 'connecting';
  }

  async function handleBLEButton() {
    GymAudio.unlock();
    if (GymBLE.getStatus() === 'connected') {
      await GymBLE.disconnect();
    } else {
      try {
        await GymBLE.connect();
        // Set target if in an active set
        if (S.session) {
          const ex = getCurrentExercise();
          const setDef = ex ? ex.sets : 0;
          const reps = typeof setDef === 'number' ? setDef : 0;
          if (reps > 0) await GymBLE.setTargetReps(reps);
        }
      } catch (e) {
        if (e.name !== 'NotFoundError') alert('No se pudo conectar: ' + e.message);
      }
    }
  }

  // ── Render dispatcher ────────────────────────────────────────────────────
  function render() {
    stopRestTimer();
    const views = { loading, onboarding, home, workout, guide, history, profile };
    (views[S.view] || home)();
    $('bottom-nav').style.display = ['home','history','profile'].includes(S.view) ? 'flex' : 'none';
    $('bottom-nav').querySelectorAll('.nav-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.view === S.view);
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // VIEWS
  // ─────────────────────────────────────────────────────────────────────────

  // ── Loading ──────────────────────────────────────────────────────────────
  function loading() {
    main().innerHTML = `
      <div class="splash">
        <div class="splash-logo">GYM<span class="c-lime">·</span>CODE</div>
        <div class="splash-sub">Cargando…</div>
      </div>`;
  }

  // ── Onboarding ───────────────────────────────────────────────────────────
  function onboarding() {
    const step = S.onboardingStep;
    const steps = ['', onbStep1, onbStep2, onbStep3, onbStep4];
    const pct = Math.round(((step - 1) / 4) * 100);

    main().innerHTML = `
      <div class="onb-wrap">
        <div class="onb-header">
          <div class="onb-logo">GYM<span class="c-lime">·</span>CODE</div>
          <div class="onb-progress">
            <div class="onb-bar" style="width:${pct}%"></div>
          </div>
          <div class="onb-step">${step} de 4</div>
        </div>
        <div class="onb-body" id="onb-body"></div>
      </div>`;

    steps[step]();
  }

  function onbStep1() {
    $('onb-body').innerHTML = `
      <h2 class="onb-title">Bienvenido a <span class="c-lime">GymCode</span></h2>
      <p class="onb-desc">Tu entrenamiento personalizado con conteo de repeticiones automático.</p>
      <div class="form-group">
        <label>Tu nombre</label>
        <input id="f-name" type="text" placeholder="Ej. Carlos" value="${S.profile?.name || ''}">
      </div>
      <div class="form-group">
        <label>Género</label>
        <div class="gender-pick">
          <button class="gender-btn ${(S.profile?.gender || 'male') === 'male' ? 'active' : ''}"
            data-g="male" onclick="App.pickGender('male')">
            <span class="gender-icon">♂</span> Hombre
          </button>
          <button class="gender-btn ${(S.profile?.gender) === 'female' ? 'active' : ''}"
            data-g="female" onclick="App.pickGender('female')">
            <span class="gender-icon">♀</span> Mujer
          </button>
        </div>
      </div>
      <button class="btn-primary" onclick="App.onbNext()">Continuar →</button>`;
  }

  function onbStep2() {
    $('onb-body').innerHTML = `
      <h2 class="onb-title">Datos <span class="c-lime">físicos</span></h2>
      <p class="onb-desc">Usaremos estos datos para calcular los pesos sugeridos en cada ejercicio.</p>
      <div class="form-row">
        <div class="form-group">
          <label>Edad</label>
          <input id="f-age" type="number" min="14" max="80" placeholder="28" value="${S.profile?.age || ''}">
        </div>
        <div class="form-group">
          <label>Peso (kg)</label>
          <input id="f-weight" type="number" min="30" max="250" step="0.5" placeholder="70" value="${S.profile?.weight || ''}">
        </div>
      </div>
      <div class="form-group">
        <label>Estatura (cm)</label>
        <input id="f-height" type="number" min="130" max="220" placeholder="175" value="${S.profile?.height || ''}">
      </div>
      <button class="btn-primary" onclick="App.onbNext()">Continuar →</button>
      <button class="btn-ghost" onclick="App.onbBack()">← Atrás</button>`;
  }

  function onbStep3() {
    const m = S.profile?.measurements || {};
    $('onb-body').innerHTML = `
      <h2 class="onb-title">Medidas <span class="c-lime">corporales</span></h2>
      <p class="onb-desc">Opcionales. Te ayudan a visualizar tu progreso más allá del peso.</p>
      <div class="form-row">
        <div class="form-group">
          <label>Pecho (cm)</label>
          <input id="f-chest"  type="number" min="50" max="180" placeholder="95"  value="${m.chest||''}">
        </div>
        <div class="form-group">
          <label>Cintura (cm)</label>
          <input id="f-waist"  type="number" min="40" max="180" placeholder="80"  value="${m.waist||''}">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Caderas (cm)</label>
          <input id="f-hips"   type="number" min="50" max="200" placeholder="95"  value="${m.hips||''}">
        </div>
        <div class="form-group">
          <label>Brazos (cm)</label>
          <input id="f-arms"   type="number" min="20" max="70"  placeholder="35"  value="${m.arms||''}">
        </div>
      </div>
      <div class="form-group">
        <label>Muslos (cm)</label>
        <input id="f-thighs" type="number" min="30" max="100" placeholder="55" value="${m.thighs||''}">
      </div>
      <button class="btn-primary" onclick="App.onbNext()">Continuar →</button>
      <button class="btn-ghost"   onclick="App.onbBack()">← Atrás</button>`;
  }

  function onbStep4() {
    const lvl = S.profile?.fitnessLevel || 'beginner';
    const goal = S.profile?.primaryGoal || 'hypertrophy';
    $('onb-body').innerHTML = `
      <h2 class="onb-title">Tu <span class="c-lime">objetivo</span></h2>
      <p class="onb-desc">Personalizamos los pesos sugeridos según tu nivel y meta.</p>
      <div class="form-group">
        <label>Nivel de experiencia</label>
        <div class="option-pick" id="lvl-pick">
          ${[['beginner','Principiante','< 1 año'],['intermediate','Intermedio','1-3 años'],['advanced','Avanzado','3+ años']].map(([v,l,s])=>`
          <button class="option-btn ${lvl===v?'active':''}" onclick="App.pickLevel('${v}')">
            <span class="opt-label">${l}</span>
            <span class="opt-sub">${s}</span>
          </button>`).join('')}
        </div>
      </div>
      <div class="form-group">
        <label>Meta principal</label>
        <div class="option-pick" id="goal-pick">
          ${[['strength','Fuerza','Levantar más peso'],['hypertrophy','Hipertrofia','Ganar masa muscular'],['fat_loss','Quema de grasa','Definir el cuerpo'],['endurance','Resistencia','Aguantar más tiempo']].map(([v,l,s])=>`
          <button class="option-btn ${goal===v?'active':''}" onclick="App.pickGoal('${v}')">
            <span class="opt-label">${l}</span>
            <span class="opt-sub">${s}</span>
          </button>`).join('')}
        </div>
      </div>
      <button class="btn-primary" onclick="App.onbFinish()">¡Empezar! 🔥</button>
      <button class="btn-ghost"   onclick="App.onbBack()">← Atrás</button>`;
  }

  // ── Home ─────────────────────────────────────────────────────────────────
  async function home() {
    const todayDow = new Date().getDay();
    const d = S.selectedDay;
    const dayName = GymData.DAY_NAMES_ES[d];
    const isToday = d === todayDow;
    const workout = GymData.getWorkoutByDay(S.profile?.gender || 'male', d);

    if (!workout) {
      main().innerHTML = `
        <div class="home-wrap">
          ${homeHeader()}
          ${dayNav(d, todayDow)}
          <div class="rest-day-card">
            <div class="rest-emoji">🧘</div>
            <h2>Día de descanso</h2>
            <p>${dayName} es tu día libre. Descansa, haz movilidad ligera y prepárate para mañana.</p>
            <button class="btn-outline" onclick="App.goHistory()">Ver historial</button>
          </div>
          ${weekOverview(d)}
        </div>`;
      return;
    }

    const exercises = workout.exercises.map(ex => {
      const def = GymData.EXERCISES[ex.id];
      const suggested = GymData.getSuggestedWeight(ex.id, S.profile);
      return { ...ex, def, suggested };
    });

    main().innerHTML = `
      <div class="home-wrap">
        ${homeHeader()}
        ${dayNav(d, todayDow)}
        <div class="today-card" style="--day-color:${workout.color}">
          <div class="today-hero" style="background-image:url('${workout.imageUrl}')">
            <div class="today-hero-overlay">
              <div class="today-tag mono">${dayName.toUpperCase()}${isToday ? ' · HOY' : ''}</div>
              <h1 class="today-name">${workout.name}</h1>
              <div class="today-meta">
                <span>${workout.focus}</span>
                <span>·</span>
                <span>${workout.duration} min</span>
              </div>
            </div>
          </div>
          <div class="today-exercises">
            ${exercises.map((ex, i) => `
              <div class="ex-row" onclick="App.openGuide('${ex.id}')">
                <span class="ex-idx mono">${String(i+1).padStart(2,'0')}</span>
                <div class="ex-info">
                  <span class="ex-name">${ex.def?.name || ex.id}</span>
                  <span class="ex-detail">${ex.sets} × ${ex.reps} reps</span>
                </div>
                <div class="ex-right">
                  ${ex.suggested > 0
                    ? `<span class="ex-weight">${ex.suggested} kg</span>`
                    : `<span class="ex-weight c-lime">Peso corporal</span>`}
                  <span class="ex-arr">›</span>
                </div>
              </div>`).join('')}
          </div>
          <div class="today-actions">
            <button class="btn-primary" onclick="App.startWorkout()">Iniciar entrenamiento</button>
          </div>
        </div>
        ${weekOverview(d)}
      </div>`;
  }

  function homeHeader() {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Buenos días' : hour < 18 ? 'Buenas tardes' : 'Buenas noches';
    const firstName = (S.profile?.name || 'Atleta').split(' ')[0];
    return `<div class="home-header">
      <div>
        <div class="home-greeting">${greeting},</div>
        <div class="home-name">${firstName}</div>
      </div>
      <button class="avatar-btn" onclick="App.goProfile()">
        ${firstName.charAt(0).toUpperCase()}
      </button>
    </div>`;
  }

  function dayNav(selected, todayDow) {
    const prev = (selected + 6) % 7;
    const next = (selected + 1) % 7;
    const isToday = selected === todayDow;
    return `
      <div class="day-nav">
        <button class="day-nav-arr" onclick="App.selectDay(${prev})" aria-label="Día anterior">‹</button>
        <div class="day-nav-center">
          <span class="day-nav-name">${GymData.DAY_NAMES_ES[selected]}</span>
          ${isToday ? '' : `<button class="day-nav-today" onclick="App.selectDay(${todayDow})">Hoy</button>`}
        </div>
        <button class="day-nav-arr" onclick="App.selectDay(${next})" aria-label="Día siguiente">›</button>
      </div>`;
  }

  function weekOverview(selectedDay) {
    const gender = S.profile?.gender || 'male';
    const todayDow = new Date().getDay();
    const sel = selectedDay ?? todayDow;
    const days = [1,2,3,4,5,6,0].map(d => {
      const w = GymData.getWorkoutByDay(gender, d);
      const isSelected = d === sel;
      const isToday = d === todayDow;
      return `<div class="week-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''} ${!w ? 'rest' : ''}"
               onclick="App.selectDay(${d})">
        <span class="wd-label">${GymData.DAY_NAMES_ES[d].slice(0,3)}</span>
        <span class="wd-name">${w ? w.name.split(' ')[0] : 'OFF'}</span>
        ${w ? `<div class="wd-dot" style="background:${w.color}"></div>` : ''}
      </div>`;
    }).join('');
    return `<div class="week-overview"><div class="week-scroll">${days}</div></div>`;
  }

  // ── Workout (active session) ──────────────────────────────────────────────
  function workout() {
    if (!S.session) { setView('home'); return; }

    const { session } = S;
    const exDef = session.workout.exercises[session.exerciseIdx];
    const ex    = GymData.EXERCISES[exDef.id];
    const setNum = session.setIdx + 1;
    const totalSets = exDef.sets;
    const targetReps = exDef.reps;
    const suggested = GymData.getSuggestedWeight(exDef.id, S.profile);
    const actualWeight = session.sets[session.setIdx]?.weight ?? suggested;
    const bleConnected = GymBLE.getStatus() === 'connected';

    main().innerHTML = `
      <div class="wk-wrap">
        <div class="wk-header">
          <button class="icon-btn" onclick="App.confirmEndWorkout()">✕</button>
          <div class="wk-progress-wrap">
            <span class="wk-ex-num mono">${session.exerciseIdx + 1}/${session.workout.exercises.length}</span>
            <div class="wk-progress-bar">
              <div class="wk-progress-fill" style="width:${(session.exerciseIdx / session.workout.exercises.length)*100}%"></div>
            </div>
          </div>
          <button class="icon-btn" onclick="App.openGuide('${exDef.id}')">?</button>
        </div>

        <div class="wk-hero">
          <img src="${ex?.imageUrl || ''}" alt="${ex?.name}" loading="lazy">
          <div class="wk-hero-overlay">
            <h2 class="wk-ex-name">${ex?.name || exDef.id}</h2>
            <div class="wk-muscles mono">${ex?.muscles?.join(' · ') || ''}</div>
          </div>
        </div>

        <div class="wk-body">
          <div class="wk-set-info">
            <span class="wk-set-label">SERIE</span>
            <span class="wk-set-num">${setNum} <span class="wk-set-total">/ ${totalSets}</span></span>
            <span class="wk-target-reps">${targetReps} reps objetivo</span>
          </div>

          <div class="rep-counter-wrap">
            <div class="rep-counter" id="rep-counter">${S.repCount}</div>
            ${bleConnected
              ? `<div class="rep-hint c-lime mono">● BLE activo — conteo automático</div>`
              : `<div class="rep-hint c-dim mono">Sin dispositivo — cuenta manual</div>`}
          </div>

          ${!bleConnected ? `
          <div class="manual-controls">
            <button class="rep-minus" onclick="App.manualRep(-1)">−</button>
            <button class="rep-tap"   onclick="App.manualRep(1)">+1 Rep</button>
            <button class="rep-minus" onclick="App.manualRep(-1)" style="visibility:hidden">−</button>
          </div>` : ''}

          <div class="wk-weight-row">
            <label class="wk-weight-label">Peso utilizado</label>
            <div class="wk-weight-ctrl">
              <button onclick="App.adjWeight(-2.5)">−</button>
              <input id="weight-input" type="number" step="2.5" min="0" value="${actualWeight}"
                onchange="App.setWeight(this.value)">
              <button onclick="App.adjWeight(2.5)">+</button>
            </div>
            <span class="wk-weight-unit">kg</span>
          </div>
          ${suggested > 0 ? `<div class="wk-suggestion mono">Sugerido: ${suggested} kg</div>` : ''}

          <div class="wk-actions">
            <button class="btn-primary" onclick="App.handleSetComplete(false)">
              Completar serie ✓
            </button>
          </div>

          ${buildSetDots(session)}
        </div>
      </div>`;
  }

  function buildSetDots(session) {
    const exDef = session.workout.exercises[session.exerciseIdx];
    const dots = Array.from({ length: exDef.sets }, (_, i) => {
      const s = session.sets[i];
      const done = s && s.done;
      const current = i === session.setIdx;
      return `<div class="set-dot ${done ? 'done' : ''} ${current ? 'current' : ''}">
        ${done ? `<span>${s.reps}×${s.weight||'BW'}kg</span>` : `<span>${i+1}</span>`}
      </div>`;
    }).join('');
    return `<div class="set-dots">${dots}</div>`;
  }

  function updateRepDisplay(count) {
    const el = $('rep-counter');
    if (el) el.textContent = count;
  }

  function pulseRepCounter() {
    const el = $('rep-counter');
    if (!el) return;
    el.classList.remove('pulse');
    void el.offsetWidth;
    el.classList.add('pulse');
  }

  function updateRepCounterBLEHint() {
    if (S.view !== 'workout') return;
    workout(); // re-render to update hint
  }

  // ── Exercise Guide ────────────────────────────────────────────────────────
  async function guide() {
    const ex = GymData.EXERCISES[S.guideExerciseId];
    if (!ex) { setView('home'); return; }

    const goal = await GymDB.getGoal(ex.id);
    const suggested = GymData.getSuggestedWeight(ex.id, S.profile);

    main().innerHTML = `
      <div class="guide-wrap">
        <div class="guide-header">
          <button class="icon-btn" onclick="App.goBack()">←</button>
          <span class="guide-title-bar">Guía de Ejercicio</span>
          <div></div>
        </div>

        <div class="guide-hero">
          <img src="${ex.imageUrl}" alt="${ex.name}" loading="lazy">
        </div>

        <div class="guide-body">
          <h1 class="guide-name">${ex.name}</h1>
          <div class="guide-tags">
            ${ex.muscles.map(m => `<span class="tag">${m}</span>`).join('')}
          </div>

          <div class="guide-section">
            <h3 class="guide-section-title">Cómo ejecutarlo</h3>
            <ol class="guide-steps">
              ${ex.instructions.map(i => `<li>${i}</li>`).join('')}
            </ol>
          </div>

          <div class="guide-tip-box">
            <span class="guide-tip-ico">💡</span>
            <span>${ex.tips}</span>
          </div>

          ${suggested > 0 ? `
          <div class="guide-weight-info">
            <div class="gwi-row">
              <span class="gwi-label">Peso sugerido para ti</span>
              <span class="gwi-val c-lime">${suggested} kg</span>
            </div>
            <div class="gwi-row">
              <span class="gwi-label">Nivel</span>
              <span class="gwi-val">${S.profile?.fitnessLevel === 'beginner' ? 'Principiante' : S.profile?.fitnessLevel === 'intermediate' ? 'Intermedio' : 'Avanzado'}</span>
            </div>
          </div>` : ''}

          <div class="guide-section">
            <h3 class="guide-section-title">Objetivo personal</h3>
            <div class="goal-form" id="goal-form">
              <div class="form-row">
                <div class="form-group">
                  <label>Peso meta (kg)</label>
                  <input id="g-weight" type="number" step="2.5" min="0"
                    placeholder="${suggested}" value="${goal?.targetWeight || ''}">
                </div>
                <div class="form-group">
                  <label>Reps meta</label>
                  <input id="g-reps" type="number" min="1" max="100"
                    placeholder="${typeof ex === 'string' ? ex : (ex.reps || 10)}"
                    value="${goal?.targetReps || ''}">
                </div>
              </div>
              <button class="btn-outline" onclick="App.saveGoal('${ex.id}')">
                ${goal ? 'Actualizar objetivo' : 'Fijar objetivo'}
              </button>
              ${goal ? `<button class="btn-ghost" onclick="App.deleteGoal('${ex.id}')">Eliminar objetivo</button>` : ''}
            </div>
          </div>

          <div class="guide-section">
            <h3 class="guide-section-title">Progreso</h3>
            <div id="progress-chart-wrap">
              <canvas id="progress-chart" height="160"></canvas>
            </div>
          </div>
        </div>
      </div>`;

    drawProgressChart(ex.id);
  }

  // ── History ───────────────────────────────────────────────────────────────
  async function history() {
    const logs = (await GymDB.getLogs()).sort((a, b) => new Date(b.date) - new Date(a.date));

    main().innerHTML = `
      <div class="hist-wrap">
        <div class="page-header">
          <h1 class="page-title">Historial</h1>
        </div>
        ${logs.length === 0 ? `
          <div class="empty-state">
            <div class="empty-icon">📊</div>
            <h3>Sin entrenos registrados</h3>
            <p>Completa tu primer entrenamiento para ver tu progreso aquí.</p>
          </div>` : `
          <div class="log-list">
            ${logs.map(log => `
              <div class="log-card" onclick="App.viewLog(${log.id})">
                <div class="log-date mono">${formatDate(log.date)}</div>
                <div class="log-name">${log.workoutName}</div>
                <div class="log-stats">
                  <span>${log.exercises?.length || 0} ejercicios</span>
                  <span>·</span>
                  <span>${totalSets(log)} series</span>
                  <span>·</span>
                  <span>${log.duration || '—'} min</span>
                </div>
                <div class="log-exercises">
                  ${(log.exercises || []).slice(0, 3).map(e => {
                    const def = GymData.EXERCISES[e.exerciseId];
                    const best = bestSet(e.sets);
                    return `<div class="log-ex-row">
                      <span>${def?.name || e.exerciseId}</span>
                      <span class="c-lime">${best}</span>
                    </div>`;
                  }).join('')}
                </div>
              </div>`).join('')}
          </div>`}
      </div>`;
  }

  // ── Profile ───────────────────────────────────────────────────────────────
  function profile() {
    const p = S.profile;
    const goals = S.goals || [];
    main().innerHTML = `
      <div class="prof-wrap">
        <div class="page-header">
          <h1 class="page-title">Perfil</h1>
        </div>

        <div class="prof-avatar-wrap">
          <div class="prof-avatar">${(p?.name || 'U').charAt(0).toUpperCase()}</div>
          <div>
            <div class="prof-name">${p?.name || 'Atleta'}</div>
            <div class="prof-level mono">${levelLabel(p?.fitnessLevel)} · ${goalLabel(p?.primaryGoal)}</div>
          </div>
        </div>

        <div class="prof-stats">
          <div class="stat-card">
            <span class="stat-val c-lime">${p?.weight || '—'}</span>
            <span class="stat-key">kg</span>
          </div>
          <div class="stat-card">
            <span class="stat-val">${p?.height || '—'}</span>
            <span class="stat-key">cm</span>
          </div>
          <div class="stat-card">
            <span class="stat-val">${p?.age || '—'}</span>
            <span class="stat-key">años</span>
          </div>
          <div class="stat-card">
            <span class="stat-val c-magenta">${S.logs?.length || 0}</span>
            <span class="stat-key">entrenos</span>
          </div>
        </div>

        ${p?.measurements ? `
        <div class="prof-section">
          <h3 class="prof-section-title">Medidas</h3>
          <div class="meas-grid">
            ${Object.entries(p.measurements).filter(([,v])=>v).map(([k,v])=>`
              <div class="meas-row">
                <span class="meas-label">${measLabel(k)}</span>
                <span class="meas-val">${v} cm</span>
              </div>`).join('')}
          </div>
        </div>` : ''}

        <div class="prof-section">
          <h3 class="prof-section-title">Objetivos por ejercicio</h3>
          ${goals.length === 0
            ? '<p class="c-dim" style="font-size:14px">Sin objetivos. Ábrelos desde el detalle de cada ejercicio.</p>'
            : goals.map(g => {
                const def = GymData.EXERCISES[g.exerciseId];
                return `<div class="goal-row">
                  <span>${def?.name || g.exerciseId}</span>
                  <span class="c-lime">${g.targetWeight ? g.targetWeight + ' kg' : ''} ${g.targetReps ? g.targetReps + ' reps' : ''}</span>
                </div>`;
              }).join('')}
        </div>

        <div class="prof-section">
          <button class="btn-outline" onclick="App.editProfile()">Editar perfil</button>
        </div>

        <div class="prof-section">
          <h3 class="prof-section-title">Dispositivo BLE</h3>
          <div class="ble-detail">
            <p class="c-dim" style="font-size:14px">
              El dispositivo <strong>GymCode</strong> (ESP32-C3) se conecta por Bluetooth Low Energy
              y cuenta tus repeticiones automáticamente usando el acelerómetro MPU-6050.
              Pegalo a la pesa o barra con su imán integrado.
            </p>
            <p class="c-dim" style="font-size:14px">Estado: <strong class="c-lime">${GymBLE.getStatus() === 'connected' ? 'Conectado' : 'Desconectado'}</strong></p>
          </div>
        </div>

        <div style="height:24px"></div>
      </div>`;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ACTIONS
  // ─────────────────────────────────────────────────────────────────────────

  // ── Onboarding steps ─────────────────────────────────────────────────────
  function pickGender(g) {
    S.profile = { ...(S.profile || {}), gender: g };
    document.querySelectorAll('.gender-btn').forEach(b => b.classList.toggle('active', b.dataset.g === g));
  }

  function pickLevel(v) {
    S.profile = { ...(S.profile || {}), fitnessLevel: v };
    document.querySelectorAll('#lvl-pick .option-btn').forEach(b => {
      b.classList.toggle('active', b.textContent.trim().toLowerCase().startsWith(v === 'beginner' ? 'prin' : v === 'intermediate' ? 'inter' : 'avan'));
    });
  }

  function pickGoal(v) {
    S.profile = { ...(S.profile || {}), primaryGoal: v };
    document.querySelectorAll('#goal-pick .option-btn').forEach(b => {
      b.classList.toggle('active', b.querySelector('.opt-label').textContent.toLowerCase().includes(
        v === 'strength' ? 'fuerz' : v === 'hypertrophy' ? 'hiper' : v === 'fat_loss' ? 'grasa' : 'resis'
      ));
    });
  }

  function onbNext() {
    GymAudio.unlock();
    const step = S.onboardingStep;
    let ok = true;

    if (step === 1) {
      const name = $('f-name')?.value.trim();
      if (!name) { alert('Por favor ingresa tu nombre.'); return; }
      S.profile = { ...(S.profile || {}), name, gender: S.profile?.gender || 'male' };
    }
    if (step === 2) {
      const age = parseFloat($('f-age')?.value);
      const weight = parseFloat($('f-weight')?.value);
      const height = parseFloat($('f-height')?.value);
      if (!weight || weight < 30 || weight > 300) { alert('Ingresa un peso válido (kg).'); return; }
      if (!height || height < 100 || height > 250) { alert('Ingresa una estatura válida (cm).'); return; }
      S.profile = { ...S.profile, age: age || null, weight, height };
    }
    if (step === 3) {
      const m = {};
      ['chest','waist','hips','arms','thighs'].forEach(k => {
        const v = parseFloat($(`f-${k}`)?.value);
        if (v) m[k] = v;
      });
      S.profile = { ...S.profile, measurements: Object.keys(m).length ? m : null };
    }

    if (ok) S.onboardingStep = Math.min(4, step + 1);
    onboarding();
  }

  function onbBack() {
    S.onboardingStep = Math.max(1, S.onboardingStep - 1);
    onboarding();
  }

  async function onbFinish() {
    if (!S.profile.fitnessLevel) S.profile.fitnessLevel = 'beginner';
    if (!S.profile.primaryGoal)  S.profile.primaryGoal  = 'hypertrophy';
    S.profile.createdAt = S.profile.createdAt || new Date().toISOString();
    await GymDB.saveProfile(S.profile);
    S.todayWorkout = GymData.getTodayWorkout(S.profile);
    setView('home');
  }

  function editProfile() {
    S.onboardingStep = 1;
    setView('onboarding');
  }

  // ── Workout session ───────────────────────────────────────────────────────
  function startWorkout() {
    GymAudio.unlock();
    const w = GymData.getTodayWorkout(S.profile);
    if (!w) return;
    S.session = {
      workout: w,
      exerciseIdx: 0,
      setIdx: 0,
      sets: [],
      startTime: Date.now(),
    };
    S.repCount = 0;
    // If BLE connected, set target for first exercise
    if (GymBLE.getStatus() === 'connected') {
      const firstReps = w.exercises[0]?.reps;
      if (typeof firstReps === 'number') GymBLE.setTargetReps(firstReps);
    }
    setView('workout');
  }

  function getCurrentExercise() {
    return S.session?.workout?.exercises?.[S.session.exerciseIdx] || null;
  }

  function manualRep(delta) {
    GymAudio.unlock();
    S.repCount = Math.max(0, S.repCount + delta);
    if (delta > 0) {
      GymAudio.playRep();
      pulseRepCounter();
    }
    updateRepDisplay(S.repCount);
  }

  function adjWeight(delta) {
    const inp = $('weight-input');
    if (!inp) return;
    const val = Math.max(0, parseFloat(inp.value || 0) + delta);
    inp.value = val;
    if (S.session) {
      const sets = [...(S.session.sets || [])];
      if (!sets[S.session.setIdx]) sets[S.session.setIdx] = {};
      sets[S.session.setIdx].weight = val;
      S.session.sets = sets;
    }
  }

  function setWeight(val) {
    if (S.session) {
      const sets = [...(S.session.sets || [])];
      if (!sets[S.session.setIdx]) sets[S.session.setIdx] = {};
      sets[S.session.setIdx].weight = parseFloat(val) || 0;
      S.session.sets = sets;
    }
  }

  function handleSetComplete(fromBLE = false) {
    if (!S.session) return;
    const exDef = getCurrentExercise();
    const inp = $('weight-input');
    const weight = inp ? parseFloat(inp.value) || 0 : 0;
    const reps = S.repCount;

    // Record the set
    const sets = [...(S.session.sets || [])];
    sets[S.session.setIdx] = { reps, weight, done: true };
    S.session.sets = sets;

    // Check if more sets remain
    if (S.session.setIdx + 1 < exDef.sets) {
      S.repCount = 0;
      S.session.setIdx++;
      GymBLE.resetCounter();
      if (GymBLE.getStatus() === 'connected') {
        const nextReps = exDef.reps;
        if (typeof nextReps === 'number') GymBLE.setTargetReps(nextReps);
      }
      startRestTimer(exDef.restSeconds || 90);
    } else {
      // Move to next exercise
      advanceExercise();
    }
  }

  function advanceExercise() {
    const { session } = S;
    // Save completed exercise sets to session log
    const exDef = getCurrentExercise();
    if (!session.log) session.log = [];
    session.log.push({ exerciseId: exDef.id, sets: session.sets });

    const nextIdx = session.exerciseIdx + 1;
    if (nextIdx >= session.workout.exercises.length) {
      // Workout complete!
      finishWorkout();
      return;
    }

    S.session.exerciseIdx = nextIdx;
    S.session.setIdx = 0;
    S.session.sets = [];
    S.repCount = 0;
    GymBLE.resetCounter();

    const nextEx = session.workout.exercises[nextIdx];
    if (GymBLE.getStatus() === 'connected' && typeof nextEx.reps === 'number') {
      GymBLE.setTargetReps(nextEx.reps);
    }

    setView('workout');
  }

  async function finishWorkout() {
    GymAudio.playWorkoutComplete();
    const { session } = S;
    const duration = Math.round((Date.now() - session.startTime) / 60000);

    const log = {
      workoutName: session.workout.name,
      date: new Date().toISOString(),
      duration,
      gender: S.profile.gender,
      exercises: session.log || [],
    };

    await GymDB.saveLog(log);
    S.logs = await GymDB.getLogs();
    S.session = null;
    S.repCount = 0;

    main().innerHTML = `
      <div class="complete-wrap">
        <div class="complete-icon">🏆</div>
        <h1 class="complete-title">¡Entreno<br><span class="c-lime">completado!</span></h1>
        <div class="complete-stats">
          <div class="cstat"><span class="cstat-val">${duration}</span><span class="cstat-key">minutos</span></div>
          <div class="cstat"><span class="cstat-val">${session.workout.exercises.length}</span><span class="cstat-key">ejercicios</span></div>
          <div class="cstat"><span class="cstat-val">${(session.log||[]).reduce((a,e)=>a+(e.sets?.length||0),0)}</span><span class="cstat-key">series</span></div>
        </div>
        <button class="btn-primary" onclick="App.goHome()" style="margin-top:32px">Ir al inicio</button>
        <button class="btn-ghost" onclick="App.goHistory()" style="margin-top:8px">Ver historial</button>
      </div>`;
    $('bottom-nav').style.display = 'none';
  }

  function confirmEndWorkout() {
    if (confirm('¿Terminar el entrenamiento? Se perderá el progreso de la sesión actual.')) {
      S.session = null;
      S.repCount = 0;
      GymBLE.resetCounter();
      setView('home');
    }
  }

  // ── Rest timer ───────────────────────────────────────────────────────────
  function startRestTimer(seconds) {
    stopRestTimer();

    main().innerHTML = `
      <div class="rest-wrap">
        <h2 class="rest-title">Descanso</h2>
        <div class="rest-timer" id="rest-timer">${seconds}</div>
        <div class="rest-sub">segundos</div>
        <button class="btn-outline" style="margin-top:32px" onclick="App.skipRest()">Saltar descanso</button>
      </div>`;
    $('bottom-nav').style.display = 'none';

    let remaining = seconds;
    S.restTimer = setInterval(() => {
      remaining--;
      if (remaining <= 3 && remaining > 0) GymAudio.playTick();
      const el = $('rest-timer');
      if (el) el.textContent = remaining;
      if (remaining <= 0) {
        stopRestTimer();
        GymAudio.playRestEnd();
        setView('workout');
      }
    }, 1000);
  }

  function stopRestTimer() {
    if (S.restTimer) { clearInterval(S.restTimer); S.restTimer = null; }
  }

  function skipRest() {
    stopRestTimer();
    setView('workout');
  }

  // ── Goals ────────────────────────────────────────────────────────────────
  async function saveGoal(exerciseId) {
    const weight = parseFloat($('g-weight')?.value) || null;
    const reps   = parseInt($('g-reps')?.value)    || null;
    if (!weight && !reps) { alert('Ingresa al menos un valor de objetivo.'); return; }
    await GymDB.saveGoal({ exerciseId, targetWeight: weight, targetReps: reps });
    S.goals = await GymDB.getGoals();
    guide();
  }

  async function deleteGoal(exerciseId) {
    await GymDB.deleteGoal(exerciseId);
    S.goals = await GymDB.getGoals();
    guide();
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  function openGuide(id) {
    S.guideExerciseId = id;
    setView('guide');
  }

  function goBack() {
    const prev = S.session ? 'workout' : 'home';
    setView(prev);
  }

  function goHome()    { setView('home'); }
  function goHistory() { setView('history'); }
  function goProfile() { setView('profile'); }
  function selectDay(d) { S.selectedDay = d; setView('home'); }

  // ── Progress chart ────────────────────────────────────────────────────────
  async function drawProgressChart(exerciseId) {
    const canvas = $('progress-chart');
    if (!canvas) return;
    const logs = await GymDB.getLogsByExercise(exerciseId);
    const points = [];

    logs.forEach(log => {
      const ex = (log.exercises || []).find(e => e.exerciseId === exerciseId);
      if (!ex) return;
      const maxWeight = Math.max(...(ex.sets || []).map(s => s?.weight || 0));
      if (maxWeight > 0) points.push({ date: new Date(log.date), weight: maxWeight });
    });

    const wrap = $('progress-chart-wrap');
    if (points.length < 2) {
      wrap.innerHTML = '<p class="c-dim" style="font-size:13px;padding:16px 0">Completa al menos 2 sesiones con este ejercicio para ver el progreso.</p>';
      return;
    }

    const ctx = canvas.getContext('2d');
    const W = canvas.offsetWidth || 320;
    const H = 160;
    canvas.width = W;
    canvas.height = H;

    const pad = { t: 16, r: 16, b: 32, l: 40 };
    const chartW = W - pad.l - pad.r;
    const chartH = H - pad.t - pad.b;
    const minW = Math.min(...points.map(p => p.weight));
    const maxW = Math.max(...points.map(p => p.weight));
    const range = maxW - minW || 1;
    const minT = points[0].date.getTime();
    const maxT = points[points.length - 1].date.getTime();
    const rangeT = maxT - minT || 1;

    const xOf = d => pad.l + ((d.getTime() - minT) / rangeT) * chartW;
    const yOf = w => pad.t + chartH - ((w - minW) / range) * chartH;

    // Background
    ctx.fillStyle = '#131316';
    ctx.fillRect(0, 0, W, H);

    // Grid lines
    ctx.strokeStyle = '#232328';
    ctx.lineWidth = 1;
    [0, 0.25, 0.5, 0.75, 1].forEach(t => {
      const y = pad.t + t * chartH;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
      const v = maxW - t * range;
      ctx.fillStyle = '#8d8d92';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(v.toFixed(1), pad.l - 4, y + 4);
    });

    // Line
    ctx.beginPath();
    ctx.strokeStyle = '#D8FF3A';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    points.forEach((p, i) => {
      const x = xOf(p.date);
      const y = yOf(p.weight);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Dots
    points.forEach(p => {
      ctx.beginPath();
      ctx.arc(xOf(p.date), yOf(p.weight), 4, 0, Math.PI * 2);
      ctx.fillStyle = '#D8FF3A';
      ctx.fill();
    });

    // X-axis labels
    ctx.fillStyle = '#8d8d92';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    const labelEvery = Math.max(1, Math.ceil(points.length / 4));
    points.forEach((p, i) => {
      if (i % labelEvery !== 0) return;
      ctx.fillText(
        `${p.date.getMonth()+1}/${p.date.getDate()}`,
        xOf(p.date), H - 6
      );
    });
  }

  // ── Log detail ────────────────────────────────────────────────────────────
  async function viewLog(id) {
    const logs = await GymDB.getLogs();
    const log  = logs.find(l => l.id === id);
    if (!log) return;

    main().innerHTML = `
      <div class="hist-wrap">
        <div class="guide-header">
          <button class="icon-btn" onclick="App.goHistory()">←</button>
          <span class="guide-title-bar">${formatDate(log.date)}</span>
          <button class="icon-btn" onclick="App.deleteLog(${log.id})" title="Eliminar">🗑</button>
        </div>
        <div class="log-detail-header">
          <h2>${log.workoutName}</h2>
          <div class="log-stats">
            <span>${log.duration || '—'} min</span>
            <span>·</span>
            <span>${(log.exercises||[]).length} ejercicios</span>
          </div>
        </div>
        ${(log.exercises || []).map(e => {
          const def = GymData.EXERCISES[e.exerciseId];
          return `<div class="log-ex-card">
            <div class="log-ex-title">${def?.name || e.exerciseId}</div>
            <div class="log-sets">
              ${(e.sets || []).map((s, i) => `
                <div class="log-set-row">
                  <span class="mono c-dim">S${i+1}</span>
                  <span>${s.reps} reps</span>
                  <span class="c-lime">${s.weight > 0 ? s.weight + ' kg' : 'BW'}</span>
                </div>`).join('')}
            </div>
          </div>`;
        }).join('')}
        <div style="height:24px"></div>
      </div>`;
    $('bottom-nav').style.display = 'none';
  }

  async function deleteLog(id) {
    if (!confirm('¿Eliminar este registro de entrenamiento?')) return;
    await GymDB.deleteLog(id);
    S.logs = await GymDB.getLogs();
    goHistory();
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  function formatDate(iso) {
    const d = new Date(iso);
    return `${GymData.DAY_NAMES_ES[d.getDay()]} ${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
  }

  function totalSets(log) {
    return (log.exercises || []).reduce((a, e) => a + (e.sets?.length || 0), 0);
  }

  function bestSet(sets) {
    if (!sets?.length) return '—';
    const best = sets.reduce((b, s) => (s.weight > (b.weight || 0) ? s : b), sets[0]);
    return best.weight > 0 ? `${best.reps}×${best.weight}kg` : `${best.reps} reps`;
  }

  function levelLabel(l) {
    return l === 'beginner' ? 'Principiante' : l === 'intermediate' ? 'Intermedio' : l === 'advanced' ? 'Avanzado' : '—';
  }
  function goalLabel(g) {
    return g === 'strength' ? 'Fuerza' : g === 'hypertrophy' ? 'Hipertrofia' : g === 'fat_loss' ? 'Quema de grasa' : g === 'endurance' ? 'Resistencia' : '—';
  }
  function measLabel(k) {
    return { chest:'Pecho', waist:'Cintura', hips:'Caderas', arms:'Brazos', thighs:'Muslos' }[k] || k;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // INIT
  // ─────────────────────────────────────────────────────────────────────────
  async function init() {
    // Render loading
    loading();
    updateBLEStatus('disconnected');

    // Wire nav buttons
    $('nav-home')?.addEventListener('click', goHome);
    $('nav-history')?.addEventListener('click', goHistory);
    $('nav-profile')?.addEventListener('click', goProfile);
    $('ble-connect-btn')?.addEventListener('click', handleBLEButton);

    // Initialize DB
    try { await GymDB.open(); } catch (e) { console.error('DB error:', e); }

    // Load profile & data
    const prof = await GymDB.getProfile();
    S.logs = await GymDB.getLogs();
    S.goals = await GymDB.getGoals();

    if (!prof) {
      S.profile = { gender: 'male', fitnessLevel: 'beginner' };
      setView('onboarding');
    } else {
      S.profile = prof;
      setView('home');
    }
  }

  // Public API
  return {
    init,
    // onboarding
    pickGender, pickLevel, pickGoal, onbNext, onbBack, onbFinish, editProfile,
    // workout
    startWorkout, manualRep, adjWeight, setWeight, handleSetComplete, skipRest, confirmEndWorkout,
    // guide & goals
    openGuide, goBack, saveGoal, deleteGoal,
    // nav
    goHome, goHistory, goProfile, selectDay,
    // history
    viewLog, deleteLog,
  };
})();

document.addEventListener('DOMContentLoaded', App.init);
