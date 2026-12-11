/**
 * A single flattened, schema-driven content item returnedby the content-by-schema endpoint.
 */
export class ContentSchemaDataControllerModel implements Record<string, unknown> {
    [key: string]: unknown;
}
