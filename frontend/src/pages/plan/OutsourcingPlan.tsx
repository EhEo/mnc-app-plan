// 외주 계획 페이지 - 버전별 외주가공 계획 읽기 전용 조회
import { useState, useEffect, useCallback } from 'react';
import { Table, Select, Space, Spin, message, Empty } from 'antd';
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

interface MasterProcess {
  id: number;
  code: string;
  name: string;
}

interface OutsourcingPlanRow {
  id: number;
  version_id: number;
  item_id: number;
  process_id: number;
  year: number;
  month: number;
  qty: number;
  unit_price_usd: number;
  amount_usd: number;
}

export function OutsourcingPlan() {
  const [versions, setVersions] = useState<Version[]>([]);
  const [items, setItems] = useState<MasterItem[]>([]);
  const [processes, setProcesses] = useState<MasterProcess[]>([]);
  const [versionId, setVersionId] = useState<number | null>(null);
  const [data, setData] = useState<OutsourcingPlanRow[]>([]);
  const [loading, setLoading] = useState(false);

  const itemMap = new Map(items.map((it) => [it.id, it]));
  const processMap = new Map(processes.map((p) => [p.id, p]));

  useEffect(() => {
    apiClient.get<Version[]>('/versions').then((res) => {
      setVersions(res.data);
      if (res.data.length > 0) setVersionId(res.data[0].id);
    }).catch(() => message.error('버전 목록을 불러오지 못했습니다.'));

    apiClient.get<MasterItem[]>('/master/items').then((res) => setItems(res.data)).catch(() => {});
    apiClient.get<MasterProcess[]>('/master/processes').then((res) => setProcesses(res.data)).catch(() => {});
  }, []);

  const fetchData = useCallback(() => {
    if (!versionId) return;
    setLoading(true);
    apiClient.get<OutsourcingPlanRow[]>(`/plans/outsourcing/${versionId}`)
      .then((res) => setData(res.data))
      .catch(() => message.error('외주계획 데이터를 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  }, [versionId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const columns = [
    {
      title: '품목명', dataIndex: 'item_id', width: 200,
      sorter: (a: OutsourcingPlanRow, b: OutsourcingPlanRow) => a.item_id - b.item_id,
      render: (id: number) => itemMap.get(id)?.name ?? `ID ${id}`,
    },
    {
      title: '공정', dataIndex: 'process_id', width: 160,
      sorter: (a: OutsourcingPlanRow, b: OutsourcingPlanRow) => a.process_id - b.process_id,
      render: (id: number) => processMap.get(id)?.name ?? `ID ${id}`,
    },
    { title: '연도', dataIndex: 'year', width: 70 },
    { title: '월', dataIndex: 'month', width: 60, sorter: (a: OutsourcingPlanRow, b: OutsourcingPlanRow) => a.month - b.month },
    {
      title: '수량', dataIndex: 'qty', width: 90, align: 'right' as const,
      render: (v: number) => v.toLocaleString(),
    },
    {
      title: '단가(USD)', dataIndex: 'unit_price_usd', width: 110, align: 'right' as const,
      render: (v: number) => `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
    },
    {
      title: '금액(USD)', dataIndex: 'amount_usd', width: 120, align: 'right' as const,
      render: (v: number) => `$${v.toLocaleString()}`,
    },
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16 }} wrap>
        <Select style={{ width: 200 }} placeholder="버전 선택" value={versionId ?? undefined} onChange={setVersionId}
          options={versions.map((v) => ({ label: v.version_name, value: v.id }))} />
      </Space>
      <Spin spinning={loading}>
        {data.length === 0 && !loading ? (
          <Empty description="외주계획 데이터가 없습니다." />
        ) : (
          <Table rowKey="id" columns={columns} dataSource={data}
            pagination={{ pageSize: 50, showSizeChanger: true, showTotal: (total) => `총 ${total.toLocaleString()}건` }}
            scroll={{ x: 810 }} size="small" />
        )}
      </Spin>
    </div>
  );
}
