/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  BookOpen,
  Terminal,
  Database,
  RefreshCw,
  Cpu,
  CheckCircle2,
  Lock,
  Layers,
  ArrowRight
} from 'lucide-react';

export default function ReadmeView() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto" id="readme-view-container">
      {/* Title */}
      <div className="bg-white p-6 rounded-3xl border border-zinc-100 shadow-sm space-y-2">
        <h3 className="text-xl font-bold text-zinc-800 flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-indigo-600" />
          웹 크롤러 및 데이터 대시보드 설명서 (README)
        </h3>
        <p className="text-xs text-zinc-500 leading-relaxed">
          이 어플리케이션은 대상 웹 도메인으로부터 데이터를 수집(Crawling)하여 정제 및 정형화한 후, 
          시계열 추이 분석 및 카테고리별 다각적 지표를 실시간으로 모니터링할 수 있는 **풀스택 데이터 수집 대시보드**입니다.
        </p>
      </div>

      {/* Main Architecture Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Core module description */}
        <div className="bg-white p-5 rounded-2xl border border-zinc-100 space-y-3">
          <div className="flex items-center gap-1.5 text-zinc-800 font-semibold text-sm">
            <Cpu className="w-5 h-5 text-indigo-600" />
            1. 웹 크롤러 아키텍처
          </div>
          <ul className="text-3xs text-zinc-500 space-y-2 list-disc pl-4 leading-relaxed">
            <li>
              <strong>HTML 정적 파싱:</strong> Cheerio 라이브러리를 이용하여 고속 무중단 HTML DOM 로드 및 매핑 구조를 통해 상품명, 가격, 평점 등의 6가지 핵심 필드를 안전하게 추출합니다.
            </li>
            <li>
              <strong>에러 복구 (Retry) 및 지연:</strong> 네트워크 지연이나 타겟 웹서버의 차단 정책에 대처하고자 지정한 횟수만큼 재시도를 지원하며, 요청 간 지연 딜레이(Delay Ms)를 주어 타겟 서버 과부하를 원천 차단합니다.
            </li>
            <li>
              <strong>안전성 검증:</strong> Robots.txt 규격을 파싱하여 크롤링 비허용 구역 접근 여부를 사전에 자가 진단합니다.
            </li>
          </ul>
        </div>

        {/* Data clean / persistence description */}
        <div className="bg-white p-5 rounded-2xl border border-zinc-100 space-y-3">
          <div className="flex items-center gap-1.5 text-zinc-800 font-semibold text-sm">
            <Database className="w-5 h-5 text-indigo-600" />
            2. 데이터 정제 및 영구 저장소
          </div>
          <ul className="text-3xs text-zinc-500 space-y-2 list-disc pl-4 leading-relaxed">
            <li>
              <strong>이상치 및 결측치 보정:</strong> 가격 필드 내 ₩, $, 쉼표 등 특수기호 스트립 연산 및 문자열 가격을 완전 정수 타입으로 파싱하며, 평점과 리뷰 필드의 이상치 범위 이탈건을 자동으로 클리닝합니다.
            </li>
            <li>
              <strong>중복 제거 (Deduplication):</strong> 동일 수집 사이클 내에서 이름과 가격이 100% 겹치는 노이즈 상품들에 대한 실시간 해시 중복 제거를 진행합니다.
            </li>
            <li>
              <strong>이력 추적 영구 보관:</strong> 로컬 JSON 파일 데이터베이스(<code>crawler_db.json</code>)를 구축하여, 컨테이너 리부트 시에도 전체 수집 이력과 시계열 분석 그래프를 지속 보존합니다.
            </li>
          </ul>
        </div>
      </div>

      {/* Project Structure and Execution */}
      <div className="bg-white p-6 rounded-3xl border border-zinc-100 shadow-sm space-y-4">
        <h4 className="text-sm font-semibold text-zinc-800 flex items-center gap-1.5 border-b border-zinc-100 pb-2">
          <Terminal className="w-4.5 h-4.5 text-zinc-600" />
          3. 프로젝트 구조 및 파일 구성
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono text-zinc-600">
          <div className="space-y-1 bg-zinc-50 p-4 rounded-xl border border-zinc-150">
            <div className="font-semibold text-zinc-800 mb-1">📁 백엔드 (Server)</div>
            <div>• <span className="text-indigo-600">/server.ts</span> - API 엔드포인트 및 크롤러 백그라운드 스케줄러</div>
            <div>• <span className="text-indigo-600">/server/db.ts</span> - 이력 및 초기 이력 시뮬레이션 데이터 빌더</div>
            <div>• <span className="text-indigo-600">/server/scraper.ts</span> - Cheerio 파싱 및 데이터 정제 정수 추출 모듈</div>
            <div>• <span className="text-indigo-600">/crawler_db.json</span> - 로컬 디스크 데이터 영구 저장소</div>
          </div>

          <div className="space-y-1 bg-zinc-50 p-4 rounded-xl border border-zinc-150">
            <div className="font-semibold text-zinc-800 mb-1">📁 프론트엔드 (Client)</div>
            <div>• <span className="text-indigo-600">/src/App.tsx</span> - 핵심 상태 허브 및 탭 컨트롤, 리스너</div>
            <div>• <span className="text-indigo-600">/src/types.ts</span> - 수집 인터페이스 정의 파일</div>
            <div>• <span className="text-indigo-600">/src/components/Overview.tsx</span> - 차트 및 KPI 지표 시각화</div>
            <div>• <span className="text-indigo-600">/src/components/DataTable.tsx</span> - 필터링 및 다운로드 그리드</div>
            <div>• <span className="text-indigo-600">/src/components/ScraperManager.tsx</span> - 셀렉터 조작 및 콘솔</div>
          </div>
        </div>
      </div>

      {/* Operation Manual */}
      <div className="bg-white p-6 rounded-3xl border border-zinc-100 shadow-sm space-y-4">
        <h4 className="text-sm font-semibold text-zinc-800 flex items-center gap-1.5 border-b border-zinc-100 pb-2">
          <Layers className="w-4.5 h-4.5 text-zinc-600" />
          4. 주요 기능 사용 가이드 (How to Test)
        </h4>

        <div className="space-y-4 text-xs text-zinc-600 leading-relaxed">
          <div className="flex gap-3">
            <div className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">1</div>
            <div>
              <p className="font-semibold text-zinc-800">내장 샌드박스 크롤링 즉시 동작 테스트</p>
              <p className="text-zinc-500 text-3xs mt-0.5">
                <strong>[크롤러 설정]</strong> 탭으로 이동하여 <strong>"샌드박스 몰 - 전자제품 카테고리"</strong> 또는 리빙용품 수집기 오른쪽에 있는 <span className="text-emerald-600 font-bold">수집 실행 (Play)</span> 버튼을 클릭합니다. 
                오른쪽에 검은색 콘솔 터미널창이 뜨면서 실시간으로 HTML 문서를 다운로드받고 파싱하여, 중복을 제거한 후 저장소로 주입하는 로그 스트림을 실시간 시각적 효과로 확인할 수 있습니다.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">2</div>
            <div>
              <p className="font-semibold text-zinc-800">이력 추적 및 시계열 분석 차트 확인</p>
              <p className="text-zinc-500 text-3xs mt-0.5">
                수동 또는 자동 주기에 따라 수집을 마치면, <strong>[대시보드 홈]</strong> 탭의 선형 꺾은선 그래프에 새로운 시각적 이력 데이터 포인트가 실시간 생성되며, 회차별 평균 상품 가격과 수집 수량이 대조 분석 처리됩니다.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">3</div>
            <div>
              <p className="font-semibold text-zinc-800">이상치 정제 및 중복 청소 구동</p>
              <p className="text-zinc-500 text-3xs mt-0.5">
                <strong>[수집 데이터 조회]</strong> 탭의 상단에 배치된 <strong>"결측치/이상치 정제"</strong> 버튼을 클릭하면, 서버 측의 정제 파이프라인이 즉각 호출되어 음수 가격이나 평점 이탈 등 비정상 항목을 필터링하고 보고합니다.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">4</div>
            <div>
              <p className="font-semibold text-zinc-800">시뮬레이터 상태 완전 초기화</p>
              <p className="text-zinc-500 text-3xs mt-0.5">
                화면 우측 하단의 <strong>[DB 초기화]</strong> 액션을 클릭하면, 데이터베이스를 5일 전으로 회귀시켜 다량의 과거 수집이력을 원상 복구합니다. 차트 및 정렬 데이터를 손쉽게 원시 상태부터 자유롭게 테스트하기 매우 적합합니다.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
