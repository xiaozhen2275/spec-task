export type RepositoryErrorCode =
  | 'STORAGE_UNAVAILABLE'
  | 'STORAGE_WRITE_FAILED'
  | 'NOT_FOUND'
  | 'INVALID_ID';

export class RepositoryError extends Error {
  constructor(
    public code: RepositoryErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = 'RepositoryError';
  }
}
