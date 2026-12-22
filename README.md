# n8n-nodes-appie

Community nodes for [Appie](https://appie.run). Use them to create short links, start brand-voice articles, ask chatbots, draft mention replies, read LinkedIn leads, run Video Dub jobs, and store product events.

This package is maintained by Appie. Source: [https://github.com/appierun/n8n-nodes-appie](https://github.com/appierun/n8n-nodes-appie). Public docs: [https://appie.run/docs/n8n](https://appie.run/docs/n8n). HTTP API: [https://appie.run/docs/api](https://appie.run/docs/api).

## Installation

Until n8n verifies this package, install it on a self-hosted n8n instance:

1. Open **Settings > Community Nodes**.
2. Select **Install**.
3. Enter `n8n-nodes-appie`.
4. Confirm the install.

You can also follow n8n's [community node installation guide](https://docs.n8n.io/integrations/community-nodes/installation/).

## Credentials

1. Sign in to Appie and open the project.
2. Open **API** in the sidebar.
3. A project admin generates one `esk_` key. The same key is used by the HTTP API, MCP, and Event Store. Regenerating it stops all three.
4. In n8n, create **Appie API** credentials.
5. Paste the key into **API Key**.
6. Leave **Base URL** as `https://appie.run` unless you were given a different host.

The credential test calls `GET /api/v1/me`. Reads do not spend credits. Writes spend the project's credits, then the project owner's credits.

## Nodes

### Appie

Action node for the Appie HTTP API.

| Resource | Operations |
|---|---|
| Project | Get |
| Link | Create, Get |
| Author | Create, Get Many, Add Sample |
| Article | Create, Get |
| Brain | Get, Update |
| Chatbot | Create, Get Many, Get, Add Content, Ask |
| Mention | Get Many, Draft Reply |
| Reddit Setting | Get, Update |
| LinkedIn Profile | Get Many, Create or Update |
| LinkedIn Lead | Get Many |
| Video Dub Product | Get Many |
| Video Dub Language | Get Many |
| Video Dub | Create, Get Many, Get, Start, Retry, Apply Caption, Approve Script |
| Video Dub Caption | Create, Get Many, Get |
| Event | Create |

Notes:

- Creating a short link costs 1 credit. Each later click costs 0.001 credits.
- A light article costs 100 credits and a deeply researched article costs 500 credits, charged when generation runs. Poll **Article > Get** until `content` is present.
- Asking a chatbot costs 1 credit.
- Listing mentions does not spend credits. A scan runs at most once per day and costs 10 credits then. Mentions are not real-time.
- **Draft Reply** writes a draft only. Appie never posts the reply. Paste `content` at `source_url` yourself. Drafting costs 2 credits.
- Starting a Video Dub costs 350 credits for each new language. These routes do not post videos.
- Event Store accepts the Bearer key only. This node sends that header.

### Appie Trigger

Polling trigger for new community mentions.

- The first production poll stores the current mention IDs and does not emit them.
- Later polls emit mentions whose IDs were not seen before.
- A manual test run returns the current mention list.
- If the credit balance is too low for the daily scan, `scan_skipped` is true.

## Compatibility

Built with the `n8n-node` CLI. Requires a self-hosted n8n instance until the package is verified.

## Templates

Example workflows live in [`templates/`](templates/):

- `draft-replies-for-new-mentions.json`
- `create-article-and-wait.json`

Import a file into n8n, add Appie credentials, and replace the placeholder values described in the sticky notes.

## Resources

- [Appie n8n docs](https://appie.run/docs/n8n)
- [Appie HTTP API](https://appie.run/docs/api)
- [Source repository](https://github.com/appierun/n8n-nodes-appie)
- [n8n community nodes](https://docs.n8n.io/integrations/community-nodes/)
- Support: [support@appie.run](mailto:support@appie.run)

## License

[MIT](LICENSE.md)
