import { useLocalPage } from '../../hooks/usePaged';
import { CardFooter } from './Display';
import { Pagination } from './Pagination';

/** Footer pagination untuk tabel di dalam Card. `pager` dari useLocalPage/usePaged. */
export function TablePager({ pager, limitOptions = [10, 20, 50], disabled = false }) {
  if (!pager || pager.total === 0) return null;
  return (
    <CardFooter>
      <Pagination
        page={pager.page}
        totalPages={pager.totalPages}
        total={pager.total}
        limit={pager.limit}
        limitOptions={limitOptions}
        disabled={disabled}
        onPageChange={pager.setPage}
        onLimitChange={pager.setLimit}
      />
    </CardFooter>
  );
}

/**
 * Bungkus tabel dengan pagination sisi klien:
 * <LocalPaged rows={rows}>{(pageRows) => <table>…</table>}</LocalPaged>
 */
export function LocalPaged({ rows, limit = 10, resetKey = '', limitOptions, children }) {
  const pager = useLocalPage(rows, { limit, resetKey });
  return (
    <>
      {children(pager.rows)}
      <TablePager pager={pager} limitOptions={limitOptions} />
    </>
  );
}
