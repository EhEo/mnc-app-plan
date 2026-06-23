// 라우터 설정 - React Router v6, lazy loading, 인증 보호 라우트
import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Spin } from 'antd';
import { useAuth } from '@/contexts/AuthContext';
import { AppLayout } from '@/layouts/AppLayout';

const Login = lazy(() => import('@/pages/Login').then((m) => ({ default: m.Login })));
const Dashboard = lazy(() => import('@/pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const CustomerList = lazy(() => import('@/pages/master/CustomerList').then((m) => ({ default: m.CustomerList })));
const ItemList = lazy(() => import('@/pages/master/ItemList').then((m) => ({ default: m.ItemList })));
const ProcessList = lazy(() => import('@/pages/master/ProcessList').then((m) => ({ default: m.ProcessList })));
const WorkstationList = lazy(() => import('@/pages/master/WorkstationList').then((m) => ({ default: m.WorkstationList })));
const MaterialList = lazy(() => import('@/pages/master/MaterialList').then((m) => ({ default: m.MaterialList })));
const LaborRateList = lazy(() => import('@/pages/master/LaborRateList').then((m) => ({ default: m.LaborRateList })));
const EquipmentList = lazy(() => import('@/pages/master/EquipmentList').then((m) => ({ default: m.EquipmentList })));
const FxRateList = lazy(() => import('@/pages/master/FxRateList').then((m) => ({ default: m.FxRateList })));
const WsUphList = lazy(() => import('@/pages/master/WsUphList').then((m) => ({ default: m.WsUphList })));
const ItemRoutingList = lazy(() => import('@/pages/master/ItemRoutingList').then((m) => ({ default: m.ItemRoutingList })));
const ItemPriceList = lazy(() => import('@/pages/master/ItemPriceList').then((m) => ({ default: m.ItemPriceList })));
const SalesPlan = lazy(() => import('@/pages/plan/SalesPlan').then((m) => ({ default: m.SalesPlan })));
const ProductionPlan = lazy(() => import('@/pages/plan/ProductionPlan').then((m) => ({ default: m.ProductionPlan })));
const MaterialPlan = lazy(() => import('@/pages/plan/MaterialPlan').then((m) => ({ default: m.MaterialPlan })));
const LaborPlan = lazy(() => import('@/pages/plan/LaborPlan').then((m) => ({ default: m.LaborPlan })));
const OutsourcingPlan = lazy(() => import('@/pages/plan/OutsourcingPlan').then((m) => ({ default: m.OutsourcingPlan })));
const ExpensePlan = lazy(() => import('@/pages/plan/ExpensePlan').then((m) => ({ default: m.ExpensePlan })));
const InvestmentPlan = lazy(() => import('@/pages/plan/InvestmentPlan').then((m) => ({ default: m.InvestmentPlan })));
const FaLoanPlan = lazy(() => import('@/pages/plan/FaLoanPlan').then((m) => ({ default: m.FaLoanPlan })));
const ISPage = lazy(() => import('@/pages/financial/ISPage').then((m) => ({ default: m.ISPage })));
const CFPage = lazy(() => import('@/pages/financial/CFPage').then((m) => ({ default: m.CFPage })));
const Versions = lazy(() => import('@/pages/Versions').then((m) => ({ default: m.Versions })));
const ActualUpload = lazy(() => import('@/pages/actual/ActualUpload').then((m) => ({ default: m.ActualUpload })));
const SalesComparison = lazy(() => import('@/pages/actual/SalesComparison').then((m) => ({ default: m.SalesComparison })));
const ProductionComparison = lazy(() => import('@/pages/actual/ProductionComparison').then((m) => ({ default: m.ProductionComparison })));
const ExpenseComparison = lazy(() => import('@/pages/actual/ExpenseComparison').then((m) => ({ default: m.ExpenseComparison })));
const InvestmentComparison = lazy(() => import('@/pages/actual/InvestmentComparison').then((m) => ({ default: m.InvestmentComparison })));
const CashflowComparison = lazy(() => import('@/pages/actual/CashflowComparison').then((m) => ({ default: m.CashflowComparison })));

function Loading() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
      <Spin size="large" />
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (user) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function AppRouter() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/master/customers" element={<CustomerList />} />
          <Route path="/master/items" element={<ItemList />} />
          <Route path="/master/processes" element={<ProcessList />} />
          <Route path="/master/workstations" element={<WorkstationList />} />
          <Route path="/master/materials" element={<MaterialList />} />
          <Route path="/master/labor-rates" element={<LaborRateList />} />
          <Route path="/master/equipment" element={<EquipmentList />} />
          <Route path="/master/fx-rates" element={<FxRateList />} />
          <Route path="/master/ws-uph" element={<WsUphList />} />
          <Route path="/master/item-routing" element={<ItemRoutingList />} />
          <Route path="/master/item-prices" element={<ItemPriceList />} />
          <Route path="/plan/sales" element={<SalesPlan />} />
          <Route path="/plan/production" element={<ProductionPlan />} />
          <Route path="/plan/material" element={<MaterialPlan />} />
          <Route path="/plan/labor" element={<LaborPlan />} />
          <Route path="/plan/outsourcing" element={<OutsourcingPlan />} />
          <Route path="/plan/expense" element={<ExpensePlan />} />
          <Route path="/plan/investment" element={<InvestmentPlan />} />
          <Route path="/plan/fa-loan" element={<FaLoanPlan />} />
          <Route path="/financial/is" element={<ISPage />} />
          <Route path="/financial/cf" element={<CFPage />} />
          <Route path="/actual/upload" element={<ActualUpload />} />
          <Route path="/actual/sales" element={<SalesComparison />} />
          <Route path="/actual/production" element={<ProductionComparison />} />
          <Route path="/actual/expense" element={<ExpenseComparison />} />
          <Route path="/actual/investment" element={<InvestmentComparison />} />
          <Route path="/actual/cashflow" element={<CashflowComparison />} />
          <Route path="/versions" element={<Versions />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
