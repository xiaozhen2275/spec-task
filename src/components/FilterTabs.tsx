import { zhCN } from '@/i18n/zh-CN';

export type FilterValue = 'all' | 'pending' | 'completed';

const tabs: Array<{ value: FilterValue; label: string; testId: string }> = [
  { value: 'all', label: zhCN.filter.all, testId: 'filter-all' },
  { value: 'pending', label: zhCN.filter.pending, testId: 'filter-pending' },
  { value: 'completed', label: zhCN.filter.completed, testId: 'filter-completed' },
];

export interface FilterTabsProps {
  value: FilterValue;
  onChange: (value: FilterValue) => void;
}

export function FilterTabs({ value, onChange }: FilterTabsProps) {
  return (
    <div
      data-testid="filter-tabs"
      role="tablist"
      aria-label={zhCN.filter.label}
      className="flex gap-1 rounded-md bg-gray-100 p-1"
    >
      {tabs.map((tab) => {
        const selected = tab.value === value;
        return (
          <button
            key={tab.value}
            role="tab"
            type="button"
            data-testid={tab.testId}
            aria-selected={selected}
            onClick={() => onChange(tab.value)}
            className={`flex-1 rounded px-3 py-1 text-xs font-medium transition-colors ${
              selected ? 'bg-white text-gray-900 shadow-sm' : 'text-muted hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
