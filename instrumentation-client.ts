import { initBotId } from "botid/client/core"

// BotID attaches its challenge headers to these requests. The sign-in server
// action posts to /login, and app/login/actions.ts checks the result.
initBotId({
  protect: [{ path: "/login", method: "POST" }],
})
