import { NotFoundHttpBusinessError } from "@udx-node/base-server";
import { InvalidRequestMessagesEnum } from "../enums/invalid-request-messages.enum";

export class EmptyIdsError extends NotFoundHttpBusinessError {
    public constructor(sourcePath: string, error?: unknown) {
        super({
            detail: "Invalid user input.",
            instance: "string",
            problem: "validation-error",
            title: "Your request parameters did not validate",
            type: sourcePath,
            invalid_params: [{
                field: "ids",
                rule: InvalidRequestMessagesEnum.EMPTY_IDS,
                rule_code: ["EMPTY_IDS"]
            }]
        }, error);
    }
}
