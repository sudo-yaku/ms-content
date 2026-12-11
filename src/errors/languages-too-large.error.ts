import { StructureValidationHttpBusinessError } from "@udx-node/base-server";
import { InvalidRequestMessagesEnum } from "../enums/invalid-request-messages.enum";

export class LanguagesTooLargeError extends StructureValidationHttpBusinessError {
    public constructor(sourcePath: string, error?: unknown) {
        super({
            detail: "Invalid user input.",
            instance: "string",
            problem: "validation-error",
            title: "Your request parameters did not validate",
            type: sourcePath,
            invalid_params: [{
                field: "request.headers",
                rule: InvalidRequestMessagesEnum.EXCESSIVE_HEADERS_ACCEPT_LANGUAGE,
                rule_code: ["INVALID_ACCEPT_LANGUAGE"]
            }]
        }, error);
    }
}
