# WorkLoom AI

WorkLoom AI is a project built around one simple idea: making everyday work easier with the help of AI.

The goal is to bring useful AI capabilities into a single platform and make common workflows simpler, faster, and less repetitive. Rather than adding technology just for the sake of it, WorkLoom AI focuses on building something practical that people can actually use.

## What is WorkLoom AI?

WorkLoom AI explores how AI can be used to improve the way people manage their work. It is being developed with a focus on simplicity, usability, and solving real-world problems.

## Project Goals

- Make everyday tasks easier to manage.
- Use AI where it provides real value.
- Reduce unnecessary manual work.
- Keep the experience simple and easy to understand.
- Build a platform that can grow with future requirements.

## Tech Stack

The technologies used in this project:

- Frontend: [Add technology]
- Backend: [Add technology]
- AI Integration: [Add technology]
- Database: [Add database]
- Deployment: [Add platform]

## Running Locally

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
```

Move into the project directory:

```bash
cd WorkLoom-AI
```

Install the dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

## Deploying a public demo

The backend is configured for the **Free** web-service plan on
[Render](https://render.com/) using the root `render.yaml` blueprint. In
Render, create a new Blueprint from this repository and deploy the
`workloom-ai-api` service. Render will prompt for
`CORS_ORIGINS`; set it to the exact public Vercel site origin, such as
`https://workloom-ai.vercel.app` (no trailing slash).

For the frontend, import this repository into [Vercel](https://vercel.com/),
set the project root directory to `frontend`, and add the build environment
variable `VITE_API_BASE_URL` with the Render service's base URL, such as
`https://workloom-ai-api.onrender.com` (no trailing slash). Vercel uses
`frontend/vercel.json` to route client-side pages back to the app.

After both services are deployed, verify the Render `/api/health` endpoint and
open the Vercel site. If the Vercel hostname changes, update `CORS_ORIGINS` in
Render to match it exactly and redeploy the backend.

This is suitable for a public demo, not private or production data: the app
does not have user authentication, so visitors share access to the same API
and stored records. Render's local filesystem is also ephemeral by default;
uploaded files, generated outputs, and the SQLite database can be lost when
the service restarts or redeploys. Use persistent storage and add
authentication before relying on it for real data.

The free Render service may sleep when idle and has usage limits. The Vercel
project should use the Hobby (free) plan; avoid enabling paid add-ons or
upgrading either account. Free-tier usage limits can pause deployments or
services, and are not a production availability guarantee.

## Current Status

WorkLoom AI is currently under development. Features and improvements will be added as the project progresses.

## Future Plans

- Complete the core application.
- Improve the overall user experience.
- Integrate and test AI-powered features.
- Deploy the application.
- Explore additional features based on practical use cases.

## Contributions

Suggestions, feedback, and contributions are always welcome.

## License

To be decided.

---

**WorkLoom AI** — Built with a focus on making work simpler.