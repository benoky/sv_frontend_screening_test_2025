/**
 * 클래스명 조합 유틸리티 함수
 */

import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * 클래스명을 조합하고 중복을 제거하는 유틸리티 함수
 * @param inputs - 클래스명들
 * @returns 조합된 클래스명
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
