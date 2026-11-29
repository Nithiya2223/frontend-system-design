// state-examples.jsx: four kinds of state in React. Needs: npm install react react-router-dom zustand @reduxjs/toolkit. Not run here.
import { useState, createContext, useContext } from 'react';
import { useSearchParams } from 'react-router-dom';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { createSlice, createSelector, configureStore } from '@reduxjs/toolkit';

// 1. LOCAL state: one component owns it, nobody else cares.
export const Toggle = () => { const [open, setOpen] = useState(false); return <button onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'}</button>; };

// 2. URL state: shareable, survives refresh, works with the back button. The URL IS the store.
export function Filters() {
  const [params, setParams] = useSearchParams();
  const sort = params.get('sort') ?? 'new';
  return <select value={sort} onChange={(e) => setParams({ sort: e.target.value })}><option value="new">New</option><option value="top">Top</option></select>;
}

// 3. GLOBAL client state with persistence: theme and cart. A partialize allowlist keeps secrets out of storage.
export const useApp = create(persist(
  (set) => ({ theme: 'light', cart: [], token: null, addToCart: (id) => set((s) => ({ cart: [...s.cart, id] })), setTheme: (theme) => set({ theme }) }),
  { name: 'app', version: 2, storage: createJSONStorage(() => localStorage), partialize: (s) => ({ theme: s.theme, cart: s.cart }),
    migrate: (old, version) => (version < 2 ? { ...old, theme: old.dark ? 'dark' : 'light' } : old) }));

// 4. A Redux slice with a memoized selector (derived state). Normalized: entities by id.
const todos = createSlice({ name: 'todos', initialState: { byId: {}, allIds: [] },
  reducers: { added: (s, { payload }) => { s.byId[payload.id] = payload; s.allIds.push(payload.id); }, toggled: (s, { payload: id }) => { s.byId[id].done = !s.byId[id].done; } } });
export const selectOpen = createSelector([(s) => s.todos.byId, (s) => s.todos.allIds], (byId, ids) => ids.map((id) => byId[id]).filter((t) => !t.done));
export const store = configureStore({ reducer: { todos: todos.reducer } });
