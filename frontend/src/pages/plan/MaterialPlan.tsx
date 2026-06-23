// 자재 계획 페이지 - 버전/연도별 자재소요계획 읽기 전용 조회
import { useState, useEffect, useCallback } from 'react';
import { Table, Select, Space, Spin, message, Empty } from 'antd';
import { apiClient } from '@/api/client';

interface Version {
  id: number;
  version_name: string;
}

interface MasterMaterial {
  id: number;
  code: string;
  name: string;
}

interface MaterialPlanRow {
  id: number;
  version_id: number;
  material_id: number;
  year: number;
  month: number;
  qty_kg: number;
  unit_price_usd_per_kg: number;
  amount_usd: number;
}

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function MaterialPlan() {
  const [versions, setVersions] = useState<Version[]>([]);
  const [materials, setMaterials] = useState<MasterMaterial[]>([]);
  const [versionId, setVersionId] = useState<number | null>(null);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [data, setData] = useState<MaterialPlanRow[]>([]);
  const [loading, setLoading] = useState(false);

  const materialMap = new Map(materials.map((m) => [m.id, m]));

  useEffect(() => {
    apiClient.get<Version[]>('/versions').then((res) => {
      setVersions(res.data);
      if (res.data.length > 0) setVersionId(res.data[0].id);
    }).catch(() => message.error('버전 목록을 불러오지 못했습니다.'));

    apiClient.get<MasterMaterial[]>('/master/materials').then((res) => setMaterials(res.data)).catch(() => {});
  }, []);

  const fetchData = useCallback(() => {
    if (!versionId) return;
    setLoading(true);
    apiClient.get<MaterialPlanRow[]>(`/plans/material/${versionId}`, { params: { year } })
      .then((res) => setData(res.data))
      .catch(() => message.error('자재계획 데이터를 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  }, [versionId, year]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // 피벗: 행=자재명, 열=월, 셀=qty_kg
  const pivoted = useCallback(() => {
    const map = new Map<number, Record<number, number>>();
    const amounts = new Map<number, number>();
    for (const row of data) {
      if (!map.has(row.material_id)) map.set(row.material_id, {});
      const monthMap = map.get(row.material_id)!;
      monthMap[row.month] = (monthMap[row.month] ?? 0) + row.qty_kg;
      amounts.set(row.material_id, (amounts.get(row.material_id) ?? 0) + row.amount_usd);
    }
    return Array.from(map.entries()).map(([materialId, monthData]) => ({
      key: materialId,
      material_id: materialId,
      material_name: materialMap.get(materialId)?.name ?? `자재 ${materialId}`,
      ...monthData,
      total_amount: amounts.get(materialId) ?? 0,
    }));
  }, [data, materialMap]);

  const pivotData = pivoted();

  const columns = [
    {
      title: '자재명', dataIndex: 'material_name', width: 160, fixed: 'left' as const,
      sorter: (a: { material_name: string }, b: { material_name: string }) => a.material_name.localeCompare(b.material_name),
    },
    ...MONTHS.map((m) => ({
      title: `${m}월`, dataIndex: `${m}`, width: 90, align: 'right' as const,
      render: (v: number) => v !== undefined ? v.toLocaleString(undefined, { maximumFractionDigits: 1 }) : '-',
    })),
    {
      title: '총금액(USD)', dataIndex: 'total_amount', width: 130, align: 'right' as const, fixed: 'right' as const,
      render: (v: number) => `$${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
    },
  ];

  const flatColumns = [
    {
      title: '자재명', dataIndex: 'material_id', width: 140,
      render: (id: number) => materialMap.get(id)?.name ?? `ID ${id}`,
    },
    { title: '연도', dataIndex: 'year', width: 70 },
    { title: '월', dataIndex: 'month', width: 60 },
    { title: '수량(kg)', dataIndex: 'qty_kg', width: 100, align: 'right' as const, render: (v: number) => v.toLocaleString(undefined, { maximumFractionDigits: 2 }) },
    { title: '단가(USD/kg)', dataIndex: 'unit_price_usd_per_kg', width: 120, align: 'right' as const, render: (v: number) => `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}` },
    { title: '금액(USD)', dataIndex: 'amount_usd', width: 120, align: 'right' as const, render: (v: number) => `$${v.toLocaleString()}` },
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
          <Empty description="자재계획 데이터가 없습니다." />
        ) : pivotData.length > 0 ? (
          <Table rowKey="key" columns={columns} dataSource={pivotData} pagination={false} scroll={{ x: 1370 }} size="small" />
        ) : (
          <Table rowKey="id" columns={flatColumns} dataSource={data}
            pagination={{ pageSize: 50, showSizeChanger: true, showTotal: (total) => `총 ${total.toLocaleString()}건` }}
            scroll={{ x: 660 }} size="small" />
        )}
      </Spin>
    </div>
  );
}
