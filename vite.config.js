import { chat } from "./chat.js";
import { api } from "./api.js";
export default {
  plugins: [
    {
      name: "repo-api",
      configureServer(server) {
        server.middlewares.use("/api/chat", chat);
        server.middlewares.use("/api/map", api);
      },
      configurePreviewServer(server) {
        server.middlewares.use("/api/chat", chat);
        server.middlewares.use("/api/map", api);
      },
    },
  ],
};
