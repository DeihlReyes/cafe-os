const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? 'http://localhost:1337';

type StrapiResponse<T> = {
  data: T;
  meta: { pagination?: { page: number; pageSize: number; pageCount: number; total: number } };
};

async function strapiRequest<T>(
  method: string,
  path: string,
  options: { body?: unknown; token?: string } = {}
): Promise<StrapiResponse<T>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  const res = await fetch(`${STRAPI_URL}${path}`, {
    method,
    headers,
    body: options.body ? JSON.stringify({ data: options.body }) : undefined,
    cache: 'no-store',
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error?.error?.message ?? `Strapi ${method} ${path} failed: ${res.status}`);
  }

  return res.json();
}

export async function strapiGet<T>(path: string, token?: string): Promise<StrapiResponse<T>> {
  return strapiRequest<T>('GET', path, { token });
}

export async function strapiPost<T>(path: string, body: unknown, token?: string): Promise<StrapiResponse<T>> {
  return strapiRequest<T>('POST', path, { body, token });
}

export async function strapiPut<T>(path: string, body: unknown, token?: string): Promise<StrapiResponse<T>> {
  return strapiRequest<T>('PUT', path, { body, token });
}

export async function strapiDelete<T>(path: string, token?: string): Promise<StrapiResponse<T>> {
  return strapiRequest<T>('DELETE', path, { token });
}
