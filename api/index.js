// Vercel Function entry point.
// Every /api/* request is rewritten here by vercel.json. The same Hono app that
// runs on the Node server (npm start) handles it, adapted to a Node (req, res) listener.
import { getRequestListener } from "@hono/node-server";
import app from "../server/app.js";

export default getRequestListener(app.fetch);
