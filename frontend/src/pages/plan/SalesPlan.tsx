// 매출 계획 페이지 - 품목별/월별 수량 편집 그리드
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Card, InputNumber, Select, Space, Spin, Table, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { apiClient } from '@/api/client';

// ── 타입 ──────────────────────────────────────────────
interface Item {
  id: number;
  code: string;
  name: string;
}

interface Version {
  id: number;
  version_name: string;
}

interface SalesRow {
  id: number;
  version_id: number;
  item_id: number;
  year: number;
  month: number;
  qty: number;
  unit_price_usd: number;
  amount_usd: number;
  override_price: boolean;
  override_reason: string | null;
}

/** 그리드에서 사용하는 집계 행 타입 */
interface GridRow {
  key: string;
  item_id: number;
  item_code: string;
  item_name: string;
  unit_price_usd: number;
  /** month → qty */
  monthlyQty: Record<number, number>;
  /** month → amount (qty * unit_price) */
  monthlyAmount: Record<number, number>;
  yearlyAmount: number;
}

// ── 상수 ──────────────────────────────────────────────
const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
const YEAR_OPTIONS = [2026, 2027, 2028];

// ── 편집 가능한 셀 ───────────────────────────────────
function EditableCell({
  value,
  unitPrice,
  onChange,
}: {
  value: number;
  unitPrice: number;
  onChange: (qty: number, amount: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<number | null>(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const commit = useCallback(
    (val: number | null) => {
      const qty = val ?? 0;
      setEditing(false);
      if (qty !== value) {
        onChange(qty, qty * unitPrice);
      }
    },
    [value, unitPrice, onChange],
  );

  if (editing) {
    return (
      <InputNumber
        size="small"
        autoFocus
        min={0}
        value={draft}
        onChange={(v) => setDraft(v ?? 0)}
        onPressEnter={() => commit(draft)}
        onBlur={() => commit(draft)}
        style={{ width: '100%' }}
      />
    );
  }

  return (
    <span
      style={{ cursor: 'pointer', padding: '0 4px', display: 'inline-block', minWidth: 40 }}
      onClick={() => setEditing(true)}
    >
      {value?.toLocaleString() ?? 0}
    </span>
  );
}

// ── 메인 컴포넌트 ─────────────────────────────────────
export function SalesPlan() {
  const [versions, setVersions] = useState<Version[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<number | undefined>();
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [filterItemId, setFilterItemId] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [recalculating, setRecalculating] = useState(false);

  /** 원본 데이터 (서버 응답) */
  const [rawData, setRawData] = useState<SalesRow[]>([]);
  /** 로컬 편집 상태: "item_id-month" → qty */
  const [edits, setEdits] = useState<Record<string, number>>({});
  const [dirty, setDirty] = useState(false);

  // ── 드롭다운 데이터 로드 ──────────────────────────
  useEffect(() => {
    apiClient
      .get<Version[]>('/versions')
      .then((res) => {
        setVersions(res.data);
        if (res.data.length > 0 && !selectedVersion) {
          setSelectedVersion(res.data[0].id);
        }
      })
      .catch(() => message.error('버전 목록을 불러오지 못했습니다.'));

    apiClient
      .get<Item[]>('/master/items')
      .then((res) => setItems(res.data))
      .catch(() => message.error('품목 목록을 불러오지 못했습니다.'));
    // 최초 1회만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── 매출 데이터 로드 ──────────────────────────────
  const fetchData = useCallback(async () => {
    if (!selectedVersion) return;
    setLoading(true);
    setEdits({});
    setDirty(false);
    try {
      const res = await apiClient.get<SalesRow[]>(
        `/plans/sales/${selectedVersion}`,
        { params: { year: selectedYear } },
      );
      setRawData(res.data);
    } catch {
      message.error('매출 계획 데이터를 불러오지 못했습니다.');
      setRawData([]);
    } finally {
      setLoading(false);
    }
  }, [selectedVersion, selectedYear]);

  useEffect(() => {
    if (!selectedVersion) return;
    let ignore = false;
    setLoading(true);
    setEdits({});
    setDirty(false);
    apiClient.get<SalesRow[]>(`/plans/sales/${selectedVersion}`, { params: { year: selectedYear } })
      .then((res) => { if (!ignore) setRawData(res.data); })
      .catch(() => { if (!ignore) { message.error('매출 계획 데이터를 불러오지 못했습니다.'); setRawData([]); } })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [selectedVersion, selectedYear]);

  // ── 품목별 unit_price 맵 (rawData에서 추출) ────
  const itemPriceMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const row of rawData) {
      if (!map.has(row.item_id)) {
        map.set(row.item_id, row.unit_price_usd);
      }
    }
    return map;
  }, [rawData]);

  // ── 그리드 행 생성 ────────────────────────────────
  const gridData: GridRow[] = useMemo(() => {
    // 품목별로 데이터 그룹핑
    const grouped = new Map<number, SalesRow[]>();
    for (const row of rawData) {
      const arr = grouped.get(row.item_id) ?? [];
      arr.push(row);
      grouped.set(row.item_id, arr);
    }

    const itemMap = new Map(items.map((it) => [it.id, it]));
    const result: GridRow[] = [];

    // rawData에 있는 품목 + 필터
    const itemIds = filterItemId
      ? [filterItemId]
      : Array.from(grouped.keys());

    for (const itemId of itemIds) {
      const rows = grouped.get(itemId) ?? [];
      const info = itemMap.get(itemId);
      const unitPrice = itemPriceMap.get(itemId) ?? 0;

      const monthlyQty: Record<number, number> = {};
      const monthlyAmount: Record<number, number> = {};
      let yearlyAmount = 0;

      for (const m of MONTHS) {
        const existing = rows.find((r) => r.month === m);
        const editKey = `${itemId}-${m}`;
        const qty = editKey in edits ? edits[editKey] : (existing?.qty ?? 0);
        const amount = qty * unitPrice;
        monthlyQty[m] = qty;
        monthlyAmount[m] = amount;
        yearlyAmount += amount;
      }

      result.push({
        key: `item-${itemId}`,
        item_id: itemId,
        item_code: info?.code ?? String(itemId),
        item_name: info?.name ?? `품목 ${itemId}`,
        unit_price_usd: unitPrice,
        monthlyQty,
        monthlyAmount,
        yearlyAmount,
      });
    }

    return result;
  }, [rawData, items, edits, filterItemId, itemPriceMap]);

  // ── 셀 값 변경 핸들러 ────────────────────────────
  const handleQtyChange = useCallback(
    (itemId: number, month: number, qty: number, _: number) => {
      const editKey = `${itemId}-${month}`;
      // 원본 값과 비교해서 같으면 edit 제거
      const original = rawData.find((r) => r.item_id === itemId && r.month === month);
      const originalQty = original?.qty ?? 0;

      setEdits((prev) => {
        const next = { ...prev };
        if (qty === originalQty) {
          delete next[editKey];
        } else {
          next[editKey] = qty;
        }
        const hasChanges = Object.keys(next).length > 0;
        setDirty(hasChanges);
        return next;
      });
    },
    [rawData],
  );

  // ── 일괄 저장 ────────────────────────────────────
  const handleSave = async () => {
    if (!selectedVersion) return;

    // edits를 batch payload로 변환
    const itemsToSave: { item_id: number; year: number; month: number; qty: number; unit_price_usd: number }[] = [];
    for (const [editKey, qty] of Object.entries(edits)) {
      const [itemIdStr, monthStr] = editKey.split('-');
      const itemId = Number(itemIdStr);
      const month = Number(monthStr);
      const unitPrice = itemPriceMap.get(itemId) ?? 0;
      itemsToSave.push({
        item_id: itemId,
        year: selectedYear,
        month,
        qty,
        unit_price_usd: unitPrice,
      });
    }

    if (itemsToSave.length === 0) {
      message.info('변경된 내용이 없습니다.');
      return;
    }

    setSaving(true);
    try {
      const res = await apiClient.post(`/plans/sales/${selectedVersion}/batch`, {
        version_id: selectedVersion,
        items: itemsToSave,
      });
      message.success(res.data?.message ?? '저장되었습니다.');
      setEdits({});
      setDirty(false);
      await fetchData();
    } catch {
      message.error('저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  // ── 재계산 ────────────────────────────────────────
  const handleRecalculate = async () => {
    if (!selectedVersion) return;
    setRecalculating(true);
    try {
      const res = await apiClient.post(`/plans/sales/${selectedVersion}/recalculate`);
      message.success(res.data?.message ?? '재계산이 완료되었습니다.');
    } catch {
      message.error('재계산에 실패했습니다.');
    } finally {
      setRecalculating(false);
    }
  };

  // ── 테이블 컬럼 정의 ─────────────────────────────
  const columns: ColumnsType<GridRow> = useMemo(
    () => [
      {
        title: '품목코드',
        dataIndex: 'item_code',
        key: 'item_code',
        width: 100,
        fixed: 'left',
        ellipsis: true,
      },
      {
        title: '품목명',
        dataIndex: 'item_name',
        key: 'item_name',
        width: 140,
        fixed: 'left',
        ellipsis: true,
      },
      {
        title: '단가(USD)',
        dataIndex: 'unit_price_usd',
        key: 'unit_price_usd',
        width: 100,
        align: 'right',
        fixed: 'left',
        render: (v: number) => v?.toFixed(2) ?? '0.00',
      },
      ...MONTHS.map(
        (m): ColumnsType<GridRow>[number] => ({
          title: `${m}월`,
          key: `month-${m}`,
          width: 100,
          align: 'right' as const,
          render: (_: unknown, record: GridRow) => (
            <EditableCell
              value={record.monthlyQty[m] ?? 0}
              unitPrice={record.unit_price_usd}
              onChange={(qty) => handleQtyChange(record.item_id, m, qty, qty * record.unit_price_usd)}
            />
          ),
        }),
      ),
      {
        title: '연간합계',
        key: 'yearlyAmount',
        width: 120,
        align: 'right',
        fixed: 'right',
        render: (_: unknown, record: GridRow) => (
          <strong>{record.yearlyAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
        ),
      },
    ],
    [handleQtyChange],
  );

  // ── 렌더 ──────────────────────────────────────────
  return (
    <Card title="매출 계획" style={{ margin: 16 }}>
      <Space wrap style={{ marginBottom: 16 }}>
        <span>버전:</span>
        <Select
          value={selectedVersion}
          onChange={setSelectedVersion}
          style={{ width: 180 }}
          placeholder="버전 선택"
          options={versions.map((v) => ({ label: v.version_name, value: v.id }))}
        />
        <span>연도:</span>
        <Select
          value={selectedYear}
          onChange={setSelectedYear}
          style={{ width: 100 }}
          options={YEAR_OPTIONS.map((y) => ({ label: String(y), value: y }))}
        />
        <span>품목:</span>
        <Select
          value={filterItemId}
          onChange={setFilterItemId}
          style={{ width: 200 }}
          placeholder="전체"
          allowClear
          options={items.map((it) => ({ label: `${it.code} - ${it.name}`, value: it.id }))}
        />
        <Button type="primary" onClick={handleSave} loading={saving} disabled={!dirty}>
          저장
        </Button>
        <Button onClick={handleRecalculate} loading={recalculating}>
          재계산
        </Button>
      </Space>

      <Spin spinning={loading}>
        <Table<GridRow>
          columns={columns}
          dataSource={gridData}
          pagination={false}
          scroll={{ x: 1800, y: 600 }}
          size="small"
          bordered
        />
      </Spin>
    </Card>
  );
}
