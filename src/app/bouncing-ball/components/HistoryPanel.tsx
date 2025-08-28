/**
 * 실행 이력 관리 패널
 */

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { History, Trash2, Download, Upload, BarChart3, X } from 'lucide-react';
import type { RunRecord, ChartOptions } from '@/types/simulation.types';
import { DateFormatter } from '@/utils/format';
import { Formatter } from '@/utils/physics';

// 차트 컴포넌트를 동적 import로 처리하여 번들 크기 최적화
const CompareChart = dynamic(() => import('./CompareChart'), {
  loading: () => (
    <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg">
      <div className="text-center">
        <div className="loading-spinner mx-auto mb-2"></div>
        <p className="text-sm text-gray-500">차트를 로딩 중...</p>
      </div>
    </div>
  ),
  ssr: false,
});

interface HistoryPanelProps {
  /** 실행 이력 */
  history: RunRecord[];
  /** 로딩 상태 */
  isLoading: boolean;
  /** 레코드 삭제 콜백 */
  onDeleteRecord: (id: string) => void;
  /** 여러 레코드 삭제 콜백 */
  onDeleteRecords: (ids: string[]) => void;
  /** 모든 이력 삭제 콜백 */
  onClearHistory: () => void;
  /** 이력 내보내기 콜백 */
  onExportHistory: () => void;
  /** 이력 가져오기 콜백 */
  onImportHistory: (file: File) => Promise<void>;
  /** 사용자 정의 클래스명 */
  className?: string;
}

/**
 * 실행 이력 관리 패널
 */
export const HistoryPanel = ({
  history,
  isLoading,
  onDeleteRecord,
  onDeleteRecords,
  onClearHistory,
  onExportHistory,
  onImportHistory,
  className,
}: HistoryPanelProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedRecords, setSelectedRecords] = useState<string[]>([]);
  const [showCompareChart, setShowCompareChart] = useState(false);
  const [chartOptions, setChartOptions] = useState<ChartOptions>({
    type: 'position',
    units: { position: 'm', velocity: 'm/s', time: 's' },
    showLegend: true,
    showGrid: true,
    showTooltip: true,
  });

  /**
   * 파일 입력 핸들러
   */
  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImportHistory(file).catch((error) => {
        console.error('파일 가져오기 실패:', error);
        alert('파일을 가져오는 중 오류가 발생했습니다.');
      });
    }
    // 입력 초기화
    event.target.value = '';
  };

  /**
   * 레코드 선택 토글
   */
  const toggleRecordSelection = (id: string) => {
    setSelectedRecords((prev) =>
      prev.includes(id)
        ? prev.filter((recordId) => recordId !== id)
        : [...prev, id]
    );
  };

  /**
   * 모든 레코드 선택/해제
   */
  const toggleSelectAll = () => {
    if (selectedRecords.length === history.length) {
      setSelectedRecords([]);
    } else {
      setSelectedRecords(history.map((record) => record.id));
    }
  };

  /**
   * 선택된 레코드들로 비교 차트 표시
   */
  const showCompareForSelected = () => {
    if (selectedRecords.length > 0) {
      setShowCompareChart(true);
    }
  };

  /**
   * 비교할 레코드들 필터링
   */
  const selectedRecordData = history.filter((record) =>
    selectedRecords.includes(record.id)
  );

  if (isLoading) {
    return (
      <div
        className={`bg-white border border-gray-200 rounded-lg shadow-sm p-4 ${className}`}
      >
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-4 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-white border border-gray-200 rounded-lg shadow-sm ${className}`}
    >
      {/* 헤더 */}
      <div
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center space-x-2">
          <History className="w-5 h-5 text-gray-600" />
          <h3 className="text-lg font-semibold text-gray-800">실행 이력</h3>
          <span className="text-sm text-gray-500">({history.length}개)</span>
        </div>
        <div className="flex items-center space-x-2">
          {history.length > 0 && (
            <>
              {/* 내보내기/가져오기 버튼 */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onExportHistory();
                }}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
                title="이력 내보내기"
              >
                <Download className="w-4 h-4" />
              </button>

              <label
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors cursor-pointer"
                title="이력 가져오기"
              >
                <Upload className="w-4 h-4" />
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileImport}
                  className="hidden"
                />
              </label>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm('모든 이력을 삭제하시겠습니까?')) {
                    onClearHistory();
                  }
                }}
                className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                title="모든 이력 삭제"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}

          <div
            className={`transition-transform duration-200 ${
              isExpanded ? 'rotate-180' : ''
            }`}
          >
            <svg
              className="w-5 h-5 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* 이력 목록 */}
      {isExpanded && (
        <div className="border-t border-gray-200">
          {history.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              <History className="w-12 h-12 mx-auto mb-2 text-gray-300" />
              <p>아직 실행된 시뮬레이션이 없습니다.</p>
            </div>
          ) : (
            <div className="p-4 space-y-4">
              {/* 선택 및 비교 컨트롤 */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={
                      selectedRecords.length === history.length &&
                      history.length > 0
                    }
                    onChange={toggleSelectAll}
                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-600">
                    {selectedRecords.length > 0
                      ? `${selectedRecords.length}개 선택됨`
                      : '전체 선택'}
                  </span>
                </div>

                {selectedRecords.length > 0 && (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={showCompareForSelected}
                      disabled={selectedRecords.length === 0}
                      className="inline-flex items-center px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition-colors disabled:opacity-50"
                    >
                      <BarChart3 className="w-4 h-4 mr-1" />
                      비교하기
                    </button>

                    <button
                      onClick={() => {
                        if (
                          confirm(
                            `선택된 ${selectedRecords.length}개 항목을 삭제하시겠습니까?`
                          )
                        ) {
                          onDeleteRecords(selectedRecords);
                          setSelectedRecords([]);
                        }
                      }}
                      className="inline-flex items-center px-3 py-1 text-sm bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition-colors"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      삭제
                    </button>
                  </div>
                )}
              </div>

              {/* 이력 목록 */}
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {history.map((record) => (
                  <div
                    key={record.id}
                    className={`p-3 border rounded-lg transition-colors ${
                      selectedRecords.includes(record.id)
                        ? 'border-blue-300 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <input
                        type="checkbox"
                        checked={selectedRecords.includes(record.id)}
                        onChange={() => toggleRecordSelection(record.id)}
                        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 mt-0.5"
                      />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-sm font-medium text-gray-900">
                            {DateFormatter.toKoreanDateTime(record.timestamp)}
                          </h4>
                          <button
                            onClick={() => {
                              if (confirm('이 항목을 삭제하시겠습니까?')) {
                                onDeleteRecord(record.id);
                              }
                            }}
                            className="text-red-500 hover:text-red-700 p-1 rounded transition-colors"
                            title="삭제"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs text-gray-600">
                          <div>
                            <span className="font-medium">높이:</span>{' '}
                            {Formatter.position(record.params.h0)}
                          </div>
                          <div>
                            <span className="font-medium">중력:</span>{' '}
                            {Formatter.acceleration(record.params.g)}
                          </div>
                          <div>
                            <span className="font-medium">반발:</span>{' '}
                            {record.params.e.toFixed(2)}
                          </div>
                          <div>
                            <span className="font-medium">시간:</span>{' '}
                            {Formatter.time(record.summary.totalTime)}
                          </div>
                        </div>

                        <div className="mt-2 text-xs text-gray-500">
                          최대속도:{' '}
                          {Formatter.velocity(record.summary.maxVelocity)} |
                          충돌: {record.summary.bounceCount}회 | 데이터:{' '}
                          {record.data.length}개 포인트
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 비교 차트 모달 */}
      {showCompareChart && selectedRecordData.length > 0 && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold">실험 결과 비교</h3>
              <button
                onClick={() => setShowCompareChart(false)}
                className="text-gray-500 hover:text-gray-700 p-1 rounded transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-4">
              {/* 차트 옵션 */}
              <div className="mb-4 flex flex-wrap gap-4 items-center">
                <select
                  value={chartOptions.type}
                  onChange={(e) =>
                    setChartOptions((prev) => ({
                      ...prev,
                      type: e.target.value as ChartOptions['type'],
                    }))
                  }
                  className="px-3 py-1 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="position">위치-시간</option>
                  <option value="velocity">속도-시간</option>
                  <option value="acceleration">가속도-시간</option>
                  <option value="energy">에너지-시간</option>
                </select>

                <label className="flex items-center space-x-2 text-sm">
                  <input
                    type="checkbox"
                    checked={chartOptions.showGrid}
                    onChange={(e) =>
                      setChartOptions((prev) => ({
                        ...prev,
                        showGrid: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span>그리드</span>
                </label>

                <label className="flex items-center space-x-2 text-sm">
                  <input
                    type="checkbox"
                    checked={chartOptions.showLegend}
                    onChange={(e) =>
                      setChartOptions((prev) => ({
                        ...prev,
                        showLegend: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span>범례</span>
                </label>
              </div>

              {/* 차트 */}
              <CompareChart
                records={selectedRecordData}
                options={chartOptions}
                height={500}
                className="w-full"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
