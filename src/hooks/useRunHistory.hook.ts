/**
 * 실행 이력 관리 훅
 * 로컬스토리지를 이용한 시뮬레이션 결과 저장/불러오기
 */

import { useCallback, useEffect, useState } from 'react';
import type { RunRecord, RunParams, RunSummary, RunPoint } from '@/types/simulation.types';

const STORAGE_KEY = 'bouncing-ball-run-history';
const MAX_HISTORY_SIZE = 50; // 최대 저장 개수

/**
 * 실행 이력 관리 훅
 * @returns 이력 관리 함수들과 현재 이력 목록
 */
export const useRunHistory = () => {
  const [history, setHistory] = useState<RunRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  /**
   * 로컬스토리지에서 이력 불러오기
   */
  const loadHistory = useCallback(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as RunRecord[];
        // 최신순으로 정렬
        const sortedHistory = parsed.sort((a, b) => b.timestamp - a.timestamp);
        setHistory(sortedHistory);
      }
    } catch (error) {
      console.error('이력 불러오기 실패:', error);
      setHistory([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * 로컬스토리지에 이력 저장
   */
  const saveHistory = useCallback((newHistory: RunRecord[]) => {
    try {
      // 최대 개수 제한
      const limitedHistory = newHistory.slice(0, MAX_HISTORY_SIZE);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(limitedHistory));
      setHistory(limitedHistory);
    } catch (error) {
      console.error('이력 저장 실패:', error);
    }
  }, []);

  /**
   * 새로운 실행 결과 추가
   */
  const addRecord = useCallback(
    (params: RunParams, summary: RunSummary, data: RunPoint[]) => {
      const newRecord: RunRecord = {
        id: generateRecordId(),
        timestamp: Date.now(),
        params: { ...params },
        summary: { ...summary },
        data: [...data],
      };

      const newHistory = [newRecord, ...history];
      saveHistory(newHistory);
    },
    [history, saveHistory]
  );

  /**
   * 특정 레코드 삭제
   */
  const deleteRecord = useCallback(
    (id: string) => {
      const newHistory = history.filter(record => record.id !== id);
      saveHistory(newHistory);
    },
    [history, saveHistory]
  );

  /**
   * 여러 레코드 삭제
   */
  const deleteRecords = useCallback(
    (ids: string[]) => {
      const newHistory = history.filter(record => !ids.includes(record.id));
      saveHistory(newHistory);
    },
    [history, saveHistory]
  );

  /**
   * 모든 이력 삭제
   */
  const clearHistory = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      setHistory([]);
    } catch (error) {
      console.error('이력 삭제 실패:', error);
    }
  }, []);

  /**
   * 특정 레코드 조회
   */
  const getRecord = useCallback(
    (id: string): RunRecord | undefined => {
      return history.find(record => record.id === id);
    },
    [history]
  );

  /**
   * 조건에 맞는 레코드들 필터링
   */
  const filterRecords = useCallback(
    (predicate: (record: RunRecord) => boolean): RunRecord[] => {
      return history.filter(predicate);
    },
    [history]
  );

  /**
   * 파라미터로 레코드 검색
   */
  const findByParams = useCallback(
    (searchParams: Partial<RunParams>): RunRecord[] => {
      return history.filter(record => {
        return Object.entries(searchParams).every(([key, value]) => {
          const recordValue = record.params[key as keyof RunParams];
          // 타입 안전성을 위한 검사
          if (typeof recordValue === 'number' && typeof value === 'number') {
            return Math.abs(recordValue - value) < 0.001; // 부동소수점 비교
          } else if (typeof recordValue === 'boolean' && typeof value === 'boolean') {
            return recordValue === value;
          }
          return String(recordValue) === String(value);
        });
      });
    },
    [history]
  );

  /**
   * 이력 통계 계산
   */
  const getHistoryStats = useCallback(() => {
    if (history.length === 0) {
      return {
        totalRuns: 0,
        avgTime: 0,
        maxVelocity: 0,
        mostUsedParams: null,
      };
    }

    const totalTime = history.reduce((sum, record) => sum + record.summary.totalTime, 0);
    const maxVelocity = Math.max(...history.map(record => record.summary.maxVelocity));

    // 가장 많이 사용된 파라미터 조합 찾기
    const paramGroups = new Map<string, number>();
    history.forEach(record => {
      const key = `h0:${record.params.h0},g:${record.params.g},e:${record.params.e}`;
      paramGroups.set(key, (paramGroups.get(key) || 0) + 1);
    });

    let mostUsedParams = null;
    let maxCount = 0;
    paramGroups.forEach((count, key) => {
      if (count > maxCount) {
        maxCount = count;
        const [h0Str, gStr, eStr] = key.split(',');
        mostUsedParams = {
          h0: parseFloat(h0Str.split(':')[1]),
          g: parseFloat(gStr.split(':')[1]),
          e: parseFloat(eStr.split(':')[1]),
          count: maxCount,
        };
      }
    });

    return {
      totalRuns: history.length,
      avgTime: totalTime / history.length,
      maxVelocity,
      mostUsedParams,
    };
  }, [history]);

  /**
   * 이력 내보내기 (JSON)
   */
  const exportHistory = useCallback(() => {
    const exportData = {
      exportDate: new Date().toISOString(),
      version: '1.0',
      records: history,
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `bouncing-ball-history-${new Date().toISOString().split('T')[0]}.json`;
    link.click();

    URL.revokeObjectURL(url);
  }, [history]);

  /**
   * 이력 가져오기 (JSON 파일)
   */
  const importHistory = useCallback(
    (file: File) => {
      return new Promise<void>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => {
          try {
            const content = e.target?.result as string;
            const importData = JSON.parse(content);

            if (!importData.records || !Array.isArray(importData.records)) {
              throw new Error('올바르지 않은 파일 형식입니다');
            }

            // 기존 이력과 합치기 (중복 제거)
            const existingIds = new Set(history.map(r => r.id));
            const newRecords = importData.records.filter((r: RunRecord) => !existingIds.has(r.id));

            const mergedHistory = [...history, ...newRecords].sort((a, b) => b.timestamp - a.timestamp);
            saveHistory(mergedHistory);

            resolve();
          } catch (error) {
            reject(error);
          }
        };
        reader.onerror = () => reject(new Error('파일 읽기 실패'));
        reader.readAsText(file);
      });
    },
    [history, saveHistory]
  );

  // 컴포넌트 마운트 시 이력 불러오기
  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return {
    // 상태
    history,
    isLoading,

    // CRUD 함수
    addRecord,
    deleteRecord,
    deleteRecords,
    clearHistory,
    getRecord,

    // 검색/필터링
    filterRecords,
    findByParams,

    // 통계/분석
    getHistoryStats,

    // 가져오기/내보내기
    exportHistory,
    importHistory,

    // 유틸리티
    loadHistory,
  };
};

/**
 * 고유 레코드 ID 생성
 */
function generateRecordId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
