export type ApiErrorCode = "configuration" | "timeout" | "network" | "http" | "invalid_response";

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;
  constructor(code: ApiErrorCode, status?: number) {
    super({
      configuration: "Sunucu adresi yapılandırılmamış.",
      timeout: "Sunucu zamanında yanıt vermedi.",
      network: "Sunucuya bağlanılamadı.",
      http: "İşlem şu anda tamamlanamıyor.",
      invalid_response: "Sunucudan geçersiz yanıt alındı.",
    }[code]);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export function resolveApiOrigin(configured: string | undefined, development: boolean, platform: string): string {
  const value = configured?.trim() || (development
    ? (platform === "android" ? "http://10.0.2.2:8000" : "http://localhost:8000")
    : "");
  try {
    if (!/^https?:\/\/[a-zA-Z0-9.-]+(?::[0-9]{1,5})?\/?$/.test(value)) throw new Error();
    const url = new URL(value);
    if ((url.protocol !== "https:" && !(development && url.protocol === "http:"))
      || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
      throw new Error();
    }
    return url.origin;
  } catch {
    throw new ApiError("configuration");
  }
}

type RequestOptions = {
  method?: "GET" | "POST";
  body?: unknown;
  timeoutMs?: number;
  allowedStatuses?: readonly number[];
  fetcher?: typeof fetch;
};

export async function requestJson<T>(
  origin: string, endpoint: string, options: RequestOptions = {},
): Promise<T> {
  if (!endpoint.startsWith("/") || endpoint.startsWith("//") || endpoint.includes("\\")
    || /[\u0000-\u0020\u007f]/.test(endpoint)) {
    throw new ApiError("configuration");
  }
  const controller = new AbortController();
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const fetcher = options.fetcher ?? fetch;
  try {
    const operation = async () => {
      const response = await fetcher(origin + endpoint, {
        method: options.method ?? "GET",
        headers: { Accept: "application/json", ...(options.body !== undefined && { "Content-Type": "application/json" }) },
        ...(options.body !== undefined && { body: JSON.stringify(options.body) }),
        signal: controller.signal,
        redirect: "error",
      });
      if (!response.ok && !options.allowedStatuses?.includes(response.status)) {
        throw new ApiError("http", response.status);
      }
      try {
        return await response.json() as T;
      } catch {
        throw new ApiError("invalid_response");
      }
    };
    const deadline = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => {
        reject(new ApiError("timeout"));
        controller.abort();
      }, options.timeoutMs ?? 30_000);
    });
    return await Promise.race([operation(), deadline]);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    // Never echo arbitrary network messages, URLs, bodies or server exceptions.
    throw new ApiError("network");
  } finally {
    if (timeout !== undefined) clearTimeout(timeout);
  }
}

export function userErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}
