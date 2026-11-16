interface EmptyStateProps {
  message: string;
}

export const EmptyState = ({ message }: EmptyStateProps) => (
  <div className="p-8 text-center text-sm text-[#86868B]">{message}</div>
);

