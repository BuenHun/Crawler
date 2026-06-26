/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { ScrapedItem, DashboardStats, CrawlRunLog } from '../types.js';
import {
  Layers,
  TrendingUp,
  Star,
  CheckCircle2,
  XCircle,
  Package,
  Activity,
  Award
} from 'lucide-react';

interface OverviewProps {
  stats: DashboardStats;
  items: ScrapedItem[];
  logs: CrawlRunLog[];
}

export default function Overview({ stats, items, logs }: OverviewProps) {
  // 1. Process Time-Series Data: Group items by Run ID
  // To make a clean time-series, let's group all items by run, sort runs chronologically,
  // and compute the average price and total items for each run.
  const runGroups = items.reduce((acc, item) => {
    if (!acc[item.runId]) {
      acc[item.runId] = {
        runId: item.runId,
        timestamp: item.collectedAt,
        pricesSum: 0,
        count: 0
      };
    }
    acc[item.runId].pricesSum += item.price;
    acc[item.runId].count += 1;
    return acc;
  }, {} as Record<string, { runId: string; timestamp: string; pricesSum: number; count: number }>);

  const timeSeriesData = Object.values(runGroups)
    .map(g => {
      const date = new Date(g.timestamp);
      const timeStr = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
      return {
        runId: g.runId,
        label: timeStr,
        averagePrice: Math.round(g.pricesSum / g.count),
        itemCount: g.count,
        rawTimestamp: g.timestamp
      };
    })
    .sort((a, b) => a.rawTimestamp.localeCompare(b.rawTimestamp));

  // 2. Category Distribution Data
  const categoryGroups = items.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const categoryData = Object.entries(categoryGroups).map(([name, value]) => ({
    name,
    count: value
  }));

  // 3. Rating Distribution Data
  const ratingBuckets = {
    '4.5 이상 (최우수)': 0,
    '4.0 ~ 4.4 (우수)': 0,
    '3.5 ~ 3.9 (보통)': 0,
    '3.5 미만 (미흡)': 0
  };

  items.forEach(item => {
    if (item.rating >= 4.5) ratingBuckets['4.5 이상 (최우수)']++;
    else if (item.rating >= 4.0) ratingBuckets['4.0 ~ 4.4 (우수)']++;
    else if (item.rating >= 3.5) ratingBuckets['3.5 ~ 3.9 (보통)']++;
    else ratingBuckets['3.5 미만 (미흡)']++;
  });

  const ratingData = Object.entries(ratingBuckets).map(([name, count]) => ({
    name,
    count
  }));

  // Helper formatter
  const formatPrice = (value: number) => `₩${value.toLocaleString()}`;

  return (
    <div className="space-y-8" id="overview-container">
      {/* KPI Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Count */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-5 backdrop-blur-md flex items-center space-x-4 hover:border-white/20 hover:scale-[1.01] transition-all duration-300" id="stat-total-count">
          <div className="p-3 bg-white/5 border border-white/10 rounded-xl text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">누적 수집 데이터</p>
            <h3 className="text-2xl font-light text-white font-mono mt-1">{stats.totalCount.toLocaleString()}<span className="text-xs ml-0.5 text-slate-400">건</span></h3>
            <p className="text-3xs text-slate-500 mt-0.5">중복 제거 완료</p>
          </div>
        </div>

        {/* Average Price */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-5 backdrop-blur-md flex items-center space-x-4 hover:border-white/20 hover:scale-[1.01] transition-all duration-300" id="stat-avg-price">
          <div className="p-3 bg-white/5 border border-white/10 rounded-xl text-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.2)]">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">평균 수집 가격</p>
            <h3 className="text-xl font-light text-emerald-400 font-mono mt-1">{formatPrice(stats.averagePrice)}</h3>
            <p className="text-3xs text-slate-500 mt-0.5">이상치 보정 반영됨</p>
          </div>
        </div>

        {/* Average Rating */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-5 backdrop-blur-md flex items-center space-x-4 hover:border-white/20 hover:scale-[1.01] transition-all duration-300" id="stat-avg-rating">
          <div className="p-3 bg-white/5 border border-white/10 rounded-xl text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
            <Star className="w-6 h-6 fill-amber-400 text-amber-400" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">전체 평균 평점</p>
            <h3 className="text-2xl font-light text-amber-400 font-mono mt-1">★ {stats.averageRating.toFixed(2)}</h3>
            <p className="text-3xs text-slate-500 mt-0.5">5.0 만점 기준</p>
          </div>
        </div>

        {/* Top Rated Item */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-5 backdrop-blur-md flex items-center space-x-4 hover:border-white/20 hover:scale-[1.01] transition-all duration-300 lg:col-span-1" id="stat-top-item">
          <div className="p-3 bg-white/5 border border-white/10 rounded-xl text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
            <Award className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">최고 평점 상품</p>
            <h3 className="text-xs font-semibold text-white truncate mt-1">
              {stats.topRatedItem ? stats.topRatedItem.name : '없음'}
            </h3>
            <p className="text-xs text-indigo-400 font-mono mt-0.5">
              {stats.topRatedItem ? `★ ${stats.topRatedItem.rating.toFixed(1)} (${stats.topRatedItem.reviewsCount}개)` : '-'}
            </p>
          </div>
        </div>

        {/* Last Run Success */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-5 backdrop-blur-md flex items-center space-x-4 hover:border-white/20 hover:scale-[1.01] transition-all duration-300" id="stat-last-status">
          <div className={`p-3 bg-white/5 border border-white/10 rounded-xl ${stats.lastRunSuccess ? 'text-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.2)]' : 'text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.2)]'}`}>
            {stats.lastRunSuccess ? <CheckCircle2 className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">최근 크롤링 결과</p>
            <h3 className={`text-lg font-light mt-1 font-mono ${stats.lastRunSuccess ? 'text-emerald-400' : 'text-rose-400'}`}>
              {stats.lastRunSuccess ? 'SUCCESS' : 'ERROR'}
            </h3>
            <p className="text-3xs text-slate-500 mt-0.5">총 수집 {stats.runsCount}회차</p>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Time Series Price and Data Count Line Chart */}
        <div className="bg-[#0C0D11] border border-white/5 rounded-2xl p-6 lg:col-span-2 space-y-4 relative overflow-hidden" id="chart-timeseries">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent"></div>
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
            <div>
              <h3 className="text-sm font-bold tracking-widest uppercase text-white">시간에 따른 가격 및 수집량 추이</h3>
              <p className="text-xs text-slate-500 mt-1">회차별 평균 상품 금액과 수집 수량의 변동 선형 차트 (시계열 분석)</p>
            </div>
            <div className="flex space-x-4 text-[10px] font-semibold tracking-wider uppercase">
              <span className="flex items-center text-slate-400">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 mr-1.5 shadow-[0_0_8px_rgba(99,102,241,0.5)]"></span>
                평균 가격 (좌축)
              </span>
              <span className="flex items-center text-slate-400">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 mr-1.5 shadow-[0_0_8px_rgba(52,211,153,0.5)]"></span>
                수집량 (우축)
              </span>
            </div>
          </div>

          <div className="h-80">
            {timeSeriesData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeSeriesData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="label" stroke="#4b5563" fontSize={11} tickLine={false} />
                  <YAxis yAxisId="left" stroke="#6366f1" fontSize={11} tickFormatter={(v) => `₩${(v / 1000).toLocaleString()}k`} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" stroke="#10b981" fontSize={11} tickFormatter={(v) => `${v}개`} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#0C0D11', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.5)' }}
                    itemStyle={{ color: '#fff' }}
                    labelStyle={{ color: '#9ca3af', fontWeight: 'bold' }}
                    formatter={(value: any, name: any) => {
                      if (name === 'averagePrice') return [formatPrice(value), '평균 상품 가격'];
                      if (name === 'itemCount') return [`${value}개`, '총 수집 수량'];
                      return [value, name];
                    }}
                  />
                  <Line yAxisId="left" type="monotone" dataKey="averagePrice" stroke="#6366f1" strokeWidth={3} dot={{ r: 4, stroke: '#6366f1', strokeWidth: 2, fill: '#050506' }} activeDot={{ r: 6 }} name="averagePrice" />
                  <Line yAxisId="right" type="monotone" dataKey="itemCount" stroke="#10b981" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 4, stroke: '#10b981', fill: '#050506' }} name="itemCount" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 bg-white/5 border border-white/5 rounded-2xl">
                <Activity className="w-10 h-10 mb-2 stroke-1 text-slate-600 animate-pulse" />
                <p className="text-sm font-semibold text-slate-400">수집 시계열 정보가 없습니다.</p>
                <p className="text-xs text-slate-500 mt-1">상단의 크롤러를 작동시켜 첫 이력을 생성해 보세요.</p>
              </div>
            )}
          </div>
        </div>

        {/* Category Breakdown Bar Chart */}
        <div className="bg-[#0C0D11] border border-white/5 rounded-2xl p-6 space-y-4 relative overflow-hidden" id="chart-categories">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent"></div>
          <div>
            <h3 className="text-sm font-bold tracking-widest uppercase text-white">카테고리별 상품 분포</h3>
            <p className="text-xs text-slate-500 mt-1">수집된 전체 상품의 분류 분포 비율</p>
          </div>
          <div className="h-80">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} layout="vertical" margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.04)" />
                  <XAxis type="number" stroke="#4b5563" fontSize={11} tickLine={false} />
                  <YAxis type="category" dataKey="name" stroke="#9ca3af" fontSize={11} tickLine={false} width={80} />
                  <Tooltip
                    contentStyle={{ background: '#0C0D11', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff' }}
                    labelStyle={{ color: '#9ca3af', fontWeight: 'bold' }}
                    formatter={(value) => [`${value}개`, '보유 상품 수']}
                  />
                  <Bar dataKey="count" fill="#4f46e5" radius={[0, 8, 8, 0]} barSize={24} className="shadow-[0_0_15px_rgba(79,70,229,0.4)]" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 bg-white/5 border border-white/5 rounded-2xl">
                <Layers className="w-10 h-10 mb-2 stroke-1 text-slate-600 animate-pulse" />
                <p className="text-sm font-semibold text-slate-400">카테고리 정보가 없습니다.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Distribution - Ratings */}
      <div className="bg-[#0C0D11] border border-white/5 rounded-2xl p-6 space-y-4 relative overflow-hidden" id="chart-ratings">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent"></div>
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-sm font-bold tracking-widest uppercase text-white">수집 상품의 평점 분포</h3>
            <p className="text-xs text-slate-500 mt-1">평점 등급별 상품 수량 분포 현황</p>
          </div>
        </div>
        <div className="h-64">
          {items.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ratingData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="name" stroke="#4b5563" fontSize={11} tickLine={false} />
                <YAxis stroke="#4b5563" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#0C0D11', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                  labelStyle={{ color: '#9ca3af', fontWeight: 'bold' }}
                  formatter={(value) => [`${value}개`, '상품 수']}
                />
                <Bar dataKey="count" fill="#f59e0b" radius={[8, 8, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-500 bg-white/5 border border-white/5 rounded-2xl">
              <Star className="w-10 h-10 mr-2 stroke-1 text-slate-600 animate-pulse" />
              <p className="text-sm font-semibold text-slate-400">데이터 평점 분석 정보가 구성되지 않았습니다.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
