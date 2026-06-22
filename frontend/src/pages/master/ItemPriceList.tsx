// 품목 단가 관리 페이지 - 품목별 판매단가 이력 등록
import { useState, useEffect } from 'react';
import { Table, Button, Space, Spin, message, Empty, Modal, Form, InputNumber, DatePicker, Select } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { Popconfirm } from 'antd';
import { apiClient } from '@/api/client';

interface Item { id: number; code: string; name: string; }
interface ItemPriceRow {
  id: number;
  item_id: number;
  price_usd: number;
  effective_from: string;
  effective_to: string | null;
}

export function ItemPriceList() {
  const [data, setData] = useState<ItemPriceRow[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [filterItemId, setFilterItemId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const itemMap = new Map(items.map((it) => [it.id, it]));

  useEffect(() => {
    apiClient.get<Item[]>('/master/items')
      .then((res) => setItems(res.data))
      .catch(() => message.warning('품목 목록을 불러오지 못했습니다.'));
    fetchData();
  }, []);

  const fetchData = (itemId?: number) => {
    setLoading(true);
    const params = itemId ? { item_id: itemId } : {};
    apiClient.get<ItemPriceRow[]>('/master/item-prices', { params })
      .then((res) => setData(res.data))
      .catch(() => message.error('단가 데이터를 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  };

  const handleFilterChange = (val: number | null) => {
    setFilterItemId(val);
    fetchData(val ?? undefined);
  };

  const handleAdd = async (values: Record<string, unknown>) => {
    setSaving(true);
    const payload = { ...values };
    if (payload.effective_from) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      payload.effective_from = (payload.effective_from as any).format('YYYY-MM-DD');
    }
    try {
      await apiClient.post('/master/item-prices', payload);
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
      await apiClient.delete(`/master/item-prices/${id}`);
      message.success('삭제되었습니다.');
      fetchData(filterItemId ?? undefined);
    } catch {
      message.error('삭제에 실패했습니다.');
    }
  };

  const columns = [
    {
      title: '품목', dataIndex: 'item_id', width: 240,
      render: (id: number) => { const it = itemMap.get(id); return it ? `${it.code} - ${it.name}` : `ID ${id}`; },
    },
    {
      title: '단가(USD)', dataIndex: 'price_usd', width: 140, align: 'right' as const,
      render: (v: number) => `$${Number(v).toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
    },
    { title: '적용시작일', dataIndex: 'effective_from', width: 120 },
    { title: '적용종료일', dataIndex: 'effective_to', width: 120, render: (v: string | null) => v ?? '-' },
    {
      title: '액션', width: 80, align: 'center' as const,
      render: (_: unknown, row: ItemPriceRow) => (
        <Popconfirm title="정말 삭제하시겠습니까?" onConfirm={() => handleDelete(row.id)}>
          <Button type="link" size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    },
  ];

  const itemOptions = items.map((it) => ({ label: `${it.code} - ${it.name}`, value: it.id }));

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
          <Empty description="단가 데이터가 없습니다." />
        ) : (
          <Table rowKey="id" columns={columns} dataSource={data}
            pagination={{ pageSize: 20, showSizeChanger: true, showTotal: (t) => `총 ${t}건` }}
            size="small" />
        )}
      </Spin>
      <Modal title="단가 등록" open={modalOpen}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        onOk={() => form.submit()} confirmLoading={saving} destroyOnClose>
        <Form form={form} onFinish={handleAdd} layout="vertical">
          <Form.Item name="item_id" label="품목" rules={[{ required: true }]}>
            <Select options={itemOptions} showSearch optionFilterProp="label" />
          </Form.Item>
          <Form.Item name="price_usd" label="단가(USD)" rules={[{ required: true }]}>
            <InputNumber min={0} precision={4} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="effective_from" label="적용시작일" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
