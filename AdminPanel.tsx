import { useMemo, useRef, useState } from 'react';
import {
  X, Lock, Upload, Trash2, Plus, Save, Download, Upload as UploadIcon,
  RotateCcw, KeyRound, ChevronDown, ChevronRight
} from 'lucide-react';
import { Language, translations } from './translations';
import {
  loadStore, saveStore, setPath, deletePath, useMergedContent,
  verifyPassword, changePassword, exportContent, importContent, resetContent
} from './contentStore';

type AnyObj = Record<string, any>;

type FieldKind = 'text' | 'textarea' | 'tags';

type FieldSchema = { key: string; label: string; kind?: FieldKind };

/* ------------------------------------------------------------------ */
/* Blocos de edição reutilizáveis                                      */
/* ------------------------------------------------------------------ */

const Label = ({ children }: { children: React.ReactNode }) => (
  <span className="block text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400 mb-1.5">
    {children}
  </span>
);

const Card = ({ title, children, onRestore }: { title: string; children: React.ReactNode; onRestore?: () => void }) => (
  <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 md:p-5">
    <div className="flex items-center justify-between gap-3 mb-4">
      <h4 className="font-bold text-sm uppercase tracking-wider text-zinc-700 dark:text-zinc-200">{title}</h4>
      {onRestore && (
        <button
          type="button"
          onClick={onRestore}
          className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-emerald-500 transition-colors"
        >
          <RotateCcw size={12} /> Restaurar
        </button>
      )}
    </div>
    {children}
  </div>
);

const TextField = ({
  label, value, onChange, multiline, placeholder
}: { label: string; value: string; onChange: (v: string) => void; multiline?: boolean; placeholder?: string }) => (
  <div className="mb-4 last:mb-0">
    <Label>{label}</Label>
    {multiline ? (
      <textarea
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        rows={5}
        className="w-full px-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm text-zinc-800 dark:text-zinc-100 focus:outline-none focus:border-emerald-500 transition-colors resize-y"
      />
    ) : (
      <input
        type="text"
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm text-zinc-800 dark:text-zinc-100 focus:outline-none focus:border-emerald-500 transition-colors"
      />
    )}
  </div>
);

/** Lista de textos simples (habilidades, formação, certificados...). */
const StringListEditor = ({
  items, onChange, addLabel, removeLabel
}: { items: string[]; onChange: (next: string[]) => void; addLabel: string; removeLabel: string }) => {
  const list = Array.isArray(items) ? items : [];
  return (
    <div className="space-y-2">
      {list.map((item, i) => (
        <div key={i} className="flex items-start gap-2">
          <input
            type="text"
            value={item}
            onChange={(e) => {
              const next = [...list];
              next[i] = e.target.value;
              onChange(next);
            }}
            className="flex-1 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm text-zinc-800 dark:text-zinc-100 focus:outline-none focus:border-emerald-500 transition-colors"
          />
          <button
            type="button"
            title={removeLabel}
            onClick={() => onChange(list.filter((_, j) => j !== i))}
            className="p-2.5 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-colors shrink-0"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...list, ''])}
        className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white transition-colors text-xs font-bold uppercase tracking-wider"
      >
        <Plus size={14} /> {addLabel}
      </button>
    </div>
  );
};

/** Lista de objetos (experiências, projetos...). */
const ObjectListEditor = ({
  items, fields, onChange, addLabel, removeLabel, labels
}: {
  items: AnyObj[];
  fields: FieldSchema[];
  onChange: (next: AnyObj[]) => void;
  addLabel: string;
  removeLabel: string;
  labels: AnyObj;
}) => {
  const list = Array.isArray(items) ? items : [];
  const [open, setOpen] = useState<number | null>(0);

  const updateItem = (index: number, key: string, value: any) => {
    const next = list.map((item, i) => (i === index ? { ...item, [key]: value } : item));
    onChange(next);
  };

  return (
    <div className="space-y-2">
      {list.map((item, i) => {
        const expanded = open === i;
        const headline = item.role || item.name || `${labels.listItems} ${i + 1}`;
        return (
          <div key={i} className="border border-zinc-200 dark:border-zinc-700 rounded-xl overflow-hidden">
            <div className="flex items-center gap-2 px-3 py-2 bg-zinc-50 dark:bg-zinc-800/50">
              <button
                type="button"
                onClick={() => setOpen(expanded ? null : i)}
                className="flex items-center gap-2 flex-1 text-left min-w-0"
              >
                {expanded ? <ChevronDown size={14} className="shrink-0" /> : <ChevronRight size={14} className="shrink-0" />}
                <span className="text-xs font-bold truncate text-zinc-700 dark:text-zinc-200">{headline || '-'}</span>
              </button>
              <button
                type="button"
                title={removeLabel}
                onClick={() => onChange(list.filter((_, j) => j !== i))}
                className="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-colors shrink-0"
              >
                <Trash2 size={14} />
              </button>
            </div>
            {expanded && (
              <div className="p-3 space-y-3 bg-white dark:bg-zinc-900">
                {fields.map((f) => (
                  <div key={f.key}>
                    <Label>{f.label}</Label>
                    {f.kind === 'textarea' ? (
                      <textarea
                        rows={4}
                        value={item[f.key] ?? ''}
                        onChange={(e) => updateItem(i, f.key, e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm text-zinc-800 dark:text-zinc-100 focus:outline-none focus:border-emerald-500 transition-colors resize-y"
                      />
                    ) : (
                      <input
                        type="text"
                        value={f.kind === 'tags' ? (Array.isArray(item[f.key]) ? item[f.key].join(', ') : item[f.key] ?? '') : item[f.key] ?? ''}
                        onChange={(e) => updateItem(i, f.key, f.kind === 'tags' ? e.target.value.split(',').map((s) => s.trim()).filter(Boolean) : e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm text-zinc-800 dark:text-zinc-100 focus:outline-none focus:border-emerald-500 transition-colors"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => {
          const blank: AnyObj = {};
          fields.forEach((f) => { blank[f.key] = f.kind === 'tags' ? [] : ''; });
          onChange([...list, blank]);
          setOpen(list.length);
        }}
        className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white transition-colors text-xs font-bold uppercase tracking-wider"
      >
        <Plus size={14} /> {addLabel}
      </button>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Painel principal                                                    */
/* ------------------------------------------------------------------ */

export default function AdminPanel({ lang, onClose }: { lang: Language; onClose: () => void }) {
  const t = translations[lang];
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editLang, setEditLang] = useState<Language>(lang);
  const [tab, setTab] = useState<'profile' | 'about' | 'skills' | 'educator' | 'business' | 'tech' | 'data'>('profile');
  const [savedFlash, setSavedFlash] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const content = useMergedContent(editLang);

  const write = (path: string[], value: any) => {
    const store = loadStore();
    store[editLang] = setPath(store[editLang], path, value);
    saveStore(store);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1500);
  };

  const restore = (path: string[]) => {
    const store = loadStore();
    store[editLang] = deletePath(store[editLang], path);
    saveStore(store);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1500);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const ok = await verifyPassword(password);
    setBusy(false);
    if (ok) {
      setUnlocked(true);
      setError('');
    } else {
      setError(t.admin.wrongPassword);
    }
  };

  const handlePhotoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 700;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        write(['hero', 'photo'], canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const tabs = useMemo(() => ([
    { id: 'profile', label: t.admin.tabProfile },
    { id: 'about', label: t.admin.tabAbout },
    { id: 'skills', label: t.admin.tabSkills },
    { id: 'educator', label: t.admin.tabEducator },
    { id: 'business', label: t.admin.tabBusiness },
    { id: 'tech', label: t.admin.tabTech },
    { id: 'data', label: t.admin.tabData },
  ] as const), [t]);

  /* ---------------------------- Login ---------------------------- */
  if (!unlocked) {
    return (
      <div className="fixed inset-0 z-[100] bg-zinc-950/70 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/10 text-emerald-500 rounded-xl">
                <Lock size={18} />
              </div>
              <h3 className="font-display font-bold text-lg">{t.admin.locked}</h3>
            </div>
            <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 transition-colors">
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleLogin}>
            <Label>{t.admin.password}</Label>
            <input
              type="password"
              autoFocus
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
              placeholder={t.admin.passwordPlaceholder}
              className="w-full px-3 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
            />
            {error && <p className="mt-2 text-xs font-semibold text-red-500">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="mt-4 w-full py-3 rounded-xl bg-emerald-500 text-white font-bold hover:bg-emerald-600 disabled:opacity-60 transition-colors"
            >
              {t.admin.enter}
            </button>
          </form>
        </div>
      </div>
    );
  }

  /* ---------------------------- Editor ---------------------------- */
  const experienceFields: FieldSchema[] = [
    { key: 'role', label: t.admin.fieldRole2 },
    { key: 'period', label: t.admin.fieldPeriod },
    { key: 'company', label: t.admin.fieldCompany },
    { key: 'description', label: t.admin.fieldDescription, kind: 'textarea' },
  ];

  const projectFields: FieldSchema[] = [
    { key: 'name', label: t.admin.fieldItemName },
    { key: 'url', label: t.admin.fieldUrl },
    { key: 'description', label: t.admin.fieldDescription },
    { key: 'tags', label: t.admin.fieldTags, kind: 'tags' },
  ];

  return (
    <div className="no-print fixed inset-0 z-[100] bg-zinc-950/70 backdrop-blur-sm flex items-start md:items-center justify-center p-0 md:p-6 overflow-y-auto">
      <div className="w-full max-w-5xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 md:rounded-3xl shadow-2xl my-0 md:my-4">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 md:px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 rounded-t-3xl">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 bg-emerald-500/10 text-emerald-500 rounded-xl shrink-0">
              <KeyRound size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-base md:text-lg truncate">{t.admin.title}</h3>
              {savedFlash && <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-500">{t.admin.saved}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 rounded-full p-0.5">
              {(['pt', 'en'] as Language[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setEditLang(l)}
                  className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-full transition-colors ${
                    editLang === l ? 'bg-emerald-500 text-white' : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => { setUnlocked(false); setPassword(''); }}
              className="px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            >
              {t.admin.logout}
            </button>
            <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 transition-colors">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row">
          {/* Sidebar */}
          <nav className="md:w-56 shrink-0 border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-800 p-3 flex md:flex-col gap-1 overflow-x-auto">
            {tabs.map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setTab(tb.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors ${
                  tab === tb.id
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                {tb.label}
              </button>
            ))}
          </nav>

          {/* Conteúdo */}
          <div className="flex-1 p-4 md:p-6 space-y-5">
            {tab === 'profile' && (
              <>
                <Card title={t.admin.tabProfile}>
                  <Label>{t.admin.fieldPhoto}</Label>
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shrink-0">
                      {content?.hero?.photo ? (
                        <img src={content.hero.photo} alt="preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-400 text-[10px] font-bold">—</div>
                      )}
                    </div>
                    <div className="flex-1">
                      <TextField
                        label={t.admin.fieldUrl}
                        value={content?.hero?.photo ?? ''}
                        onChange={(v) => write(['hero', 'photo'], v)}
                        placeholder="https://..."
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => fileRef.current?.click()}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors text-xs font-bold uppercase tracking-wider"
                        >
                          <Upload size={14} /> {t.admin.upload}
                        </button>
                        <button
                          type="button"
                          onClick={() => write(['hero', 'photo'], '')}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-colors text-xs font-bold uppercase tracking-wider"
                        >
                          <Trash2 size={14} /> {t.admin.removePhoto}
                        </button>
                      </div>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handlePhotoUpload(file);
                          e.target.value = '';
                        }}
                      />
                      <p className="mt-2 text-[10px] text-zinc-400">{t.admin.fieldPhotoHint}</p>
                    </div>
                  </div>

                  <TextField label={t.admin.fieldGreeting} value={content?.hero?.greeting ?? ''} onChange={(v) => write(['hero', 'greeting'], v)} />
                  <TextField label={t.admin.fieldName} value={content?.hero?.name ?? ''} onChange={(v) => write(['hero', 'name'], v)} />
                  <TextField label={t.admin.fieldRole} value={content?.hero?.role ?? ''} onChange={(v) => write(['hero', 'role'], v)} />
                  <TextField label={t.admin.fieldDescription} value={content?.hero?.description ?? ''} onChange={(v) => write(['hero', 'description'], v)} multiline />
                </Card>
              </>
            )}

            {tab === 'about' && (
              <Card title={t.admin.tabAbout}>
                <TextField label={t.admin.fieldAboutTitle} value={content?.about?.title ?? ''} onChange={(v) => write(['about', 'title'], v)} />
                <TextField label={t.admin.fieldAboutContent} value={content?.about?.content ?? ''} onChange={(v) => write(['about', 'content'], v)} multiline />
              </Card>
            )}

            {tab === 'skills' && (
              <>
                <Card title={t.admin.skillsList} onRestore={() => restore(['skills'])}>
                  <TextField label={t.admin.fieldListTitle} value={content?.skills?.title ?? ''} onChange={(v) => write(['skills', 'title'], v)} />
                  <StringListEditor
                    items={content?.skills?.items ?? []}
                    onChange={(next) => write(['skills', 'items'], next)}
                    addLabel={t.admin.add}
                    removeLabel={t.admin.remove}
                  />
                </Card>
                <Card title={`${t.admin.tabTech} · ${t.admin.skillsList}`} onRestore={() => restore(['tech', 'skills'])}>
                  <TextField label={t.admin.fieldListTitle} value={content?.tech?.skills?.title ?? ''} onChange={(v) => write(['tech', 'skills', 'title'], v)} />
                  <StringListEditor
                    items={content?.tech?.skills?.items ?? []}
                    onChange={(next) => write(['tech', 'skills', 'items'], next)}
                    addLabel={t.admin.add}
                    removeLabel={t.admin.remove}
                  />
                </Card>
              </>
            )}

            {tab === 'educator' && (
              <>
                <Card title={t.admin.tabEducator}>
                  <TextField label={t.admin.fieldListTitle} value={content?.educator?.title ?? ''} onChange={(v) => write(['educator', 'title'], v)} />
                  <TextField label={t.admin.fieldDescription} value={content?.educator?.description ?? ''} onChange={(v) => write(['educator', 'description'], v)} multiline />
                </Card>
                <Card title={t.admin.objectives} onRestore={() => restore(['educator', 'objectives'])}>
                  <TextField label={t.admin.fieldListTitle} value={content?.educator?.objectives?.title ?? ''} onChange={(v) => write(['educator', 'objectives', 'title'], v)} />
                  <StringListEditor
                    items={content?.educator?.objectives?.items ?? []}
                    onChange={(next) => write(['educator', 'objectives', 'items'], next)}
                    addLabel={t.admin.add}
                    removeLabel={t.admin.remove}
                  />
                </Card>
                <Card title={t.admin.formation} onRestore={() => restore(['educator', 'formation'])}>
                  <TextField label={t.admin.fieldListTitle} value={content?.educator?.formation?.title ?? ''} onChange={(v) => write(['educator', 'formation', 'title'], v)} />
                  <StringListEditor
                    items={content?.educator?.formation?.items ?? []}
                    onChange={(next) => write(['educator', 'formation', 'items'], next)}
                    addLabel={t.admin.add}
                    removeLabel={t.admin.remove}
                  />
                </Card>
                <Card title={t.admin.certificates} onRestore={() => restore(['educator', 'certificates'])}>
                  <TextField label={t.admin.fieldListTitle} value={content?.educator?.certificates?.title ?? ''} onChange={(v) => write(['educator', 'certificates', 'title'], v)} />
                  <StringListEditor
                    items={content?.educator?.certificates?.items ?? []}
                    onChange={(next) => write(['educator', 'certificates', 'items'], next)}
                    addLabel={t.admin.add}
                    removeLabel={t.admin.remove}
                  />
                </Card>
                <Card title={t.admin.experience} onRestore={() => restore(['educator', 'experience'])}>
                  <ObjectListEditor
                    items={content?.educator?.experience?.items ?? []}
                    fields={experienceFields}
                    onChange={(next) => write(['educator', 'experience', 'items'], next)}
                    addLabel={t.admin.add}
                    removeLabel={t.admin.remove}
                    labels={t.admin}
                  />
                </Card>
              </>
            )}

            {tab === 'business' && (
              <>
                <Card title={t.admin.tabBusiness}>
                  <TextField label={t.admin.fieldListTitle} value={content?.business?.title ?? ''} onChange={(v) => write(['business', 'title'], v)} />
                  <TextField label={t.admin.fieldDescription} value={content?.business?.description ?? ''} onChange={(v) => write(['business', 'description'], v)} multiline />
                </Card>
                <Card title={t.admin.objectives} onRestore={() => restore(['business', 'objectives'])}>
                  <TextField label={t.admin.fieldListTitle} value={content?.business?.objectives?.title ?? ''} onChange={(v) => write(['business', 'objectives', 'title'], v)} />
                  <StringListEditor
                    items={content?.business?.objectives?.items ?? []}
                    onChange={(next) => write(['business', 'objectives', 'items'], next)}
                    addLabel={t.admin.add}
                    removeLabel={t.admin.remove}
                  />
                </Card>
                <Card title={t.admin.formation} onRestore={() => restore(['business', 'formation'])}>
                  <TextField label={t.admin.fieldListTitle} value={content?.business?.formation?.title ?? ''} onChange={(v) => write(['business', 'formation', 'title'], v)} />
                  <StringListEditor
                    items={content?.business?.formation?.items ?? []}
                    onChange={(next) => write(['business', 'formation', 'items'], next)}
                    addLabel={t.admin.add}
                    removeLabel={t.admin.remove}
                  />
                </Card>
                <Card title={t.admin.experience} onRestore={() => restore(['business', 'experience'])}>
                  <ObjectListEditor
                    items={content?.business?.experience?.items ?? []}
                    fields={experienceFields}
                    onChange={(next) => write(['business', 'experience', 'items'], next)}
                    addLabel={t.admin.add}
                    removeLabel={t.admin.remove}
                    labels={t.admin}
                  />
                </Card>
              </>
            )}

            {tab === 'tech' && (
              <>
                <Card title={t.admin.tabTech}>
                  <TextField label={t.admin.fieldListTitle} value={content?.tech?.title ?? ''} onChange={(v) => write(['tech', 'title'], v)} />
                  <TextField label={t.admin.fieldDescription} value={content?.tech?.description ?? ''} onChange={(v) => write(['tech', 'description'], v)} multiline />
                </Card>
                <Card title={t.admin.objectives} onRestore={() => restore(['tech', 'objectives'])}>
                  <TextField label={t.admin.fieldListTitle} value={content?.tech?.objectives?.title ?? ''} onChange={(v) => write(['tech', 'objectives', 'title'], v)} />
                  <StringListEditor
                    items={content?.tech?.objectives?.items ?? []}
                    onChange={(next) => write(['tech', 'objectives', 'items'], next)}
                    addLabel={t.admin.add}
                    removeLabel={t.admin.remove}
                  />
                </Card>
                <Card title={t.admin.formation} onRestore={() => restore(['tech', 'formation'])}>
                  <TextField label={t.admin.fieldListTitle} value={content?.tech?.formation?.title ?? ''} onChange={(v) => write(['tech', 'formation', 'title'], v)} />
                  <StringListEditor
                    items={content?.tech?.formation?.items ?? []}
                    onChange={(next) => write(['tech', 'formation', 'items'], next)}
                    addLabel={t.admin.add}
                    removeLabel={t.admin.remove}
                  />
                </Card>
                <Card title={t.admin.certificates} onRestore={() => restore(['tech', 'certificates'])}>
                  <TextField label={t.admin.fieldListTitle} value={content?.tech?.certificates?.title ?? ''} onChange={(v) => write(['tech', 'certificates', 'title'], v)} />
                  <StringListEditor
                    items={content?.tech?.certificates?.items ?? []}
                    onChange={(next) => write(['tech', 'certificates', 'items'], next)}
                    addLabel={t.admin.add}
                    removeLabel={t.admin.remove}
                  />
                </Card>
                <Card title={t.admin.experience} onRestore={() => restore(['tech', 'experience'])}>
                  <ObjectListEditor
                    items={content?.tech?.experience?.items ?? []}
                    fields={experienceFields}
                    onChange={(next) => write(['tech', 'experience', 'items'], next)}
                    addLabel={t.admin.add}
                    removeLabel={t.admin.remove}
                    labels={t.admin}
                  />
                </Card>
                <Card title={t.admin.projects} onRestore={() => restore(['tech', 'projects'])}>
                  <TextField label={t.admin.fieldListTitle} value={content?.tech?.projects?.title ?? ''} onChange={(v) => write(['tech', 'projects', 'title'], v)} />
                  <ObjectListEditor
                    items={content?.tech?.projects?.items ?? []}
                    fields={projectFields}
                    onChange={(next) => write(['tech', 'projects', 'items'], next)}
                    addLabel={t.admin.add}
                    removeLabel={t.admin.remove}
                    labels={t.admin}
                  />
                </Card>
              </>
            )}

            {tab === 'data' && (
              <>
                <Card title={t.admin.tabData}>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">{t.admin.dataHint}</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => exportContent()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-white hover:bg-emerald-600 transition-colors text-xs font-bold uppercase tracking-wider"
                    >
                      <Download size={14} /> {t.admin.export}
                    </button>
                    <button
                      type="button"
                      onClick={() => importRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors text-xs font-bold uppercase tracking-wider"
                    >
                      <UploadIcon size={14} /> {t.admin.import}
                    </button>
                    <input
                      ref={importRef}
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        try {
                          await importContent(file);
                          setSavedFlash(true);
                          window.setTimeout(() => setSavedFlash(false), 1500);
                        } catch {
                          alert('Arquivo inválido');
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(t.admin.confirmReset)) resetContent();
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-colors text-xs font-bold uppercase tracking-wider"
                    >
                      <Trash2 size={14} /> {t.admin.reset}
                    </button>
                  </div>
                </Card>

                <Card title={t.admin.changePassword}>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={t.admin.newPassword}
                      className="flex-1 px-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (newPassword.length < 4) return;
                        await changePassword(newPassword);
                        setNewPassword('');
                        setSavedFlash(true);
                        window.setTimeout(() => setSavedFlash(false), 1500);
                      }}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 transition-opacity text-xs font-bold uppercase tracking-wider"
                    >
                      <Save size={14} /> {t.admin.save}
                    </button>
                  </div>
                </Card>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
