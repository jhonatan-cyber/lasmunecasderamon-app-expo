import { ErrorState } from '@/components/ui/ErrorState';

export function EmployeeListError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <ErrorState
      variant="inline"
      icon="alert-circle-outline"
      title="Error de conexiÃ³n"
      message={message}
      retryLabel="Reintentar"
      onRetry={onRetry}
    />
  );
}
