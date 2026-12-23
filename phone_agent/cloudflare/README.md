# Running the phone agent on Cloudflare

The Python app (one folder up) runs as a Cloudflare Container. `src/index.ts`
forwards every request, including Twilio's call WebSocket, to one container
that a 5-minute cron keeps warm. Live at https://phone-agent.jdvincent.workers.dev

Cost: Workers Paid ($5/month, already on the account) plus about $6-7/month
for one always-on "basic" container (1/4 vCPU, 1 GiB).

## Secrets (typed once, never stored in this repo)

From this folder, each prompts for the value:

    npx wrangler secret put TWILIO_ACCOUNT_SID
    npx wrangler secret put TWILIO_AUTH_TOKEN
    npx wrangler secret put ANTHROPIC_API_KEY
    npx wrangler secret put SQUARE_ACCESS_TOKEN
    npx wrangler secret put PARLOR_API_KEY

Or in the dashboard: Workers & Pages -> phone-agent -> Settings -> Variables
and Secrets -> Add (type: Secret). Non-secret values (TWILIO_SMS_FROM,
SQUARE_LOCATION_ID) can be plain variables there or in `wrangler.jsonc` vars.
`BUSINESS_YAML` holds the whole business.yaml file as one value.

Each secret change restarts the Worker; the container picks the new values up
on its next start (`npx wrangler deploy` again forces it).

## Deploy

    npm install
    npx wrangler deploy        # builds ../Dockerfile with Docker, then ships

Behind a TLS-inspecting proxy, build the image yourself with the proxy's CA
(`docker build --secret id=pipca,src=<ca.crt> -t phone-agent:vN ..`), push it
(`npx wrangler containers push phone-agent:vN`) and deploy a copy of
wrangler.jsonc whose `image` is the pushed `registry.cloudflare.com/...` name.

Logs: `npx wrangler tail`, or the dashboard's Observability tab.
