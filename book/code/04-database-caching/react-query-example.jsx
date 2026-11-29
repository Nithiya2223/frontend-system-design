// react-query-example.jsx (React + TanStack Query v5). Needs: npm install react @tanstack/react-query. Not run in the book sandbox.
import { QueryClient, QueryClientProvider, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, gcTime: 5 * 60_000, retry: 2, refetchOnWindowFocus: true } },
});
const api = {
  list: (filter) => fetch(`/api/todos?status=${filter}`).then((r) => r.json()),
  add: (text) => fetch('/api/todos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status)))),
};

function Todos({ filter }) {
  // The key identifies the data. Same key in two components = ONE request and one shared cache entry.
  const { data, isPending, isFetching, error } = useQuery({ queryKey: ['todos', { status: filter }], queryFn: () => api.list(filter) });
  const qc = useQueryClient();
  const add = useMutation({
    mutationFn: api.add,
    onMutate: async (text) => {                                       // optimistic update
      await qc.cancelQueries({ queryKey: ['todos'] });                // stop in-flight fetches from overwriting our change
      const previous = qc.getQueryData(['todos', { status: filter }]);
      qc.setQueryData(['todos', { status: filter }], (old = []) => [...old, { id: `tmp-${Date.now()}`, text, pending: true }]);
      return { previous };                                            // passed to onError
    },
    onError: (_err, _text, ctx) => qc.setQueryData(['todos', { status: filter }], ctx.previous),   // roll back
    onSettled: () => qc.invalidateQueries({ queryKey: ['todos'] }),   // refetch every "todos" query to get the truth
  });
  if (isPending) return <p>Loading...</p>;
  if (error) return <p>Error</p>;
  return (<><ul>{data.map((t) => <li key={t.id} style={{ opacity: t.pending ? 0.5 : 1 }}>{t.text}</li>)}</ul>
    {isFetching && <small>refreshing...</small>}<button onClick={() => add.mutate('new item')}>Add</button></>);
}
export const App = () => <QueryClientProvider client={queryClient}><Todos filter="open" /></QueryClientProvider>;
