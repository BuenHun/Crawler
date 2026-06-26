/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CrawlRunLog } from '../types.js';
import {
  Terminal,
  CheckCircle2,
  XCircle,
  Calendar,
  Clock,
  ChevronDown,
  ChevronUp,
  Database,
  Info,
  AlertTriangle
} from 'lucide-react';

interface LogViewerProps {
  logs: CrawlRunLog[];
}

export default function LogViewer({ logs }: LogViewerProps) {
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedLogId(expandedLogId === id ? null : id);
  };

  const getDuration = (start: string, end: string) => {
    const diff = new Date(end).getTime() - new Date(start).getTime();
    return `${(diff / 1000).toFixed(2)}초`;
  };

  return (
    <div className="space-y-6" id="log-viewer-container">
      {/* Top Description bar */}
      <div className="bg-white p-6 rounded-3xl border border-zinc-100 shadow-sm">
        <h3 className="text-lg font-semibold text-zinc-800">크롤러 시스템 실행 통계 및 이력</h3>
        <p className="text-xs text-zinc-500">
          시스템 백그라운드 스케줄러 및 수동 실행을 포함한 모든 수집 내역과 로깅 및 에러 트래킹 리포트입니다.
        </p>
      </div>

      {/* Logs List Table */}
      <div className="bg-white rounded-3xl border border-zinc-100 shadow-sm overflow-hidden" id="logs-list-wrapper">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" id="logs-history-table">
            <thead>
              <tr className="border-b border-zinc-100 bg-zinc-50/50 text-zinc-600 text-2xs font-semibold uppercase tracking-wider">
                <th className="py-3.5 px-5 w-[10%]">상태</th>
                <th className="py-3.5 px-4 w-[25%]">수집기 정보</th>
                <th className="py-3.5 px-4 w-[25%]">실행 시간</th>
                <th className="py-3.5 px-4 w-[12%]">소요 시간</th>
                <th className="py-3.5 px-4 w-[13%]">수집 결과</th>
                <th className="py-3.5 px-5 w-[15%] text-right">세부 로그</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-xs text-zinc-700">
              {logs.length > 0 ? (
                logs.map((log) => {
                  const isExpanded = expandedLogId === log.id;
                  const isSuccess = log.status === 'SUCCESS';
                  
                  return (
                    <React.Fragment key={log.id}>
                      {/* Base Row */}
                      <tr
                        className={`hover:bg-zinc-50/50 transition-colors cursor-pointer ${isExpanded ? 'bg-zinc-50/30' : ''}`}
                        onClick={() => toggleExpand(log.id)}
                        id={`log-row-${log.id}`}
                      >
                        <td className="py-4 px-5">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-3xs font-bold ${
                            isSuccess ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}>
                            {isSuccess ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                성공
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3.5 h-3.5" />
                                실패
                              </>
                            )}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-semibold text-zinc-800">{log.configName}</div>
                          <div className="text-3xs text-zinc-400 font-mono">ID: {log.configId}</div>
                        </td>
                        <td className="py-4 px-4 text-zinc-500 text-2xs font-mono">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                            {new Date(log.startedAt).toLocaleString()}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-zinc-500 font-mono text-2xs">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-zinc-400" />
                            {getDuration(log.startedAt, log.endedAt)}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <span className={`font-semibold ${isSuccess ? 'text-indigo-600' : 'text-rose-500'}`}>
                            {isSuccess ? `${log.itemsCount}개 완료` : '0개 (수집 오류)'}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpand(log.id);
                            }}
                            className="text-zinc-400 hover:text-zinc-600 inline-flex items-center gap-0.5 font-medium"
                            id={`btn-expand-log-${log.id}`}
                          >
                            {isExpanded ? (
                              <>
                                닫기 <ChevronUp className="w-4 h-4" />
                              </>
                            ) : (
                              <>
                                보기 <ChevronDown className="w-4 h-4" />
                              </>
                            )}
                          </button>
                        </td>
                      </tr>

                      {/* Expandable Log Details */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={6} className="bg-zinc-950 p-5 border-y border-zinc-800">
                            <div className="space-y-3.5 font-mono text-2xs text-zinc-300">
                              <div className="flex justify-between items-center text-zinc-500 border-b border-zinc-800 pb-2 mb-2">
                                <span className="flex items-center gap-1.5">
                                  <Terminal className="w-4 h-4 text-emerald-500" />
                                  수집 로그 콘솔 뷰어 (CRAWL_ID: {log.id})
                                </span>
                                <span>종료 시각: {new Date(log.endedAt).toLocaleTimeString()}</span>
                              </div>

                              <div className="bg-zinc-900/40 p-4 rounded-xl border border-zinc-800 space-y-1.5 leading-relaxed overflow-y-auto max-h-80 select-text">
                                {log.logs && log.logs.length > 0 ? (
                                  log.logs.map((line, idx) => {
                                    let lineClass = 'text-zinc-300';
                                    if (line.includes('[SUCCESS]')) lineClass = 'text-emerald-400';
                                    if (line.includes('[ERROR]')) lineClass = 'text-rose-400 font-semibold';
                                    if (line.includes('[WARNING]')) lineClass = 'text-amber-400';
                                    if (line.includes('[INFO]')) lineClass = 'text-blue-300';
                                    if (line.includes('[DEDUPLICATE]')) lineClass = 'text-indigo-300';

                                    return (
                                      <div key={idx} className={lineClass}>
                                        {line}
                                      </div>
                                    );
                                  })
                                ) : (
                                  <div className="text-zinc-500 text-center py-4">
                                    기록된 로그 문자열이 비어 있습니다.
                                  </div>
                                )}
                              </div>

                              {/* Error Summary box if FAILED */}
                              {!isSuccess && (
                                <div className="p-3 bg-rose-950/40 border border-rose-900/50 rounded-xl text-rose-300 flex items-start gap-2">
                                  <AlertTriangle className="w-4.5 h-4.5 text-rose-500 shrink-0 mt-0.5" />
                                  <div>
                                    <div className="font-semibold">오류 요약 (Error Summary)</div>
                                    <div className="text-3xs text-rose-400 mt-0.5">{log.message}</div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-400">
                    <div className="flex flex-col items-center justify-center">
                      <Database className="w-8 h-8 text-zinc-300 mb-2 stroke-1" />
                      <p className="font-medium">기록된 크롤러 작업 로그가 존재하지 않습니다.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="py-3.5 px-5 border-t border-zinc-100 bg-zinc-50/50 text-2xs text-zinc-500 font-medium">
          총 {logs.length}개의 실행 세션 추적됨
        </div>
      </div>
    </div>
  );
}
