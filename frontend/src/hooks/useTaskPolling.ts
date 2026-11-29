import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient } from '../api/client';
import type { TaskStatus, TaskStatusResponse } from '../api/types';

interface UseTaskPollingOptions {
  /** Initial polling interval in ms (default: 1000) */
  initialInterval?: number;
  /** Maximum polling interval in ms after backoff (default: 10000) */
  maxInterval?: number;
  /** Backoff multiplier applied each poll (default: 1.5) */
  backoffFactor?: number;
  /** Auto-start polling when taskId is set (default: true) */
  autoStart?: boolean;
  /** Callback fired on successful completion */
  onSuccess?: (result: unknown) => void;
  /** Callback fired on failure */
  onError?: (error: string) => void;
}

interface UseTaskPollingReturn<T> {
  /** Active task ID being polled */
  taskId: string | null;
  /** Current task status */
  status: TaskStatus | null;
  /** Task result data (available when status is SUCCESS) */
  result: T | null;
  /** Error message (available when status is FAILURE) */
  error: string | null;
  /** Progress metadata from the running task */
  meta: Record<string, unknown> | null;
  /** Whether the hook is currently polling */
  isPolling: boolean;
  /** Whether the task has completed (SUCCESS or FAILURE) */
  isComplete: boolean;
  /** Start polling for a given task ID */
  startPolling: (taskId: string) => void;
  /** Stop polling */
  stopPolling: () => void;
  /** Reset all state */
  reset: () => void;
}

/**
 * Custom hook to poll a Celery background task's status with exponential backoff.
 *
 * @example
 * ```tsx
 * const { status, result, error, isPolling, startPolling, isComplete } =
 *   useTaskPolling<BatchPayrollResult>();
 *
 * const handleGeneratePayroll = async () => {
 *   const { data } = await apiClient.post('/payroll/payslips/generate_batch/', payload);
 *   startPolling(data.task_id);
 * };
 * ```
 */
export function useTaskPolling<T = Record<string, unknown>>(
  options: UseTaskPollingOptions = {},
): UseTaskPollingReturn<T> {
  const {
    initialInterval = 1000,
    maxInterval = 10000,
    backoffFactor = 1.5,
    onSuccess,
    onError,
  } = options;

  const [taskId, setTaskId] = useState<string | null>(null);
  const [status, setStatus] = useState<TaskStatus | null>(null);
  const [result, setResult] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<Record<string, unknown> | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  const intervalRef = useRef(initialInterval);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);

  // Keep callback refs up to date
  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;

  const isComplete = status === 'SUCCESS' || status === 'FAILURE';

  const stopPolling = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsPolling(false);
  }, []);

  const reset = useCallback(() => {
    stopPolling();
    setTaskId(null);
    setStatus(null);
    setResult(null);
    setError(null);
    setMeta(null);
    intervalRef.current = initialInterval;
  }, [stopPolling, initialInterval]);

  const poll = useCallback(async (id: string) => {
    try {
      const { data } = await apiClient.get<TaskStatusResponse<T>>(
        `/tasks/${id}/status/`,
      );

      setStatus(data.status);

      if (data.meta) {
        setMeta(data.meta);
      }

      if (data.status === 'SUCCESS') {
        setResult((data.result as T) ?? null);
        setIsPolling(false);
        onSuccessRef.current?.(data.result);
        return; // Stop polling
      }

      if (data.status === 'FAILURE') {
        setError(data.error ?? 'Task failed');
        setIsPolling(false);
        onErrorRef.current?.(data.error ?? 'Task failed');
        return; // Stop polling
      }

      // Still running — schedule next poll with backoff
      intervalRef.current = Math.min(
        intervalRef.current * backoffFactor,
        maxInterval,
      );
      timerRef.current = setTimeout(() => poll(id), intervalRef.current);
    } catch (err) {
      // Network error — retry with backoff
      intervalRef.current = Math.min(
        intervalRef.current * backoffFactor,
        maxInterval,
      );
      timerRef.current = setTimeout(() => poll(id), intervalRef.current);
    }
  }, [backoffFactor, maxInterval]);

  const startPolling = useCallback((id: string) => {
    stopPolling();
    setTaskId(id);
    setStatus('PENDING');
    setResult(null);
    setError(null);
    setMeta(null);
    setIsPolling(true);
    intervalRef.current = initialInterval;
    // Start first poll immediately
    poll(id);
  }, [stopPolling, initialInterval, poll]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  return {
    taskId,
    status,
    result,
    error,
    meta,
    isPolling,
    isComplete,
    startPolling,
    stopPolling,
    reset,
  };
}
