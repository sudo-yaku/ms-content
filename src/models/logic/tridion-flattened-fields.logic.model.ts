/**
 * Dynamic flattened Tridion fields keyed by Tridion field name.
 */
export class TridionFlattenedFieldsLogicModel implements Record<string, unknown> {
    [fieldName: string]: unknown;
}
