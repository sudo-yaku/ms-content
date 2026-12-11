
import { NotFoundHttpBusinessError } from "@udx-node/base-server";
import { InvalidRequestMessagesEnum } from "../enums/invalid-request-messages.enum";

export class ContentTypeNotFoundError extends NotFoundHttpBusinessError {
    public constructor(sourcePath: string, error?: unknown) {
        super({
            detail: "Invalid user input.",
            instance: "string",
            problem: "validation-error",
            title: "Your request parameters did not validate",
            type: sourcePath,
            invalid_params: [{
                field: "content-type",
                rule: InvalidRequestMessagesEnum.CONTENT_TYPE_NOT_FOUND,
                rule_code: ["CONTENT_TYPE_NOT_FOUND"]
            }]
        }, error);
    }
}
