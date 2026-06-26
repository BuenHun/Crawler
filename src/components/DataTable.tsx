/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { ScrapedItem } from '../types.js';
import {
  Search,
  ArrowUpDown,
  Download,
  Trash2,
  Calendar,
  Layers,
  Filter,
  DollarSign,
  Star,
  RefreshCw
} from 'lucide-react';

interface DataTableProps {
  items: ScrapedItem[];
  onCleanData: () => Promise<void>;
  isCleaning: boolean;
  cleanResult: { success: boolean; removedCount: number; message: string } | null;
}

export default function DataTable({ items, onCleanData, isCleaning, cleanResult }: DataTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState<number | ''>('');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortField, setSortField] = useState<keyof ScrapedItem>('collectedAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Get unique categories for filter dropdown
  const categories = useMemo(() => {
    const list = new Set(items.map(item => item.category));
    return ['All', ...Array.from(list)];
  }, [items]);

  // Handle Sort Toggle
  const handleSort = (field: keyof ScrapedItem) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc'); // default high-to-low on change
    }
  };

  // Filtered and Sorted Data
  const filteredSortedItems = useMemo(() => {
    let result = [...items];

    // Search text filter
    if (searchTerm.trim() !== '') {
      const keyword = searchTerm.toLowerCase();
      result = result.filter(
        item =>
          item.name.toLowerCase().includes(keyword) ||
          item.category.toLowerCase().includes(keyword)
      );
    }

    // Category filter
    if (selectedCategory !== 'All') {
      result = result.filter(
        item => item.category.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    // Max Price filter
    if (maxPrice !== '') {
      result = result.filter(item => item.price <= maxPrice);
    }

    // Min Rating filter
    if (minRating > 0) {
      result = result.filter(item => item.rating >= minRating);
    }

    // Sorting
    result.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      if (typeof aVal === 'string') {
        aVal = (aVal as string).toLowerCase();
        bVal = (bVal as string).toLowerCase();
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [items, searchTerm, selectedCategory, maxPrice, minRating, sortField, sortDirection]);

  // Export to CSV Function
  const exportToCSV = () => {
    if (filteredSortedItems.length === 0) return;

    // CSV headers
    const headers = ['수집 ID', '카테고리', '상품명', '가격(원)', '평점', '리뷰 수', '등록일', '수집일시', '출처 URL'];
    
    // CSV rows
    const rows = filteredSortedItems.map(item => [
      item.id,
      item.category,
      `"${item.name.replace(/"/g, '""')}"`, // escape quotes for CSV safely
      item.price,
      item.rating,
      item.reviewsCount,
      item.registeredAt,
      item.collectedAt,
      item.sourceUrl
    ]);

    // Construct CSV file string
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `scraped_data_export_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6" id="data-table-container">
      {/* Control Actions / Filters Panel */}
      <div className="bg-white p-6 rounded-3xl border border-zinc-100 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h3 className="text-lg font-semibold text-zinc-800">수집 원본 데이터 조회</h3>
            <p className="text-xs text-zinc-500">실시간으로 수집 가공된 원시 데이터를 검색, 정렬 및 CSV 형태로 추출할 수 있습니다.</p>
          </div>

          <div className="flex flex-wrap gap-2.5 w-full md:w-auto">
            {/* Clean Data Action */}
            <button
              onClick={onCleanData}
              disabled={isCleaning}
              className="px-4 py-2 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl hover:bg-rose-100 transition-all text-xs font-medium flex items-center gap-1.5 disabled:opacity-50 w-full sm:w-auto justify-center"
              title="결측치 및 극단적 이상치 정제"
              id="btn-clean-data"
            >
              <Trash2 className="w-4 h-4" />
              {isCleaning ? '정제 중...' : '결측치/이상치 정제'}
            </button>

            {/* CSV Export Action */}
            <button
              onClick={exportToCSV}
              disabled={filteredSortedItems.length === 0}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all text-xs font-medium flex items-center gap-1.5 disabled:opacity-50 w-full sm:w-auto justify-center shadow-sm"
              id="btn-export-csv"
            >
              <Download className="w-4 h-4" />
              CSV 파일 내보내기
            </button>
          </div>
        </div>

        {/* Clean outcome notice */}
        {cleanResult && (
          <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
            <span className="font-semibold">✓ 정제 처리 결과:</span>
            <span>{cleanResult.message} ({cleanResult.removedCount}건 제거/보정됨)</span>
          </div>
        )}

        {/* Filters bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4.5 h-4.5 text-zinc-400" />
            <input
              type="text"
              placeholder="상품명 또는 카테고리 검색..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-zinc-700"
              id="input-search"
            />
          </div>

          {/* Category Dropdown */}
          <div className="relative">
            <Layers className="absolute left-3 top-2.5 w-4.5 h-4.5 text-zinc-400" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-zinc-700 appearance-none cursor-pointer"
              id="select-category-filter"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? '전체 카테고리' : cat}
                </option>
              ))}
            </select>
          </div>

          {/* Price Ceiling */}
          <div className="relative">
            <DollarSign className="absolute left-3 top-2.5 w-4.5 h-4.5 text-zinc-400" />
            <input
              type="number"
              placeholder="최대 가격 필터 (원)"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full pl-9 pr-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-zinc-700"
              id="input-price-filter"
            />
          </div>

          {/* Rating Floor */}
          <div className="relative">
            <Star className="absolute left-3 top-2.5 w-4.5 h-4.5 text-zinc-400" />
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="w-full pl-9 pr-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-zinc-700 appearance-none cursor-pointer"
              id="select-rating-filter"
            >
              <option value={0}>전체 평점 수집건</option>
              <option value={4.5}>★ 4.5 이상 (최우수)</option>
              <option value={4.0}>★ 4.0 이상 (우수)</option>
              <option value={3.5}>★ 3.5 이상 (보통)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Table View */}
      <div className="bg-white rounded-3xl border border-zinc-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" id="main-data-table">
            <thead>
              <tr className="border-b border-zinc-100 bg-zinc-50/50 text-zinc-600 text-2xs font-semibold uppercase tracking-wider">
                <th className="py-3.5 px-5">카테고리</th>
                <th className="py-3.5 px-4 cursor-pointer hover:bg-zinc-100 transition-colors" onClick={() => handleSort('name')}>
                  <div className="flex items-center gap-1">
                    상품명 <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
                  </div>
                </th>
                <th className="py-3.5 px-4 text-right cursor-pointer hover:bg-zinc-100 transition-colors" onClick={() => handleSort('price')}>
                  <div className="flex items-center justify-end gap-1">
                    가격(원) <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
                  </div>
                </th>
                <th className="py-3.5 px-4 cursor-pointer hover:bg-zinc-100 transition-colors" onClick={() => handleSort('rating')}>
                  <div className="flex items-center gap-1">
                    평점 <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
                  </div>
                </th>
                <th className="py-3.5 px-4 cursor-pointer hover:bg-zinc-100 transition-colors" onClick={() => handleSort('reviewsCount')}>
                  <div className="flex items-center gap-1">
                    리뷰 수 <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
                  </div>
                </th>
                <th className="py-3.5 px-4">등록일</th>
                <th className="py-3.5 px-5 cursor-pointer hover:bg-zinc-100 transition-colors" onClick={() => handleSort('collectedAt')}>
                  <div className="flex items-center gap-1">
                    수집 시간 <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-xs text-zinc-700">
              {filteredSortedItems.length > 0 ? (
                filteredSortedItems.map((item) => (
                  <tr key={item.id} className="hover:bg-zinc-50/70 transition-colors" id={`row-${item.id}`}>
                    <td className="py-3 px-5">
                      <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-3xs font-semibold rounded-full uppercase tracking-wider">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-zinc-900 max-w-[240px] truncate" title={item.name}>
                      {item.name}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-emerald-600">
                      ₩{item.price.toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 text-amber-500 font-medium">
                        <Star className="w-3.5 h-3.5 fill-amber-500" />
                        {item.rating.toFixed(1)}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-zinc-500 font-mono">
                      {item.reviewsCount.toLocaleString()}개
                    </td>
                    <td className="py-3 px-4 text-zinc-400 text-2xs">
                      {item.registeredAt}
                    </td>
                    <td className="py-3 px-5 text-zinc-500 text-2xs" title={item.collectedAt}>
                      {new Date(item.collectedAt).toLocaleDateString()} {new Date(item.collectedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-zinc-400">
                    <div className="flex flex-col items-center justify-center">
                      <Filter className="w-8 h-8 text-zinc-300 mb-2 stroke-1" />
                      <p className="font-medium text-sm">필터링 조건과 일치하는 데이터가 없습니다.</p>
                      <p className="text-2xs text-zinc-400 mt-1">검색어나 범위 슬라이더를 다시 조정해 보세요.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="py-3 px-5 border-t border-zinc-100 bg-zinc-50/50 flex justify-between items-center text-2xs text-zinc-500 font-medium">
          <span>
            총 <span className="font-semibold text-zinc-800">{filteredSortedItems.length}</span> / {items.length}개 상품 출력됨
          </span>
          <span>필터 및 정렬 상태 적용됨</span>
        </div>
      </div>
    </div>
  );
}
