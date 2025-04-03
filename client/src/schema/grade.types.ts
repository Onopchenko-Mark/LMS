interface FeedbackComment {
  comment: string;
  date?: Date;
}

export default interface Grade {
  mark: number;
  submissionComments?: string;
  feedbackComments?: FeedbackComment[];
  submissionFiles?: File[];
  feedbackFiles?: File[];
  submissionDate: Date;
  feedbackDate: Date;
}
