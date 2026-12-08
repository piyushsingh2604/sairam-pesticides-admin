import { useMemo, useState } from 'react';

export default function DataTable({
  columns,
  data = [],
  searchPlaceholder = 'Search...',
  initialPageSize = 10,
  emptyMessage = 'No records found in Firebase.',
}) {
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data;
    return data.filter((row) =>
      columns.some((col) => {
        if (col.searchable === false) return false;
        const val = col.accessor
          ? typeof col.accessor === 'function'
            ? col.accessor(row)
            : row[col.accessor]
          : '';
        return String(val ?? '')
          .toLowerCase()
          .includes(q);
      })
    );
  }, [data, search, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * pageSize;
  const pageRows = filtered.slice(startIdx, startIdx + pageSize);

  return (
    <div>
      <div className="table-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>Show</span>
          <select
            className="form-control"
            style={{ width: 72, padding: '4px 8px' }}
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
          <span>entries</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>Search:</span>
          <input
            type="text"
            className="form-control"
            style={{ width: 210, padding: '5px 10px' }}
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col, idx) => (
                <th key={col.key || idx} style={col.thStyle}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  style={{ textAlign: 'center', padding: '28px 12px', color: '#64748b' }}
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              pageRows.map((row, rowIndex) => (
                <tr key={row.id || rowIndex}>
                  {columns.map((col, colIndex) => (
                    <td key={col.key || colIndex} style={col.tdStyle}>
                      {col.render
                        ? col.render(row, startIdx + rowIndex)
                        : col.accessor
                        ? row[col.accessor]
                        : '-'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="table-pagination">
        <div>
          Showing {filtered.length === 0 ? 0 : startIdx + 1} to{' '}
          {Math.min(startIdx + pageSize, filtered.length)} of {filtered.length} entries
        </div>
        <div className="pagination-btns">
          <button
            className="page-btn"
            disabled={currentPage === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const pNum = i + 1;
            return (
              <button
                key={pNum}
                className={`page-btn ${currentPage === pNum ? 'active' : ''}`}
                onClick={() => setPage(pNum)}
              >
                {pNum}
              </button>
            );
          })}
          <button
            className="page-btn"
            disabled={currentPage === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
