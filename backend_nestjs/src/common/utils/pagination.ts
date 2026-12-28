export interface PaginatedResult<T> {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

export function clampPagination(
  rawPage?: number,
  rawLimit?: number,
  maxLimit = 100,
): { page: number; limit: number } {
  const page =
    Number.isFinite(rawPage) && (rawPage as number) >= 1 ? Math.floor(rawPage as number) : 1;
  const limit =
    Number.isFinite(rawLimit) && (rawLimit as number) >= 1
      ? Math.min(maxLimit, Math.floor(rawLimit as number))
      : 20;
  return { page, limit };
}

export function paginate<T>(
  items: T[],
  total: number,
  rawPage: number,
  rawLimit: number,
): PaginatedResult<T> {
  const { page, limit } = clampPagination(rawPage, rawLimit);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages && total > 0,
    },
  };
}

export function skip(rawPage: number, rawLimit: number): number {
  const { page, limit } = clampPagination(rawPage, rawLimit);
  return (page - 1) * limit;
}
