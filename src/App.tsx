import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, BookOpen, CalendarDays, ChartNoAxesColumnIncreasing, Copy, Dumbbell, Home, MoreHorizontal, Plus, Search, Settings, Trash2, X, Save, ChevronRight, Play, Pause, RotateCcw, Check, Timer, Flag, ArrowUp, ArrowDown, Info, Download, Upload } from 'lucide-react';
import type { ActiveWorkoutSession, Exercise, ExerciseDifficulty, Routine, RoutineExercise, Section, WorkoutLog } from './lib/types';
import { cancelActiveWorkout, completeActiveWorkout, deleteRoutine, getLocalBackupData, getRoutines, getWorkouts, importBackupWithoutOverwrite, previewBackupImport, recoverActiveWorkout, saveActiveWorkout, saveRoutine, startActiveWorkout } from './lib/db';
import { exerciseCatalog, exerciseCategories, techniqueSources } from './lib/exercises';
import { buildExerciseProgress, calculateWorkoutTotals, workoutDurationSeconds } from './lib/progress';
import { parseBackupFile, serializeBackup, type BackupImportSummary, type LocalBackupData } from './lib/backup';
import { filterExercises } from './lib/catalog';
import { exercisesInSavedOrder, reorderRoutineExercises } from './lib/routines';
import { advanceWorkoutClock, createActiveWorkout, finishRestEarly, moveToNextExercise, pauseWorkoutTimer, registerRepetitionSet, restartExerciseTimer, resumeWorkoutTimer, secondsRemaining, updateRepetitionInput } from './lib/workoutSession';

const navItems: { id: Section; label: string; icon: typeof Home }[] = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'rutinas', label: 'Rutinas', icon: Dumbbell },
  { id: 'biblioteca', label: 'Biblioteca', icon: BookOpen },
  { id: 'progreso', label: 'Progreso', icon: ChartNoAxesColumnIncreasing },
  { id: 'mas', label: 'Más', icon: MoreHorizontal }
];
const titles: Record<Section, string> = {
  inicio: 'Tu entrenamiento, a tu ritmo', rutinas: 'Tus rutinas', biblioteca: 'Biblioteca de ejercicios', progreso: 'Tu progreso', mas: 'Más opciones'
};
const categories = ['Todos', ...exerciseCategories] as const;
const difficulties: Array<ExerciseDifficulty | 'Todas'> = ['Todas', 'principiante', 'intermedio', 'avanzado'];
const emptyDraft = (): Routine => ({ id: crypto.randomUUID(), name: '', description: '', exercises: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });

export default function App() {
  const [section, setSection] = useState<Section>('inicio');
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [draft, setDraft] = useState<Routine | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [libraryCategory, setLibraryCategory] = useState('Todos');
  const [libraryDifficulty, setLibraryDifficulty] = useState<ExerciseDifficulty | 'Todas'>('Todas');
  const [search, setSearch] = useState('');
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [startingWorkout, setStartingWorkout] = useState(false);
  const startingWorkoutRef = useRef(false);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkoutSession | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);

  const refresh = async () => setRoutines((await getRoutines()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  const refreshWorkouts = async () => setWorkouts((await getWorkouts()).sort((a, b) => b.completedAt.localeCompare(a.completedAt)));
  useEffect(() => {
    let mounted = true;
    Promise.all([getRoutines(), getWorkouts(), recoverActiveWorkout()]).then(([savedRoutines, savedWorkouts, savedActive]) => {
      if (!mounted) return;
      setRoutines(savedRoutines.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      setWorkouts(savedWorkouts.sort((a, b) => b.completedAt.localeCompare(a.completedAt)));
      setActiveWorkout(savedActive ?? null);
    }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);
  const totalExercises = useMemo(() => routines.reduce((sum, r) => sum + r.exercises.length, 0), [routines]);
  const filteredExercises = filterExercises(exerciseCatalog, { query: search, category: libraryCategory as typeof categories[number], difficulty: libraryDifficulty });
  const selectedExercise = selectedExerciseId ? exerciseCatalog.find(exercise => exercise.id === selectedExerciseId) ?? null : null;
  const closeExerciseDetail = useCallback(() => setSelectedExerciseId(null), []);

  const openNew = () => { setEditingId(null); setDraft(emptyDraft()); setSection('rutinas'); setNotice(''); };
  const openEdit = (routine: Routine) => { setEditingId(routine.id); setDraft({ ...structuredClone(routine), exercises: exercisesInSavedOrder(routine.exercises) }); setNotice(''); };
  const closeEditor = () => { setDraft(null); setEditingId(null); };
  const updateDraftExercise = (index: number, patch: Partial<RoutineExercise>) => {
    if (!draft) return;
    setDraft({ ...draft, exercises: draft.exercises.map((item, i) => i === index ? { ...item, ...patch } : item) });
  };
  const moveDraftExercise = (index: number, direction: -1 | 1) => {
    if (!draft) return;
    setDraft({ ...draft, exercises: reorderRoutineExercises(draft.exercises, index, index + direction) });
  };
  const addExercise = (exerciseId: string) => {
    if (!draft || draft.exercises.some(item => item.exerciseId === exerciseId)) return;
    const modality = exerciseCatalog.find(exercise => exercise.id === exerciseId)?.modality ?? 'reps';
    const target = modality === 'time' ? { targetSeconds: 30 } : { targetReps: 8 };
    setDraft({ ...draft, exercises: [...draft.exercises, { exerciseId, modality, sets: 3, ...target, restSeconds: 90, order: draft.exercises.length }] });
  };
  const saveDraft = async () => {
    if (!draft || !draft.name.trim()) { setNotice('Escribe un nombre para la rutina.'); return; }
    if (draft.exercises.length === 0) { setNotice('Añade al menos un ejercicio antes de guardar.'); return; }
    const now = new Date().toISOString();
    const routine = { ...draft, exercises: exercisesInSavedOrder(draft.exercises), name: draft.name.trim(), description: draft.description.trim(), updatedAt: now, createdAt: editingId ? draft.createdAt : now };
    await saveRoutine(routine); await refresh(); closeEditor(); setNotice('Rutina guardada en este dispositivo.');
  };
  const duplicateRoutine = async (routine: Routine) => {
    const now = new Date().toISOString();
    await saveRoutine({ ...structuredClone(routine), id: crypto.randomUUID(), name: `${routine.name} (copia)`, createdAt: now, updatedAt: now });
    await refresh(); setNotice('Rutina duplicada.');
  };
  const startWorkout = async (routine: Routine) => {
    if (!routine.exercises.length || startingWorkoutRef.current) return;
    startingWorkoutRef.current = true;
    setStartingWorkout(true);
    const ordered = { ...structuredClone(routine), exercises: exercisesInSavedOrder(routine.exercises) };
    const session = createActiveWorkout(ordered);
    try {
      await startActiveWorkout(session);
      setActiveWorkout(session);
      setNotice('');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudo iniciar la sesión.');
    } finally {
      startingWorkoutRef.current = false;
      setStartingWorkout(false);
    }
  };
  const finishWorkout = async (session: ActiveWorkoutSession) => {
    await completeActiveWorkout(session);
    await refreshWorkouts();
    setActiveWorkout(null);
    setSection('progreso');
    setNotice('Sesión guardada en este dispositivo.');
  };
  const cancelWorkout = async (session: ActiveWorkoutSession) => {
    if (!window.confirm('¿Cancelar la sesión? Se descartarán los avances y no aparecerá en el historial.')) return;
    const cancelled = await cancelActiveWorkout(session.sessionId);
    if (!cancelled) return;
    setActiveWorkout(null);
    setNotice('Sesión cancelada. No se guardó en el historial.');
  };
  const removeRoutine = async (routine: Routine) => {
    if (!window.confirm(`¿Eliminar la rutina “${routine.name}”?`)) return;
    await deleteRoutine(routine.id); await refresh(); setNotice('Rutina eliminada.');
  };

  return <div className="app-shell">
    <header className="topbar"><a className="brand" href="#inicio" onClick={e => { e.preventDefault(); setSection('inicio'); closeEditor(); }} aria-label="CalisTrack inicio"><span className="brand-mark">C</span><span>CalisTrack</span></a><button className="icon-button" aria-label="Configuración" onClick={() => { setSection('mas'); closeEditor(); }}><Settings size={19}/></button></header>
    <main className="main-content">
      <div className="page-heading"><div><p className="eyebrow">ESPACIO PERSONAL</p><h1>{activeWorkout ? 'Entrenamiento en curso' : draft ? (editingId ? 'Editar rutina' : 'Crear rutina') : titles[section]}</h1></div><span className="offline-pill"><span/> Local</span></div>
      {activeWorkout && <WorkoutRunner session={activeWorkout} onFinish={finishWorkout} onCancel={() => cancelWorkout(activeWorkout)} />}
      {!activeWorkout && section === 'inicio' && <>
        <section className="welcome-card"><div className="welcome-copy"><span className="eyebrow">BIENVENIDO A CALISTRACK</span><h2>La constancia se construye<br/>entrenamiento a entrenamiento.</h2><p>Organiza tus rutinas y registra tus sesiones en un solo lugar.</p><button className="primary-button" onClick={() => setSection('rutinas')}>Ver mis rutinas <span>→</span></button></div><div className="welcome-art" aria-hidden="true"><Activity size={104} strokeWidth={1.1}/></div></section>
        <div className="section-title-row"><h2>Resumen</h2><span>Datos guardados en este dispositivo</span></div>
        <section className="stats-grid"><article className="stat-card"><span className="stat-icon"><Dumbbell size={18}/></span><strong>{routines.length}</strong><span>Rutinas creadas</span></article><article className="stat-card"><span className="stat-icon"><BookOpen size={18}/></span><strong>{totalExercises}</strong><span>Ejercicios en rutinas</span></article><article className="stat-card"><span className="stat-icon"><CalendarDays size={18}/></span><strong>{workouts.length}</strong><span>Sesiones completadas</span></article></section>
        <section className="next-step-card"><div><h3>{routines.length ? 'Continúa organizando tu entrenamiento' : 'Crea tu primera rutina'}</h3><p>{routines.length ? 'Puedes editar, duplicar o crear nuevas rutinas.' : 'Elige ejercicios de la biblioteca y configura tus series y descansos.'}</p></div><button className="round-button" aria-label="Crear rutina" onClick={openNew}><Plus size={20}/></button></section>
      </>}
      {!activeWorkout && section === 'rutinas' && (draft ? <RoutineEditor draft={draft} setDraft={setDraft} onAdd={addExercise} onUpdate={updateDraftExercise} onMove={moveDraftExercise} onOpenExercise={setSelectedExerciseId} onSave={saveDraft} onCancel={closeEditor} notice={notice} /> : <>
        <div className="toolbar-row"><p className="muted-copy">{routines.length} {routines.length === 1 ? 'rutina guardada' : 'rutinas guardadas'}</p><button className="primary-button" onClick={openNew}><Plus size={16}/> Crear rutina</button></div>
        {loading ? <EmptyState icon={<Dumbbell/>} title="Cargando rutinas" description="Consultando el almacenamiento local…"/> : routines.length === 0 ? <EmptyState icon={<Dumbbell/>} title="Todavía no tienes rutinas" description="Crea una rutina, añade ejercicios y configura series, repeticiones o tiempo y descansos." action="Crear primera rutina" onAction={openNew}/> : <div className="routine-list">{routines.map(routine => <article className="routine-card" key={routine.id}><div className="routine-card-main"><div className="routine-symbol"><Dumbbell size={20}/></div><div><h3>{routine.name}</h3><p>{routine.exercises.length} ejercicios{routine.description ? ` · ${routine.description}` : ''}</p></div></div><div className="routine-actions"><button className="primary-button start-routine" onClick={() => { void startWorkout(routine); }} disabled={startingWorkout}><Play size={14}/> {startingWorkout ? 'Iniciando…' : 'Iniciar'}</button><button className="small-button" onClick={() => openEdit(routine)}>Editar <ChevronRight size={15}/></button><button className="icon-button subtle" title="Duplicar" aria-label={`Duplicar ${routine.name}`} onClick={() => duplicateRoutine(routine)}><Copy size={16}/></button><button className="icon-button subtle danger" title="Eliminar" aria-label={`Eliminar ${routine.name}`} onClick={() => removeRoutine(routine)}><Trash2 size={16}/></button></div></article>)}</div>}
      </>)}
      {!activeWorkout && section === 'biblioteca' && <>
        <div className="library-intro"><strong>{exerciseCatalog.length} ejercicios aprobados</strong><span>Consulta las indicaciones y variantes seguras. Los ejercicios avanzados aparecen como progresiones futuras.</span></div>
        <div className="search-box"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar ejercicio o código…" aria-label="Buscar ejercicio"/></div>
        <div className="library-filters"><label>Grupo muscular<select value={libraryCategory} onChange={e => setLibraryCategory(e.target.value)} aria-label="Filtrar por grupo muscular">{categories.map(category => <option key={category}>{category}</option>)}</select></label><label>Dificultad<select value={libraryDifficulty} onChange={e => setLibraryDifficulty(e.target.value as ExerciseDifficulty | 'Todas')} aria-label="Filtrar por dificultad">{difficulties.map(difficulty => <option key={difficulty} value={difficulty}>{difficultyLabel(difficulty)}</option>)}</select></label></div>
        <p className="muted-copy results-count">{filteredExercises.length} {filteredExercises.length === 1 ? 'ejercicio encontrado' : 'ejercicios encontrados'}</p>
        <div className="exercise-list">{filteredExercises.map(ex => <article className="exercise-row" key={ex.id}><span className="exercise-id">{ex.id}</span><div><strong>{ex.name}</strong><small>{[ex.category, ...ex.secondaryCategories].join(' · ')} · {difficultyLabel(ex.difficulty)}</small>{ex.futureProgression && <span className="future-tag">Progresión futura</span>}</div><button className="small-button detail-button" onClick={() => setSelectedExerciseId(ex.id)} aria-label={`Ver ficha de ${ex.name}`}><Info size={15}/> Ver ficha</button></article>)}{filteredExercises.length === 0 && <p className="muted-copy">No se encontraron ejercicios.</p>}</div>
      </>}
      {!activeWorkout && section === 'progreso' && <><WorkoutProgress workouts={workouts}/><WorkoutHistory workouts={workouts}/></>}
      {!activeWorkout && section === 'mas' && <div className="settings-list"><div className="settings-static"><BookOpen size={19}/><span><strong>Almacenamiento local</strong><small>Tus datos permanecen en este dispositivo.</small></span><b>●</b></div><BackupManager onImported={async () => { await Promise.all([refresh(), refreshWorkouts()]); const recovered = await recoverActiveWorkout(); setActiveWorkout(recovered ?? null); }} /><div className="settings-static"><Settings size={19}/><span><strong>Configuración</strong><small>Las preferencias estarán disponibles en una siguiente etapa.</small></span><b>›</b></div><p className="media-credit">Algunas ilustraciones usan recursos de <a href="https://repdb.co" target="_blank" rel="noreferrer">Exercise data by RepDB (repdb.co)</a>. Las demás se atribuyen en la ficha de cada ejercicio.</p></div>}
      {notice && !draft && !activeWorkout && <div className="notice" role="status">{notice}</div>}
    </main>
    <nav className="bottom-nav" aria-label="Navegación principal">{navItems.map(item => { const Icon = item.icon; return <button key={item.id} className={section === item.id ? 'nav-item active' : 'nav-item'} onClick={() => { setSection(item.id); closeEditor(); setNotice(''); }} aria-current={section === item.id ? 'page' : undefined}><Icon size={20}/><span>{item.label}</span></button>; })}</nav>
    {selectedExercise && <ExerciseDetailDialog exercise={selectedExercise} onClose={closeExerciseDetail} />}
  </div>;
}

function RoutineEditor({ draft, setDraft, onAdd, onUpdate, onMove, onOpenExercise, onSave, onCancel, notice }: { draft: Routine; setDraft: (routine: Routine) => void; onAdd: (id: string) => void; onUpdate: (index: number, patch: Partial<RoutineExercise>) => void; onMove: (index: number, direction: -1 | 1) => void; onOpenExercise: (id: string) => void; onSave: () => void; onCancel: () => void; notice: string }) {
  const [category, setCategory] = useState('Todos');
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState<ExerciseDifficulty | 'Todas'>('Todas');
  const available = filterExercises(exerciseCatalog, { category: category as typeof categories[number], difficulty, query }).filter(ex => !draft.exercises.some(item => item.exerciseId === ex.id));
  return <div className="editor-layout">
    <section className="editor-panel"><label className="field-label">Nombre de la rutina<input className="text-input" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} placeholder="Ej. Tren superior" maxLength={60}/></label><label className="field-label">Descripción <span className="optional">(opcional)</span><textarea className="text-input textarea" value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} placeholder="Objetivo o notas de esta rutina…" maxLength={180}/></label>
      <div className="section-title-row compact"><h2>Ejercicios seleccionados</h2><span>{draft.exercises.length}</span></div>
      {draft.exercises.length === 0 ? <div className="inline-empty">Todavía no has añadido ejercicios. Selecciona uno de la biblioteca.</div> : <div className="selected-exercises">{draft.exercises.map((item, index) => { const ex = exerciseCatalog.find(e => e.id === item.exerciseId); if (!ex) return null; return <article className="selected-exercise" key={item.exerciseId}><div className="selected-heading"><div><span className="exercise-id">{ex.id}</span><strong>{ex.name}</strong>{ex.futureProgression && <span className="future-tag">Progresión futura</span>}</div><div className="selected-actions"><button className="small-button" onClick={() => onOpenExercise(ex.id)}>Ver ficha</button><button className="icon-button subtle" aria-label={`Mover ${ex.name} arriba`} onClick={() => onMove(index, -1)} disabled={index === 0}><ArrowUp size={16}/></button><button className="icon-button subtle" aria-label={`Mover ${ex.name} abajo`} onClick={() => onMove(index, 1)} disabled={index === draft.exercises.length - 1}><ArrowDown size={16}/></button><button className="icon-button subtle danger" aria-label={`Quitar ${ex.name}`} onClick={() => setDraft({ ...draft, exercises: draft.exercises.filter(x => x.exerciseId !== item.exerciseId).map((x, i) => ({ ...x, order: i })) })}><X size={16}/></button></div></div><div className="config-grid"><label>Modalidad<select value={item.modality} onChange={e => onUpdate(index, e.target.value === 'time' ? { modality: 'time', targetReps: undefined, targetSeconds: 30 } : { modality: 'reps', targetSeconds: undefined, targetReps: 8 })}><option value="reps">Repeticiones</option><option value="time">Tiempo</option></select></label><label>Series<input type="number" min="1" max="20" value={item.sets} onChange={e => onUpdate(index, { sets: clamp(e.target.value, 1, 20) })}/></label>{item.modality === 'reps' ? <label>Repeticiones<input type="number" min="1" max="200" value={item.targetReps ?? 8} onChange={e => onUpdate(index, { targetReps: clamp(e.target.value, 1, 200) })}/></label> : <label>Segundos<input type="number" min="5" max="3600" step="5" value={item.targetSeconds ?? 30} onChange={e => onUpdate(index, { targetSeconds: clamp(e.target.value, 5, 3600) })}/></label>}<label>Descanso (seg.)<input type="number" min="0" max="900" step="5" value={item.restSeconds} onChange={e => onUpdate(index, { restSeconds: clamp(e.target.value, 0, 900) })}/></label></div></article>; })}</div>}
      {notice && <div className="notice" role="alert">{notice}</div>}<div className="editor-footer"><button className="secondary-button" onClick={onCancel}>Cancelar</button><button className="primary-button" onClick={onSave}><Save size={16}/> Guardar rutina</button></div>
    </section>
    <aside className="picker-panel"><div className="picker-heading"><h2>Añadir ejercicios</h2><span>Biblioteca oficial</span></div><div className="search-box compact-search"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar…" aria-label="Buscar en biblioteca"/></div><label className="picker-filter">Grupo muscular<select className="category-select" value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select></label><label className="picker-filter">Dificultad<select className="category-select" value={difficulty} onChange={e => setDifficulty(e.target.value as ExerciseDifficulty | 'Todas')}>{difficulties.map(value => <option key={value} value={value}>{difficultyLabel(value)}</option>)}</select></label><div className="picker-list">{available.map(ex => <div key={ex.id} className="picker-item-wrap"><button className="picker-item" onClick={() => onAdd(ex.id)}><span><small>{ex.id} · {ex.category} · {difficultyLabel(ex.difficulty)}{ex.futureProgression ? ' · Progresión futura' : ''}</small><strong>{ex.name}</strong></span><Plus size={17}/></button><button className="picker-detail-link" onClick={() => onOpenExercise(ex.id)}>Ver ficha</button></div>)}{available.length === 0 && <p className="muted-copy">No hay más coincidencias.</p>}</div></aside>
  </div>;
}

function difficultyLabel(difficulty: ExerciseDifficulty | 'Todas') {
  return difficulty === 'Todas' ? 'Todas' : difficulty[0].toLocaleUpperCase('es') + difficulty.slice(1);
}

function ExerciseDetailDialog({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { onClose(); return; }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('keydown', onKeyDown); previousFocus?.focus(); };
  }, [onClose]);
  const sources = exercise.techniqueSourceIds.map(id => techniqueSources.find(source => source.id === id)).filter(source => source !== undefined);
  return <div className="dialog-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialogRef} className="exercise-dialog" role="dialog" aria-modal="true" aria-labelledby="exercise-dialog-title" tabIndex={-1}>
      <div className="dialog-header"><div><span className="exercise-id">{exercise.id}</span><span className="difficulty-badge">{difficultyLabel(exercise.difficulty)}</span>{exercise.futureProgression && <span className="future-tag">Progresión futura</span>}</div><button ref={closeButtonRef} className="icon-button" onClick={onClose} aria-label="Cerrar ficha"><X size={18}/></button></div>
      <h2 id="exercise-dialog-title">{exercise.name}</h2>
      <p className="dialog-summary">{exercise.summary}</p>
      <p className="muscle-tags"><strong>Grupo principal:</strong> {exercise.category}{exercise.secondaryCategories.length > 0 && <> · <strong>Secundario:</strong> {exercise.secondaryCategories.join(', ')}</>}</p>
      <p className="equipment-line"><strong>Equipamiento:</strong> {exercise.equipment.join(', ')}</p>
      {exercise.futureProgression && <p className="progression-note" role="note">Esta variante se conserva como progresión futura. No se recomienda como punto de partida; domina primero una variante más sencilla.</p>}
      <div className="dialog-columns"><section><h3>Cómo hacerlo</h3><ol>{exercise.instructions.map((instruction, index) => <li key={index}>{instruction}</li>)}</ol></section><section><h3>Errores frecuentes</h3><ul>{exercise.commonMistakes.map((mistake, index) => <li key={index}>{mistake}</li>)}</ul><h3>Variantes seguras</h3><ul>{exercise.safeVariants.map((variant, index) => <li key={index}>{variant}</li>)}</ul></section></div>
      <section className="visual-status"><h3>Demostración visual</h3>{exercise.media.reviewStatus === 'reviewed' && exercise.media.frames?.length ? <><div className="exercise-frames">{exercise.media.frames.map(frame => <figure key={frame.path}><img src={frame.path} alt={`${exercise.name}: ${frame.label}`} loading="lazy"/><figcaption>{frame.label}</figcaption></figure>)}</div><small>Atribución: {exercise.media.attribution} · <a href={exercise.media.sourceUrl ?? undefined} target="_blank" rel="noreferrer">Fuente: {exercise.media.sourceName}</a></small></> : <><p>No hay una ilustración local aprobada para este ejercicio. La ficha funciona sin cargar recursos visuales remotos.</p><small>Recurso pendiente de una correspondencia técnica y licencia verificadas.</small></>}</section>
      <section className="source-list"><h3>Referencias técnicas</h3><ul>{sources.map(source => <li key={source.id}><a href={source.url} target="_blank" rel="noreferrer">{source.name}</a></li>)}</ul></section>
    </section>
  </div>;
}
function clamp(value: string, min: number, max: number) { const n = Number(value); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min; }
function EmptyState({ icon, title, description, action, onAction }: { icon: React.ReactNode; title: string; description: string; action?: string; onAction?: () => void }) { return <section className="empty-state"><div className="empty-icon">{icon}</div><h2>{title}</h2><p>{description}</p>{action && <button className="primary-button" onClick={onAction}>{action} <span>→</span></button>}</section>; }


function WorkoutRunner({ session: initialSession, onFinish, onCancel }: { session: ActiveWorkoutSession; onFinish: (session: ActiveWorkoutSession) => Promise<void>; onCancel: () => Promise<void> | void }) {
  const [session, setSession] = useState(initialSession);
  const sessionRef = useRef(initialSession);
  const [clockNow, setClockNow] = useState(Date.now());
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [actionError, setActionError] = useState('');
  const actionLock = useRef(false);
  const finishLock = useRef(false);
  const expiryLock = useRef(false);
  const persistenceQueue = useRef<Promise<void>>(Promise.resolve());

  const persistInput = useCallback((snapshot: ActiveWorkoutSession) => {
    const write = persistenceQueue.current.then(() => saveActiveWorkout(snapshot));
    persistenceQueue.current = write.then(
      () => setSaveError(''),
      error => setSaveError(error instanceof Error ? error.message : 'No se pudo guardar el avance local.')
    );
    void write.catch(() => undefined);
    return write;
  }, []);

  const commit = useCallback(async (transition: (current: ActiveWorkoutSession, now: number) => ActiveWorkoutSession) => {
    if (actionLock.current || finishLock.current) return;
    actionLock.current = true;
    setSaving(true);
    setActionError('');
    try {
      await persistenceQueue.current;
      const now = Date.now();
      const current = advanceWorkoutClock(sessionRef.current, now);
      const next = transition(current, now);
      if (next === sessionRef.current) return;
      await persistInput(next);
      sessionRef.current = next;
      setSession(next);
      setSaveError('');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo guardar el avance. Inténtalo de nuevo.');
    } finally {
      actionLock.current = false;
      setSaving(false);
    }
  }, [persistInput]);

  const finish = useCallback(async () => {
    if (finishLock.current || actionLock.current) return;
    finishLock.current = true;
    setSaving(true);
    setActionError('');
    try {
      await persistenceQueue.current;
      await onFinish(advanceWorkoutClock(sessionRef.current, Date.now()));
    } catch (error) {
      finishLock.current = false;
      setActionError(error instanceof Error ? error.message : 'No se pudo finalizar la sesión. El avance local se conserva.');
    } finally {
      setSaving(false);
    }
  }, [onFinish]);

  const cancel = useCallback(async () => {
    if (saving || finishLock.current || actionLock.current) return;
    actionLock.current = true;
    setSaving(true);
    try {
      await persistenceQueue.current;
      await onCancel();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo cancelar la sesión.');
    } finally {
      actionLock.current = false;
      setSaving(false);
    }
  }, [onCancel, saving]);

  useEffect(() => {
    const endsAt = session.timer?.endsAt;
    if (endsAt === undefined || endsAt === null) return;
    // The interval only refreshes the display. Timer state is derived from endsAt after suspension/reload.
    const tick = () => setClockNow(Date.now());
    tick();
    const timerId = window.setInterval(tick, 250);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timerId);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [session.timer?.endsAt]);

  const remaining = secondsRemaining(session.timer, clockNow);
  useEffect(() => {
    if (saving || expiryLock.current || session.timer?.endsAt === null || session.timer?.endsAt === undefined || remaining > 0) return;
    expiryLock.current = true;
    void commit(current => advanceWorkoutClock(current, Date.now())).finally(() => { expiryLock.current = false; });
  }, [commit, remaining, saving, session.timer?.endsAt]);

  const routine = session.routine;
  const exerciseIndex = session.exerciseIndex;
  const setIndex = session.setIndex;
  const results = session.results;
  const phase = session.phase;
  const item = routine.exercises[exerciseIndex];
  const exercise = item ? exerciseCatalog.find(entry => entry.id === item.exerciseId) : undefined;
  const totalSets = routine.exercises.reduce((sum, entry) => sum + entry.sets, 0);
  const doneSets = Object.values(results).reduce((sum, entries) => sum + entries.filter(entry => entry.completed).length, 0);
  const progress = totalSets ? Math.round(doneSets / totalSets * 100) : 0;
  const exerciseDone = item ? (results[item.exerciseId]?.length ?? 0) >= item.sets : false;
  const timer = session.timer;
  const timerRunning = timer?.endsAt !== null && timer?.endsAt !== undefined;
  const formatTime = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;

  if (!item || !exercise) return <EmptyState icon={<Dumbbell/>} title="Rutina no disponible" description="No se pudo cargar el ejercicio guardado en la sesión." action="Cancelar sesión" onAction={() => { void cancel(); }}/>;

  const saveRepsInput = (value: string) => {
    const next = updateRepetitionInput(sessionRef.current, value);
    sessionRef.current = next;
    setSession(next);
    persistInput(next);
  };
  const advance = () => {
    if (exerciseIndex + 1 === routine.exercises.length) { void finish(); return; }
    void commit((current, now) => moveToNextExercise(current, now));
  };

  return <section className="workout-runner">
    <div className="runner-topline"><button className="secondary-button" onClick={() => { void cancel(); }} disabled={saving}><X size={15}/> Cancelar sesión</button><span>{routine.name}</span><button className="secondary-button" onClick={() => { void finish(); }} disabled={saving}><Flag size={14}/> Finalizar sesión</button></div>
    <div className="runner-progress"><div><span>Progreso de la rutina</span><strong>{progress}%</strong></div><div className="progress-track"><span style={{ width: `${progress}%` }}/></div></div>
    <div className="runner-card">
      <div className="runner-kicker">EJERCICIO {exerciseIndex + 1} DE {routine.exercises.length} · {exercise.id}</div>
      <h2>{exercise.name}</h2><p className="muted-copy">{exercise.category}</p>
      <div className="set-indicator">{Array.from({ length: item.sets }, (_, index) => <span key={index} className={index < (results[item.exerciseId]?.length ?? 0) ? 'set-dot completed' : index === setIndex ? 'set-dot current' : 'set-dot'}>{index < (results[item.exerciseId]?.length ?? 0) ? <Check size={13}/> : index + 1}</span>)}</div>
      {phase === 'rest' ? <div className="timer-panel"><span className="timer-label"><Timer size={16}/> DESCANSO</span><strong className="timer-value">{formatTime(remaining)}</strong><div className="timer-actions">{timerRunning ? <button className="secondary-button" onClick={() => { void commit((current, now) => pauseWorkoutTimer(current, now)); }} disabled={saving}><Pause size={15}/> Pausar</button> : <button className="primary-button" onClick={() => { void commit((current, now) => resumeWorkoutTimer(current, now)); }} disabled={saving}><Play size={15}/> Reanudar descanso</button>}<button className="secondary-button" onClick={() => { void commit((current, now) => finishRestEarly(current, now)); }} disabled={saving}><Check size={15}/> Terminar descanso</button></div></div> : item.modality === 'time' && !exerciseDone ? <div className="timer-panel"><span className="timer-label"><Timer size={16}/> TIEMPO DEL EJERCICIO</span><strong className="timer-value">{formatTime(remaining)}</strong><div className="timer-actions">{timerRunning ? <button className="primary-button" onClick={() => { void commit((current, now) => pauseWorkoutTimer(current, now)); }} disabled={saving}><Pause size={15}/> Pausar</button> : <button className="primary-button" onClick={() => { void commit((current, now) => resumeWorkoutTimer(current, now)); }} disabled={saving}><Play size={15}/> {remaining === (timer?.durationSeconds ?? 30) ? 'Iniciar temporizador' : 'Reanudar'}</button>}<button className="secondary-button" onClick={() => { void commit(current => restartExerciseTimer(current)); }} disabled={saving}><RotateCcw size={15}/> Reiniciar</button></div><p className="timer-hint">El tiempo se calcula con marcas de tiempo del dispositivo y se recupera al volver a abrir la aplicación.</p></div> : !exerciseDone ? <div className="rep-panel"><span className="timer-label">SERIE {setIndex + 1} DE {item.sets}</span><label>Repeticiones realizadas<input type="number" min="0" max="200" value={session.reps} onChange={event => saveRepsInput(event.target.value)} disabled={saving}/></label><button className="primary-button" onClick={() => { void commit((current, now) => registerRepetitionSet(current, now)); }} disabled={saving}><Check size={15}/> Registrar serie</button></div> : <div className="exercise-complete"><Check size={25}/><strong>Ejercicio completado</strong><p>Has registrado {item.sets} series.</p></div>}
      <div className="runner-bottom"><span>{doneSets} de {totalSets} series registradas</span>{exerciseDone && <button className="primary-button" onClick={advance} disabled={saving}>{exerciseIndex + 1 === routine.exercises.length ? 'Terminar sesión' : 'Siguiente ejercicio'} <ChevronRight size={15}/></button>}</div>
    </div>
    {(saveError || actionError) && <div className="notice" role="alert">{actionError || `No se pudo guardar un cambio: ${saveError}`}</div>}
    <p className="runner-note">Los avances se guardan en este dispositivo. “Cancelar sesión” descarta los resultados; “Finalizar sesión” conserva las series registradas en el historial.</p>
  </section>;
}

function WorkoutProgress({ workouts }: { workouts: WorkoutLog[] }) {
  const totals = calculateWorkoutTotals(workouts);
  const trends = buildExerciseProgress(workouts);
  if (workouts.length === 0) return <section className="progress-summary"><h2>Estadísticas</h2><p>Aún no hay sesiones finalizadas para calcular tu progreso.</p></section>;
  return <section className="progress-summary">
    <div className="section-title-row"><h2>Estadísticas</h2><span>Calculadas desde sesiones guardadas</span></div>
    <div className="progress-stat-grid"><article><strong>{totals.sessions}</strong><span>{totals.sessions === 1 ? 'sesión finalizada' : 'sesiones finalizadas'}</span></article><article><strong>{totals.completedSets}</strong><span>series registradas</span></article><article><strong>{totals.repetitions}</strong><span>repeticiones registradas</span></article><article><strong>{formatDuration(totals.timedSeconds)}</strong><span>tiempo total registrado</span></article></div>
    <h3>Evolución por ejercicio</h3>
    {trends.length === 0 ? <p className="muted-copy">Todavía no hay dos sesiones con datos comparables del mismo ejercicio. Cuando existan, aparecerán aquí.</p> : <div className="trend-list">{trends.map(trend => {
      const exercise = exerciseCatalog.find(item => item.id === trend.exerciseId);
      const first = trend.points[0];
      const latest = trend.points.at(-1)!;
      const changeText = trend.change > 0 ? `aumentó ${trend.change}` : trend.change < 0 ? `disminuyó ${Math.abs(trend.change)}` : 'se mantuvo igual';
      const maximum = Math.max(...trend.points.map(point => point.value), 1);
      return <article className="trend-card" key={`${trend.exerciseId}-${trend.unit}`}><div className="trend-heading"><strong>{exercise?.name ?? trend.exerciseId}</strong><span>{trend.unit === 'repeticiones' ? 'Repeticiones por sesión' : 'Segundos por sesión'}</span></div><p>De {first.value} a {latest.value}: {changeText} entre {formatDate(first.date)} y {formatDate(latest.date)}.</p><div className="trend-bars" role="img" aria-label={`Evolución de ${exercise?.name ?? trend.exerciseId}: ${trend.points.map(point => `${point.value} ${trend.unit}`).join(', ')}`}>{trend.points.slice(-8).map(point => <div className="trend-point" key={point.sessionId}><span className="trend-bar"><i style={{ height: `${Math.max(5, point.value / maximum * 100)}%` }}/></span><b>{point.value}</b><small>{formatShortDate(point.date)}</small></div>)}</div></article>;
    })}</div>}
  </section>;
}

function WorkoutHistory({ workouts }: { workouts: WorkoutLog[] }) {
  if (!workouts.length) return <EmptyState icon={<ChartNoAxesColumnIncreasing size={25}/>} title="Aún no hay registros" description="Cuando completes tu primera sesión, aquí aparecerán el historial y los resultados de tus entrenamientos."/>;
  return <section className="history-section"><div className="section-title-row"><h2>Historial</h2><span>{workouts.length} {workouts.length === 1 ? 'sesión' : 'sesiones'}</span></div><p className="muted-copy">La duración es el tiempo entre inicio y finalización; incluye descansos y pausas.</p><div className="history-list">{workouts.map(log => {
    const sets = Object.values(log.results ?? {}).flat();
    const completed = sets.filter(set => set.completed).length;
    const exercises = Object.entries(log.results ?? {});
    return <details className="history-card" key={log.id}><summary><div className="history-date"><CalendarDays size={17}/><span>{formatDate(log.completedAt)}</span></div><h3>{log.routineName}</h3><p>{formatDuration(workoutDurationSeconds(log) ?? undefined)} · {completed} {completed === 1 ? 'serie registrada' : 'series registradas'} · {exercises.length} {exercises.length === 1 ? 'ejercicio' : 'ejercicios'}</p><span className="history-open-label">Consultar detalle</span></summary><div className="history-detail"><dl><div><dt>Inicio</dt><dd>{formatDateTime(log.startedAt)}</dd></div><div><dt>Finalización</dt><dd>{formatDateTime(log.completedAt)}</dd></div><div><dt>Duración transcurrida</dt><dd>{formatDuration(workoutDurationSeconds(log) ?? undefined)}</dd></div></dl>{exercises.length === 0 ? <p className="muted-copy">Esta sesión no contiene series registradas.</p> : exercises.map(([exerciseId, results]) => {
      const exercise = exerciseCatalog.find(item => item.id === exerciseId);
      return <section className="history-exercise" key={exerciseId}><h4>{exercise?.name ?? exerciseId}</h4><ul>{results.map((result, index) => <li key={`${result.setNumber}-${index}`}>Serie {result.setNumber}: {result.reps !== undefined ? `${result.reps} repeticiones` : result.seconds !== undefined ? `${result.seconds} s` : 'sin medida registrada'}{result.completed ? '' : ' · incompleta'}</li>)}</ul></section>;
    })}</div></details>;
  })}</div></section>;
}

function BackupManager({ onImported }: { onImported: () => Promise<void> }) {
  const [pending, setPending] = useState<LocalBackupData | null>(null);
  const [summary, setSummary] = useState<BackupImportSummary | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const importCount = summary ? summary.routinesAdded + summary.workoutsAdded + summary.settingsAdded + Number(summary.activeWorkoutAdded) : 0;
  const skippedCount = summary ? summary.routinesSkipped + summary.workoutsSkipped + summary.settingsSkipped + Number(summary.activeWorkoutSkipped) : 0;

  const exportData = async () => {
    setBusy(true); setError(''); setMessage('');
    try {
      const contents = serializeBackup(await getLocalBackupData());
      const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url; link.download = `calistrack-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.append(link); link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('Respaldo descargado en este dispositivo.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo crear el respaldo.'); }
    finally { setBusy(false); }
  };

  const selectFile = async (file?: File) => {
    setPending(null); setSummary(null); setMessage(''); setError('');
    if (!file) return;
    try {
      if (file.size > 25 * 1024 * 1024) throw new Error('El archivo supera el límite de 25 MB.');
      const data = parseBackupFile(await file.text());
      const counts = await previewBackupImport(data);
      setPending(data); setSummary(counts);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo validar el respaldo.'); }
  };

  const importData = async () => {
    if (!pending || !summary || importCount === 0 || busy) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const currentSummary = await previewBackupImport(pending);
      setSummary(currentSummary);
      const currentImportCount = currentSummary.routinesAdded + currentSummary.workoutsAdded + currentSummary.settingsAdded + Number(currentSummary.activeWorkoutAdded);
      const currentSkippedCount = currentSummary.routinesSkipped + currentSummary.workoutsSkipped + currentSummary.settingsSkipped + Number(currentSummary.activeWorkoutSkipped);
      if (currentImportCount === 0) {
        setMessage('No hay registros nuevos para importar; los datos locales coinciden con las claves del archivo.');
        return;
      }
      const confirmed = window.confirm(`Se agregarán ${currentSummary.routinesAdded} rutinas, ${currentSummary.workoutsAdded} sesiones, ${currentSummary.settingsAdded} preferencias${currentSummary.activeWorkoutAdded ? ' y 1 sesión activa' : ''}. Se omitirán ${currentSkippedCount} registros con claves existentes. No se sobrescribirá ni eliminará ningún dato. ¿Continuar?`);
      if (!confirmed) return;
      const imported = await importBackupWithoutOverwrite(pending);
      const added = imported.routinesAdded + imported.workoutsAdded + imported.settingsAdded + Number(imported.activeWorkoutAdded);
      const skipped = imported.routinesSkipped + imported.workoutsSkipped + imported.settingsSkipped + Number(imported.activeWorkoutSkipped);
      setMessage(`Importación terminada: ${added} registros agregados y ${skipped} omitidos. Los datos locales previos se conservaron.`);
      setPending(null); setSummary(null);
      await onImported();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo importar el respaldo. No se reemplazaron datos existentes.'); }
    finally { setBusy(false); }
  };

  return <section className="backup-panel"><div className="backup-heading"><div><strong>Copias de seguridad</strong><small>Respaldo JSON local. No se envían datos a internet.</small></div></div><div className="backup-actions"><button className="secondary-button" onClick={() => { void exportData(); }} disabled={busy}><Download size={15}/> Exportar datos</button><label className="secondary-button backup-file-button"><Upload size={15}/> Seleccionar respaldo<input type="file" accept="application/json,.json" aria-label="Seleccionar archivo de respaldo" disabled={busy} onChange={event => { void selectFile(event.target.files?.[0]); event.currentTarget.value = ''; }}/></label></div>
    {summary && <div className="backup-preview" role="status"><strong>Contenido validado</strong><p>Para importar: {summary.routinesAdded} rutinas, {summary.workoutsAdded} sesiones, {summary.settingsAdded} preferencias{summary.activeWorkoutAdded ? ' y 1 sesión activa' : ''}.</p><p>Se omitirán {skippedCount} registros que ya existen{summary.activeWorkoutSkipped ? ', incluida la sesión activa guardada' : ''}. No se reemplaza ni elimina información local.</p><button className="primary-button" onClick={() => { void importData(); }} disabled={busy || importCount === 0}>{busy ? 'Importando…' : importCount === 0 ? 'No hay registros nuevos' : 'Confirmar importación'}</button></div>}
    {error && <p className="backup-message error" role="alert">{error}</p>}{message && <p className="backup-message" role="status">{message}</p>}
  </section>;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Fecha no disponible';
}
function formatDateTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : 'Fecha no disponible';
}
function formatShortDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }) : '—';
}
function formatDuration(seconds?: number) {
  if (seconds === undefined || !Number.isFinite(seconds) || seconds < 0) return 'Duración no disponible';
  if (seconds < 60) return `${seconds} s`;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours ? `${hours} h ${minutes} min` : `${minutes} min`;
}
