/**
 * 공통 포맷터 유틸리티
 * 숫자, 날짜, 시간 등의 표시 형식을 통일
 */

/**
 * 숫자 포맷터
 */
export const NumberFormatter = {
  /**
   * 소수점 자리수로 포맷
   */
  toFixed: (value: number, digits: number = 2): string => value.toFixed(digits),

  /**
   * 천단위 구분자 추가
   */
  withComma: (value: number): string => value.toLocaleString('ko-KR'),

  /**
   * 퍼센트 포맷
   */
  toPercent: (value: number, digits: number = 1): string => `${(value * 100).toFixed(digits)}%`,

  /**
   * 과학적 표기법
   */
  toScientific: (value: number, digits: number = 2): string => value.toExponential(digits),
} as const;

/**
 * 날짜/시간 포맷터
 */
export const DateFormatter = {
  /**
   * 한국어 날짜 포맷
   */
  toKoreanDate: (timestamp: number): string => {
    return new Date(timestamp).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  },

  /**
   * 한국어 시간 포맷
   */
  toKoreanTime: (timestamp: number): string => {
    return new Date(timestamp).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  },

  /**
   * 한국어 날짜+시간 포맷
   */
  toKoreanDateTime: (timestamp: number): string => {
    return new Date(timestamp).toLocaleString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  },

  /**
   * 상대 시간 포맷 (예: "3분 전", "1시간 전")
   */
  toRelativeTime: (timestamp: number): string => {
    const now = Date.now();
    const diff = now - timestamp;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days}일 전`;
    } else if (hours > 0) {
      return `${hours}시간 전`;
    } else if (minutes > 0) {
      return `${minutes}분 전`;
    } else {
      return '방금 전';
    }
  },
} as const;

/**
 * 파일 크기 포맷터
 */
export const FileSizeFormatter = {
  /**
   * 바이트를 읽기 쉬운 단위로 변환
   */
  toHumanReadable: (bytes: number): string => {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(1)} ${units[unitIndex]}`;
  },
} as const;
