import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import clsx from 'clsx';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { Button, EmptyState } from './primitives';
import { useI18n } from '@/i18n';
import { downloadCsv } from '@/lib/format';

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  csv?: (row: T) => string | number;
  align?: 'left' | 'right';
  width?: string;
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  pageSize = 10,
  searchable,
  getSearchText,
  toolbar,
  onRowClick,
  csvName,
  emptyTitle,
  emptyDescription,
  emptyAction,
  expandedRow,
  initialSort,
  hideFooter,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  pageSize?: number;
  searchable?: boolean;
  getSearchText?: (row: T) => string;
  toolbar?: ReactNode;
  onRowClick?: (row: T) => void;
  csvName?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  expandedRow?: (row: T) => ReactNode;
  initialSort?: { key: string; dir: 'asc' | 'desc' };
  hideFooter?: boolean;
}) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(
    initialSort ?? null
  );
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = rows;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((row) => {
        if (getSearchText) return getSearchText(row).toLowerCase().includes(q);
        return JSON.stringify(row).toLowerCase().includes(q);
      });
    }
    if (sort) {
      const column = columns.find((c) => c.key === sort.key);
      if (column?.sortValue) {
        list = [...list].sort((a, b) => {
          const av = column.sortValue!(a);
          const bv = column.sortValue!(b);
          const result = typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv));
          return sort.dir === 'asc' ? result : -result;
        });
      }
    }
    return list;
  }, [rows, query, sort, columns, getSearchText]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const view = filtered.slice(current * pageSize, current * pageSize + pageSize);

  const toggleSort = (key: string) => {
    const column = columns.find((c) => c.key === key);
    if (!column?.sortValue) return;
    setSort((prev) =>
      prev?.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );
  };

  const exportCsv = () => {
    downloadCsv(
      `${csvName ?? 'export'}.csv`,
      columns.map((c) => c.header),
      filtered.map((row) =>
        columns.map((c) =>
          c.csv ? c.csv(row) : typeof c.render(row) === 'string' ? String(c.render(row)) : ''
        )
      )
    );
  };

  return (
    <div>
      <div className="table-toolbar">
        {searchable && (
          <input
            className="input"
            style={{ maxWidth: 260, height: 34 }}
            placeholder={t('common.searchPlaceholder')}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(0);
            }}
            aria-label={t('common.searchPlaceholder')}
          />
        )}
        {toolbar}
        <div className="right row" style={{ gap: 8 }}>
          {filtered.length > 0 && !hideFooter && (
            <span className="small faint">
              {filtered.length} {t('common.rows')}
            </span>
          )}
          {csvName && (
            <Button size="sm" variant="ghost" onClick={exportCsv} icon={<Download size={14} />}>
              {t('common.exportCsv')}
            </Button>
          )}
        </div>
      </div>
      {view.length === 0 ? (
        <EmptyState
          title={emptyTitle ?? t('common.noResults')}
          description={emptyDescription ?? t('common.noResultsHint')}
          action={emptyAction}
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    style={{ width: column.width, textAlign: column.align === 'right' ? 'right' : 'left' }}
                    aria-sort={
                      sort?.key === column.key
                        ? sort.dir === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : undefined
                    }
                  >
                    {column.sortValue ? (
                      <button type="button" onClick={() => toggleSort(column.key)}>
                        {column.header}
                        {sort?.key === column.key ? (
                          sort.dir === 'asc' ? (
                            <ArrowUp size={11} />
                          ) : (
                            <ArrowDown size={11} />
                          )
                        ) : null}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {view.map((row) => {
                const key = rowKey(row);
                return (
                  <tr
                    key={key}
                    className={clsx(onRowClick && 'clickable', expanded === key && 'expanded')}
                    onClick={() => {
                      if (expandedRow) setExpanded(expanded === key ? null : key);
                      onRowClick?.(row);
                    }}
                    tabIndex={onRowClick ? 0 : undefined}
                    onKeyDown={(event) => {
                      if (onRowClick && event.key === 'Enter') onRowClick(row);
                    }}
                  >
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={column.align === 'right' ? 'num' : undefined}
                        style={{ textAlign: column.align === 'right' ? 'right' : undefined }}
                      >
                        {column.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {expandedRow && expanded && (
            <div style={{ padding: '4px 14px 16px', background: 'var(--surface-2)', borderRadius: 12 }}>
              {expandedRow(filtered.find((r) => rowKey(r) === expanded)!)}
            </div>
          )}
        </div>
      )}
      {!hideFooter && filtered.length > pageSize && (
        <div className="table-footer">
          <span className="small faint">
            {t('common.page')} {current + 1} {t('common.of')} {pageCount}
          </span>
          <div className="pager">
            <Button
              size="sm"
              variant="ghost"
              aria-label="Previous page"
              onClick={() => setPage(Math.max(0, current - 1))}
              disabled={current === 0}
              icon={<ChevronLeft size={14} />}
            />
            <span className="page-ind">
              {current + 1} / {pageCount}
            </span>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Next page"
              onClick={() => setPage(Math.min(pageCount - 1, current + 1))}
              disabled={current >= pageCount - 1}
              icon={<ChevronRight size={14} />}
            />
          </div>
        </div>
      )}
    </div>
  );
}
