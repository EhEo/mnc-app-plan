// 작업장 관리 목록 페이지 - 코드, 명칭, 공정, 일일시간, 월가동일수, 가동률 컬럼
import { MasterList } from './MasterList';
import type { MasterListColumn, FormFieldConfig } from './MasterList';

const columns: MasterListColumn[] = [
  { title: '코드', dataIndex: 'code', width: 120 },
  { title: '명칭', dataIndex: 'name', width: 200 },
  { title: '공정', dataIndex: 'process_id', width: 120 },
  { title: '일일시간', dataIndex: 'daily_hours', width: 100 },
  { title: '월가동일수', dataIndex: 'monthly_days', width: 100 },
  { title: '가동률', dataIndex: 'utilization_rate', width: 90 },
];

const formFields: FormFieldConfig[] = [
  { name: 'code', label: '코드', type: 'text', required: true },
  { name: 'name', label: '명칭', type: 'text', required: true },
  { name: 'process_id', label: '공정 ID', type: 'digit' },
  { name: 'daily_hours', label: '일일시간', type: 'digit' },
  { name: 'monthly_days', label: '월가동일수', type: 'digit' },
  { name: 'utilization_rate', label: '가동률 (0~1)', type: 'digit' },
];

export function WorkstationList() {
  return <MasterList title="작업장 관리" columns={columns} apiUrl="/master/workstations" formFields={formFields} />;
}
