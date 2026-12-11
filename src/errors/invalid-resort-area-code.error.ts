import { StructureValidationHttpBusinessError } from "@udx-node/base-server";
import { InvalidRequestMessagesEnum } from "../enums/invalid-request-messages.enum";

export class InvalidResortAreaCodeError extends StructureValidationHttpBusinessError {
    public constructor(sourcePath: string, error?: unknown) {
        super({
            detail: "Invalid user input.",
            instance: "string",
            problem: "validation-error",
            title: "Your request parameters did not validate",
            type: sourcePath,
            invalid_params: [{
                field: "resort-area-id",
                rule: InvalidRequestMessagesEnum.INVALID_RESORT_AREA,
                rule_code: ["INVALID_RESORT_AREA"]
            }]
        }, error);
    }
}
