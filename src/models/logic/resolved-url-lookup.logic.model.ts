/**
 * Lookup of resolved Tridion URLs keyed by full Tridion component tcm id.
 *
 * Example:
 * {
 * "tcm:1-2-16": "/example/resolved/url",
 * "tcm:1-3-16": "/another/resolved/url"
 * }
 *
 * Also used as the intermediate `itemId (string form) -> tcm id` mapping
 * built while walking Tridion GraphQL component-presentation edges.
 */
export class ResolvedUrlLookupLogicModel implements Record<string, string> {
    [key: string]: string;
}
