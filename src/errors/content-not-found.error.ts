import { NotFoundHttpBusinessError } from "@udx-node/base-server";
import { InvalidRequestMessagesEnum } from "../enums/invalid-request-messages.enum";

export class ContentNotFoundError extends NotFoundHttpBusinessError {
    public constructor(sourcePath: string, field = "ids", error?: unknown) {
        super({
            detail: "Invalid user input.",
            instance: "string",
            problem: "validation-error",
            title: "Your request parameters did not validate",
            type: sourcePath,
            invalid_params: [{
                field,
                rule: InvalidRequestMessagesEnum.CONTENT_NOT_FOUND,
                rule_code: ["CONTENT_NOT_FOUND"]
            }]
        }, error);
    }
}
