import type { Query } from "mongoose";

export type PageParams = { page: number; limit: number };

export function pageParams(query: Record<string, unknown>): PageParams {
  const page = Math.max(1, Math.floor(Number(query.page)) || 1);
  const limit = Math.min(50, Math.max(1, Math.floor(Number(query.limit)) || 10));
  return { page, limit };
}

export async function paginate(
  query: Query<any[], any>,
  { page, limit }: PageParams,
  sort: Record<string, any> = { createdAt: -1 },
) {
  const filter = query.getFilter();
  const [items, total] = await Promise.all([
    query.sort(sort).skip((page - 1) * limit).limit(limit),
    query.model.countDocuments(filter),
  ]);
  return { items, page, totalPages: Math.ceil(total / limit), total };
}
