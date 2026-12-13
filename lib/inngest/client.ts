import { Inngest } from "inngest";

export const inngest = new Inngest({
  id: "atoz-movies",
  eventKey: process.env.INNGEST_EVENT_KEY,
});
