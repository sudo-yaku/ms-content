/* eslint-disable max-len */
export enum InvalidRequestMessagesEnum {
    X_SOURCE_ID_INVALID = "x-source-id must exist and be between 1 and 25 characters",
    INVALID_RESORT_AREA = "A uniquely identifying value for the resort area is required",
    ACCEPT_LANGUAGE = "The Accept-Language request HTTP header advertises which languages the client is able to understand, and which locale variant is preferred. Using content negotiation, the server then selects one of the proposals, uses it and informs the client of its choice with the Content-Language response header. Ex: 'Accept-Language: en-US'.",
    EXCESSIVE_HEADERS_ACCEPT_LANGUAGE = "The Accept-Language request header exceeded max number of values",
    EXCESSIVE_HEADERS_RESORT_AREA_CODE = "The resort area code exceeds max length",
    EMPTY_IDS = "IDs must not be empty",
    CONTENT_NOT_FOUND = "The requested resource could not be found",
    CONTENT_TYPE_NOT_FOUND = "The requested content type could not be found"
}
