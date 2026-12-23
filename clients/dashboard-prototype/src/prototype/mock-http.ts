// The small parts every mocked route is made of: the answer shapes and the type of a route.

export type Handler = (request: { url: URL; body: unknown; headers: Headers }) => Response | Promise<Response>;
export type Route = { method: string; pattern: RegExp; handle: Handler };

export const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), {
    status: 200,
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
export const noContent = () => new Response(null, { status: 204 });
export const problem = (status: number, detail: string) =>
  new Response(JSON.stringify({ type: `https://httpstatuses.io/${status}`, title: "Not in the prototype", status, detail }), {
    status,
    headers: { "Content-Type": "application/problem+json" },
  });

/** The language on screen, so the texts a server would send arrive in it. */
export const sl = () => document.documentElement.lang.toLowerCase().startsWith("sl");

/** A page of a list, in the shape of the API's paged answers. */
export function paged<T>(items: T[], url: URL) {
  const count = (name: string, fallback: number) => {
    const value = Number(url.searchParams.get(name) ?? fallback);
    return Number.isFinite(value) ? Math.max(1, Math.floor(value)) : fallback;
  };
  const pageSize = count("PageSize", 20);
  const pageNumber = count("PageNumber", 1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  return {
    items: items.slice((pageNumber - 1) * pageSize, pageNumber * pageSize),
    pageNumber,
    pageSize,
    totalCount: items.length,
    totalPages,
    hasNext: pageNumber < totalPages,
    hasPrevious: pageNumber > 1,
  };
}

/** The id in a path, by position from the end (`/users/abc/roles` is 1 for "abc"). */
export const idAt = (url: URL, fromEnd: number) => {
  const part = url.pathname.split("/").at(-1 - fromEnd) ?? "";
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
};
