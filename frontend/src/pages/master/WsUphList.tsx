// 작업장 UPH 관리 페이지 - 작업장별 품목 시간당 생산량 등록
import { useState, useEffect } from 'react';
import { Table, Button, Space, Spin, message, Empty, Modal, Form, InputNumber, DatePicker, Select } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { Popconfirm } from 'antd';
import { apiClient } from '@/api/client';

interface Workstation { id: number; code: string; name: string; }
interface Item { id: number; code: string; name: string; }
interface WsUphRow {
  id: number;
  workstation_id: number;
  item_id: number;
  uph: number;
  effective_from: string;
}

export function WsUphList() {
  const [data, setData] = useState<WsUphRow[]>([]);
  const [workstations, setWorkstations] = useState<Workstation[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const wsMap = new Map(workstations.map((w) => [w.id, w]));
  const itemMap = new Map(items.map((it) => [it.id, it]));

  useEffect(() => {
    Promise.all([
      apiClient.get<Workstation[]>('/master/workstations'),
      apiClient.get<Item[]>('/master/items'),
    ]).then(([wsRes, itemRes]) => {
      setWorkstations(wsRes.data);
      setItems(itemRes.data);
    }).catch(() => message.warning('참조 데이터를 불러오지 못했습니다.'));
    fetchData();
  }, []);

  const fetchData = () => {
    setLoading(true);
    apiClient.get<WsUphRow[]>('/master/ws-uph')
      .then((res) => setData(res.data))
      .catch(() => message.error('UPH 데이터를 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  };

  const handleAdd = async (values: Record<string, unknown>) => {
    setSaving(true);
    const payload = { ...values };
    if (payload.effective_from) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      payload.effective_from = (payload.effective_from as any).format('YYYY-MM-DD');
    }
    try {
      await apiClient.post('/master/ws-uph', payload);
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

  const handleDelete = async (id: number) => {
    try {
      await apiClient.delete(`/master/ws-uph/${id}`);
      message.success('삭제되었습니다.');
      fetchData();
    } catch {
      message.error('삭제에 실패했습니다.');
    }
  };

  const columns = [
    {
      title: '작업장', dataIndex: 'workstation_id', width: 200,
      render: (id: number) => { const w = wsMap.get(id); return w ? `${w.code} - ${w.name}` : `ID ${id}`; },
    },
    {
      title: '품목', dataIndex: 'item_id', width: 200,
      render: (id: number) => { const it = itemMap.get(id); return it ? `${it.code} - ${it.name}` : `ID ${id}`; },
    },
    { title: 'UPH', dataIndex: 'uph', width: 100, align: 'right' as const, render: (v: number) => Number(v).toLocaleString() },
    { title: '적용일', dataIndex: 'effective_from', width: 120 },
    {
      title: '액션', width: 80, align: 'center' as const,
      render: (_: unknown, row: WsUphRow) => (
        <Popconfirm title="정말 삭제하시겠습니까?" onConfirm={() => handleDelete(row.id)}>
          <Button type="link" size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    },
  ];

  const wsOptions = workstations.map((w) => ({ label: `${w.code} - ${w.name}`, value: w.id }));
  const itemOptions = items.map((it) => ({ label: `${it.code} - ${it.name}`, value: it.id }));

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>등록</Button>
      </Space>
      <Spin spinning={loading}>
        {data.length === 0 && !loading ? (
          <Empty description="UPH 데이터가 없습니다." />
        ) : (
          <Table rowKey="id" columns={columns} dataSource={data}
            pagination={{ pageSize: 20, showSizeChanger: true, showTotal: (t) => `총 ${t}건` }}
            size="small" />
        )}
      </Spin>
      <Modal title="UPH 등록" open={modalOpen}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        onOk={() => form.submit()} confirmLoading={saving} destroyOnClose>
        <Form form={form} onFinish={handleAdd} layout="vertical">
          <Form.Item name="workstation_id" label="작업장" rules={[{ required: true }]}>
            <Select options={wsOptions} showSearch optionFilterProp="label" />
          </Form.Item>
          <Form.Item name="item_id" label="품목" rules={[{ required: true }]}>
            <Select options={itemOptions} showSearch optionFilterProp="label" />
          </Form.Item>
          <Form.Item name="uph" label="UPH (시간당 생산량)" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="effective_from" label="적용일" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
