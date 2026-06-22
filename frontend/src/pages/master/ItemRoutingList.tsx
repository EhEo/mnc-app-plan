// 품목 라우팅 관리 페이지 - 품목별 공정 순서(BOM 라우팅) 등록
import { useState, useEffect } from 'react';
import { Table, Button, Space, Spin, message, Empty, Modal, Form, InputNumber, Select } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { Popconfirm } from 'antd';
import { apiClient } from '@/api/client';

interface Item { id: number; code: string; name: string; }
interface Process { id: number; code: string; name: string; }
interface RoutingRow {
  id: number;
  item_id: number;
  process_id: number;
  sequence: number;
}

export function ItemRoutingList() {
  const [data, setData] = useState<RoutingRow[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [processes, setProcesses] = useState<Process[]>([]);
  const [filterItemId, setFilterItemId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const itemMap = new Map(items.map((it) => [it.id, it]));
  const processMap = new Map(processes.map((p) => [p.id, p]));

  useEffect(() => {
    Promise.all([
      apiClient.get<Item[]>('/master/items'),
      apiClient.get<Process[]>('/master/processes'),
    ]).then(([itemRes, procRes]) => {
      setItems(itemRes.data);
      setProcesses(procRes.data);
    }).catch(() => message.warning('참조 데이터를 불러오지 못했습니다.'));
    fetchData();
  }, []);

  const fetchData = (itemId?: number) => {
    setLoading(true);
    const params = itemId ? { item_id: itemId } : {};
    apiClient.get<RoutingRow[]>('/master/item-routing', { params })
      .then((res) => setData(res.data))
      .catch(() => message.error('라우팅 데이터를 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  };

  const handleFilterChange = (val: number | null) => {
    setFilterItemId(val);
    fetchData(val ?? undefined);
  };

  const handleAdd = async (values: Record<string, unknown>) => {
    setSaving(true);
    try {
      await apiClient.post('/master/item-routing', values);
      message.success('등록되었습니다.');
      setModalOpen(false);
      form.resetFields();
      fetchData(filterItemId ?? undefined);
    } catch {
      message.error('등록에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiClient.delete(`/master/item-routing/${id}`);
      message.success('삭제되었습니다.');
      fetchData(filterItemId ?? undefined);
    } catch {
      message.error('삭제에 실패했습니다.');
    }
  };

  const columns = [
    {
      title: '품목', dataIndex: 'item_id', width: 220,
      render: (id: number) => { const it = itemMap.get(id); return it ? `${it.code} - ${it.name}` : `ID ${id}`; },
    },
    { title: '순서', dataIndex: 'sequence', width: 70, align: 'right' as const },
    {
      title: '공정', dataIndex: 'process_id', width: 200,
      render: (id: number) => { const p = processMap.get(id); return p ? `${p.code} - ${p.name}` : `ID ${id}`; },
    },
    {
      title: '액션', width: 80, align: 'center' as const,
      render: (_: unknown, row: RoutingRow) => (
        <Popconfirm title="정말 삭제하시겠습니까?" onConfirm={() => handleDelete(row.id)}>
          <Button type="link" size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    },
  ];

  const itemOptions = items.map((it) => ({ label: `${it.code} - ${it.name}`, value: it.id }));
  const processOptions = processes.map((p) => ({ label: `${p.code} - ${p.name}`, value: p.id }));

  return (
    <div>
      <Space style={{ marginBottom: 16 }} wrap>
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          style={{ width: 280 }}
          placeholder="품목 필터"
          options={itemOptions}
          onChange={handleFilterChange}
        />
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>등록</Button>
      </Space>
      <Spin spinning={loading}>
        {data.length === 0 && !loading ? (
          <Empty description="라우팅 데이터가 없습니다." />
        ) : (
          <Table rowKey="id" columns={columns} dataSource={data}
            pagination={{ pageSize: 20, showSizeChanger: true, showTotal: (t) => `총 ${t}건` }}
            size="small" />
        )}
      </Spin>
      <Modal title="라우팅 등록" open={modalOpen}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        onOk={() => form.submit()} confirmLoading={saving} destroyOnClose>
        <Form form={form} onFinish={handleAdd} layout="vertical">
          <Form.Item name="item_id" label="품목" rules={[{ required: true }]}>
            <Select options={itemOptions} showSearch optionFilterProp="label" />
          </Form.Item>
          <Form.Item name="sequence" label="공정 순서" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="process_id" label="공정" rules={[{ required: true }]}>
            <Select options={processOptions} showSearch optionFilterProp="label" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
