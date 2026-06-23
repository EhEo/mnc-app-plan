// 인원 계획 페이지 - 고정/기술직(편집 가능) 및 생산직(자동 산출) 탭
import { useState, useEffect, useCallback } from 'react';
import { Table, Select, Tabs, InputNumber, Button, Space, Spin, message, Empty } from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import { apiClient } from '@/api/client';

interface Version {
  id: number;
  version_name: string;
}

interface MasterWorkstation {
  id: number;
  code: string;
  name: string;
}

interface LaborFixedRow {
  id: number;
  version_id: number;
  dept: string;
  grade: string;
  nationality: string;
  year: number;
  month: number;
  headcount: number;
  cost_usd: number;
}

interface LaborDirectRow {
  id: number;
  version_id: number;
  workstation_id: number;
  year: number;
  month: number;
  required_hours: number;
  required_headcount: number;
  override_headcount: number | null;
  override_reason: string | null;
}

export function LaborPlan() {
  const [versions, setVersions] = useState<Version[]>([]);
  const [workstations, setWorkstations] = useState<MasterWorkstation[]>([]);
  const [versionId, setVersionId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState('fixed');

  const [fixedData, setFixedData] = useState<LaborFixedRow[]>([]);
  const [fixedLoading, setFixedLoading] = useState(false);
  const [fixedSaving, setFixedSaving] = useState(false);
  const [fixedEditMap, setFixedEditMap] = useState<Record<number, number>>({});

  const [directData, setDirectData] = useState<LaborDirectRow[]>([]);
  const [directLoading, setDirectLoading] = useState(false);

  const wsMap = new Map(workstations.map((ws) => [ws.id, ws]));

  useEffect(() => {
    apiClient.get<Version[]>('/versions').then((res) => {
      setVersions(res.data);
      if (res.data.length > 0) setVersionId(res.data[0].id);
    }).catch(() => message.error('버전 목록을 불러오지 못했습니다.'));

    apiClient.get<MasterWorkstation[]>('/master/workstations').then((res) => setWorkstations(res.data)).catch(() => {});
  }, []);

  const fetchFixed = useCallback(() => {
    if (!versionId) return;
    setFixedLoading(true);
    apiClient.get<LaborFixedRow[]>(`/plans/labor/fixed/${versionId}`)
      .then((res) => { setFixedData(res.data); setFixedEditMap({}); })
      .catch(() => message.error('고정/기술직 데이터를 불러오지 못했습니다.'))
      .finally(() => setFixedLoading(false));
  }, [versionId]);

  const fetchDirect = useCallback(() => {
    if (!versionId) return;
    setDirectLoading(true);
    apiClient.get<LaborDirectRow[]>(`/plans/labor/direct/${versionId}`)
      .then((res) => setDirectData(res.data))
      .catch(() => message.error('생산직 데이터를 불러오지 못했습니다.'))
      .finally(() => setDirectLoading(false));
  }, [versionId]);

  useEffect(() => {
    if (versionId) { if (activeTab === 'fixed') fetchFixed(); else fetchDirect(); }
  }, [versionId, activeTab, fetchFixed, fetchDirect]);

  const handleBatchSave = async () => {
    if (!versionId) return;
    setFixedSaving(true);
    try {
      const items = fixedData.map((row) => ({ ...row, headcount: fixedEditMap[row.id] ?? row.headcount }));
      await apiClient.post(`/plans/labor/fixed/${versionId}/batch`, items);
      message.success('일괄 저장되었습니다.');
      fetchFixed();
    } catch { message.error('일괄 저장에 실패했습니다.'); }
    finally { setFixedSaving(false); }
  };

  const fixedColumns = [
    { title: '부서', dataIndex: 'dept', width: 100 },
    { title: '등급', dataIndex: 'grade', width: 80 },
    { title: '국적', dataIndex: 'nationality', width: 80 },
    { title: '연도', dataIndex: 'year', width: 70 },
    { title: '월', dataIndex: 'month', width: 60, sorter: (a: LaborFixedRow, b: LaborFixedRow) => a.month - b.month },
    {
      title: '인원수', dataIndex: 'headcount', width: 100,
      render: (v: number, row: LaborFixedRow) => (
        <InputNumber min={0} value={fixedEditMap[row.id] ?? v}
          onChange={(val) => setFixedEditMap((prev) => ({ ...prev, [row.id]: val ?? 0 }))}
          style={{ width: '100%' }} />
      ),
    },
    {
      title: '비용(USD)', dataIndex: 'cost_usd', width: 120, align: 'right' as const,
      render: (v: number) => `$${v.toLocaleString()}`,
    },
  ];

  const directColumns = [
    {
      title: '작업장', dataIndex: 'workstation_id', width: 200,
      sorter: (a: LaborDirectRow, b: LaborDirectRow) => a.workstation_id - b.workstation_id,
      render: (id: number) => wsMap.get(id)?.name ?? `ID ${id}`,
    },
    { title: '연도', dataIndex: 'year', width: 70 },
    { title: '월', dataIndex: 'month', width: 60, sorter: (a: LaborDirectRow, b: LaborDirectRow) => a.month - b.month },
    {
      title: '필요시간', dataIndex: 'required_hours', width: 100, align: 'right' as const,
      render: (v: number) => v.toLocaleString(undefined, { maximumFractionDigits: 1 }),
    },
    {
      title: '필요인원', dataIndex: 'required_headcount', width: 90, align: 'right' as const,
      render: (v: number) => v.toLocaleString(),
    },
    {
      title: '오버라이드인원', dataIndex: 'override_headcount', width: 120, align: 'right' as const,
      render: (v: number | null) => v !== null ? v.toLocaleString() : '-',
    },
    {
      title: '사유', dataIndex: 'override_reason', width: 180,
      render: (v: string | null) => v ?? '-',
    },
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16 }} wrap>
        <Select style={{ width: 200 }} placeholder="버전 선택" value={versionId ?? undefined} onChange={setVersionId}
          options={versions.map((v) => ({ label: v.version_name, value: v.id }))} />
      </Space>
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
        {
          key: 'fixed', label: '고정/기술직',
          children: (
            <>
              <div style={{ marginBottom: 12, textAlign: 'right' }}>
                <Button type="primary" icon={<SaveOutlined />} loading={fixedSaving} onClick={handleBatchSave}>일괄 저장</Button>
              </div>
              <Spin spinning={fixedLoading}>
                {fixedData.length === 0 && !fixedLoading ? (
                  <Empty description="고정/기술직 데이터가 없습니다." />
                ) : (
                  <Table rowKey="id" columns={fixedColumns} dataSource={fixedData}
                    pagination={{ pageSize: 50, showSizeChanger: true, showTotal: (total) => `총 ${total.toLocaleString()}건` }}
                    scroll={{ x: 710 }} size="small" />
                )}
              </Spin>
            </>
          ),
        },
        {
          key: 'direct', label: '생산직',
          children: (
            <Spin spinning={directLoading}>
              {directData.length === 0 && !directLoading ? (
                <Empty description="생산직 데이터가 없습니다." />
              ) : (
                <Table rowKey="id" columns={directColumns} dataSource={directData}
                  pagination={{ pageSize: 50, showSizeChanger: true, showTotal: (total) => `총 ${total.toLocaleString()}건` }}
                  scroll={{ x: 820 }} size="small" />
              )}
            </Spin>
          ),
        },
      ]} />
    </div>
  );
}
