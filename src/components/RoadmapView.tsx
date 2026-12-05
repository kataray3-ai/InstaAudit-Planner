import React from 'react';
import { Calendar, CheckSquare, Compass, FileDown } from 'lucide-react';
import type { ActiveTab, WorkspaceAccount } from '../types';

interface RoadmapViewProps {
  account: WorkspaceAccount;
  onNavigate: (tab: ActiveTab) => void;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({ account, onNavigate }) => {
  const modules = [
    {
      num: '04',
      title: 'Content Strategy',
      icon: Compass,
      accent: 'border-indigo-200/80 dark:border-indigo-900/50 bg-indigo-50/30 dark:bg-indigo-950/15',
      iconClass: 'text-indigo-600 dark:text-indigo-400',
      statusClass: 'text-indigo-700 dark:text-indigo-300',
      status: account.strategy ? 'Populated in Schema' : 'Schema Ready',
      details:
        '4–5 weighted content pillars (percentage mix), target audience personas, monthly goals, and measurable KPI targets linked directly to your Module 3 audit fixes.',
    },
    {
      num: '05',
      title: '30-Day Content Calendar',
      icon: Calendar,
      accent: 'border-rose-200/80 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-950/15',
      iconClass: 'text-rose-600 dark:text-rose-400',
      statusClass: 'text-rose-700 dark:text-rose-300',
      status:
        account.calendarItems.length > 0
          ? `${account.calendarItems.length} items`
          : 'Schema Ready',
      details:
        'Month & region selector with regional festival suggestions ("verify date"), drag-and-drop scheduling across Month, Week, List, and Kanban views, plus single-item regeneration.',
    },
    {
      num: '06',
      title: 'Production Planner & Results Tracking',
      icon: CheckSquare,
      accent: 'border-teal-200/80 dark:border-teal-900/50 bg-teal-50/30 dark:bg-teal-950/15',
      iconClass: 'text-teal-600 dark:text-teal-400',
      statusClass: 'text-teal-700 dark:text-teal-300',
      status: 'Schema Ready',
      details:
        'Workflow statuses (Idea, Draft, Design, Review, Scheduled, Published), task checklists, owner assignments, due dates, and post-publish outcome tracking against target KPIs.',
    },
    {
      num: '07',
      title: 'Calendar & Report Exports',
      icon: FileDown,
      accent: 'border-amber-200/80 dark:border-amber-900/50 bg-amber-50/30 dark:bg-amber-950/15',
      iconClass: 'text-amber-600 dark:text-amber-400',
      statusClass: 'text-amber-700 dark:text-amber-300',
      status: 'PDF Active · CSV/.ics Ready',
      details:
        'Audit PDF & JSON export are active in Module 3. Calendar CSV and iCalendar (.ics) exports share the CalendarItem data model.',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Modules 4–7 Architecture &amp; Ready Data Model
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Modules 1–3 are active now. Every workspace account already stores typed scaffolding for Strategy, Calendar, Planner, and Exports.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('audit')}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white hover:from-indigo-700 hover:to-rose-700 shadow-sm whitespace-nowrap shrink-0"
        >
          Back to Audit Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {modules.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.num}
              className={`rounded-xl border ${m.accent} p-6 space-y-3`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${m.iconClass}`} />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {m.num}. {m.title}
                  </h3>
                </div>
                <span className={`font-mono text-xs font-medium ${m.statusClass}`}>
                  {m.status}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {m.details}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
