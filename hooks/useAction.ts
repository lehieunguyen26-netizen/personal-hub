'use client';
import { useCallback, useState } from 'react';
import { useUi } from '@/components/providers/UiProvider';
import { friendlyError } from '@/lib/utils';

/** Bọc thao tác bất đồng bộ: hiện trạng thái đang xử lý và báo lỗi bằng toast. */
export function useAction() {
  const { toast } = useUi();
  const [busy, setBusy] = useState(false);
  const run = useCallback(
    async <R,>(fn: () => Promise<R>, successMsg?: string): Promise<R | undefined> => {
      setBusy(true);
      try {
        const r = await fn();
        if (successMsg) toast(successMsg, 'success');
        return r;
      } catch (e) {
        toast(friendlyError(e), 'error');
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [toast]
  );
  return { busy, run };
}
