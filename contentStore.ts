import { useEffect, useMemo, useState } from 'react';
import { translations, Language } from './translations';

export type AnyObj = Record<string, any>;

export const CONTENT_KEY = 'portfolio:content:v1';
export const AUTH_KEY = 'portfolio:auth:v1';
export const CONTENT_EVENT = 'portfolio:content-changed';

// Senha inicial do painel administrativo (pode ser trocada dentro do painel).
export const DEFAULT_ADMIN_PASSWORD = 'anildo2025';

export type ContentStore = { pt: AnyObj; en: AnyObj };

const isPlainObject = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * Merge profundo: objetos são mesclados recursivamente, arrays substituem por completo.
 */
export const mergeDeep = (base: any, patch: any): any => {
  if (patch === undefined) return base;
  if (Array.isArray(patch)) return patch;
  if (isPlainObject(patch) && isPlainObject(base)) {
    const out: AnyObj = { ...base };
    for (const key of Object.keys(patch)) {
      out[key] = mergeDeep(base[key], patch[key]);
    }
    return out;
  }
  return patch;
};

/** Retorna o valor em um caminho (ex.: ['hero', 'name']). */
export const getPath = (obj: any, path: string[]): any => {
  return path.reduce((acc, key) => (acc === undefined || acc === null ? undefined : acc[key]), obj);
};

/** Imutavelmente remove o valor em um caminho. */
export const deletePath = (obj: any, path: string[]): any => {
  if (path.length === 0) return undefined;
  const [key, ...rest] = path;
  if (!obj || typeof obj !== 'object') return obj;
  const clone: any = Array.isArray(obj) ? [...obj] : { ...obj };
  if (rest.length === 0) {
    delete clone[key];
  } else {
    clone[key] = deletePath(clone[key], rest);
  }
  return clone;
};

/** Imutavelmente grava um valor em um caminho, criando objetos intermediários. */
export const setPath = (obj: any, path: string[], value: any): any => {
  if (path.length === 0) return value;
  const [key, ...rest] = path;
  const source = isPlainObject(obj) || Array.isArray(obj) ? obj : {};
  const clone: any = Array.isArray(source) ? [...source] : { ...source };
  if (rest.length === 0) {
    clone[key] = value;
  } else {
    clone[key] = setPath(clone[key], rest, value);
  }
  return clone;
};

export const emptyStore = (): ContentStore => ({ pt: {}, en: {} });

export const loadStore = (): ContentStore => {
  if (typeof window === 'undefined') return emptyStore();
  try {
    const raw = window.localStorage.getItem(CONTENT_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw);
    return {
      pt: isPlainObject(parsed?.pt) ? parsed.pt : {},
      en: isPlainObject(parsed?.en) ? parsed.en : {},
    };
  } catch {
    return emptyStore();
  }
};

export const saveStore = (store: ContentStore) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(CONTENT_KEY, JSON.stringify(store));
  window.dispatchEvent(new CustomEvent(CONTENT_EVENT));
};

/** Conteúdo final visível (padrão das traduções + customizações salvas). */
export const getMerged = (lang: Language): any => mergeDeep(translations[lang], loadStore()[lang]);

/** Hook: re-renderiza quando o conteúdo é alterado (mesma aba ou outra aba). */
export const useMergedContent = (lang: Language): any => {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const onChange = () => setVersion((v) => v + 1);
    window.addEventListener(CONTENT_EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener(CONTENT_EVENT, onChange);
      window.removeEventListener('storage', onChange);
    };
  }, []);

  return useMemo(() => getMerged(lang), [lang, version]);
};

/* ------------------------------------------------------------------ */
/* Autenticação local do painel                                        */
/* ------------------------------------------------------------------ */

const fallbackHash = (input: string) => {
  let h = 5381;
  for (let i = 0; i < input.length; i++) {
    h = ((h << 5) + h) ^ input.charCodeAt(i);
  }
  return (h >>> 0).toString(16);
};

export const hashPassword = async (password: string): Promise<string> => {
  try {
    const data = new TextEncoder().encode(`portfolio::${password}`);
    const buffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return fallbackHash(password);
  }
};

const getAuthRecord = (): { hash: string } | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return typeof parsed?.hash === 'string' ? parsed : null;
  } catch {
    return null;
  }
};

export const verifyPassword = async (password: string): Promise<boolean> => {
  const record = getAuthRecord();
  const expected = record ? record.hash : await hashPassword(DEFAULT_ADMIN_PASSWORD);
  const given = await hashPassword(password);
  return given === expected;
};

export const changePassword = async (password: string) => {
  const hash = await hashPassword(password);
  window.localStorage.setItem(AUTH_KEY, JSON.stringify({ hash }));
};

export const resetAuth = () => {
  if (typeof window !== 'undefined') window.localStorage.removeItem(AUTH_KEY);
};

/* ------------------------------------------------------------------ */
/* Importação / exportação                                             */
/* ------------------------------------------------------------------ */

export const exportContent = () => {
  const payload = {
    exportedAt: new Date().toISOString(),
    content: loadStore(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'portfolio-conteudo.json';
  a.click();
  URL.revokeObjectURL(url);
};

export const importContent = async (file: File): Promise<void> => {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const content = parsed?.content ?? parsed;
  if (!isPlainObject(content)) throw new Error('Arquivo inválido');
  saveStore({
    pt: isPlainObject(content.pt) ? content.pt : {},
    en: isPlainObject(content.en) ? content.en : {},
  });
};

export const resetContent = () => {
  saveStore(emptyStore());
};
