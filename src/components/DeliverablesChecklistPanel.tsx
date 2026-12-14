import { CheckSquare, Edit3, Plus, Square, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { DeliverableItem } from '../types/brief';

interface DeliverablesChecklistPanelProps {
  deliverables: DeliverableItem[];
  onToggleItem: (id: string) => void;
  onAddItem: (title: string, type: DeliverableItem['type']) => void;
  onUpdateItemTitle: (id: string, title: string) => void;
  onDeleteItem: (id: string) => void;
}

export function DeliverablesChecklistPanel({
  deliverables,
  onToggleItem,
  onAddItem,
  onUpdateItemTitle,
  onDeleteItem,
}: DeliverablesChecklistPanelProps) {
  const [newConfirmedTitle, setNewConfirmedTitle] = useState('');
  const [newPendingTitle, setNewPendingTitle] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  const confirmedItems = deliverables.filter((d) => d.type === 'confirmed');
  const pendingItems = deliverables.filter((d) => d.type === 'pending_decision');

  const totalCount = deliverables.length;
  const completedCount = deliverables.filter((d) => d.completed).length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const confirmedDone = confirmedItems.filter((d) => d.completed).length;
  const confirmedPct =
    confirmedItems.length > 0 ? Math.round((confirmedDone / confirmedItems.length) * 100) : 0;

  const startEdit = (item: DeliverableItem) => {
    setEditingId(item.id);
    setEditingText(item.title);
  };

  const commitEdit = (id: string) => {
    if (editingText.trim()) {
      onUpdateItemTitle(id, editingText.trim());
    }
    setEditingId(null);
    setEditingText('');
  };

  const renderRow = (item: DeliverableItem) => (
    <li
      key={item.id}
      className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-950/60"
    >
      <div className="flex flex-1 items-start gap-3">
        <button
          type="button"
          onClick={() => onToggleItem(item.id)}
          aria-label={`Mark "${item.title}" as ${item.completed ? 'incomplete' : 'complete'}`}
          className="mt-0.5 text-indigo-600 cursor-pointer dark:text-indigo-400"
        >
          {item.completed ? (
            <CheckSquare className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Square className="h-4 w-4 text-slate-400" aria-hidden="true" />
          )}
        </button>

        <div className="flex-1">
          {editingId === item.id ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={editingText}
                onChange={(e) => setEditingText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitEdit(item.id);
                  if (e.key === 'Escape') setEditingId(null);
                }}
                autoFocus
                className="w-full rounded-md border border-indigo-400 bg-white px-2.5 py-1 text-sm text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => commitEdit(item.id)}
                className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white cursor-pointer"
              >
                Save
              </button>
            </div>
          ) : (
            <>
              <p
                className={`text-sm font-medium ${
                  item.completed
                    ? 'line-through text-slate-400 dark:text-slate-500'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {item.title}
              </p>
              {(item.category || item.sourceQuote) && (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {item.category}
                  {item.sourceQuote ? ` · "${item.sourceQuote}"` : ''}
                </p>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          aria-label={`Edit "${item.title}"`}
          onClick={() => startEdit(item)}
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={`Delete "${item.title}"`}
          onClick={() => onDeleteItem(item.id)}
          className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </li>
  );

  return (
    <div className="space-y-6">
      {/* Progress Overview */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Deliverables &amp; Scope Checklist Progress
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unconfirmed items are kept separate as clarification tasks, never as build deliverables.
            </p>
          </div>
          <div className="flex items-center gap-6 font-mono text-sm tabular-nums">
            <div>
              <span className="text-slate-500 dark:text-slate-400">Confirmed Done: </span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                {confirmedDone}/{confirmedItems.length} ({confirmedPct}%)
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Overall: </span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                {completedCount}/{totalCount} ({progressPct}%)
              </span>
            </div>
          </div>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Confirmed Deliverables */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Confirmed Deliverables ({confirmedItems.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Derived strictly from confirmed client requirements
            </p>
          </div>

          <ul className="mt-4 space-y-2.5">
            {confirmedItems.length === 0 ? (
              <li className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                No confirmed deliverables were explicitly specified yet.
              </li>
            ) : (
              confirmedItems.map(renderRow)
            )}
          </ul>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newConfirmedTitle.trim()) return;
              onAddItem(newConfirmedTitle.trim(), 'confirmed');
              setNewConfirmedTitle('');
            }}
            className="mt-4 flex gap-2"
          >
            <input
              type="text"
              value={newConfirmedTitle}
              onChange={(e) => setNewConfirmedTitle(e.target.value)}
              placeholder="Add confirmed deliverable..."
              className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </form>
        </div>

        {/* Pending Scope Decisions */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Pending Scope Decisions ({pendingItems.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Clarification tasks to resolve before committing to build scope
            </p>
          </div>

          <ul className="mt-4 space-y-2.5">
            {pendingItems.length === 0 ? (
              <li className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                All scope decisions are resolved.
              </li>
            ) : (
              pendingItems.map(renderRow)
            )}
          </ul>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newPendingTitle.trim()) return;
              onAddItem(newPendingTitle.trim(), 'pending_decision');
              setNewPendingTitle('');
            }}
            className="mt-4 flex gap-2"
          >
            <input
              type="text"
              value={newPendingTitle}
              onChange={(e) => setNewPendingTitle(e.target.value)}
              placeholder="Add clarification task..."
              className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
