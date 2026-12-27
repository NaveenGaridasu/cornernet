// The one read CornerNet shares with other agent sites, through its action bridge: any visitor's agent, on any
// site, can ask CornerNet a question about itself. It returns CornerNet's published answers (questions.json) and
// nothing else. It sees no list, no quote and no visitor, so it is shared with every site ("*").
import { Answers } from "../js/answers.js";

export const registerActions = (actions) => {
  actions.register({ ...Answers.action(), availability: "bridge", callerOrigins: ["*"] });
};
