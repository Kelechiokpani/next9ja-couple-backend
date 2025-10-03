import { UserMutation, UserQuery } from "./services/user/resolver.js";
import {SeasonMutation, SeasonQuery} from "./services/season/resolver.js";
import {HousemateMutation, HousemateQuery} from "./services/housemate/resolver.js";
import {ReactMutation, ReactQuery} from "./services/reaction/resolver.js";
// import {ReactMutationV2, ReactQueryV2} from "./services/reaction/resolverV2.js";
import {QuestionMutation, QuestionQuery} from "./services/question/resolver.js";
import defaultPermissions from "./defaultData/defaultPermission.json" assert {type:"json"}
import {SubscriptionMutation, SubscriptionQuery} from "./services/subscription/resolver.js";
import {StreamingMutation, StreamingQuery} from "./services/streaming/resolver.js";
import {VERSION} from "./config/config.js";


// const ReactionMutation = VERSION === "1" ? ReactMutation:ReactMutationV2
// const ReactionQuery = VERSION === "1" ? ReactQuery:ReactQueryV2
const Mutation = {
  ...UserMutation,
  ...SeasonMutation,
  ...HousemateMutation,
  ...ReactMutation,
  ...QuestionMutation,
  ...SubscriptionMutation,
  ...StreamingMutation,
};

const Query = {
  ...UserQuery,
  ...SeasonQuery,
  ...HousemateQuery,
  ...ReactQuery,
  ...QuestionQuery,
  ...SubscriptionQuery,
  ...StreamingQuery,

};



const check = defaultPermissions.map(({ method }) => method)

function checkArrayExistence(array1: string[], array2: string[]): [boolean, string[]] {
  // Convert arrays to sets for faster lookup
  const set1: Set<string> = new Set(array1);
  const set2: Set<string> = new Set(array2);

  // Check if all elements in array1 exist in array2
  const missingElements: string[] = [];
  for (const element of set1) {
    if (!set2.has(element)) {
      missingElements.push(element);
    }
  }

  if (missingElements.length === 0) {
    return [true, []];
  } else {
    return [false, missingElements];
  }
}

const [exists, missing] = checkArrayExistence(Object.keys({ ...Mutation, ...Query }), check);
if (!exists) throw new Error(`Found mutation or query that dost not exist in the check list ${JSON.stringify(missing, null, 2)}`)

export { Mutation, Query };
