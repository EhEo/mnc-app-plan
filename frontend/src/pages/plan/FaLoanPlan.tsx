// 고정자산 대출계획 페이지 - 버전별 FA Loan 목록 조회 및 등록
import { useState, useEffect, useCallback } from 'react';
import { Table, Select, Button, Space, Spin, message, Empty, Modal, Form, Input, InputNumber, DatePicker } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { apiClient } from '@/api/client';

interface Version {
  id: number;
  version_name: string;
}

interface FaLoanRow {
  id: number;
  version_id: number;
  equipment_name: string;
  lender: string | null;
  principal_usd: number;
  remaining_principal_usd: number | null;
  term_months: number | null;
  interest_rate: number | null;
  start_date: string | null;
  monthly_principal_usd: number | null;
  monthly_interest_usd: number | null;
}

const fmtUsd = (v: number | null) =>
  v != null ? `$${Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 })}` : '-';

const fmtPct = (v: number | null) =>
  v != null ? `${(Number(v) * 100).toFixed(2)}%` : '-';

export function FaLoanPlan() {
  const [versions, setVersions] = useState<Version[]>([]);
  const [versionId, setVersionId] = useState<number | null>(null);
  const [data, setData] = useState<FaLoanRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    apiClient.get<Version[]>('/versions').then((res) => {
      setVersions(res.data);
      if (res.data.length > 0) setVersionId(res.data[0].id);
    }).catch(() => message.error('버전 목록을 불러오지 못했습니다.'));
  }, []);

  const fetchData = useCallback(() => {
    if (!versionId) return;
    setLoading(true);
    apiClient.get<FaLoanRow[]>(`/plans/fa-loan/${versionId}`)
      .then((res) => setData(res.data))
      .catch(() => message.error('대출계획 데이터를 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  }, [versionId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = async (values: Record<string, unknown>) => {
    if (!versionId) return;
    setSaving(true);
    const payload = { ...values };
    if (payload.start_date) {
      // DatePicker returns a Dayjs object — convert to ISO date string for the API
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      payload.start_date = (payload.start_date as any).format('YYYY-MM-DD');
    }
    try {
      await apiClient.post(`/plans/fa-loan/${versionId}`, payload);
      message.success('등록되었습니다.');
      setModalOpen(false);
      form.resetFields();
      fetchData();
    } catch {
      message.error('등록에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { title: '설비명', dataIndex: 'equipment_name', width: 200 },
    { title: '대출처', dataIndex: 'lender', width: 150, render: (v: string | null) => v ?? '-' },
    { title: '원금(USD)', dataIndex: 'principal_usd', width: 130, align: 'right' as const, render: fmtUsd },
    { title: '잔여원금(USD)', dataIndex: 'remaining_principal_usd', width: 130, align: 'right' as const, render: fmtUsd },
    { title: '기간(월)', dataIndex: 'term_months', width: 80, align: 'right' as const, render: (v: number | null) => v ?? '-' },
    { title: '이자율', dataIndex: 'interest_rate', width: 80, align: 'right' as const, render: fmtPct },
    { title: '시작일', dataIndex: 'start_date', width: 110, render: (v: string | null) => v ?? '-' },
    { title: '월원금(USD)', dataIndex: 'monthly_principal_usd', width: 120, align: 'right' as const, render: fmtUsd },
    { title: '월이자(USD)', dataIndex: 'monthly_interest_usd', width: 120, align: 'right' as const, render: fmtUsd },
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16 }} wrap>
        <Select
          style={{ width: 200 }}
          placeholder="버전 선택"
          value={versionId ?? undefined}
          onChange={setVersionId}
          options={versions.map((v) => ({ label: v.version_name, value: v.id }))}
        />
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>등록</Button>
      </Space>
      <Spin spinning={loading}>
        {data.length === 0 && !loading ? (
          <Empty description="대출계획 데이터가 없습니다." />
        ) : (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={data}
            pagination={{ pageSize: 20, showSizeChanger: true, showTotal: (total) => `총 ${total.toLocaleString()}건` }}
            scroll={{ x: 1120 }}
            size="small"
          />
        )}
      </Spin>
      <Modal
        title="대출계획 등록"
        open={modalOpen}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        onOk={() => form.submit()}
        confirmLoading={saving}
        destroyOnClose
      >
        <Form form={form} onFinish={handleAdd} layout="vertical">
          <Form.Item name="equipment_name" label="설비명" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="lender" label="대출처">
            <Input />
          </Form.Item>
          <Form.Item name="principal_usd" label="원금(USD)" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="remaining_principal_usd" label="잔여원금(USD)">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="term_months" label="기간(월)">
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="interest_rate" label="이자율 (소수 입력, 예: 0.05)">
            <InputNumber min={0} max={1} step={0.001} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="start_date" label="시작일">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="monthly_principal_usd" label="월원금(USD)">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="monthly_interest_usd" label="월이자(USD)">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
