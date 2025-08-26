/**
 * 파라미터 입력 컴포넌트 - 독립적인 상태 관리로 포커스 유지
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Input } from 'voyage-design-system';

interface ParameterInputProps {
  /** 라벨 */
  label: string;
  /** 값 */
  value: number;
  /** 변경 콜백 */
  onChange: (value: number) => void;
  /** 최솟값 */
  min?: number;
  /** 최댓값 */
  max?: number;
  /** 스텝 */
  step?: number;
  /** 단위 */
  unit?: string;
  /** 설명 */
  description?: string;
  /** 비활성화 */
  disabled?: boolean;
  /** 컴팩트 모드 */
  compact?: boolean;
}

/**
 * 파라미터 입력 컴포넌트 - 포커스 유지를 위한 독립 컴포넌트
 */
export const ParameterInput = React.memo<ParameterInputProps>(
  ({ label, value, onChange, min, max, step = 0.1, unit, description, disabled = false, compact = false }) => {
    const inputId = `param-${label.toLowerCase().replace(/\s+/g, '-')}`;
    const [internalValue, setInternalValue] = useState(value.toString());
    const [hasFocus, setHasFocus] = useState(false);

    // 외부 value가 변경될 때만 internalValue 업데이트 (포커스 중이 아닐 때만)
    useEffect(() => {
      if (!hasFocus) {
        setInternalValue(value.toString());
      }
    }, [value, hasFocus]);

    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const inputValue = e.target.value;
        setInternalValue(inputValue);

        const numericValue = parseFloat(inputValue);
        if (!isNaN(numericValue)) {
          onChange(numericValue);
        }
      },
      [onChange]
    );

    const handleFocus = useCallback(() => {
      setHasFocus(true);
    }, []);

    const handleBlur = useCallback(() => {
      setHasFocus(false);
      // 블러 시 유효한 숫자 값으로 정규화
      const numericValue = parseFloat(internalValue);
      if (!isNaN(numericValue)) {
        setInternalValue(numericValue.toString());
      } else {
        // 유효하지 않은 값인 경우 원래 값으로 복원
        setInternalValue(value.toString());
      }
    }, [internalValue, value]);

    return (
      <Input
        id={inputId}
        type="number"
        label={`${label}${unit ? ` (${unit})` : ''}`}
        value={internalValue}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        helperText={description}
        size={compact ? 'sm' : 'default'}
      />
    );
  }
);

ParameterInput.displayName = 'ParameterInput';
