import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

type RoomStore = {
  read: (code: string) => Promise<string | null>;
  write: (code: string, previous: string | null, value: string) => Promise<boolean>;
};

export class RoomStorageError extends Error {
  constructor(message: string, public detail: string) {
    super(message);
  }
}

function fileStore(): RoomStore {
  const directory = resolve(process.env.GHEP_CAU_ROOM_DIR || ".game-rooms");
  const filename = (code: string) => join(directory, code + ".json");
  function read(code: string) {
    try {
      return readFileSync(filename(code), "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  return {
    async read(code) {
      return read(code);
    },
    async write(code, previous, value) {
      // The local store runs in one Node process. Keep the read and replacement synchronous.
      if (read(code) !== previous) return false;
      mkdirSync(directory, { recursive: true, mode: 0o700 });
      const path = filename(code);
      const temporary = path + ".tmp";
      writeFileSync(temporary, value, { mode: 0o600 });
      renameSync(temporary, path);
      return true;
    },
  };
}

const replaceIfUnchanged = `
if redis.call("GET", KEYS[1]) ~= ARGV[1] then
  return 0
end
redis.call("SET", KEYS[1], ARGV[2])
return 1
`;

function redisStore(url: string, token: string): RoomStore {
  const key = (code: string) => "ghep-cau:room:" + code;

  async function command(args: (string | number)[]): Promise<unknown> {
    const message = "Không kết nối được kho lưu trữ phòng chơi. Hãy thử lại.";
    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(args),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new RoomStorageError(message, `Redis ${args[0]} request failed.`);
    }
    const reply = await response.json().catch(() => null);
    if (!response.ok || !reply || typeof reply !== "object" || reply.error || !("result" in reply)) {
      throw new RoomStorageError(message, `Redis ${args[0]} failed (HTTP ${response.status}).`);
    }
    return reply.result;
  }

  return {
    async read(code) {
      const result = await command(["GET", key(code)]);
      if (result === null || typeof result === "string") return result;
      throw new RoomStorageError("Không đọc được phòng chơi. Hãy thử lại.", "Redis GET returned an unexpected result.");
    },
    async write(code, previous, value) {
      if (previous === null) return await command(["SET", key(code), value, "NX"]) === "OK";
      return await command(["EVAL", replaceIfUnchanged, 1, key(code), previous, value]) === 1;
    },
  };
}

export function getRoomStore(): RoomStore {
  const marketplaceUrl = process.env.KV_REST_API_URL;
  const marketplaceToken = process.env.KV_REST_API_TOKEN;
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (marketplaceUrl && marketplaceToken) return redisStore(marketplaceUrl, marketplaceToken);
  if (upstashUrl && upstashToken) return redisStore(upstashUrl, upstashToken);
  if (process.env.VERCEL === "1" || process.env.VERCEL_ENV || marketplaceUrl || marketplaceToken || upstashUrl || upstashToken) {
    throw new RoomStorageError(
      "Kho lưu trữ phòng chơi chưa được cấu hình. Hãy báo cho người quản trị.",
      "Set KV_REST_API_URL and KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.",
    );
  }
  return fileStore();
}
