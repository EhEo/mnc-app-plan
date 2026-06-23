// 고객 관리 목록 페이지 - 코드, 명칭, 국가 컬럼
import { MasterList } from './MasterList';
import type { MasterListColumn, FormFieldConfig } from './MasterList';

const columns: MasterListColumn[] = [
  { title: '코드', dataIndex: 'code', width: 120 },
  { title: '명칭', dataIndex: 'name', width: 200 },
  { title: '국가', dataIndex: 'country', width: 120 },
];

const formFields: FormFieldConfig[] = [
  { name: 'code', label: '코드', type: 'text', required: true },
  { name: 'name', label: '명칭', type: 'text', required: true },
  { name: 'country', label: '국가', type: 'text' },
];

export function CustomerList() {
  return <MasterList title="고객 관리" columns={columns} apiUrl="/master/customers" formFields={formFields} />;
}
