import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
   datasource: {
      url: `postgresql://${env("DB_USER")}:${env("DB_PASSWORD")}@${env("DB_HOST")}:${env("DB_PORT")}/${env("DB_NAME")}`,
   },
});
