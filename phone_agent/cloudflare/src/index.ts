import { Container } from "@cloudflare/containers";

// Every string setting and secret of the Worker is handed to the container as
// an environment variable, so the Python app reads them exactly as it would on
// any other host.
function stringVars(env: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(env)) if (typeof v === "string") out[k] = v;
  return out;
}

export class PhoneAgent extends Container {
  defaultPort = 8080;
  // A cold start takes a few seconds; a caller should never wait for one.
  // The cron below pings every 5 minutes, so this never actually expires.
  sleepAfter = "1h";

  constructor(ctx: DurableObjectState, env: Record<string, unknown>) {
    super(ctx, env);
    this.envVars = { ...stringVars(env), DATA_DIR: "/data" };
  }
}

interface Env {
  PHONE_AGENT: DurableObjectNamespace<PhoneAgent>;
  [key: string]: unknown;
}

// One instance, always the same one, so calls and their WebSockets meet.
const agent = (env: Env) => env.PHONE_AGENT.getByName("main");

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return agent(env).fetch(request);
  },
  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    await agent(env).fetch("http://container/health");
  },
};
