import dotenv from "dotenv";
import { cleanEnv, host, num, port, str, testOnly } from "envalid";

dotenv.config();

export const env = cleanEnv(process.env, {
  NODE_ENV: str({ devDefault: testOnly("test"), choices: ["development", "production", "test"] }),
  HOST: host({ devDefault: testOnly("localhost") }),
  PORT: port({ devDefault: testOnly(3000) }),
  CORS_ORIGIN: str({ devDefault: testOnly("http://localhost:3000") }),
  COMMON_RATE_LIMIT_MAX_REQUESTS: num({ devDefault: testOnly(1000) }),
  COMMON_RATE_LIMIT_WINDOW_MS: num({ devDefault: testOnly(1000) }),
  MONGODB_URI: str({ devDefault: testOnly("mongodb://localhost:27017/test") }),
  REDIS_URI: str({ devDefault: testOnly("redis://127.0.0.1:6379") }),

  SIGNUP_VERIFICATION_TOKEN_SECRET: str({ devDefault: testOnly("verfication") }),
  LOGIN_VERIFICATION_TOKEN_SECRET: str({ devDefault: testOnly("login") }),
  ACCESS_TOKEN_SECRET: str({ devDefault: testOnly("access") }),
  REFRESH_TOKEN_SECRET: str({ devDefault: testOnly("refresh") }),
  FORGOT_VERIFICATION_TOKEN_SECRET: str({ devDefault: testOnly("forgot") }),

  BACKEND_DOMAIN: str({ devDefault: testOnly("http://localhost:8000") }),
  FRONTEND_DOMAIN: str({ devDefault: testOnly("http://localhost:3000") }),

});