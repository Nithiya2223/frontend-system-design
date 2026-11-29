// signal-store.ts: the same ideas in Angular (signals, Angular 17+; VERIFY API names for your version). Not run in the book sandbox.
import { Injectable, signal, computed, effect } from '@angular/core';

interface Todo { id: number; text: string; done: boolean }

@Injectable({ providedIn: 'root' })
export class TodoStore {
  private readonly _todos = signal<Todo[]>(JSON.parse(localStorage.getItem('todos') ?? '[]'));   // rehydrate from storage
  readonly filter = signal<'all' | 'open' | 'done'>('all');
  readonly todos = this._todos.asReadonly();                                                        // read-only to components: one-way flow
  readonly visible = computed(() => {                                                               // derived state: recomputed only when inputs change
    const f = this.filter();
    return this._todos().filter((t) => f === 'all' || (f === 'done') === t.done);
  });
  constructor() { effect(() => localStorage.setItem('todos', JSON.stringify(this._todos()))); }    // persist on change
  add(text: string) { this._todos.update((l) => [...l, { id: l.length + 1, text, done: false }]); }
  toggle(id: number) { this._todos.update((l) => l.map((t) => (t.id === id ? { ...t, done: !t.done } : t))); }
}
