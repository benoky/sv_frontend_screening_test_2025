/**
 * 실행 이력 조회/비교 모달 컴포넌트
 */

import { useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
  Calendar,
  Clock,
  Trash2,
  CheckSquare,
  Square,
  BarChart3,
} from 'lucide-react';
import { Button, Badge, cn } from 'voyage-design-system';
import { Modal } from './Modal';
import { Formatter } from '@/utils/physics';
import type { ChartOptions, RunRecord } from '@/types/simulation.types';

// 차트 컴포넌트를 동적 import로 처리
const CompareChart = dynamic(() => import('../CompareChart'), {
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

interface HistoryDialogProps {
  /** 모달 열기/닫기 상태 */
  open: boolean;
  /** 모달 닫기 콜백 */
  onClose: () => void;
  /** 이력 데이터 */
  history: RunRecord[];
  /** 이력 삭제 함수 */
  onDeleteRecord: (id: string) => void;
  /** 전체 이력 삭제 함수 */
  onClearHistory: () => void;
}

type ViewMode = 'list' | 'compare';

/**
 * 실행 이력 모달 컴포넌트
 * @param props - HistoryDialog props
 * @returns HistoryDialog 컴포넌트
 */
const HistoryDialog = ({
  open,
  onClose,
  history,
  onDeleteRecord,
  onClearHistory,
}: HistoryDialogProps) => {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedRecords, setSelectedRecords] = useState<Set<string>>(
    new Set()
  );
  const [chartOptions, setChartOptions] = useState<ChartOptions>({
    type: 'position',
    units: { position: 'm', velocity: 'm/s', time: 's' },
    showLegend: true,
    showGrid: true,
    showTooltip: true,
  });

  /**
   * 이력 목록 (최신순)
   */
  const historyList = useMemo(() => {
    return [...history].sort((a, b) => b.timestamp - a.timestamp);
  }, [history]);

  /**
   * 선택된 이력들
   */
  const selectedHistoryRecords = useMemo(() => {
    return historyList.filter((record) => selectedRecords.has(record.id));
  }, [historyList, selectedRecords]);

  /**
   * 이력 선택/해제 핸들러
   */
  const handleRecordSelection = useCallback((recordId: string) => {
    setSelectedRecords((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(recordId)) {
        newSet.delete(recordId);
      } else if (newSet.size < 10) {
        // 최대 10개만 선택 가능
        newSet.add(recordId);
      }
      return newSet;
    });
  }, []);

  /**
   * 모든 선택 해제
   */
  const handleClearSelection = useCallback(() => {
    setSelectedRecords(new Set());
  }, []);

  /**
   * 비교하기 버튼 클릭
   */
  const handleCompare = useCallback(() => {
    if (selectedRecords.size >= 2) {
      setViewMode('compare');
    }
  }, [selectedRecords.size]);

  /**
   * 목록으로 돌아가기
   */
  const handleBackToList = useCallback(() => {
    setViewMode('list');
  }, []);

  /**
   * 선택된 이력 삭제
   */
  const handleDeleteSelected = useCallback(() => {
    selectedRecords.forEach((id) => {
      onDeleteRecord(id);
    });
    setSelectedRecords(new Set());
  }, [selectedRecords, onDeleteRecord]);

  /**
   * 이력 목록 렌더링
   */
  const renderHistoryList = () => {
    if (historyList.length === 0) {
      return (
        <div className="text-center py-12">
          <p className="text-gray-500">실행 이력이 없습니다.</p>
          <p className="text-sm text-gray-400 mt-2">
            시뮬레이션을 실행하면 이력이 여기에 표시됩니다.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {historyList.map((record) => (
          <div
            key={record.id}
            className={cn(
              'border rounded-lg p-4 cursor-pointer transition-all',
              selectedRecords.has(record.id)
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            )}
            onClick={() => handleRecordSelection(record.id)}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                {/* 선택 체크박스 */}
                <div
                  className="flex-shrink-0 mr-6"
                  style={{ marginRight: '20px' }}
                >
                  {selectedRecords.has(record.id) ? (
                    <CheckSquare className="w-5 h-5 text-blue-600" />
                  ) : (
                    <Square className="w-5 h-5 text-gray-400" />
                  )}
                </div>

                {/* 이력 정보 */}
                <div>
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Calendar className="w-4 h-4" />
                    <span>
                      {new Date(record.timestamp).toLocaleDateString()}
                    </span>
                    <Clock className="w-4 h-4 ml-2" />
                    <span>
                      {new Date(record.timestamp).toLocaleTimeString()}
                    </span>
                  </div>

                  <div className="mt-1 flex items-center space-x-4 text-sm">
                    <span>높이: {record.params.h0}m</span>
                    <span>중력: {record.params.g}m/s²</span>
                    <span>반발계수: {record.params.e}</span>
                    {record.params.airResistanceEnabled && (
                      <Badge variant="info" size="sm">
                        공기저항
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              {/* 결과 요약 */}
              <div className="text-right text-sm">
                <div className="text-gray-600">
                  총 시간: {Formatter.time(record.summary.totalTime)}
                </div>
                <div className="text-gray-600">
                  최대 속도: {Formatter.velocity(record.summary.maxVelocity)}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  /**
   * 비교 그래프 렌더링
   */
  const renderCompareChart = () => {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">선택된 이력 비교</h3>
          <Button onClick={handleBackToList} variant="outline">
            목록으로 돌아가기
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          <Button
            variant={chartOptions.type === 'position' ? 'default' : 'outline'}
            size="sm"
            onClick={() =>
              setChartOptions((prev) => ({ ...prev, type: 'position' }))
            }
          >
            위치-시간
          </Button>
          <Button
            variant={chartOptions.type === 'velocity' ? 'default' : 'outline'}
            size="sm"
            onClick={() =>
              setChartOptions((prev) => ({ ...prev, type: 'velocity' }))
            }
          >
            속도-시간
          </Button>
          <Button
            variant={
              chartOptions.type === 'acceleration' ? 'default' : 'outline'
            }
            size="sm"
            onClick={() =>
              setChartOptions((prev) => ({ ...prev, type: 'acceleration' }))
            }
          >
            가속도-시간
          </Button>
          <Button
            variant={chartOptions.type === 'energy' ? 'default' : 'outline'}
            size="sm"
            onClick={() =>
              setChartOptions((prev) => ({ ...prev, type: 'energy' }))
            }
          >
            에너지-시간
          </Button>
        </div>

        <div className="h-96 border rounded-lg bg-white">
          <CompareChart
            records={selectedHistoryRecords}
            options={chartOptions}
          />
        </div>

        <div className="text-sm text-gray-600">
          선택된 이력: {selectedHistoryRecords.length}개
        </div>
      </div>
    );
  };

  return (
    <Modal open={open} onClose={onClose} size="xlarge" title="실행 이력">
      <div className="h-full flex flex-col p-6" style={{ height: '70vh' }}>
        {viewMode === 'list' ? (
          <>
            {/* 헤더 액션 - 고정 */}
            <div className="flex-shrink-0 space-y-4 mb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">
                    총 {historyList.length}개 이력
                  </span>
                  {selectedRecords.size > 0 && (
                    <Badge variant="info" size="sm">
                      {selectedRecords.size}개 선택됨
                    </Badge>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  {selectedRecords.size > 0 && (
                    <>
                      <Button
                        onClick={handleClearSelection}
                        variant="outline"
                        size="sm"
                      >
                        선택 해제
                      </Button>
                      <Button
                        onClick={handleDeleteSelected}
                        variant="destructive"
                        size="sm"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        삭제
                      </Button>
                    </>
                  )}
                  <Button
                    onClick={handleCompare}
                    disabled={selectedRecords.size < 2}
                    variant="default"
                    size="sm"
                  >
                    <BarChart3 className="w-4 h-4 mr-1" />
                    비교하기 ({selectedRecords.size}/10)
                  </Button>
                </div>
              </div>

              {/* 선택 안내 */}
              {historyList.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-sm text-blue-800">
                    💡 비교할 이력을 선택하세요 (최대 10개). 클릭하여
                    선택/해제할 수 있습니다.
                  </p>
                </div>
              )}
            </div>

            {/* 이력 목록 - 스크롤 영역 */}
            <div
              className="flex-1 border border-gray-200 rounded-lg"
              style={{ minHeight: '400px', overflowY: 'auto' }}
            >
              <div className="p-4">{renderHistoryList()}</div>
            </div>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto">{renderCompareChart()}</div>
        )}
      </div>
    </Modal>
  );
};

export default HistoryDialog;
