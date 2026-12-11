const siteBasePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function sitePath(path: string): string {
  return `${siteBasePath}${path.startsWith("/") ? path : `/${path}`}`;
}
