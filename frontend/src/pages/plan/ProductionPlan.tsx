// 생산 계획 페이지 - 버전/연도별 생산계획 조회 및 오버라이드 수정
import { useState, useEffect, useCallback } from 'react';
import { Table, Select, InputNumber, Input, Button, Space, Spin, message, Empty } from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import { apiClient } from '@/api/client';

interface Version {
  id: number;
  version_name: string;
}

interface MasterItem {
  id: number;
  code: string;
  name: string;
}

interface ProductionPlanRow {
  id: number;
  version_id: number;
  item_id: number;
  year: number;
  month: number;
  plan_qty: number;
  equipment_hours: number | null;
  equip_count: number | null;
  override_qty: number | null;
  override_reason: string | null;
}

export function ProductionPlan() {
  const [versions, setVersions] = useState<Version[]>([]);
  const [items, setItems] = useState<MasterItem[]>([]);
  const [versionId, setVersionId] = useState<number | null>(null);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [data, setData] = useState<ProductionPlanRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);

  const [editMap, setEditMap] = useState<Record<number, { qty: number | null; reason: string }>>({});

  const itemMap = new Map(items.map((it) => [it.id, it]));

  useEffect(() => {
    apiClient.get<Version[]>('/versions').then((res) => {
      setVersions(res.data);
      if (res.data.length > 0) setVersionId(res.data[0].id);
    }).catch(() => message.error('버전 목록을 불러오지 못했습니다.'));

    apiClient.get<MasterItem[]>('/master/items').then((res) => setItems(res.data)).catch(() => message.warning('품목 목록을 불러오지 못했습니다.'));
  }, []);

  const fetchData = useCallback(() => {
    if (!versionId) return;
    setLoading(true);
    apiClient.get<ProductionPlanRow[]>(`/plans/production/${versionId}`, { params: { year } })
      .then((res) => { setData(res.data); setEditMap({}); })
      .catch(() => message.error('생산계획 데이터를 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  }, [versionId, year]);

  useEffect(() => {
    if (!versionId) return;
    let ignore = false;
    setLoading(true);
    apiClient.get<ProductionPlanRow[]>(`/plans/production/${versionId}`, { params: { year } })
      .then((res) => { if (!ignore) { setData(res.data); setEditMap({}); } })
      .catch(() => { if (!ignore) message.error('생산계획 데이터를 불러오지 못했습니다.'); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [versionId, year]);

  const handleSaveOverride = async (row: ProductionPlanRow) => {
    const edit = editMap[row.id];
    const overrideQty = edit?.qty ?? row.override_qty;
    const reason = edit?.reason ?? row.override_reason ?? '';
    if (overrideQty === null) { message.warning('오버라이드 수량을 입력해 주세요.'); return; }
    setSavingId(row.id);
    try {
      await apiClient.put(`/plans/production/${row.id}/override`, null, { params: { override_qty: overrideQty, reason } });
      message.success('오버라이드가 저장되었습니다.');
      fetchData();
    } catch { message.error('저장에 실패했습니다.'); }
    finally { setSavingId(null); }
  };

  const columns = [
    {
      title: '품목명', dataIndex: 'item_id', width: 180,
      sorter: (a: ProductionPlanRow, b: ProductionPlanRow) => a.item_id - b.item_id,
      render: (id: number) => { const it = itemMap.get(id); return it ? it.name : `ID ${id}`; },
    },
    { title: '연도', dataIndex: 'year', width: 70 },
    { title: '월', dataIndex: 'month', width: 60, sorter: (a: ProductionPlanRow, b: ProductionPlanRow) => a.month - b.month },
    {
      title: '계획수량', dataIndex: 'plan_qty', width: 100, align: 'right' as const,
      render: (v: number) => v?.toLocaleString() ?? '-',
    },
    {
      title: '설비시간', dataIndex: 'equipment_hours', width: 100, align: 'right' as const,
      render: (v: number | null) => v != null ? v.toLocaleString(undefined, { maximumFractionDigits: 1 }) : '-',
    },
    {
      title: '필요설비(대)', dataIndex: 'equip_count', width: 110, align: 'right' as const,
      render: (v: number | null) => v != null ? v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-',
    },
    {
      title: '오버라이드수량', dataIndex: 'override_qty', width: 140,
      render: (_: number | null, row: ProductionPlanRow) => (
        <InputNumber min={0} value={editMap[row.id]?.qty ?? row.override_qty ?? undefined}
          onChange={(v) => setEditMap((prev) => ({ ...prev, [row.id]: { ...prev[row.id] ?? { qty: null, reason: '' }, qty: v } }))}
          style={{ width: '100%' }} />
      ),
    },
    {
      title: '오버라이드사유', dataIndex: 'override_reason', width: 180,
      render: (_: string | null, row: ProductionPlanRow) => (
        <Input value={editMap[row.id]?.reason ?? row.override_reason ?? ''}
          onChange={(e) => setEditMap((prev) => ({ ...prev, [row.id]: { ...prev[row.id] ?? { qty: null, reason: '' }, reason: e.target.value } }))}
          placeholder="사유 입력" />
      ),
    },
    {
      title: '저장', width: 80, align: 'center' as const,
      render: (_: unknown, row: ProductionPlanRow) => (
        <Button type="primary" size="small" icon={<SaveOutlined />} loading={savingId === row.id} onClick={() => handleSaveOverride(row)} />
      ),
    },
  ];

  const yearOptions = Array.from({ length: 5 }, (_, i) => {
    const y = new Date().getFullYear() - 2 + i;
    return { label: `${y}년`, value: y };
  });

  return (
    <div>
      <Space style={{ marginBottom: 16 }} wrap>
        <Select style={{ width: 200 }} placeholder="버전 선택" value={versionId ?? undefined} onChange={setVersionId}
          options={versions.map((v) => ({ label: v.version_name, value: v.id }))} />
        <Select style={{ width: 120 }} value={year} onChange={setYear} options={yearOptions} />
      </Space>
      <Spin spinning={loading}>
        {data.length === 0 && !loading ? (
          <Empty description="생산계획 데이터가 없습니다." />
        ) : (
          <Table rowKey="id" columns={columns} dataSource={data}
            pagination={{ pageSize: 50, showSizeChanger: true, showTotal: (total) => `총 ${total.toLocaleString()}건` }}
            scroll={{ x: 920 }} size="small" />
        )}
      </Spin>
    </div>
  );
}
