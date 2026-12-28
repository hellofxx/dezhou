import { FileQuestionMark } from 'lucide-react';
import { EmptyState } from '@/shared/components/feedback/EmptyState';

interface CourseNotFoundProps {
  message: string;
  hint: string;
  backLabel: string;
  onBack: () => void;
}

export default function CourseNotFound({ message, hint, backLabel, onBack }: CourseNotFoundProps) {
  return (
    <EmptyState
      icon={<FileQuestionMark size={28} aria-hidden="true" />}
      title={message}
      description={hint}
      action={{ label: backLabel, onClick: onBack }}
    />
  );
}
