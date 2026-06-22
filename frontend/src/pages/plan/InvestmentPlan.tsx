// 투자계획 페이지 - 버전별 고정자산 취득 계획 조회 및 등록
import { useState, useEffect, useCallback } from 'react';
import { Table, Select, Button, Space, Spin, message, Empty, Modal, Form, Input, InputNumber, DatePicker } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { apiClient } from '@/api/client';

interface Version {
  id: number;
  version_name: string;
}

interface InvestmentRow {
  id: number;
  version_id: number;
  category: string;
  item_name: string;
  qty: number;
  unit_price_usd: number | null;
  total_usd: number | null;
  acquisition_date: string | null;
  finance_method: string | null;
  depreciation_method: string;
  useful_life_years: number | null;
}

const CATEGORY_OPTIONS = [
  { label: 'IT장비', value: 'IT' },
  { label: '금형', value: 'Mold' },
  { label: '생산설비1', value: 'Production1' },
  { label: '생산설비2', value: 'Production2' },
  { label: '품질장비', value: 'QC' },
  { label: '시설', value: 'Facility' },
];

const FINANCE_OPTIONS = [
  { label: '자체조달', value: 'equity' },
  { label: '장기차입', value: 'long_term_loan' },
  { label: '리스', value: 'lease' },
  { label: '임대', value: 'rental' },
];

const DEPRECIATION_OPTIONS = [
  { label: '정액법', value: 'straight_line' },
  { label: '정률법', value: 'declining' },
];

export function InvestmentPlan() {
  const [versions, setVersions] = useState<Version[]>([]);
  const [versionId, setVersionId] = useState<number | null>(null);
  const [data, setData] = useState<InvestmentRow[]>([]);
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
    apiClient.get<InvestmentRow[]>(`/plans/investment/${versionId}`)
      .then((res) => setData(res.data))
      .catch(() => message.error('투자계획 데이터를 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  }, [versionId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = async (values: Record<string, unknown>) => {
    if (!versionId) return;
    setSaving(true);
    const payload = { ...values };
    if (payload.acquisition_date) {
      // DatePicker returns a Dayjs object — convert to ISO date string for the API
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      payload.acquisition_date = (payload.acquisition_date as any).format('YYYY-MM-DD');
    }
    try {
      await apiClient.post(`/plans/investment/${versionId}`, payload);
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
    { title: '분류', dataIndex: 'category', width: 100 },
    { title: '품목명', dataIndex: 'item_name', width: 200 },
    { title: '수량', dataIndex: 'qty', width: 70, align: 'right' as const },
    {
      title: '단가(USD)', dataIndex: 'unit_price_usd', width: 120, align: 'right' as const,
      render: (v: number | null) => v != null ? `$${Number(v).toLocaleString()}` : '-',
    },
    {
      title: '합계(USD)', dataIndex: 'total_usd', width: 120, align: 'right' as const,
      render: (v: number | null) => v != null ? `$${Number(v).toLocaleString()}` : '-',
    },
    { title: '취득예정일', dataIndex: 'acquisition_date', width: 120, render: (v: string | null) => v ?? '-' },
    { title: '조달방법', dataIndex: 'finance_method', width: 100, render: (v: string | null) => v ?? '-' },
    {
      title: '감가상각', dataIndex: 'depreciation_method', width: 90,
      render: (v: string) => v === 'straight_line' ? '정액법' : '정률법',
    },
    {
      title: '내용연수(년)', dataIndex: 'useful_life_years', width: 100, align: 'right' as const,
      render: (v: number | null) => v ?? '-',
    },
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
          <Empty description="투자계획 데이터가 없습니다." />
        ) : (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={data}
            pagination={{ pageSize: 20, showSizeChanger: true, showTotal: (total) => `총 ${total.toLocaleString()}건` }}
            scroll={{ x: 1040 }}
            size="small"
          />
        )}
      </Spin>
      <Modal
        title="투자계획 등록"
        open={modalOpen}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        onOk={() => form.submit()}
        confirmLoading={saving}
        destroyOnClose
      >
        <Form form={form} onFinish={handleAdd} layout="vertical">
          <Form.Item name="category" label="분류" rules={[{ required: true }]}>
            <Select options={CATEGORY_OPTIONS} />
          </Form.Item>
          <Form.Item name="item_name" label="품목명" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="qty" label="수량" initialValue={1}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="unit_price_usd" label="단가(USD)">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="acquisition_date" label="취득예정일">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="finance_method" label="조달방법">
            <Select options={FINANCE_OPTIONS} allowClear />
          </Form.Item>
          <Form.Item name="depreciation_method" label="감가상각법" initialValue="straight_line">
            <Select options={DEPRECIATION_OPTIONS} />
          </Form.Item>
          <Form.Item name="useful_life_years" label="내용연수(년)">
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
