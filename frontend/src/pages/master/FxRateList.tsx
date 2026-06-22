// 환율 관리 목록 페이지 - USD 기준 환율 등록 및 수정
import { MasterList } from './MasterList';
import type { MasterListColumn, FormFieldConfig } from './MasterList';

const columns: MasterListColumn[] = [
  { title: '기준통화', dataIndex: 'from_currency', width: 100 },
  { title: '대상통화', dataIndex: 'to_currency', width: 100 },
  { title: '환율', dataIndex: 'rate', width: 140, align: 'right' },
  { title: '기준일', dataIndex: 'rate_date', width: 120 },
];

const formFields: FormFieldConfig[] = [
  { name: 'to_currency', label: '대상통화', type: 'text', required: true, placeholder: 'VND' },
  { name: 'rate', label: '환율', type: 'digit', required: true },
  { name: 'rate_date', label: '기준일', type: 'text', required: true, placeholder: 'YYYY-MM-DD' },
];

export function FxRateList() {
  return <MasterList title="환율 관리" columns={columns} apiUrl="/master/fx-rates" formFields={formFields} />;
}
